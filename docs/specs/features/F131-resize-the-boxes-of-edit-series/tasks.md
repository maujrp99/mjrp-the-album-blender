# Tasks — Feature F131 · Plan: [[plan]]
**Approved**: not a gate (via rápida; o MJRP julga)

## Pre-Implementation
- [x] TASK-00 o pedido do MJRP de 2026-12-20 11:20, com o print da janela · implements:: REQ-01

## Implementation
- [x] TASK-01 a barra que aumenta e diminui as áreas do «Editar série» · implements:: REQ-01 · `ui/ResizeHandle.tsx`, `SeriesEdit.tsx`, `AlbumPickerPanel.tsx`, `public/css/modals.css`, as frases · testes: `test/ui/ResizeHandle.test.tsx`, `AlbumWindows.sameAsBefore.test.tsx` (guarda da F131)

## Verification
- [x] TASK-02 lint e tipos (0 erros) e a suíte inteira · implements:: REQ-01
- [x] TASK-03 prova no navegador real, site construído, Chromium 1280 e 390 · implements:: REQ-01 · `reports/evidence/F131/resize-boxes-run.txt` (13 de 13)

## Documentation
- [x] TASK-04 as barras em `docs/specs/info-arch.md` `^live-albums-edit-series` · implements:: REQ-01
