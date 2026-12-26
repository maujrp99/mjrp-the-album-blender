# Plan — Feature F131 · Spec: [[spec]]
**Approved**: not a gate (via rápida; o MJRP julga)

Via rápida, mudança pequena: uma peça de `ui/` (a barra) usada duas vezes na janela «Editar série».

## Architecture Approach
Uma peça nova de `ui/`, sem estado fora da tela; nenhuma camada de dados muda.

## Technical Design
`useResizableHeight` lê a altura guardada e devolve o estilo da caixa; `ResizeHandle` trata ponteiro, teclado e duplo clique e grava a altura ao soltar.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| A barra e a altura guardada (`ResizeHandle`, `useResizableHeight`) | `public/js/ui/ResizeHandle.tsx` | REQ-01 |
| A barra da lista (só no computador) | `public/js/screens/albums/SeriesEdit.tsx` | REQ-01 |
| A barra da grade, ligada por `resizeKey` | `public/js/ui/albumPicker/AlbumPickerPanel.tsx` | REQ-01 |
| A aparência | `public/css/modals.css` | REQ-01 |
| As frases `albums.edit.resizeAlbums` e `ui.picker.resize` | `public/js/i18n/{pt,en}/albums.js`, `public/js/i18n/{pt,en}/ui.js` | REQ-01 |

## Decisões de construção
- **Uma barra, não o canto nativo.** `resize: vertical` não existe no toque do iPhone; a barra com eventos de ponteiro serve no mouse e no dedo, e tem papel de separador para o teclado.
- **A janela de antes até a pessoa mexer.** A caixa só ganha `style` depois do primeiro arrasto; as telas guardadas da F83/F109 continuam valendo, tirando só as barras (`withoutF131`), e uma guarda prova que elas estão lá.
- **Guardado no navegador** (`localStorage`, `mjrp.resize.<área>`), como o lado Artista | Álbum da F115.

## Dependencies
Nenhuma nova. F57 (o seletor de álbuns) e F109 (a janela «Editar série»).

## Documents Consulted
- `docs/specs/info-arch.md`: atualizado (`^live-albums-edit-series`).
- `docs/specs/behavior.md` e `docs/specs/data-model.md`: atualizado (as barras e a chave local, em 2026-12-26).
- `docs/specs/arch.md`: sem mudança.

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- Uma altura guardada num monitor grande abre alta num pequeno: o duplo clique volta ao tamanho de antes.

## Test plan
| REQ | O que prova | Onde |
|---|---|---|
| REQ-01 | arrastar, teclado, duplo clique, o tamanho guardado; a janela de antes até a pessoa mexer | `test/ui/ResizeHandle.test.tsx`, `test/screens/albums/AlbumWindows.sameAsBefore.test.tsx`, `reports/evidence/F131/resize-boxes-run.txt` |

## Como se prova
- `test/ui/ResizeHandle.test.tsx` (3 casos), `test/screens/albums/AlbumWindows.sameAsBefore.test.tsx` (com a guarda da F131).
- No navegador, site construído, Chromium a 1280 e 390: `reports/evidence/F131/resize-boxes-proof.mjs`, resultado em `reports/evidence/F131/resize-boxes-run.txt`.
