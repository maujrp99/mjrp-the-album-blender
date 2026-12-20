# Plan — Feature F129 · Spec: [[spec]]

Via rápida, mudança pequena: uma peça de `ui/` (a barra) usada duas vezes na janela «Editar série».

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
- **A janela de antes até a pessoa mexer.** A caixa só ganha `style` depois do primeiro arrasto; as telas guardadas da F83/F109 continuam valendo, tirando só as barras (`withoutF129`), e uma guarda prova que elas estão lá.
- **Guardado no navegador** (`localStorage`, `mjrp.resize.<área>`), como o lado Artista | Álbum da F115.

## Como se prova
- `test/ui/ResizeHandle.test.tsx` (3 casos), `test/screens/albums/AlbumWindows.sameAsBefore.test.tsx` (com a guarda da F129).
- No navegador, site construído, Chromium a 1280 e 390: `reports/evidence/F129/resize-boxes-proof.mjs`, resultado em `reports/evidence/F129/resize-boxes-run.txt`.
