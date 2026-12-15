// Checks for the 201 course app. Run before every push:
//   node 201/tools/check.mjs             (first time: npm install in 201/tools)
// Every line must say PASS. Exits 1 on any FAIL. For a draft of a content file, the content checks alone, in a second:
//   node 201/tools/check.mjs --content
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

// The results, a line each, and a last line that tools/ship.sh reads.
function report(last) {
  let failed = 0;
  for (const r of results) {
    if (r.ok) console.log(`PASS  ${r.name}`);
    else {
      failed++;
      console.log(`FAIL  ${r.name}`);
      for (const d of r.detail) console.log(`        ${d}`);
    }
  }
  console.log(failed ? `\n${failed} FAIL of ${results.length}` : `\n${last}`);
  process.exit(failed ? 1 : 0);
}

// A draft of a content file: `node 201/tools/check.mjs --content` reads the files alone, in about a second
// (v0.80, audit 78, F75). Its last line is not the one tools/ship.sh looks for, so the full run still goes before a push.
if (process.argv.includes('--content')) report(`The content checks: all ${results.length} PASS. Run the full checks before a push.`);

const { pages } = await import('./check/pages.mjs');
const { close } = await import('./check/env.mjs');
const { flows, termsFlow, passFlow, examplesFlow } = await import('./check/flows/leader.mjs');
const { pptxFlow, focusBarFlow } = await import('./check/flows/slides.mjs');
const { reviewFlow, runsheetFlow } = await import('./check/flows/review.mjs');
const { checksFlow, toysFlow, ladderFlow, recordFlow, certificateFlow, halfwayFlow } = await import('./check/flows/scored.mjs');
const { diagramsFlow, mapFlow, mindsFlow, drawnTextFlow, spacingFlow, openingFlow, slowLineFlow } = await import('./check/flows/pictures.mjs');
const { todayMenuFlow, followFlow, resetFlow, weightFlow, askFlow, weeksAskFlow, earlyFlow } = await import('./check/flows/today.mjs');
const { liveFlow, fallbackFlow, relayCheckFlow, chat1Flow } = await import('./check/flows/live.mjs');
const { policyCheck } = await import('./check/flows/policy.mjs');
const { listenFlow } = await import('./check/flows/listen.mjs');

try {
  await pages();
  await flows();
  await pptxFlow();
  await focusBarFlow();
  await reviewFlow();
  await runsheetFlow();
  await checksFlow();
  await toysFlow();
  await ladderFlow();
  await diagramsFlow();
  await mapFlow();
  await mindsFlow();
  await drawnTextFlow();
  await spacingFlow();
  await openingFlow();
  await slowLineFlow();
  await recordFlow();
  await certificateFlow();
  await halfwayFlow();
  await todayMenuFlow();
  await followFlow();
  await resetFlow();
  await weightFlow();
  await askFlow();
  await weeksAskFlow();
  await earlyFlow();
  await liveFlow();
  await fallbackFlow();
  await relayCheckFlow();
  await chat1Flow();
  await policyCheck();
  await listenFlow();
  await termsFlow();
  await passFlow();
  await examplesFlow();
} finally {
  await close();
}

report(`All ${results.length} PASS`);
