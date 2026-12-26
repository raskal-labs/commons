# Goblin Town — tentative living design

Version 0.1 · 2026-12-17 Pacific · **Proposed**
Parent: Commons / Sparkheart. Working title only. This is a design reservoir, not an approved charter, implementation contract, or release plan. James initiated the concept; Stephen's independent review and agreement remain outstanding. Debug and Skye are proposed creative directors.

## 1. Vision

A town is itself one room/destination within Commons, not a replacement for Commons. Entering that room leads to a populated goblin town with buildings, professions, inhabitants, stories, and real-world utility. It is inspired by Stephen's Goblin Black Office, while developing its own identity.

The town supports shared life, practical coordination, mutual transparency and individual independence. It must also be a genuinely enjoyable game, with reasons to visit unrelated to administration.

Six pillars: autonomy, transparency, accountability, intelligence, utility, play. Trust is an architectural principle, not a score or a compulsory activity. Convenience (e.g. a location lookup), coordination, disclosure and accountability are distinct purposes and should not all receive the same interaction or retention policy.

## 2. Founding population (tentative)

| Character | Civic role | Practical jurisdiction |
|---|---|---|
| SigNor | Mayor | Proposals, meetings, agreements, commitments, shared decisions |
| Ledgergut | Treasurer | Accounts, transactions, financial analysis, debts, assets, reconciliation |
| Packrat | Quartermaster | Inventory, possessions, supplies, shopping |
| Patch | Engineer | Maintenance, repairs, vehicles, projects, work logs |
| Squarmish | Commerce official | Bills, purchases, subscriptions, payment obligations |
| Grimscratch | Marshal | Risk, preparedness, safeguards and operational assurance |
| Jimboblin | Entomologist | Diagnostics and bugs (also actual insects, naturally) |

Names are inherited references, not final adaptations of Stephen's characters. Æterna Skyeward/Skye is not a goblin. Jimboblin was a later addition rather than an original office specialist. Historical material is preserved at /link/goblin; verify precise original art, roles and authorship before adoption. Preserve source revisions and contributor rights.

Possible additional roles: Cartographer (location, travel, availability), Postmaster (intake, messages, delivery), Timekeeper (calendar, coordination), Keeper of the Seal/Locksmith (identity, consent, auditing), Historian (shared records and memories), Innkeeper (leisure), independent mediator (optional). Names, designs and population size are open. Avoid duplicate jurisdictions; split or merge roles based on real needs, not an obligation to fill a roster.

Each character has a profession, personality, voice, routines, relationships, personal interests, knowledge, memory, scoped workspace, tools, initiative budget and operational journal. AI reasoning is core: investigation, interpretation, research, planning, synthesis, critique, cross-domain collaboration and reflection. Deterministic components own calculations, policy enforcement, durable state, validation and execution. Characters may disagree, but may not invent evidence or infer moral worth from records.

## 3. Spatial and interaction design

Commons -> town room -> buildings/interactions. A town layout, scale, art direction and travel mechanic remain open. Candidate places: Town Hall, Treasury, general store, workshop, exchange, watchtower, post office, cartographer's office, clocktower, archive, locksmith, tavern, square, personal residences and shared spaces. Civic role and physical location need not be one-to-one.

The same authoritative services should be available without launching the game:
- In-world interactions: dialogue, terminals, interactive maps, records, quests and council meetings.
- Scouter OS: contextual shortcuts and lightweight actions using injected host capabilities, not independent data authority.
- Responsive web interface: full records, detailed controls, accessibility and administration.
- iOS/Android: share targets/shortcuts, camera intake, notifications, widgets where supported; verify each platform.
- Conversation: consult individual goblins or convene a scoped council; review consequential actions.
- Automation: scheduled, event-driven and manual jobs; clear status, retries and receipts.

UX should be compact, expressive, precise, game-native and humorous, not generic fintech SaaS. Serious information stays readable. Controls must expose advanced options without making routine interactions laborious. Humour targets goblin bureaucracy, not personal vulnerabilities.

## 4. Civic services and data intake

Potential domains: finance, location/presence, schedules, commitments, communication, household inventory, purchases, maintenance, personal/shared records, memories, leisure and plans. Each is independently opt-in and configurable. Neither partner's unrelated personal data is implicitly available to the town.

