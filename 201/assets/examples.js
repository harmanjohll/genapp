// The examples: cases of AI at work, each on a step, with where a person checks it (v0.4). Read with the shared
// fields() since v0.124 (audit 123, F110): a reader of its own missed the rename of Move to Step in v0.69, so every
// case lost its step, every step's filter said 0, and the step pages stopped linking their cases.

import { render as renderMd, sections, fields } from './md.js';
import { text } from './schedule.js';

export function parseExamples(src) {
  const doc = sections(src);
  const list = doc.list.map((sec) => {
    const f = fields(sec.body);
    return { title: sec.title, ...f, move: Number(f.move) || 0 };
  });
  return { intro: renderMd(doc.intro, ''), list };
}

export const loadExamples = async () => parseExamples(await text('content/examples.md'));
