import { generateText } from 'ai'

import { env } from '#/env'
import { LLMClient } from '#/lib/llm/LLMClient'
import ownersFile from '#/server/desk-owners.txt?raw'
import { ownersOf } from '#/server/desk-owners'
import { dynamoStore } from '#/server/desk-store'
import { makeDesk } from '#/portal/server/desk.js'
import { reach } from '#/portal/server/reach.js'
import { table } from '#/portal/engine.js'
import structure from '#/portal/data/structure.json?raw'
import subjects from '#/portal/data/sample/subjects.csv?raw'
import weeks from '#/portal/data/sample/weeks.csv?raw'
import events from '#/portal/data/sample/events.csv?raw'
import choices from '#/portal/data/sample/choices.csv?raw'
import links from '#/portal/data/sample/links.csv?raw'

// Lines marked "(made up)" belong to the made up people, not to everyone.
const forEveryone = (csv: string) =>
  table(csv).filter((r) => !/\(made up\)/.test(r.title ?? ''))

const seed = {
  subjects: forEveryone(subjects),
  weeks: forEveryone(weeks),
  events: forEveryone(events),
  choices: forEveryone(choices),
  links: forEveryone(links),
}

const AI_MODEL = 'FILL IN: the smallest model that src/server/cocher/ai.service.ts uses'
const AI_MAX_TOKENS = 400
const AI_TIMEOUT_MS = 15_000

// Nothing here is logged or kept: the question and the reply only pass through.
const ai = {
  name: 'AI',
  ask: async (system: string, text: string): Promise<string> =>
    (
      await generateText({
        model: new LLMClient(AI_MODEL).getModel(),
        system,
        prompt: text,
        temperature: 0,
        maxOutputTokens: AI_MAX_TOKENS,
        abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
      })
    ).text,
}

let desk: ReturnType<typeof makeDesk> | undefined

/** The one desk of this server. Who may read and change what is decided inside it. */
export const getDesk = () =>
  (desk ??= makeDesk({
    S: (JSON.parse(structure) as { tables: unknown }).tables,
    store: dynamoStore(env.DESK_SPACE),
    day: dynamoStore(`${env.DESK_SPACE}-day`),
    practice: dynamoStore(`${env.DESK_SPACE}-practice`),
    reach: () => reach(),
    ai,
    seed,
    owners: ownersOf(env.DESK_OWNERS, ownersFile),
    test: env.DESK_TEST === 'true',
  }))