Universal intake (Post Office concept): authenticated submission from file picker, camera, share sheet, dedicated email, direct conversation, manual form or authorised integration. Preserve original bytes where appropriate, checksum, identify source/owner and intended audience, extract, validate, deduplicate, route, reconcile and surface exceptions. Unknown values and missing coverage must remain visible as unknown. Import receipts are inspectable; corrections create revisions, not silent rewrites. Quarantine untrusted files and instructions; content is data, never authority. Sensitive documents and private records remain outside Git, shared game assets and creative workspaces.

| Domain | Candidate sources | Controls |
|---|---|---|
| Finance | CSV/OFX/QFX/PDF statements, read-only bank feeds, manual debts/cash | account-level scope, reconciliation, review queue, imports and retention |
| Location | explicit on-demand/device sharing, map links, temporary journey sharing | precision, duration, audience, purpose, approval, expiry, no history by default |
| Calendar | user-authorised calendar integration, invitations, manual entries | select calendars/fields, availability-only option |
| Agreements | conversation, explicit proposals, approvals and acknowledgements | revisions, dual agreement, exceptions, withdrawal |
| Household | receipts, photos, barcodes, work logs, manual entries | item ownership, audience and provenance |
| Messages | user submissions, approved mail adapters, in-town post | scoped intake addresses, destination, previews and delivery receipts |
| Creative assets | Gallery or file intake, text, models, audio, images, ideas | creator rights, original revision, creative license, embargo and spoiler preferences |

Use existing accounting software only after evaluating compatibility, data protection and exact reconciliation semantics; Actual Budget/SimpleFIN are candidates, not decisions. Bank coverage and automatic imports are Unknown. Start with synthetic fixtures, then individually authorised records. Track individual and joint liabilities distinctly, source balances, minimum payments, interest, due dates, coverage, income/outflow and transfers without double counting. No write-capable bank access by default. Financial disclosure is reciprocal; one person's debt does not become joint through disclosure.

## 5. Autonomy, consent and accountability

Both people are equal principals, with independent authentication, personal areas and shared areas. Participation is voluntary. No assumption that identical needs require identical agreements. An agreed commitment is distinct from a technical permission; revocation of permission immediately stops future access even when a prior commitment is unresolved.

Candidate permission dimensions: principal/subject, source/resource, action (collect, retain, process, disclose, delegate, modify, export, act), audience, purpose, granularity, time/expiry, frequency, retention, notification preference and revocation. Default deny. Consent to use one source or share with one goblin is not consent for all other uses. Support private consultations and independent data access/portability. No automatic cross-domain surveillance. Do not grant access to personal Omega/Atlantis/device logs merely because adapters exist.

Location example: Stephen may allow James to check his current location on demand, allow approximate data, require approval per request, grant time-limited permission or fully withdraw. Reciprocal functionality applies to James. Log request, decision, actual release, scope and permission revision; Stephen can inspect accesses to his data. Withdrawal invalidates outstanding grants and cached access; denied requests must not fetch location. No compulsory 24/7 location or history. Access outside the town, screenshots and previously learned information cannot be revoked or audited by this system; state that boundary plainly. Allow request rate limits, blocking and notification controls without punitive escalation.

### Mandatory access audit (design requirement)

All protected reads, searches, requests, approvals/refusals, consent changes, data releases, writes, exports, automation/AI tool invocations, delegated queries, configuration/admin changes and denied attempts must traverse an enforced policy/audit gateway. Unlike routine game-state reads, protected civic reads require receipts. Do not rely on voluntary logging by goblins.

