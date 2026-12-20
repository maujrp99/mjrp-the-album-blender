---
status: In Progress
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-98-playlist-name-says-the-block]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F129: O nome da playlist diz o bloco: «By Rank (group by N)»
**Approved**: via rápida. MJRP (2026-12-20 11:05, Brasília), com print de «Álbum Completo By Rank»: «qdo gerarmos playlist [...] com o agrupamento, acho importante diferencia entre pararentesi Álbum Completo By Rank (group by N). ou (top N) o que acha?». O agente recomendou «(group by N)»; o MJRP escolheu «(group by N)» no cartão (11:09).

## Summary
**A feature:** Quando «By Ranking» vai com «Faixas por bloco» maior que 1 (F117/F118), o nome da playlist gerada ganha o bloco entre parênteses: «Álbum Completo By Rank (group by 3)», «Top 10 By Rank (group by 5)». Com bloco 1 o nome fica como antes.

**Por quê:** Um By Rank em blocos e um By Rank simples saíam com o mesmo nome; na lista de playlists não dava para saber qual era qual.

**Como saber que funcionou:** Ele gera «Álbum Completo» com By Ranking e blocos de 3, e a playlist se chama «Álbum Completo By Rank (group by 3)».

## Problem Statement
O sufixo do nome dizia só o agrupamento, não o tempero dos blocos.

## Observable States
- `behavior#^blend-rank-seasonings` — o nome da playlist com o bloco.

## Success Criteria
- Bloco 3: «… By Rank (group by 3)», também em «Vol. N».
- Bloco 1, «By Album» e «Shuffle»: o nome de antes.

## Out of Scope
- Dizer «Espalhar artistas» no nome.

## Requirements
- [REQ-01] Com «By Ranking» e bloco efetivo N > 1 (o que vale depois do teto: o Top e 10), o nome leva « (group by N)» depois de «By Rank», em toda receita · fixes S-98 · verified_by:: `test/algorithms/rankGrouping.test.js`

## Open Questions
- Nenhuma. «(group by N)» escolhido pelo MJRP (11:09); «(top N)» se confundiria com o Top da receita.
