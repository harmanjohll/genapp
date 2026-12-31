import { createFileRoute } from '@tanstack/react-router'

import { env } from '#/env'
import { createLogger } from '#/lib/logger'
import { getSession } from '#/server/auth/session'
import { getDesk } from '#/server/desk'
import publishedAddress from '#/server/desk-published-address.txt?raw'
import {
  BadRequest,
  listedOrigins,
  readJson,
  requireOwnPage,
} from '#/server/desk-request'

const logger = createLogger('desk')

const ownOrigins = listedOrigins(env.DESK_ALLOWED_ORIGINS, publishedAddress)

// What the server saw of a request, to tell why one was refused. No data and no email.
const seen = (request: Request, signedIn: boolean) => {
  const h = request.headers
  return {
    signedIn,
    origin: h.get('origin'),
    secFetchSite: h.get('sec-fetch-site'),
    host: h.get('host'),
    xForwardedHost: h.get('x-forwarded-host'),
    path: new URL(request.url).pathname,
  }
}

const reply = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export const Route = createFileRoute('/api/desk')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let signedIn = false
        try {
          // The email comes from the sign in on the server, never from the page.
          const { userId } = await getSession()
          signedIn = !!userId
          if (!userId) {
            logger.warn(
              seen(request, signedIn),
              'desk request refused: not signed in',
            )
            return reply(401, { why: 'Please sign in.' })
          }
          requireOwnPage(request, ownOrigins)
          const began = performance.now()
          const { value, bytes } = await readJson(request)
          const { status, body } = await getDesk()(userId, value)
          logger.info(
            {
              status,
              do: String((value as { do?: unknown } | null)?.do ?? '').slice(
                0,
                20,
              ),
              kb: Math.ceil(bytes / 1000),
              ms: Math.round(performance.now() - began),
            },
            'desk request',
          )
          return reply(status, body)
        } catch (e) {
          if (e instanceof BadRequest) {
            logger.warn(
              { ...seen(request, signedIn), status: e.status },
              `desk request refused: ${e.message}`,
            )
            return reply(e.status, { why: e.message })
          }
          throw e
        }
      },
    },
  },
})
