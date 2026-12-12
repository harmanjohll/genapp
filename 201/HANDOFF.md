# 201 Handoff: AI and Leadership with AI

Brief for Claude Code. Repo: `genapp`. Working directory: `201/`.
Owner and facilitator: Harman Johll, Principal, Singapore MOE.
Status: design agreed in chat on 12 Dec 2026. Course runs in 2027. Nothing is live yet.

Read this whole file before writing any code. Then ask Harman up to five questions, propose a plan for iterations 1 to 7, and wait for his go.

Note: decisions made after this brief are in `docs/decisions.md` and win where they differ (for example, hosting starts on GitHub Pages, and REACH is under review).

---

## 1. What we are building

A course for school leaders on leading with AI, at level 201, and the app that hosts it.

The app is the course. It carries the course details, session slides that participants follow along with, notes, exemplars, toy problems, playgrounds, journals, learning logs, a forum and exchange, the calendar, reminders, the schedule, 30/60/90 day plans, signups and the take home artefacts.

The app is also a live exemplar. Leaders learn saved state, databases and hosting by using an app that has them. The medium is part of the lesson.

## 2. Audience

- School Principals, perhaps VPs. Roughly 50 to 80 per run. Singapore MOE context.
- Most have done Harman's 101 ("Leading with AI", 40 minutes, hands on). Actual skill is mixed.
- Harman will group them by skill. Stronger leaders can act as table helpers.
- Their scarcest resource is time and attention. They like to learn and try.
- They are expected to know it all. The course takes the opposite stance: we learn and create, alone and together, in the open.

## 3. Outcomes (30, 60, 90)

| Day | Backbone letters | What a leader has |
|---|---|---|
| 30 | Root, Explore, Assemble | An agent running a usual task, with checks that come back to the Principal |
| 60 | Connect | A demonstration for teachers of what learning could look like; one changed teacher workflow or admin workflow |
| 90 | Hand over | A complete product, tested with someone else, shown at a come back showcase with its impact |

Leaders set and track their own 30/60/90 goals inside the app (saved state).

How we know it worked: the showcase. Each leader brings one thing they built, one check they put on it, and one thing that broke.

## 4. Backbone: REACH (provisional)

Five verbs, each paired with the human question it answers. All wording provisional; Harman decides.

- **Root**: what must stay human, and what is safe? Values, the data line, guardrails.
- **Explore**: what could this do for me? Play, toy problems, playgrounds.
- **Assemble**: what will I hand to an agent, and what will I check? Agents, skills, workflows, the check back to the P.
- **Connect**: what does it need, and who does it serve? Connectors to data and tools; leaders to teachers and to each other.
- **Hand over**: who used it, and did it help them? Shipping, testing with a real user, teaching others.

Visual idea (provisional): an open hand reaching, five fingers, five letters. Hand over closes the arc by handing something to a person.

Note: REACH is also Harman's own school's 2027 theme with different letter meanings (Root, Explore, Aspire, Connect, Hope). The course version is deliberately different. Do not mix them. Do not brand anything with his school.

Do not carry over earlier frameworks (PILOT, VOICE through HEART, the four moves, FAR) unless Harman asks. One backbone only.

## 5. Topic map, organised by leader jobs, not tools

Tools sit under jobs. Never lead with a tool list; it frightens and dates fast.

Tools and concepts to cover, placed under the REACH letter where they serve a job:
agents, agent development, agentic workflows, loops, productivity, project management, skills, plugins, connectors, MCP, GitHub, shipping, saved state, databases, Cloudflare and hosting (concepts only), multimodal work (images from Gemini, animations, video), other applications.

No coding is required. Leaders should understand what saved state, a database and hosting are, and be able to ship.

Leader jobs to anchor use cases (from Harman; extend only with his approval):
SMC papers, parent replies, timetabling, staff deployment, budget, newsletters and school communications, reimagining learning, teacher workflows, admin workflows.

Off limits: appraisal, and anything using student or staff personal data on non government platforms.

## 6. Formats

Same backbone, different cuts. The content is the same; the teaching moves differ.

1. **Three 8 hour days.** Day 1: Root, Explore. Day 2: Assemble, Connect. Day 3: Hand over, plus build time. Homework between days.
2. **Coffee chats, 2 hours each**, in a sequence. Gaps between chats are part of the design: try at school, come back, share. Suggested: one chat per letter plus a launch chat and a showcase chat (seven in all). Provisional.
3. **Come back showcase** for both formats, at day 30 or 60, and day 90.

