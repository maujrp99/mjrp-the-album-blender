---
id: S-88
aliases: [S-88]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-01]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^home-search-kind]]", "[[behavior#^home-search-by-album]]", "[[behavior#^home-search-by-album-empty]]", "[[behavior#^series-edit-search-kind]]"]
delivered_by: ["05eed3cf"]
---
# S-88 · Como quem monta uma série, quero buscar um álbum pelo nome, para que eu ache o álbum que lembro sem precisar lembrar o artista.

## pt-BR

Origem: pergunta do MJRP de 2026-12-19 19:27: «como podemos permitir que no create vc possa colocar o nome de um album tb?»; escolheu o seletor «Artista | Álbum» e aprovou o protótipo às 19:50.

**Critérios de aceite** (escritos em 2026-12-26 do que está na main e o MJRP usa; ele pediu o fecho nesse dia):
- Dado o Criar com o lado «Álbum», Quando a pessoa busca um nome, Então vê até 25 álbuns com aquele nome, de qualquer artista, cada capa com título, artista e ano.
- Dado um texto no campo, Quando a pessoa troca de lado, Então a busca roda de novo com o mesmo texto, e o lado fica lembrado no navegador.
- Dado nada achado num lado, Quando o resultado aparece, Então a tela oferece buscar no outro.
- Dada a janela «Editar série», Quando a pessoa busca, Então o mesmo seletor está lá.

## en

**As someone building a series, I want to search an album by its name, so that I find the album I remember without remembering the artist.**
