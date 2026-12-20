# Tasks — Feature F131 · Plan: [[plan]]
**Approved**: pendente — via rápida, o MJRP julga a tela.

## Pre-Implementation
- [x] TASK-00 o comparador (Hoje, Consolidar, Elevar, Transformar); o MJRP escolheu «Elevar» (10:51) · implements:: REQ-01, REQ-02, REQ-03

## Implementation
- [x] TASK-01 o painel: `SidePanel.tsx`, `Inventory.tsx`, `Header.tsx` · implements:: REQ-01, REQ-02
- [x] TASK-02 o ladrilho e a grade de 6: `ItemCard.tsx` (ponto), CSS · implements:: REQ-03

## Verification
- [x] TASK-03 a suíte inteira, `tsc` e `eslint` sem erro · implements:: REQ-01, REQ-02, REQ-03
- [x] TASK-04 Chromium no site construído a 1280 × 800 (`reports/evidence/F131/side-run.txt`) · implements:: REQ-01, REQ-03
- [ ] TASK-05 o juiz da via rápida: o MJRP abre o Acervo no computador · implements:: REQ-01, REQ-02, REQ-03 · waiting:: human — Human track · action:: o MJRP olha no computador e dá o OK; o merge pede o Touch ID dele

## Documentation
- [x] TASK-06 spec, plan e tasks; S-99; `docs/specs/behavior.md` (`^desktop-inventory-side-panel`) · implements:: REQ-01, REQ-02, REQ-03
