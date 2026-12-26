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

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado (em 2026-12-26).
- `docs/specs/arch.md`: sem mudança.
- `docs/specs/data-model.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- Corpus de ouro e provas de paridade: só mudam se algum caso usa bloco > 1; a suíte diz.
