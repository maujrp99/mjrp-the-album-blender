# Tasks — Feature F132 · Plan: [[plan]]
**Approved**: via rápida — o MJRP julga a tela.

## Pre-Implementation
- [x] TASK-00 o pedido do MJRP de 2026-12-20 11:24 · implements:: REQ-01, REQ-02, REQ-03

## Implementation
- [x] TASK-01 o ícone `Blender` em `utils/iconShapes.js` · implements:: REQ-01
- [x] TASK-02 o botão na cabeça (`SeriesGroups.tsx`), a linha da folha (`PhoneSheets.tsx`), a ação (`Albums.tsx`), as frases em pt e en · implements:: REQ-02
- [x] TASK-03 a Mistura desce até a receita (`blendVisit.ts` `toRecipe`, `Blend.tsx` `useToRecipe`) · implements:: REQ-03

## Verification
- [x] TASK-04 testes de álbuns, Mistura e ícones (458 passando), `tsc` e `eslint` · implements:: REQ-01, REQ-02, REQ-03
- [x] TASK-05 Chromium no site construído, 1280 e 390 (`reports/evidence/F132/blend-series-run.txt`, 10 de 10) · implements:: REQ-02, REQ-03
- [x] TASK-06 o juiz da via rápida: o MJRP toca o liquidificador · implements:: REQ-01, REQ-02, REQ-03 · fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main

## Documentation
- [x] TASK-07 spec, plan e tasks; S-99; `docs/specs/behavior.md` (`^series-blend`, `^blend-series-from-address`) · implements:: REQ-01, REQ-02, REQ-03