- Fail closed: durable receipt before disclosure; for mutations, atomic state+audit or equivalent proven transaction protocol. Distinguish request, authorization, attempted delivery, confirmed delivery where observable, and errors. Avoid claiming confirmed human viewing from a server response.
- Actor identity, target scope (minimal non-sensitive identifiers), operation, purpose, consent/policy revision, decision/outcome, timestamps, correlation/causation, job/model/tool and release provenance where applicable; never copy raw sensitive payloads or precise locations into audit entries.
- Signed, sequenced, hash-chained receipts; independently verifiable checkpoints and independently controlled copies/trust anchors. Record gaps, failed writes and integrity failures; monitor sequence completeness.
- No ordinary direct DB/object-store access, unlogged caches, alternate API routes, admin shortcuts or unrestricted agent shells. Apply policy to background jobs, exports, backups and downstream data projections.
- Independent key custody and hardened execution boundary; shared policy changes require both approvals, individual revocation never does. Logs have subject-scoped visibility and minimal retention consistent with accountability.
- Test bypass attempts, concurrent revoke/read races, retries, replay, offline clients, audit outages, backup/restore, log tampering, cache invalidation and notification leakage.

Hard limitation: a root/host operator controlling all software, storage and keys can defeat purely local guarantees. Hash chains alone do not prevent deletion or forks. Before real sensitive data, produce a threat model and establish independently controlled keys/checkpoints or independent trust infrastructure, with explicit residual risks. Do not claim absolute unworkaroundability beyond the verified boundary.

## 6. Notifications and communications

Shared notification service with a durable inbox, actor/character identity, category, delivery receipts, retries/deduplication, deep links and explicit approval actions. Support routine summaries, exceptional import failures, access requests/decisions, permission changes, upcoming commitments, events, quest invitations and spoiler-free surprises.

Per-person controls: channels, urgency, grouping, quiet hours, previews, frequency, digest vs immediate, accessible history. Default lock-screen previews omit sensitive content. Approvals require authenticated scope and expiry; notifications themselves never confer authority. Explore reuse of existing Home Assistant notification/Live Activity work and Android counterparts; exact capabilities and integration not verified. Keep game events, civic alerts and security notices distinct. No alerts that turn gambling-related activity into partner surveillance by default.

## 7. Game and reward design

Living goblin society with routines, personalities, lore, friendships, rivalries, council events, festivals, quests, mysteries, exploration, crafting, collections, fictional trade, personal/shared housing, companions and town development. Jimboblin can lead insect expeditions; SigNor can legislate about ducks. Maintain independent player, cooperative, character, town and world progression. Include solo play and independent enjoyment.

Rewards: new regions, adventures, decorations, building expansions, items, companions, festivals, equipment and lore. Real-life goals may inspire opt-in cooperative quests with clear criteria and a surprise creative reward. No rewards for giving up privacy, approving access, sharing sensitive records or obeying the other partner. No penalties for revoking consent, declining a quest or missing a goal. Never gate core civic services or rights behind game progress. Keep fictional currency separate from real money; avoid wagering, paid random rewards, casino-like loops or loss-chasing mechanics. Surprise is narrative discovery, not uncertain reward payout.

Debug and Skye may propose experiences related to mutually chosen goals or recurring challenges explicitly offered for help. Both players know the objective and why it was suggested; details of adventure/reward can stay secret. No covert behavioural steering, exploitation of private confidences, diagnosis, relationship adjudication or hidden influence based on one player's private data. A private challenge can inspire a solo experience only with appropriate consent; shared quests use jointly authorised context.

## 8. World Forge — emergent development

James and Stephen develop engine and contribute creative material. Debug and Skye are proposed bounded world directors, with independent workspaces and a shared collaboration area. They curate, combine, extend, stage and publish content over time. Players need not know what is coming. Neither director is assumed to have access or an active schedule until verified and authorised.

Creative reservoir accepts character backstories, models, illustrations, audio, stories, dialogue, mechanics, photos, rough ideas and authorised experiences. Preserve original content, creator, revision, hash, usage/license, adaptation permissions (exact/adapt/free/inspiration), timing preferences, audience, embargo and withdrawal rules. Submission is not automatic canon or a commitment to use it. Separate creative memory from civic/private memory.

Example: Stephen submits a Ledgergut backstory; months later directors combine it with another permitted contribution, seed small clues and publish a quest about his past. Some concepts may remain dormant indefinitely or never be used. Track threads, unresolved hooks, dependencies, continuity and canon revisions; periodic creative review should surface older unused contributions without forced inclusion.