Rules for sessions:
- Relatability is essential. Every example, toy problem and metaphor must be recognisable from a Singapore school leader's week. If it needs explaining before it lands, replace it.
- Homework: leaders keep building at school between sessions and test with a real colleague; they bring the result back.
- Default: every task fits in 15 minutes and comes from a leader's real week. Vary this on purpose to show what longer, deeper work looks like.
- Building is the means of learning.
- Harman shows his own failures and dead ends live.
- Every session ends with something the participant keeps (a take home card or artefact).
- Mentimeter style live polls and responses inside the app.

## 7. Content Harman already has (reuse, do not reinvent)

From his 101 and earlier workshops (ask him for the files; do not rebuild from memory):
- Demo package in a cooking show shape: slow cook pots seeded at the start and revealed at the end.
- Survey CSV agentic loop (101 row messy staff survey, keep themes with three or more mentions, self check, rerun).
- Scheduling curveball, cascade prompt, sparring partner artefact, relay in threes.
- Five layer agent stack (You, Harness, Capabilities, Connections, Model).
- CLEAR prompting guide (Context, Limits, Expectations, Architecture, Roadmap).
- Hawker stall metaphor set (skill as recipe card, connectors as direct line to suppliers, memory as the auntie who knows your usual).
- Governance line: open work on Claude; official and sensitive data on Pair and AIBots.
- Live built exemplars: CoCher, SgSL apps.

Rule: do not create content from thin air. Use what Harman has. Anything you author is marked `PROVISIONAL` in the content files until he approves it.

## 8. Metaphors and examples from around the world

- Metaphors must be relatable to Singapore school leaders. Start from the hawker stall set. Propose others, marked provisional.
- Examples from abroad: a mix of school leaders, national systems and industry, to spark ideas.
- Gap to close early (iterations 1 to 7): the scan in 8b and 8c covers overseas schools, systems and leader courses well, but industry only through executive courses. Research four to six verified industry cases of agents running real work with a human check (public sector, healthcare, law, logistics, customer service, software). For each: what the agent does, where the human checks, what went wrong. Map each to a REACH letter. Prefer cases a principal would recognise as like school work.
- Research each example with web search. Cite the source with a link. Never state an example you have not verified. Mark the date checked.

## 8b. Landscape scan (12 Dec 2026, first pass; verify before citing in slides)

What exists:
- Anthropic AI Fluency: Framework and Foundations. Free, 3 to 4 hours, on Anthropic's site and Coursera. Built with Rick Dakan (Ringling) and Joseph Feller (UCC). Core: the 4Ds, Delegation, Description, Discernment, Diligence. Sister courses: AI Fluency for Educators, Teaching AI Fluency. https://www.anthropic.com/ai-fluency
- Anthropic Academy: free self paced courses including Claude 101, Introduction to Agent Skills, Introduction to MCP, Claude Code 101. https://anthropic.skilljar.com/
- School leader AI courses (US, UK, Australia): URI AI Leadership Lab (coaching plus a culminating leadership project); Illinois microcredential (four job embedded documents, including an AI integration plan); Penn GSE PASS (10 weeks); NC State Friday Institute; WGU certificate; Leon Furze cohorts. Most stay at awareness, policy and productivity level.
- Executive courses: Coursera Navigating Generative AI for Leaders (strategy, risk; the CEO Playbook includes a lab playground); MasterClass with Microsoft, Lead With AI (ends with a personal AI transformation roadmap); MasterClass Executive with Chicago Booth.
- Estonia AI Leap: national programme; teachers trained before students; two lead teachers per school run professional learning communities; public private partnership including Anthropic. https://apolitical.co/en/navigator/case-studies/ai-leap-estonia-s-nationwide-programme-to-rethink-education-in-the-age-of-ai
- Singapore: MOE "4 Learns" (learn about, learn to use, learn with, learn beyond AI). Teacher AI Literacy Professional Learning Roadmap (Aug 2026) with compulsory teacher modules; module 1 by end 2026 (secondary sources; confirm on moe.gov.sg). Students use MOE developed tools in SLS, not general purpose tools. NIE Knowledge Building with AI course (Sep 2026 to Jun 2027).

