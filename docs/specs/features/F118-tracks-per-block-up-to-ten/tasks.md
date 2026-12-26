# Tasks — Feature F118 · Plan: [[plan]]
**Approved**: via rápida, o MJRP julga a tela.

## Pre-Implementation
- [x] TASK-00 conferir onde a lista nasce (`blockSizesOf`) e onde o bloco vale (`blockSizeFor`, motor e frase) · implements:: REQ-01, REQ-02

## Implementation
- [x] TASK-01 o teto `MOST_PER_BLOCK` em `rankRounds.js`; `blockSizeFor` e `blockSizesOf` usam · implements:: REQ-01, REQ-02

## Verification
- [x] TASK-02 testes de `rankRounds`, `recipeIngredients` e `RankSeasonings`; suíte inteira, `tsc`, `eslint` · implements:: REQ-01, REQ-02
- [x] TASK-03 o juiz da via rápida: o MJRP olha a tela · implements:: REQ-01 · fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main

## Documentation
- [x] TASK-04 spec, plan e tasks; S-91; `docs/specs/behavior.md` (`^blend-rank-seasonings`) · implements:: REQ-01, REQ-02