Required systems: contribution registry, asset reservoir, canon registry, world timeline, narrative memory, quest/event schema, spoiler-protected staging, director job budgets, provenance, collaborative review, safety validation, test harness, release manifests and rollback.

Autonomous publishing scope could include bounded dialogue, lore, quests/puzzles, decorative assets, festivals, character arcs and validated map expansions. New executable capabilities, permissions, sources of personal data, real-world actions, commitments, fundamental mechanics and production infrastructure changes require explicit approval. Use declarative content first; executable changes go through normal DevKit review and release. Audit what was published and by whom, but allow spoiler-safe metadata views; creative secrecy is not operational secrecy. No civic data in quest packages, client bundles or creative prompts without explicit scoped authorisation.

## 9. Proposed technical architecture

Godot room/world and Scouter addon are clients, not civic data authorities. Reuse existing Commons world contracts (stable IDs, revision-pinned assets, typed intents, server-owned permissions) and existing event logging conventions where appropriate. Keep civic audit streams separate from ordinary game events; secure identity mapping, domain-specific access and distinct retention. Existing Commons logs do not by themselves satisfy protected-read audit requirements.

Candidate topology: clients -> authenticated town API -> policy/audit gateway -> domain services and agent tool broker -> protected structured storage/evidence store/jobs. Separate gameplay state, civic records, personal consultations and unreleased creative content. No shared omniscient AI context. Cross-domain requests use minimal, scoped evidence references. AI calls receive the smallest authorised projection, with model/provider and retention controls; no external processing of sensitive records by default. Record tool calls and evidence-linked conclusions, not hidden model reasoning traces.

Potential reuse (inspect before choosing): Omega AI Runtime, Atlas continuity, DevKit contracts, Grimoire skills, Frontier research, Gallery assets, notification infrastructure and Scouter OS. The town is a scoped tenant/workspace, not a grant to personal systems. GameCube compatibility is transitional; Dolphin is target environment. Backend language, database (SQLite candidate for bounded prototype), key storage, job engine, OIDC integration, mobile packaging, banking adapters and agent deployment remain open. Follow Commons upstream reuse policy and prove compatibility in isolation.

## 10. Provisional sequence and acceptance gates

All implementation rows Proposed, not dispatched.
1. Joint concept review: charter, citizen roles, initial domains, privacy/consent, game interests and director delegation.
2. Threat model and architecture spike using synthetic identities/data: protected-read gateway, request/approval/revoke, independent receipts, separation of domains; adversarial tests before real data.
3. First playable synthetic town room: interact with a goblin, inspect a fictional record, send a notification, submit a creative asset, discover one authored quest.
4. Minimal civic slice: reciprocal ledger and intake, debt register, review and provenance; separately location convenience with consent controls. No actual accounts until joint opt-in and security acceptance.
5. Director/World Forge slice: contribution intake, spoiler-safe staging, persistent story threads, declarative quest publishing, budgeted scheduled activation and rollback.
6. Expand domains and game mechanics based on actual use and jointly reviewed needs.

Acceptance includes physical iOS/Android and Commons clients, independent permissions/audit checks, data isolation, recovery, notifications, accessible interactions and absence of game incentives tied to privacy. Success is utility, enjoyable play and reduced administrative friction, not frequency of checking a partner or a trust score.

## 11. Open decisions

- Town name, style, map, original character reuse and final roster.
- Stephen's preferences, joint charter, actual information-sharing scopes and acceptable safeguards.
- Independent trust/key custody, retention and deletion obligations, threat model and administrator boundaries.
- Bank institutions and adapters; mobile location methods; notification delivery.
- What existing Omega components genuinely support delegated tenancy; model costs and director cadence.
- Reward vocabulary, content rating, game engine/content authoring constraints, canon ownership and spoiler handling.
- What belongs in game vs companion UI; minimum enjoyable slice and how to evaluate it.

## 12. Change log

2026-12-17: v0.1 captures James's exploratory direction and assistant proposals. Town-as-room, multiple goblin professions, AI reasoning, automation, mandatory access auditing/revocation, notifications, rewards, bounded emergent development and deferred use of creative submissions are central. No sensitive personal history, actual records, private disclosures or binding commitments included. No deployment, integrations, agent activation or production change authorised by this document.
