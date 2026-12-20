# Plan — Feature F118 · Spec: [[spec]]

**Approved**: via rápida, o MJRP julga a tela.

## Architecture Approach
Um teto só, `MOST_PER_BLOCK = 10`, em `public/js/models/rankRounds.js`, usado por `blockSizeFor` (motor e frase) e por `blockSizesOf` em `models/recipeIngredients.js` (os botões).

## Technical Design
- `blockSizeFor(asked, take)`: `min(asked, top, 10)`; fora de um inteiro ≥ 1 continua 1.
- `blockSizesOf(take)`: `1..min(take, 10)`; nada para Top ≤ 1.

## Dependencies
Nenhuma.

## Documents Consulted
`docs/specs/behavior.md` (`^blend-rank-seasonings`); a spec da F117.

## Risks & Considerations
- As provas de paridade de tela só mudam se algum cenário usa Top acima de 10 no passo 4; a suíte diz.