Design consequences (provisional, for Harman to confirm):
1. Position: almost no leader course makes leaders build and ship. That is this course's distinct contribution. Say so plainly.
2. No new framework. REACH is the backbone. Use the 4Ds as the check language inside Assemble (what to delegate, how to describe, how to judge, how to stay diligent). Cite the 4 Learns as national context in Root.
3. Flip the course to save contact time: Anthropic AI Fluency and Introduction to Agent Skills become optional pre and post work, linked from the app. Contact time goes to building.
4. Borrow the lead teacher model from Estonia for days 60 and 90: each leader seeds one or two lead teachers who receive what they hand over.
5. Borrow from URI and Illinois: a culminating product with job embedded value, plus short coaching check ins (peer or facilitator).
6. Borrow from MasterClass and Coursera: the playground, and a personal roadmap (our 30/60/90 plan).
Balance rule (from Harman): the course is a good mix of both, his own lived practice and builds, and the best external work. Aim to pair one thing from Harman's practice with one verified external reference in each session. Only pair where the link is real. If a pairing would be contrived, do not force it: flag it to Harman in the PR description and leave the slot open.

7. Connect to the teacher roadmap: leaders' staff will be completing compulsory AI modules in 2027. The course should help leaders lead that, not duplicate it.

## 8c. Landscape scan, second pass (12 Dec 2026)

- OECD Digital Education Outlook 2026: finishing a task with GenAI does not mean learning happened; student gains often vanish or reverse once AI is removed. TALIS 2024: 37% of lower secondary teachers used AI in their work. Use in Root and Connect: reimagining learning must protect the thinking, not just the output.
- OECD on leader practice: leadership is a social practice spread across people, not one role. Supports the lead teacher move in Connect and Hand over.
- UNESCO AI Competency Framework for Teachers (2024): 15 competencies, five dimensions (human centred mindset, ethics of AI, AI foundations and applications, AI pedagogy, AI for professional learning), three levels: Acquire, Deepen, Create. Useful to name the level: the 101 was Acquire; this 201 moves leaders from Deepen to Create. No UNESCO framework for school leaders was found.
- RAND (US, 2023 to 2024): nearly 60% of principals used AI for work, mostly to draft communications; only 18% said their school or district gave staff guidance on AI. EdWeek survey (Oct 2026): nearly one third of school and district leaders use no AI for operations; top uses are communications, translation, strategic planning, employee evaluation and scheduling. Implication: the common start is drafting emails. Our 201 begins where that ends.
- Note: employee evaluation is a top US use. This course excludes appraisal on purpose. Use the contrast in Root as a discussion of where the line sits and why.
- Singapore: NIE Certificate in AI for Education includes leadership skills to implement, manage and evaluate AI. NTU PACE executive programme frames AI as "a leadership and organisational design challenge, not a tool rollout". AICET runs cluster sessions for school leaders. A Faria "Leading AI in Schools" strategy workshop ran in Singapore in May 2026. Harman is the one leading AI work for school leaders here, so this course is the reference offering, not a duplicate of one. No overlap check needed.

## 9. App: modules and experience

Principle: show more only when needed. Leaders have no time.

**Today screen (the home):** this session, the one thing to do now, the next step. Nothing else above the fold.

Modules (behind Today, opened on demand):
1. Course: overview, REACH, schedule, both formats.
2. Session view: slides that follow the facilitator, live polls, take home card at the end.
3. Notes and exemplars, tagged by REACH letter and leader job.
4. Toy problems and playgrounds: small, safe, open data only.
5. Journal and learning log. **Private by default, saved in the browser.** Leader chooses per entry: keep private, share with cohort, or share with Harman.
6. Forum and exchange: shared builds, skills, prompts, questions.
7. Plans: personal 30/60/90 goals with progress.
8. Calendar and reminders.
9. Signups (link out to FormSG; personal data stays on government infrastructure).
10. Showcase gallery: complete products, tested with someone, with a short impact note.
11. Facilitator view (Harman only): drive slides, run polls, see shared entries, post announcements.

Multimodal showcase: the app should display images (for example from Gemini), animations and video, and explain how each was made (skill, plugin, connector, model) as a teaching layer.

Experience rules:
- Mobile first. Leaders use phones between meetings.
- Large tap targets, readable type, works for older eyes. Meet WCAG 2.1 AA.
- Plain language. No jargon without a one line plain meaning beside it.
- Never end a screen on a blank state; always show the next step.

## 10. Stack

