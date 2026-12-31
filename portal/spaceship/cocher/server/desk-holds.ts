import { GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'

import { client, deleteKeys, readData, tableName } from '#/server/desk-db'
import { ensureDatabase } from '#/server/db'

export const HOLD_SECONDS = 3600

/**
 * The pieces of a large load (see src/portal/server/memory.js), kept in the
 * database apart from the tables, never touching the version. Three kinds of
 * record, per load `name`:
 *   a list of its piece numbers (with the time it runs out),
 *   each piece,
 *   one registry of the names in use, so that old ones can be found and deleted.
 * The list is written before the registry, and the registry before the piece,
 * so a name found in the registry always has its list.
 */
export function holdsOf(space: string, now: () => number) {
  const registry = `${space}#holds`
  const listKey = (name: string) => `${space}#holdlist#${name}`
  const pieceKey = (name: string, n: number) => `${space}#hold#${name}#${n}`
  const seconds = () => Math.floor(now() / 1000)

  async function getList(name: string) {
    const { Item } = await client().send(
      new GetCommand({
        TableName: tableName(),
        Key: { id: listKey(name) },
        ConsistentRead: true,
      }),
    )
    return Item
      ? {
          ns: [...(Item.ns as Set<number>)].sort((a, b) => a - b),
          expires: Item.expires as number,
        }
      : undefined
  }

  async function getNames(): Promise<string[]> {
    const { Item } = await client().send(
      new GetCommand({
        TableName: tableName(),
        Key: { id: registry },
        ConsistentRead: true,
      }),
    )
    return Item?.names ? [...(Item.names as Set<string>)] : []
  }

  async function forget(name: string, ns: number[]) {
    await deleteKeys([listKey(name), ...ns.map((n) => pieceKey(name, n))])
    await client().send(
      new UpdateCommand({
        TableName: tableName(),
        Key: { id: registry },
        UpdateExpression: 'DELETE #names :gone',
        ExpressionAttributeNames: { '#names': 'names' },
        ExpressionAttributeValues: { ':gone': new Set([name]) },
      }),
    )
  }

  async function sweep() {
    for (const name of await getNames()) {
      const list = await getList(name)
      if (!list) await forget(name, [])
      else if (list.expires <= seconds()) await forget(name, list.ns)
    }
  }

  return {
    async hold(name: string, n: number, text: string): Promise<void> {
      await ensureDatabase()
      await sweep()
      const expires = seconds() + HOLD_SECONDS
      await client().send(
        new UpdateCommand({
          TableName: tableName(),
          Key: { id: listKey(name) },
          UpdateExpression: 'ADD ns :n SET expires = :expires',
          ExpressionAttributeValues: {
            ':n': new Set([n]),
            ':expires': expires,
          },
        }),
      )
      await client().send(
        new UpdateCommand({
          TableName: tableName(),
          Key: { id: registry },
          UpdateExpression: 'ADD #names :name',
          ExpressionAttributeNames: { '#names': 'names' },
          ExpressionAttributeValues: { ':name': new Set([name]) },
        }),
      )
      await client().send(
        new PutCommand({
          TableName: tableName(),
          Item: { id: pieceKey(name, n), data: text, expires },
        }),
      )
    },

    async held(name: string): Promise<string[]> {
      await ensureDatabase()
      const list = await getList(name)
      if (!list) return []
      if (list.expires <= seconds()) {
        await forget(name, list.ns)
        return []
      }
      const found = await readData(list.ns.map((n) => pieceKey(name, n)))
      await forget(name, list.ns)
      return list.ns.flatMap((n) => found.get(pieceKey(name, n)) ?? [])
    },

    /** Deletes every load that is still waiting. For tests. */
    async dropHeld(): Promise<void> {
      for (const name of await getNames()) {
        await forget(name, (await getList(name))?.ns ?? [])
      }
      await deleteKeys([registry])
    },

    /** How many records are waiting. For tests. */
    async countHeld(): Promise<number> {
      let count = 0
      for (const name of await getNames()) {
        count += 1 + ((await getList(name))?.ns.length ?? 0)
      }
      return count
    },
  }
}
