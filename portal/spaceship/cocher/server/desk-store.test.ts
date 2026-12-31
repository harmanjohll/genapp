import { randomUUID } from 'node:crypto'

import { afterAll, describe, expect, it } from 'vitest'

import { deskTests } from '#/portal/tools/desk.mjs'
import { dynamoStore } from '#/server/desk-store'

// Needs DynamoDB local (npm run dev:ddb): LOCAL_DB=true npm test
describe.skipIf(process.env.LOCAL_DB !== 'true')('desk on the database', () => {
  const used: ReturnType<typeof dynamoStore>[] = []

  // Every store the tests ask for is a new, empty space of its own, never the one people use.
  const fresh = (now?: () => number) => {
    const store = dynamoStore(`test-${randomUUID()}`, { now })
    used.push(store)
    return store
  }

  afterAll(async () => {
    for (const store of used) await store.destroy()
  })

  it('keeps the pieces of a large load in order, forgets them, and drops old ones', async () => {
    let time = Date.now()
    const store = fresh(() => time)
    await store.hold('a', 1, 'two')
    await store.hold('a', 0, 'one')
    expect(await store.held('a')).toEqual(['one', 'two'])
    expect(await store.held('a')).toEqual([])
    await store.hold('b', 0, 'old')
    time += 3_600_001
    expect(await store.held('b')).toEqual([])
    expect(await store.countHeld()).toBe(0)
  }, 60_000)

  it('refuses a save on an older version, and keeps what was there', async () => {
    const store = fresh()
    const rows = [{ id: 'a1', name: 'Made Up' }]
    expect(await store.save({ version: 0, tables: { staff: rows }, undo: null })).toBe(true)
    expect(await store.save({ version: 0, tables: { staff: [] }, undo: null })).toBe(false)
    expect(await store.load()).toEqual({ version: 1, tables: { staff: rows }, undo: null })
  }, 60_000)

  it('passes the same desk tests as the store in memory', async () => {
    const results: { passed: boolean; name: string; more?: unknown }[] = []
    await deskTests(
      (passed, name, more) => results.push({ passed, name, more }),
      fresh,
    )
    const failed = results.filter((r) => !r.passed)
    expect(failed).toEqual([])
    expect(results).toHaveLength(282)
  }, 300_000)
})
