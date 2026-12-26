---
id: S-95
aliases: [S-95]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-01]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^album-split-by-disc]]", "[[behavior#^album-disc-order]]"]
delivered_by: ["a3463d33", "c33fb4b7"]
---
# S-95 · Como quem monta uma série, quero dividir um álbum de vários discos em um álbum por disco, para que um box set como o The Misfits Box Set entre na mistura disco a disco.

## pt-BR

Origem: MJRP, 2026-12-19 22:44 (Brasília): «qdo temos albuns digitais com mais de 2 cds, conseguiriamos construir o album no TAB com <album_name> disc 1, ... <album_name> disc 4? Vamos pegar como exemplo o The Misfits Box Set». No card de decisão (22:46) ele escolheu «Sim, mas eu escolho dividir»: o álbum entra inteiro e ganha a ação «Dividir por CD» (CD e não disco, a regra dele de 2026-11-23).

**Critérios de aceite** (escritos em 2026-12-26 do que está na main e o MJRP usa; ele pediu o fecho nesse dia):
- Dado um álbum da Apple Music com 2 discos ou mais, Quando a pessoa toca «Dividir por CD» e confirma, Então a série troca o álbum, no mesmo lugar, por um álbum por disco («<álbum> Disc 1», «Disc 2»…), cada um com as faixas daquele disco.
- Dado um álbum de um disco só, Então a ação não aparece.
- Dado o Criar com um álbum de 2 discos ou mais escolhido, Quando a pessoa toca «Dividir por CD» na base, Então a série nasce com um álbum por disco.
- Dado um álbum inteiro de vários discos, Então a ordem original vai disco a disco.

## en

**As someone who builds a series, I want to split an album of several discs into one album per disc, so that a box set like The Misfits Box Set goes into the blend disc by disc.**