- Code in GitHub (`genapp/201`). Deploy on Cloudflare Pages, with Pages Functions or Workers for the API, D1 for the database, KV only if needed.
- Front end: light. Vanilla TypeScript with Vite, or Astro with small islands. No heavy framework. Content lives in Markdown files in the repo so Harman can edit text without touching code.
- Live polls and slide sync: start with short polling; move to Durable Objects only if needed.
- Auth (recommended start): cohort access code plus display name. No personal data beyond a name. Facilitator login separate and stronger. Revisit magic link email login later; that needs an email provider and is a decision for Harman.
- Portability: Harman may move everything to Spaceship (OGP) later. Keep the data layer behind one thin module, use plain SQL, avoid Cloudflare specific features where a plain alternative exists. Write a short `PORTABILITY.md` that lists every Cloudflare dependency and its swap.
- Accounts: participants will likely get paid Anthropic accounts; not confirmed. Design every activity to also work on a free account.

Suggested layout (adjust in your plan):
```
201/
  HANDOFF.md            this file
  CLAUDE.md             working rules distilled from this file
  PORTABILITY.md
  content/              Markdown: sessions, notes, exemplars, toy problems
  src/                  front end
  functions/            API
  db/                   schema and migrations
  audits/               audit_07.md, audit_14.md, ...
  docs/                 decisions log
```

## 11. Security and safety (fixed)

- No student data, no staff personal data, nothing on appraisal. Ever.
- Journals private by default. Sharing is opt in, per entry.
- Store the minimum. Display name and cohort only.
- No secrets in the repo. Use Cloudflare environment variables.
- Every activity names which data is safe to use and which platform sensitive work goes to (Pair, AIBots).
- Log decisions with security impact in `docs/decisions.md`.

## 12. Voice and writing rules (hard)

- British spelling.
- No hyphens, no em dashes, no en dashes in any user facing text. Rephrase or use commas, colons, semicolons.
- Banned words: delve, tapestry, journey, unlock, embark, fork, flap, honestly, actually, dive, launch (use "ship" or "put it live"), genuinely.
- No forced doublets ("dynamic and engaging"). No "I hope this helps". No heavy bold or italics.
- Verb forward, concrete, short. Belief before rule. Collective "we" and "our".
- Action titles on slides and sections.
- Neutral MOE register. No school branding.

## 13. Working loop

One iteration equals one pull request: plan, build, test, open the PR, merge, then the next.

- Keep each PR small and reviewable. Describe what changed and what to check.
- Use Cloudflare preview deployments to test before merging.
- Keep `docs/decisions.md` current.
- Stop and ask Harman when a choice cannot be undone, touches data or security, or changes course content meaning.

### Audit every 7 iterations

After iterations 7, 14, 21 and so on, stop building and run an audit. Write it to `201/audits/audit_NN.md`.

Audit persona: a critical friend, not a cynic. Rigorous, specific, fair. Names what works before what fails. Every finding has evidence and a concrete fix.

Review from at least these seven archetypes (minimum five per audit; rotate the lead):
1. **The time poor sceptic.** A Principal with low fluency and 10 minutes between meetings, on a phone. Can they get value without help?
2. **The keen early adopter.** A VP already ahead. Is there enough depth, or will they be bored?
3. **The data and security officer.** Where could personal data leak? What is stored, where, and why?
4. **The teacher on the receiving end.** Will what the leader hands over actually help a teacher, or add load?
5. **The facilitator running the room.** Harman with 80 people live. Does the session view hold up? What breaks under load or a bad network?
6. **The accessibility user.** Older eyes, screen reader, low bandwidth. WCAG 2.1 AA.
7. **The future maintainer.** Harman alone, or a Spaceship migration. Is it simple to edit, deploy and move?

Each audit ends with: the top five fixes ranked, what to stop doing, and a short check against the writing rules. Then plan the next seven iterations and tell Harman.

## 14. Suggested first seven iterations (adjust in your plan)

1. Scaffold `201/`, Cloudflare Pages deploy, `CLAUDE.md`, decisions log.
2. Today screen and navigation with progressive disclosure, using placeholder content.
3. Content pipeline: Markdown to pages; load the REACH backbone and course overview (provisional).
4. Journal and learning log, saved in the browser, with an export.
5. D1 schema, cohort code login, opt in sharing to the cohort board.
6. Session view: follow along slides and a simple live poll.
7. 30/60/90 plans with progress. Then audit 07.

## 15. Open decisions for Harman

- Course name. Working title: "REACH: AI and Leadership 201" (provisional).
- REACH wording, final.
- Paid account provider and whether it is confirmed.
- Email login now or later.
- First format to run, and dates in 2027.
- Files from the 101 to import.
