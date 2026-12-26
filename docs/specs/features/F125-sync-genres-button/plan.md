# Plan — Feature F125 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 01:52 (via rápida)

## Architecture Approach
Só o Acervo muda: um botão na tela e a regra do que ler no controlador dos gêneros.

## Technical Design
`GenreRun` chama `readAll` (`InventoryGenres.js`), que lê os discos que esperam; sem nenhum, a lista é a de todos os discos sem gênero escrito (`hasGenresWritten`).

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| O botão com o ícone | `public/js/screens/inventory/GenreGroups.tsx` (`GenreRun`) | REQ-01 |
| O texto, em inglês e português (saem «Read genres» e «Read them now») | `public/js/i18n/{en,pt}/inventoryGenres.js` | REQ-01 |
| Ler os que esperam, senão reler todos os não escritos | `public/js/controllers/InventoryGenres.js` (`readAll`), `public/js/models/inventoryGenre.js` (`hasGenresWritten`) | REQ-02 |

## Test plan
- REQ-01: no navegador, o botão com o ícone e sem «Ler agora», a 1280 e 390. `reports/evidence/F125/genre-sync-run.txt`
- REQ-02: com nada esperando, relê os não escritos. `test/controllers/InventoryGenres.test.js`

## Dependencies
F111 e F124 (a leitura de um disco).

## Documents Consulted
- `docs/specs/behavior.md`: atualizado (`^inventory-by-genre`).
- `docs/specs/data-model.md`: sem mudança.
- `docs/specs/info-arch.md`: atualizado (em 2026-12-26).
- `docs/specs/arch.md`: sem mudança.

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- Reler o acervo inteiro leva minutos: um disco por vez, com «Parar».
