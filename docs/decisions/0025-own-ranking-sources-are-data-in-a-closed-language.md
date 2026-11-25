# ADR-0025: Own Ranking Sources Are Data in a Closed Language, Never Code; What a Reader Does With a Newer Version

**Status**: Proposed
**Date**: 2026-11-25
**Acceptance**: MJRP — it widens what the CMS may publish (product), brings a paid AI call into the Painel (money) and amends ADR-0024, whose acceptance is his (security)
**Deciders**: drafted by the Claude agent (session `claude/f99-ai-draft-route`), pending acceptance. The product choice is the MJRP's, in conversation on 2026-11-25 10:07 (`docs/log.md`): «Sim, sim, sim para a fonte com IA» (data in a closed language, not code; only the signals the app already has; the first slice with no screen). The rules on versions, order of publication and quota are the agent's answer to the critique of ADR-0024; he has not read this record
**Supersedes / Superseded by**: amends ADR-0024 (still Proposed): the vocabulary of what the CMS publishes grows by one document; «never code that the CMS switches on» stays. Supersedes none
**Critique**: of the proposal, `reports/audits/2026-11-25-mjrpalbumblender-v0-architecture-critique-f99.md` (can go: 0 P0, 8 P1, answered in slice 1); of ADR-0024, `reports/audits/2026-11-25-mjrpalbumblender-v0-architecture-critique-adr-0024.md` (findings 2, 3 and 5 are answered here, finding 1 in code). This record itself has not been judged yet
**Related work**: feature F99 (story S-81), F92, F82; the proposal `design/proposals/f92-own-algorithms/architecture-proposal.md` (branch `wip/f92-own-algorithms-proposal`, § 11)

## Decision
A ranking source the owner creates is **data in a closed language** (`lang: 1`, `shared/content/rankingSource.js`), read by one interpreter and judged by one validator that the Painel, the site and the server all use; the AI only **suggests** a definition, on the server, as structured output the validator then judges, and nothing a definition says is ever run. A definition out of the language is refused **whole and visibly**, never replaced by another order. It works when the golden and determinism tests pass and the owner creates a source in the Painel and generates a playlist with it.

## Options
- **A. Data in a closed language, one interpreter, one validator (chosen)** — nothing of the AI runs in anyone's browser; the same definition on the same tracks gives the same order; the CSP stays closed.
- **B. Code in a sandbox** — refused: AI-written code in every visitor's browser, an open CSP or an embedded interpreter, fragile determinism.
- **C. A change in the repository (a pull request)** — kept as the way out for what the language cannot say; it is today's path.

## Consequences
- **A reader and a newer version (ADR-0024 critique, finding 2).** Two rules, by kind of document. A *map of keys* (texts, switches, recipes, crate) is read key by key in the fields the reader knows: an unknown or bad key is refused alone and counted, the others go on, and a change an old reader would read *wrong* never reuses a key (it takes a new key). A *language* (a ranking source) is refused whole when its `lang` is later than the reader's, with the reason `unknown_version` («reload»), never read in part. `lang` rises on every change to what a definition may say or to the order it gives; `lang: 1` freezes at the first saved source. Tests: `test/shared/content/rankingSource.test.js`, `test/server/adminRankingSourceDraft.test.js`.
- **The order of publication of a new `published/*` document (finding 3).** (1) the site and the server ship the code that reads it and treats «not there» as the code's own behaviour; (2) the MJRP publishes the rules with the document in the closed list; (3) only then the Painel saves it. Out of order, each side says so: the Painel's save is refused by the rules and shown as refused; the site shows the code; nothing is half on.
- **The quota, counted again (finding 5).** An opening reads up to four documents today (the texts of the language, `published/site`, the recipes, the crate on the entry page), not ADR-0024's 2.5: the free 50,000 reads a day run out near 12,500 openings, and near 10,000 if the sources became a fifth read on every opening. So the sources document is read only when a recipe on screen uses an own source or the Painel opens. No alert exists: the trigger is the MJRP's Firebase usage page at 25,000 reads a day, and creating an alert there is his.
- **No silent failure (finding 1, in code).** The site's switches now say why (`timeout`, `failed`, `bad_document` apart from `not_found`) and name the keys refused. On the draft route, «the AI could not be asked» is a named failure (`draft-not-configured`, `credit-exhausted`, `service-unavailable`, `draft-unusable`), never a refusal and never a definition.
- **Money and the door.** The draft is one call to Claude's API per message, with the key only the MJRP puts in the server's secret store (the one of the translation), the administrator's door, a limit per hour of its own and size limits; the model sees no album and no person; the route saves nothing. The default model (`claude-opus-5-5`, `RANKING_DRAFT_MODEL` changes it) costs more per call than the translation's small one: his to confirm.

## Files
- `shared/content/rankingSource.js`, `public/js/ranking/DeclarativeRankingStrategy.js`, `trackSignals.js` — the language, the validator, the interpreter (slice 1, on `main`)
- `server/lib/claude/claudeMessages.js`, `server/lib/rankingSourceDraft/claudeSourceDrafter.js`, `server/lib/services/rankingSourceDraftService.js`, `server/routes/admin.js`, `server/lib/auth/guards.js` — the draft route `POST /api/admin/ranking-sources/draft` (slice 3)
- `public/js/services/content/publishedContentReader.js` — the switches' state of failure
- `docs/decisions/0024-cms-published-content-in-firestore.md` — the pointer to this record
- `docs/specs/features/F99-own-ranking-source-made-by-chatting-with-ai/` — spec, plan, tasks; `firestore.rules` and the sources document come with slice 2, in the order above
