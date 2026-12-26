# Tasks — Feature F133 · Plan: [[plan]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Pre-Implementation
- [x] TASK-00 o comparador (Hoje, Consolidar, Elevar, Transformar); o MJRP escolheu «Elevar» (10:51) · implements:: REQ-01, REQ-02, REQ-03

## Implementation
- [x] TASK-01 o painel: `SidePanel.tsx`, `Inventory.tsx`, `Header.tsx` · implements:: REQ-01, REQ-02
- [x] TASK-07 o balão: `ui/Tip.tsx`; notas do painel (`Totals.tsx`, `features/discogs/pieces.tsx`, `GenreGroups.tsx`) · implements:: REQ-04
- [x] TASK-08 os cartões de subgênero no computador: `Inventory.tsx`, `SidePanel.tsx`, `phone/PhoneTop.tsx` · implements:: REQ-05
- [x] TASK-09 a faixa da janela do álbum: `ValueSection.tsx`, `BuyLinks.tsx`, `GenreSection.tsx`, `inventoryWindows.tsx`, CSS; a prova F83 compara o que está dentro da faixa · implements:: REQ-06
- [x] TASK-02 o ladrilho e a grade de 6: `ItemCard.tsx` (ponto), CSS · implements:: REQ-03

## Verification
- [x] TASK-03 a suíte inteira, `tsc` e `eslint` sem erro · implements:: REQ-01, REQ-02, REQ-03
- [x] TASK-04 Chromium no site construído a 1280 × 800 (`reports/evidence/F133/side-run.txt`) · implements:: REQ-01, REQ-03
- [x] TASK-05 o juiz da via rápida: o MJRP abre o Acervo no computador · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06 · fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main

- [x] TASK-10 Chromium a 1280 × 800: ícones, balão, subgêneros, faixa da janela (`reports/evidence/F133/strip-run.txt`, 8/8) · implements:: REQ-04, REQ-05, REQ-06

## Documentation
- [x] TASK-06 spec, plan e tasks; S-100; `docs/specs/behavior.md` (`^desktop-inventory-side-panel`) · implements:: REQ-01, REQ-02, REQ-03
