# Tasks — Feature F127 · Plan: [[plan]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Pre-Implementation
- [x] TASK-00 o protótipo no comparador, com o download e as 22 colunas · implements:: REQ-01, REQ-02

## Implementation
- [x] TASK-01 a tabela e o CSV: `models/inventoryExport.js` · implements:: REQ-02, REQ-04
- [x] TASK-02 o .xlsx: `utils/xlsxFile.js` · implements:: REQ-03
- [x] TASK-03 os botões e a ação: `CollectionActions.tsx`, `phone/Sheets.tsx`, `inventoryActions.ts`, as frases em pt e en · implements:: REQ-01, REQ-05

## Verification
- [x] TASK-04 testes, `tsc` e `eslint` sem erro; o .xlsx lido pelo openpyxl e convertido pelo LibreOffice · implements:: REQ-02, REQ-03, REQ-04
- [x] TASK-05 Chromium no site construído, 1280 e 390: os dois botões baixam os arquivos, com um filtro ligado (`reports/evidence/F127/download-run.txt`, 10 de 10) · implements:: REQ-01, REQ-02
- [x] TASK-06 o juiz da via rápida: o MJRP baixa e abre o arquivo · implements:: REQ-01, REQ-02, REQ-03, REQ-04 · fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main

## Documentation
- [x] TASK-07 spec, plan e tasks; S-96; `docs/specs/behavior.md` (`^inventory-download`) · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05
