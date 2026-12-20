# Tasks — Feature F130 · Plan: [[plan]]
**Approved**: via rápida — o MJRP julga a tela.

## Implementation
- [x] TASK-01 o ícone `Blender` em `utils/iconShapes.js` · implements:: REQ-01
- [x] TASK-02 o botão na cabeça (`SeriesGroups.tsx`), a linha da folha (`PhoneSheets.tsx`), a ação (`Albums.tsx`), as frases em pt e en · implements:: REQ-02
- [x] TASK-03 a Mistura desce até a receita (`blendVisit.ts` `toRecipe`, `Blend.tsx` `useToRecipe`) · implements:: REQ-03

## Verification
- [x] TASK-04 testes de álbuns, Mistura e ícones (458 passando), `tsc` e `eslint` · implements:: REQ-01, REQ-02, REQ-03
- [x] TASK-05 Chromium no site construído, 1280 e 390 (`reports/evidence/F130/blend-series-run.txt`, 10 de 10) · implements:: REQ-02, REQ-03
- [ ] TASK-06 o juiz da via rápida: o MJRP toca o liquidificador · implements:: REQ-01, REQ-02, REQ-03 · waiting:: human — Human track · action:: o MJRP olha a tela e dá o OK; o merge pede o Touch ID dele

## Documentation
- [x] TASK-07 spec, plan e tasks; S-99; `docs/specs/behavior.md` (`^series-blend`, `^blend-series-from-address`) · implements:: REQ-01, REQ-02, REQ-03
