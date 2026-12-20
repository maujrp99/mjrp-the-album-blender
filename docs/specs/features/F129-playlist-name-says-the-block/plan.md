# Plan — Feature F129 · Spec: [[spec]]

**Approved**: via rápida, o MJRP julga.

## Architecture Approach
`TopNAlgorithm.generate` guarda o bloco efetivo (`blockSizeFor(blockSize, take)`) junto do agrupamento; `getGroupingSuffix` devolve «By Rank (group by N)» quando N > 1. Todos os títulos (Top N, SPFY/BEA, Deep Cuts, Least Played, receitas do Painel) já passam por `getGroupingSuffix`.

## Technical Design
Ver acima. Nenhuma tradução: os sufixos de agrupamento do nome já são em inglês nas duas línguas («By Rank», «By Album»).

## Dependencies
Nenhuma.

## Documents Consulted
`docs/specs/behavior.md` (`^blend-rank-seasonings`); specs da F117 e F118.

## Risks & Considerations
- Corpus de ouro e provas de paridade: só mudam se algum caso usa bloco > 1; a suíte diz.
