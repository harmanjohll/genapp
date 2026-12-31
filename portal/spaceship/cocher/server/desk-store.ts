import { gunzipSync, gzipSync } from 'node:zlib'

import { GetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb'

import { ensureDatabase } from '#/server/db'
import { client, readData, tableName } from '#/server/desk-db'
import { holdsOf } from '#/server/desk-holds'

type Row = Record<string, string>
type Tables = Record<string, Row[]>

export interface DeskSaved {
  version: number
  tables: Tables
  undo: unknown
}

export interface DeskStore {
  version(): Promise<number>
  load(): Promise<DeskSaved>
  save(change: DeskSaved & { ops?: unknown }): Promise<boolean>
  hold(name: string, n: number, text: string): Promise<void>
  held(name: string): Promise<string[]>
}

interface Meta {
  version: number
  parts: Record<string, number>
}

const UNDO = '$undo'
// DynamoDB keeps an item to 400 KB and a transaction to 100 items and 4 MB.
// Text is squeezed first, and a table that is still bigger goes into numbered parts.
const PART_CHARS = 300_000
const MAX_ACTIONS = 100

const encode = (value: unknown): string[] => {
  const text = gzipSync(JSON.stringify(value)).toString('base64')
  const parts: string[] = []
  for (let i = 0; i < text.length; i += PART_CHARS) {
    parts.push(text.slice(i, i + PART_CHARS))
  }
  return parts.length ? parts : ['']
}

const decode = <T>(parts: string[]): T =>
  JSON.parse(gunzipSync(Buffer.from(parts.join(''), 'base64')).toString('utf8'))

/**
 * The desk's three calls (see src/portal/server/memory.js) on the app's
 * database. `space` keeps one set of lists apart from another: people use
 * "live", tests use their own empty space.
 */
export function dynamoStore(
  space: string,
  { now = Date.now }: { now?: () => number } = {},
) {
  const id = (...bits: (string | number)[]) => [space, ...bits].join('#')

  async function readMeta(): Promise<Meta> {
    await ensureDatabase()
    const { Item } = await client().send(
      new GetCommand({
        TableName: tableName(),
        Key: { id: id('meta') },
        ConsistentRead: true,
      }),
    )
    return Item
      ? { version: Item.version as number, parts: JSON.parse(Item.parts) }
      : { version: 0, parts: {} }
  }

  const partsOf = (found: Map<string, string>, name: string, n: number) =>
    Array.from({ length: n }, (_, i) => {
      const part = found.get(id(name, i))
      if (part === undefined) throw new Error(`Part ${i} of ${name} is missing`)
      return part
    })

  const holds = holdsOf(space, now)

  return {
    version: async () => (await readMeta()).version,
    hold: holds.hold,
    held: holds.held,
    countHeld: holds.countHeld,

    async load(): Promise<DeskSaved> {
      for (let tries = 0; tries < 5; tries++) {
        const meta = await readMeta()
        const names = Object.keys(meta.parts)
        const found = await readData(
          names.flatMap((name) =>
            Array.from({ length: meta.parts[name]! }, (_, i) => id(name, i)),
          ),
        )
        // A save between the two reads would mix two versions, so read again.
        if ((await readMeta()).version !== meta.version) continue
        const tables: Tables = {}
        let undo: unknown = null
        for (const name of names) {
          const value = decode<unknown>(partsOf(found, name, meta.parts[name]!))
          if (name === UNDO) undo = value
          else tables[name] = value as Row[]
        }
        return { version: meta.version, tables, undo }
      }
      throw new Error('The lists kept changing while they were being read.')
    },

    async save({ version, tables, undo }: DeskSaved): Promise<boolean> {
      const meta = await readMeta()
      if (meta.version !== version) return false

      const parts = { ...meta.parts }
      const actions: NonNullable<
        ConstructorParameters<typeof TransactWriteCommand>[0]['TransactItems']
      > = []
      const table = tableName()
      const keep = (name: string, value: unknown) => {
        const chunks = encode(value)
        chunks.forEach((data, i) =>
          actions.push({
            Put: { TableName: table, Item: { id: id(name, i), data } },
          }),
        )
        for (let i = chunks.length; i < (meta.parts[name] ?? 0); i++) {
          actions.push({
            Delete: { TableName: table, Key: { id: id(name, i) } },
          })
        }
        parts[name] = chunks.length
      }
      for (const [name, rows] of Object.entries(tables)) keep(name, rows)
      if (undo) keep(UNDO, undo)
      else if (parts[UNDO]) {
        for (let i = 0; i < parts[UNDO]; i++) {
          actions.push({
            Delete: { TableName: table, Key: { id: id(UNDO, i) } },
          })
        }
        delete parts[UNDO]
      }
      if (actions.length + 1 > MAX_ACTIONS) {
        throw new Error(
          'This save is too big for the database to take at once.',
        )
      }

      const item = {
        id: id('meta'),
        version: version + 1,
        parts: JSON.stringify(parts),
      }
      const first = version === 0
      actions.unshift({
        Put: {
          TableName: table,
          Item: item,
          ConditionExpression: first
            ? 'attribute_not_exists(id)'
            : 'version = :was',
          ...(first ? {} : { ExpressionAttributeValues: { ':was': version } }),
        },
      })
      try {
        await client().send(
          new TransactWriteCommand({ TransactItems: actions }),
        )
        return true
      } catch (e) {
        const reasons = (e as { CancellationReasons?: { Code?: string }[] })
          .CancellationReasons
        if (reasons?.[0]?.Code === 'ConditionalCheckFailed') return false
        throw e
      }
    },

    /** How many records and characters this space holds. For tests. */
    async usage(): Promise<{ records: number; characters: number }> {
      const meta = await readMeta()
      const found = await readData(
        Object.entries(meta.parts).flatMap(([name, n]) =>
          Array.from({ length: n }, (_, i) => id(name, i)),
        ),
      )
      return {
        records: found.size + 1,
        characters: [...found.values()].reduce((sum, d) => sum + d.length, 0),
      }
    },

    /** Removes everything in this space. For tests. */
    async destroy(): Promise<void> {
      await holds.dropHeld()
      const meta = await readMeta()
      const keys = [
        id('meta'),
        ...Object.entries(meta.parts).flatMap(([name, n]) =>
          Array.from({ length: n }, (_, i) => id(name, i)),
        ),
      ]
      for (let i = 0; i < keys.length; i += 25) {
        await client().send(
          new TransactWriteCommand({
            TransactItems: keys.slice(i, i + 25).map((k) => ({
              Delete: { TableName: tableName(), Key: { id: k } },
            })),
          }),
        )
      }
    },
  }
}
