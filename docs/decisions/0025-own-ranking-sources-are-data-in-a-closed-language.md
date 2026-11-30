# ADR-0025: Own Ranking Sources Are Data in a Closed Language, Never Code; What a Reader Does With a Newer Version

**Status**: Proposed
**Date**: 2026-11-25
**Acceptance**: MJRP — it widens what the CMS may publish (product), brings a paid AI call into the Painel (money) and amends ADR-0024, whose acceptance is his (security)
**Deciders**: drafted by the Claude agent, pending acceptance. The product choices are the MJRP's (`docs/log.md`, 2026-11-25): 10:07, «Sim, sim, sim para a fonte com IA» (data, not code; only the signals the app has; the first slice with no screen); 10:42, `ownRank` is the ranking of who generates. The rules on versions, publication and quota are the agent's answer to the critiques
**Emendada por**: ADR-0024 (Accepted, 2026-11-30 20:18)
**Supersedes / Superseded by**: amends ADR-0024 (still Proposed): what the CMS publishes grows by one document; «never code that the CMS switches on» stays. Supersedes none
**Critique**: in `reports/audits/`, `2026-11-25-mjrpalbumblender-v0-architecture-critique-f99.md` (the proposal: 0 P0, 8 P1, answered in slice 1), `…-critique-adr-0024.md` (findings 2, 3, 5 here, 1 in code) and `…-critique-adr-0025.md` (this record: can go, 0 P0, 4 P1, answered here and in code)
**Related work**: F99 (S-81), F92, F82; the proposal `design/proposals/f92-own-algorithms/architecture-proposal.md` (branch `wip/f92-own-algorithms-proposal`, § 11)

## Decision
A ranking source the owner creates is **data in a closed language** (`lang: 1`, `shared/content/rankingSource.js`), read by one interpreter and judged by one validator that the Painel, the site and the server all use; the AI only **suggests** a definition, on the server, as structured output the validator then judges, and nothing a definition says is ever run. A definition out of the language is refused **whole and visibly**, never replaced by another order. It works when the golden and determinism tests pass and the owner creates a source in the Painel and generates a playlist with it.

## Options
- **A. Data in a closed language, one interpreter, one validator (chosen)** — nothing of the AI runs in anyone's browser; the same definition on the same signals gives the same order; the CSP stays closed.
- **B. Code in a sandbox** — refused: AI-written code in every visitor's browser, an open CSP, fragile determinism.
- **C. A change in the repository (a pull request)** — kept as the way out for what the language cannot say; it is today's path.

## Consequences
- **A reader and a newer version.** By document. Texts and switches: key by key, a bad key refused alone and named. Recipes: recipe by recipe, one refused alone and named in `rejected`, the frame checked whole, and who saves checks whole (`shared/content/recipes.js`). Crate: album by album, a side out of its count refusing the crate. A recipe points to an own source by `source: 'own:<id>'`; a reader from before this rule refuses that document whole until it reloads, so the reader ships first (next item). A *language* (a ranking source) is refused whole when its `lang` is later than the reader's (`unknown_version`, «reload»), never read in part; earlier versions stay readable.
- **What `lang` freezes.** `lang` rises on every change to what a definition may say, to the order it gives, or to what a signal **means** (`RANKING_SIGNALS`: unit, sense, when a track has none, the base list). The meaning is the language's, not a ranking class's: a table written by hand holds it (`test/ranking/trackSignals.byHand.test.js`). `lang: 1` is frozen: the Painel saves sources.
- **`ownRank` is of who generates the playlist**, not of who made the source (MJRP, 10:42): one source gives each person their own order; the owner's preview may differ.
- **The order of publication of a new `published/*` document (finding 3).** (1) the site and the server ship the code that reads it and treats «not there» as the code's own behaviour; (2) the MJRP publishes the rules that list it; (3) only then the Painel saves it. Out of order, each side says so: the save is refused by the rules and shown as refused; the site shows the code.
- **The quota (finding 5).** An opening reads up to four documents (not ADR-0024's 2.5): the free 50,000 reads a day end near 12,500 openings, 10,000 with a fifth. So `published/sources` is read only when a recipe on screen uses an own source or the Painel opens. No alert exists: the trigger is the MJRP's Firebase usage page at 25,000 reads a day.
- **No silent failure (finding 1, in code).** The site's switches say why (`timeout`, `failed`, `bad_document`, `not_found`) and name the keys refused. On the draft route, «the AI could not be asked» is a named failure (`draft-not-configured`, `credit-exhausted`, `service-unavailable`, `draft-unusable`), never a refusal nor a definition. A recipe whose own source is missing or refused is unavailable, with a notice: never another order.
- **Money and the door.** One call to Claude's API per message, with the key only the MJRP puts in the server's secret store, the administrator's door, 40 an hour and 50 a day (America/Sao_Paulo; MJRP, 2026-11-25) and size limits; the model sees no album and no person; the route saves nothing. About US$ 0.09 a draft on `claude-opus-5-5` (US$ 4 / US$ 20 per million tokens; `RANKING_DRAFT_MODEL` changes it): at most about US$ 4.50 a day.

## Files
- `shared/content/rankingSource.js`, `rankingSources.js`, `recipes.js`, `recipeDefinition.js`; `public/js/ranking/DeclarativeRankingStrategy.js`, `trackSignals.js` — the language, the validator, the documents, the interpreter
- `server/lib/claude/claudeMessages.js`, `rankingSourceDraft/claudeSourceDrafter.js`, `services/rankingSourceDraftService.js`, `auth/guards.js`, `server/routes/admin.js` — the draft route `POST /api/admin/ranking-sources/draft`
- `public/js/services/content/publishedContentReader.js` (the switches' state of failure), `firestore.rules` (`published/sources`), `docs/specs/features/F99-own-ranking-source-made-by-chatting-with-ai/`, ADR-0024 (the pointer here)
