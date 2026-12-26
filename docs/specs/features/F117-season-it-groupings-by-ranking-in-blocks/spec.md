---
status: Done
lane: fast
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-90-group-by-ranking-in-blocks-and-spread-the-artists]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F117: Os agrupamentos do Season It, com «By Ranking» em blocos e espalhando os artistas
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main. Via rápida (MJRP, 2026-12-19 20:40: «vamos tudo com fast lane»); o algoritmo foi conferido por ele em dois exemplos (20:39: «sim, bate, é isso mesmo»). Ele julga olhando a tela.

## Summary
**A feature:** No passo 4 («Season It!») da tela de Mistura e no painel de gerar de novo, o agrupamento fica com «By Album», «By Ranking» e «Shuffle». «By Artist then By Rank» e «Balanced Interleave» saem. «By Ranking» ganha dois temperos: «Espalhar artistas» (o antigo Interleave, agora liga/desliga) e «Faixas por bloco» (N de 1 ao Top). O texto de «By Album» passa a dizer o que faz.

**Por quê:** A análise (2026-12-19) mostrou que, numa série de um artista só, «By Ranking», «By Artist» e «Interleave» davam a mesma playlist; que o Interleave só diferia do «By Ranking» com um artista em 2 ou mais álbuns; e que «Keep Album Sequence» enganava (dentro do álbum a ordem é o ranking). O MJRP pediu o Interleave como «tempero do tempero», tirou o By Artist e pediu os blocos.

**Como saber que funcionou:** Ele escolhe «By Ranking», Top 10, blocos de 3, e a playlist vem 1-3 de cada álbum, depois 4-6, depois 7-10.

## Problem Statement
Quatro agrupamentos, dos quais dois eram quase sempre cópias de outro, e nenhum dava um «top N dentro do top» por álbum.

## Observable States
- `behavior#^blend-rank-seasonings` — os três agrupamentos, o quadro dos dois temperos sob «By Ranking», a frase das rodadas, e o que acontece com o que foi gravado com os agrupamentos que saíram.

## Success Criteria
- Top 10 em blocos de 3: 1-3, 4-6, 7-10 de cada álbum, um álbum depois do outro na ordem da série, em cada rodada.
- Top 10 em blocos de 5: 1-5 de cada álbum, depois 6-10.
- Nada gravado antes quebra: receitas do Painel, partidas e lotes de playlists com os agrupamentos antigos rodam e abrem.

## Out of Scope
- Os temperos no construtor de receitas do Painel (a definição de uma receita continua com «grouping» só; os temperos são da pessoa na tela).
- A ordem das pastas na exportação para a Apple (outra thread).

## Requirements
- [REQ-01] O menu de agrupamento oferece «By Album», «By Ranking» e (fora das receitas feitas de blocos) «Shuffle»; «By Album» diz «Series order, best tracks first» / «Na ordem da série, as melhores primeiro» · fixes S-90
  verified_by:: `test/ui/recipe/RankSeasonings.test.tsx`, `test/models/recipeIngredients.test.js`
- [REQ-02] «Faixas por bloco» N: o ranking anda em rodadas de N posições; em cada rodada cada álbum entra com o bloco inteiro, na ordem da série; a sobra fica na última rodada; um álbum com menos faixas entra com o que tem; N = 1 é o «By Ranking» de antes, N igual ao Top é «By Album» · fixes S-90
  verified_by:: `test/algorithms/rankGrouping.test.js`, `test/models/rankRounds.test.js`
- [REQ-03] «Espalhar artistas»: dentro de cada rodada os blocos se revezam por artista; com N = 1 é o antigo «Balanced Interleave» · fixes S-90
  verified_by:: `test/algorithms/rankGrouping.test.js`
- [REQ-04] Os temperos aparecem só sob «By Ranking», vão para a geração só com ele e só quando mudam algo, e voltam com as playlists no painel de gerar de novo · fixes S-90
  verified_by:: `test/ui/recipe/RankSeasonings.test.tsx`, `test/models/recipeIngredients.test.js`, `test/screens/playlists/RegeneratePanel.recipe.test.tsx`
- [REQ-05] O que foi gravado com os agrupamentos que saíram roda e abre como é agora: «Balanced Interleave» é «By Ranking» com «Espalhar artistas»; «By Artist then By Rank» é «By Ranking» · fixes S-90
  verified_by:: `test/shared/content/recipeDefinition.test.js`, `test/algorithms/rankGrouping.test.js`, `test/algorithms/recipes.promise.test.js`, `test/screens/playlists/RegeneratePanel.ingredientsAndSeasonings.test.tsx`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: o legado «By Artist then By Rank» vira «By Ranking» sem espalhar (numa série de um artista os dois davam o mesmo); os temperos não entram no construtor do Painel nesta feature.
