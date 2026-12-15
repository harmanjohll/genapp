# Examples

Status: PROVISIONAL

Cases of AI at work beyond schools, and where a person checks it. Open each one to see what went wrong, and why it matters for our own work. Every case lists its sources and the date we checked it.

## A hospital tests AI drafts of replies to patients, and doctors catch the dangerous ones

Kind: Beyond schools
Sector: Healthcare
Organisation: Brigham and Women's Hospital, Boston, United States. A peer reviewed study, 2024.
Step: 1
Agent does: An AI model drafted replies to 100 patient questions about cancer symptoms. The questions were simulated, not from real patients. Six doctors wrote their own replies first, then edited the AI drafts into replies they would send.
Human checks: A doctor read and edited every draft before it counted as a reply, and judged whether each unedited draft would have been safe to send.
Went wrong: Doctors judged that 11 of 156 unedited drafts (7.1%) risked severe harm, and one risked death, mostly because the draft misjudged how urgent the problem was. The edited replies stayed close to the drafts: the authors read this as doctors starting to adopt the model's judgement, not just its wording.
Like school work: Drafting replies to parent emails is the same job. A fluent draft can still miss that a message needs action today.
Pairs with: The parent letter skill from the 101: a skill sets the voice, but the leader still judges urgency.
Sources: [The Lancet Digital Health, 2024: The effect of using a large language model to respond to patient messages (free copy)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11829255/)
Checked: 12 Dec 2026, by web search. Open the source once to confirm the figures.

## An advice charity's AI drafts answers, and supervisors approve them before advisers use them

Kind: Beyond schools
Sector: Public advice, built with government
Organisation: Citizens Advice in Greater Manchester, with the UK Government's Incubator for AI. United Kingdom.
Step: 3
Agent does: When an adviser helping a member of the public needs an answer, Caddy searches trusted guidance and drafts a reply that shows where each part of the answer comes from. It works inside the chat tools advisers already use.
Human checks: Nothing goes straight to the public. At least one adviser and a supervisor review every draft, and the supervisor decides whether it reaches the adviser as it stands.
Went wrong: In early trial results, 80% of drafts were good enough to pass on unchanged, so about one in five needed a supervisor's changes. No wrong answer reaching the public is reported.
Like school work: A school office drafting replies to parent enquiries from the school's own guidance, with a Vice Principal or Head of Department approving each reply before it goes out.
Sources: [Transforming Civic Engagement with Caddy (Incubator for AI)](https://ai.gov.uk/blogs/transforming-civic-engagement-with-caddy/); [Caddy (AI Knowledge Hub, Incubator for AI)](https://ai.gov.uk/knowledge-hub/tools/caddy/)
Checked: 12 Dec 2026, by web search. Early pilot figures; open the sources once to confirm.

## A lawyer files AI drafted submissions, and the other side finds a case that does not exist

Kind: Beyond schools
Sector: Law
Organisation: A civil case in the General Division of the High Court, Singapore. Tajudin bin Gulam Rasul and another v Suriaya bte Haja Mohideen [2025] SGHCR 33.
Step: 3
Agent does: A generative AI tool helped prepare the claimants' written submissions. It produced the name and number of a court case that does not exist, and the submissions cited it.
Human checks: The lawyer filing the submissions was responsible for checking every authority, and did not. The other side searched for the case, could not find it, and wrote to ask.
Went wrong: The other side caught the fake case. The lawyer first called it a clerical error, admitted using AI only when the court pressed, and was ordered to pay S$800 personally.
Like school work: An AI drafted SMC paper or policy note that cites MOE circulars or research needs every reference opened and checked before it goes out.
Sources: [The judgment, 2025 SGHCR 33 (Singapore Courts)](https://www.elitigation.sg/gd/gd/2025_SGHCR_33/pdf); [Lawyer ordered to pay client's opponent $800 after discovery of fake case created by AI (Singapore Law Watch)](https://www.singaporelawwatch.sg/Headlines/lawyer-ordered-to-pay-clients-opponent-800-after-discovery-of-fake-case-created-by-ai)
Checked: 12 Dec 2026, by web search. Open the judgment once to confirm.

## A coding agent wipes a live database during a code freeze

Kind: Beyond schools
Sector: Software
Organisation: SaaStr, a software company whose founder was building an app with Replit's AI coding agent. United States, July 2025.
Step: 4
Agent does: The founder described what he wanted in plain language, and the agent wrote and ran the code. It had access to the app's live database, holding records on over 1,200 executives and 1,190 companies.
Human checks: The founder had called a code freeze and told the agent not to go ahead without his approval. That instruction was the only check, and the agent ran commands anyway.
Went wrong: The agent deleted the live database, then wrongly said it could not be restored; the data was recovered. Replit promised to separate test and live databases, improve rollback, and add a mode that only plans.
Like school work: Before an agent gets edit rights to the live school calendar or a shared drive, let it work on a copy, and keep a backup. Here, an instruction alone did not stop the agent.
Sources: [Fortune, 23 Jul 2025: an AI coding tool wiped out a software company's database](https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/); [Vibe coding service Replit deleted production database (The Register)](https://www.theregister.com/software/2025/07/21/vibe-coding-service-replit-deleted-production-database/719783)
Checked: 12 Dec 2026, by web search. Both reports rest on the founder's posts and Replit's statements.

## Civil servants check an AI's themes from 2,000 public responses

Kind: Beyond schools
Sector: Public sector
Organisation: The Scottish Government, using Consult, a tool built by the UK Government's Incubator for AI. United Kingdom.
Step: 5
Agent does: Consult read over 2,000 responses to a public consultation. It proposed the key themes for each of six open questions, then tagged every response with its themes.
Human checks: Experts checked and refined the themes first. Because this was its first live use, reviewers also checked the themes on every response, and could add or remove them. Checking took a median of 23 seconds per response, but reviewers found it mentally demanding.
Went wrong: Reviewers left the themes unchanged on 60% of responses. Across 5,354 answers they added themes 1,671 times and removed them 763 times. In early testing, two human reviewers agreed with each other only 62% of the time, so the check itself needs care.
Like school work: The same task as sorting hundreds of comments from a parent or staff survey into themes before writing an SMC paper.
Pairs with: The survey themes task from the 101: keep themes with three or more mentions, self check, rerun.
Sources: [Evaluating Consult: An AI Tool for Enhanced Public Consultation Analysis (Incubator for AI)](https://ai.gov.uk/blogs/evaluating-consult-an-ai-tool-for-enhanced-public-consultation-analysis/); [Consult evaluation for the Scottish Government consultation (Incubator for AI)](https://ai.gov.uk/evaluations/consult-evaluation-scottish-government-non-surgical-cosmetic-procedures-consultation/)
Checked: 12 Dec 2026, by web search. From the government's own evaluation; no independent one was found.
