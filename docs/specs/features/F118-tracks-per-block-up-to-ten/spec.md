---
status: In Progress
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-91-tracks-per-block-up-to-ten]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F118: «Faixas por bloco» vai de 1 a 10
**Approved**: via rápida. MJRP (2026-12-19 22:07, Brasília), com print dos botões de 1 a 99: «nao faz muito sentido ir até 99 aqui, até 10 está bom». Ele julga olhando a tela.

## Summary
**A feature:** O tempero «Faixas por bloco» de «By Ranking» (F117) oferece no máximo 10 botões: de 1 até o Top, sem passar de 10.

**Por quê:** Com Top 99 a tela mostrava 99 botões. Bloco acima de 10 não serve para o «top N dentro do top».

**Como saber que funcionou:** Com Top 99 aparecem os botões 1 a 10; com Top 5, de 1 a 5.

## Problem Statement
A F117 ofereceu de 1 até o Top. Num Top grande a lista de botões enche a tela sem ganho.

## Observable States
- `behavior#^blend-rank-seasonings` — o número de botões de «Faixas por bloco».

## Success Criteria
- Top 99: botões 1 a 10. Top 5: botões 1 a 5. Top 1: nenhum (como antes).
- Uma escolha gravada acima de 10 (possível entre a F117 e esta) gera com blocos de 10, e a frase das rodadas diz o mesmo.

## Out of Scope
- Mudar o algoritmo dos blocos (F117).

## Requirements
- [REQ-01] Os botões de «Faixas por bloco» vão de 1 até o menor entre o Top e 10 · fixes S-91 · verified_by:: `test/models/recipeIngredients.test.js`, `test/ui/recipe/RankSeasonings.test.tsx`
- [REQ-02] Um tamanho de bloco pedido acima de 10 vale 10, no motor e na frase das rodadas · fixes S-91 · verified_by:: `test/models/rankRounds.test.js`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: um valor gravado acima de 10 vira 10 (e não 1), o mais perto do que a pessoa pediu.
