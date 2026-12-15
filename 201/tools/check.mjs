// Checks for the 201 course app. Run before every push:
//   node 201/tools/check.mjs        (first time: npm install in 201/tools)
// Every line must say PASS. Exits 1 on any FAIL.
//
// The checks live in tools/check/, a file to an area (v0.77, audit 73, F74). This file runs them in order and reports.
// 1. content.mjs: the writing rules in every Markdown file (HANDOFF.md excepted: it is Harman's brief, kept as written),
//    what each content format must hold, the release script, the QR codes and calendar files read back with
//    separate readers, the Home Screen app and the version.
// 2. pages.mjs: every page, opened in a real browser at phone and desktop sizes: writing rules on the text a person
//    sees, structure, local links, the version in the footer, tap target size, reflow at 320px, console errors,
//    and an axe scan for WCAG 2.1 A and AA.
// 3. flows/: what a leader, a facilitator and Harman do, end to end, one file to an area, with a live room of 100
//    simulated phones on a local relay. What Today loads before a tap stays under 250 KB. flows/policy.mjs checks
//    that the page's security policy blocks what it should, and flows/listen.mjs keeps the screen reader guide true.
// lib.mjs holds what every file shares. env.mjs serves the site, runs the relay and the browser, and opens screens.
// A new flow goes in the file for its area, as an exported function, and gets one line below.

import { results } from './check/lib.mjs';
import './check/content.mjs';   // runs as it loads, before any browser opens
import { pages } from './check/pages.mjs';
import { close } from './check/env.mjs';
import { flows } from './check/flows/leader.mjs';
import { pptxFlow } from './check/flows/slides.mjs';
import { reviewFlow, runsheetFlow } from './check/flows/review.mjs';
import { checksFlow, toysFlow, ladderFlow, recordFlow, certificateFlow } from './check/flows/scored.mjs';
import { diagramsFlow, mapFlow, mindsFlow, drawnTextFlow, openingFlow, slowLineFlow } from './check/flows/pictures.mjs';
import { todayMenuFlow, resetFlow, weightFlow, askFlow } from './check/flows/today.mjs';
import { liveFlow, fallbackFlow } from './check/flows/live.mjs';
import { policyCheck } from './check/flows/policy.mjs';
import { listenFlow } from './check/flows/listen.mjs';

try {
  await pages();
  await flows();
  await pptxFlow();
  await reviewFlow();
  await runsheetFlow();
  await checksFlow();
  await toysFlow();
  await ladderFlow();
  await diagramsFlow();
  await mapFlow();
  await mindsFlow();
  await drawnTextFlow();
  await openingFlow();
  await slowLineFlow();
  await recordFlow();
  await certificateFlow();
  await todayMenuFlow();
  await resetFlow();
  await weightFlow();
  await askFlow();
  await liveFlow();
  await fallbackFlow();
  await policyCheck();
  await listenFlow();
} finally {
  await close();
}

// ---------- report ----------

let failed = 0;
for (const r of results) {
  if (r.ok) console.log(`PASS  ${r.name}`);
  else {
    failed++;
    console.log(`FAIL  ${r.name}`);
    for (const d of r.detail) console.log(`        ${d}`);
  }
}
console.log(failed ? `\n${failed} FAIL of ${results.length}` : `\nAll ${results.length} PASS`);
process.exit(failed ? 1 : 0);
