# Plan — Feature F121 · Spec: [[spec]]
**Approved**: not a gate (via rápida; o MJRP julga)

Via rápida, mudança pequena: o padrão de arrastar da F109 (`public/js/screens/albums/SeriesEdit.tsx` `useDrag`) no painel «Sua série» do Criar.

## Architecture Approach
Só a tela Criar muda, na camada de tela e no controlador dela; o padrão de arrastar é o da F109.

## Technical Design
A linha do painel recebe `draggable` e a alça (`Dock.tsx`, `useDrag`). Ao soltar, a tela chama `moveTo` do controlador, que usa `moveAlbumTo` (`StagingArea.ts`) e marca o álbum como as setas já marcavam.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| Pôr um álbum num lugar (`moveAlbumTo`) | `public/js/screens/start/StagingArea.ts` | REQ-01 |
| O arrasto vindo da tela (`moveTo`), que marca «subiu»/«desceu» como as setas | `public/js/screens/start/StartController.ts` | REQ-01 |
| A alça, a linha que se arrasta e a linha laranja de onde vai cair (só no painel do computador) | `public/js/screens/start/Dock.tsx` (`useDrag`, `dragOf`, `Rows`, `Panel`) | REQ-01 |
| A aparência | `public/css/views/home.css` | REQ-01 |
| As frases `start.panel.orderDrag` e `start.panel.grip` | `public/js/i18n/pt/start.js`, `public/js/i18n/en/start.js` | REQ-01 |

## Decisões de construção
- **A folha do celular não muda.** `Rows` só recebe o arrasto do `Panel`; a folha segue com as setas (como a F109 no celular).
- **A frase antiga fica para a folha.** No celular a frase continua «Use ↑ ↓ para mudá-la.»; o painel usa `start.panel.orderDrag`.
- **As telas de antes.** `Start.sameAsBefore` tira só o que a F121 acrescentou (`withoutF121`: a alça, `draggable`, a classe da lista e a frase) e uma guarda prova que é só isso.

## Dependencies
Nenhuma nova. F79 (a doca) e F109 (o padrão de arrastar).

## Documents Consulted
- `docs/specs/info-arch.md`: atualizado (`^home-dock-reorder`).
- `docs/specs/behavior.md`: atualizado (arrastar em «Sua série», em 2026-12-26).
- `docs/specs/arch.md` e `docs/specs/data-model.md`: sem mudança.

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- O arrastar do navegador não serve ao toque: no celular ficam as setas.

## Test plan
| REQ | O que prova | Onde |
|---|---|---|
| REQ-01 | arrastar para baixo, para o topo e para o próprio lugar; as setas continuam | `test/screens/start/Start.drag.test.js`, `test/screens/start/StagingArea.test.js`, `reports/evidence/F121/drag-series-run.txt` |

## Como se prova
- `test/screens/start/Start.drag.test.js`, `test/screens/start/StagingArea.test.js` (`moveAlbumTo`), `test/screens/start/Start.sameAsBefore.test.tsx` com a guarda da F121, `test/screens/start/Start.dock.test.js` (a frase nova).
- No navegador, site construído, Chromium a 1280 e 390: `reports/evidence/F121/drag-series-proof.mjs`, resultado em `reports/evidence/F121/drag-series-run.txt` (8 de 8).
