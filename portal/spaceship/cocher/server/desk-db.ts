import { BatchGetCommand, BatchWriteCommand } from '@aws-sdk/lib-dynamodb'

import { getDynamoDBDocumentClient } from '#/lib/dynamodb'
import { DeskRecord } from '#/models'

const BATCH_GET = 100
const BATCH_WRITE = 25

export const client = () => getDynamoDBDocumentClient()
export const tableName = () => DeskRecord.tableName

/** The text kept in each record, read together and always up to date. */
export async function readData(keys: string[]): Promise<Map<string, string>> {
  const found = new Map<string, string>()
  for (let i = 0; i < keys.length; i += BATCH_GET) {
    let todo: { id: string }[] = keys
      .slice(i, i + BATCH_GET)
      .map((k) => ({ id: k }))
    while (todo.length) {
      const out = await client().send(
        new BatchGetCommand({
          RequestItems: {
            [tableName()]: { Keys: todo, ConsistentRead: true },
          },
        }),
      )
      for (const item of out.Responses?.[tableName()] ?? []) {
        found.set(item.id, item.data)
      }
      todo = (out.UnprocessedKeys?.[tableName()]?.Keys ?? []) as {
        id: string
      }[]
    }
  }
  return found
}

/** Deletes records one by one, not as one transaction: for records nothing else reads. */
export async function deleteKeys(keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += BATCH_WRITE) {
    let todo = keys
      .slice(i, i + BATCH_WRITE)
      .map((k) => ({ DeleteRequest: { Key: { id: k } } }))
    while (todo.length) {
      const out = await client().send(
        new BatchWriteCommand({ RequestItems: { [tableName()]: todo } }),
      )
      todo = (out.UnprocessedItems?.[tableName()] ?? []) as typeof todo
    }
  }
}
