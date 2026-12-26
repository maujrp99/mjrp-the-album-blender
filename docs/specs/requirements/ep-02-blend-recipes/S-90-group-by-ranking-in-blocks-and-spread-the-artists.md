---
id: S-90
aliases: [S-90]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-02]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^blend-rank-seasonings]]"]
delivered_by: ["f5743ebb"]
---
# S-90 · Como quem mistura álbuns, quero agrupar pelo ranking em blocos de N faixas de cada álbum e espalhar os artistas, para que a playlist traga um «top N dentro do top» sem repetir o mesmo artista em sequência.

## pt-BR

Origem: pedidos do MJRP de 2026-12-19. 20:09: «nos agrupamentos, análise cada um e verifique redundâncias e se todos fazem sentido». 20:19: «o interleave deveria ser uma feature do by ranking, digo um tempero do tempero». 20:28: «remove o by artist, mas pra mim falta outra config dentro do by ranking tb [...] trazer de todas as 1, 2 3 do artista 1, depois 1,2,3 do artista 2... depois 4,5,6...depois 7, 8, 9 e 10 [...] poder configurar de quanto será o numero de faixas por artista dentro top». 20:39, sobre os dois exemplos (top 10 em blocos de 3 e de 5): «sim, bate, é isso mesmo. pode implementar». 20:40: «vamos tudo com fast lane».

**Critérios de aceite** (escritos em 2026-12-26 do que está na main e o MJRP usa; ele pediu o fecho nesse dia):
- Dado «By Ranking» com blocos de 3, Quando a playlist é gerada, Então cada álbum entra com as nº 1 a 3, na ordem da série, depois com as 4 a 6, e assim até o fim.
- Dado «Espalhar artistas» ligado, Então, dentro de cada rodada, o mesmo artista não vem duas vezes seguidas enquanto outro ainda tem bloco.
- Dado o passo dos agrupamentos, Então ele oferece «By Album», «By Ranking» e, fora das receitas de blocos, «Shuffle».
- Dada uma playlist gravada com «Balanced Interleave», Quando é aberta, Então aparece como «By Ranking» com «Espalhar artistas» ligado.

## en

**As someone who blends albums, I want to group by ranking in blocks of N tracks of each album and spread the artists, so that the playlist brings a «top N inside the top» without the same artist twice in a row.**
