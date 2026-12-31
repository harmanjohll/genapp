export const MAX_BODY_BYTES = 10 * 1024 * 1024

export class BadRequest extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const firstValue = (value: string | null) => value?.split(',')[0]?.trim()

/** Origins from comma or line separated lists. A bare host name means https. */
export const listedOrigins = (...lists: string[]): string[] =>
  lists
    .flatMap((list) => list.split(/[,\n]/))
    .map((o) => o.trim())
    .filter(Boolean)
    .map((o) => new URL(/^https?:\/\//.test(o) ? o : `https://${o}`).origin)

const isOwnOrigin = (
  origin: string,
  request: Request,
  listed: string[],
): boolean => {
  try {
    const url = new URL(origin)
    const { headers } = request
    return (
      listed.includes(url.origin) ||
      [
        firstValue(headers.get('host')),
        firstValue(headers.get('x-forwarded-host')),
        new URL(request.url).host,
      ].includes(url.host)
    )
  } catch {
    return false
  }
}

const shown = (value: string | null) =>
  value === null ? 'missing' : value.replace(/[^\x20-\x7e]/g, '?').slice(0, 80)

/** Which headers arrived, for the person to read when a request is refused. */
const headersSeen = (request: Request): string => {
  const h = request.headers
  const origin = h.get('origin')
  let originHost = origin
  try {
    originHost = origin === null ? null : new URL(origin).host
  } catch {
    // shown as it came
  }
  return [
    `Sec-Fetch-Site: ${shown(h.get('sec-fetch-site'))}`,
    `Origin: ${shown(originHost)}`,
    `Host: ${shown(h.get('host'))}`,
    `X-Forwarded-Host: ${shown(h.get('x-forwarded-host'))}`,
  ].join('; ')
}

/**
 * Only this app's own page may ask. The request must be a POST of JSON, which
 * a web page on another site cannot send unless the app agrees to it first
 * (CORS), and no route of the app does. Then:
 * - Sec-Fetch-Site, when it arrives, must say same-origin, and nothing else is
 *   looked at (the Preview's proxy changes the host);
 * - otherwise Origin, when it arrives, must be one of the app's own addresses:
 *   the host the server was addressed as, or one in `listed`;
 * - with neither, the request is let in.
 * A server in front of the app may take out Sec-Fetch-Site and change Host.
 */
export function requireOwnPage(request: Request, listed: string[]): void {
  const h = request.headers
  const site = h.get('sec-fetch-site')
  const origin = h.get('origin')
  const type = (h.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase()
  const fromOtherPage =
    site !== null
      ? site !== 'same-origin'
      : origin !== null && !isOwnOrigin(origin, request, listed)
  const notJson = request.method !== 'POST' || type !== 'application/json'
  if (notJson || fromOtherPage) {
    const what = notJson
      ? 'This request was not a POST of JSON, so it did not come from the app.'
      : 'This request did not come from the app.'
    throw new BadRequest(403, `${what} ${headersSeen(request)}.`)
  }
}

/** The JSON body, read only up to the limit, with its size in bytes. */
export async function readJson(
  request: Request,
): Promise<{ value: unknown; bytes: number }> {
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > MAX_BODY_BYTES) throw new BadRequest(413, 'This is too big.')
  const chunks: Uint8Array[] = []
  let size = 0
  const reader = request.body?.getReader()
  while (reader) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BODY_BYTES) {
      await reader.cancel()
      throw new BadRequest(413, 'This is too big.')
    }
    chunks.push(value)
  }
  try {
    return {
      value: JSON.parse(Buffer.concat(chunks).toString('utf8')),
      bytes: size,
    }
  } catch {
    throw new BadRequest(400, 'This was not understood.')
  }
}
