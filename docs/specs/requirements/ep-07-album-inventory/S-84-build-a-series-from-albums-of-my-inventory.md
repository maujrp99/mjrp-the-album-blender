---
id: S-84
aliases: [S-84]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-07]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^inventory-build-series]]"]
delivered_by: ["4bb8cfda"]
---
# S-84 · Como quem coleciona álbuns, quero escolher álbuns do meu inventário e montar uma série com eles, mesmo de um álbum só, para que eu misture playlists com o que já tenho sem procurar cada álbum de novo.

## pt-BR

Hoje uma série só nasce na tela Criar, buscando álbum por álbum ou colando uma lista. O inventário já tem os álbuns, mas não leva nenhum deles a uma série.
Origem: o MJRP, em 2026-12-19: «Vamos fazer uma nova feature proveniente da tela de inventory. Quero ter a possibilidade de escolher os álbuns de inventory para montar uma série, inclusive uma série de um álbum só.»

**Critérios de aceite** (escritos em 2026-12-26 do que o MJRP aprovou na prévia de 2026-12-19 18:31, `behavior#^inventory-build-series`):
- Dado o Inventário com «Montar série» ligado, Quando a pessoa toca num álbum, Então ele fica escolhido com o lugar dele na série, e a janela do álbum não abre.
- Dados álbuns escolhidos, mesmo um só, Quando a pessoa toca «Montar série», Então o Criar abre com eles na doca, na ordem da escolha, com um nome sugerido.
- Dada a escolha ligada, Quando a pessoa toca «Cancelar», Então todos são soltos.

## en

**As an album collector, I want to pick albums of my inventory and build a series with them, even a series of one album, so that I blend playlists from what I already have without searching for each album again.**

Origin: the MJRP's words of 2026-12-19 (above).
