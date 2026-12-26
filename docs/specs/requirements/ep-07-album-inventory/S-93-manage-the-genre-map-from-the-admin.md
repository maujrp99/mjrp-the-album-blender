---
id: S-93
aliases: [S-93]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-07]]"
planned_for: "[[ROADMAP#^REL-40]]"
points_to: ["[[behavior#^inventory-genre-map-admin]]"]
delivered_by: ["e4f0a3c6", "be73375b"]
---
# S-93 · Como dono do The Album Blender, quero gerir no Painel o mapa de gêneros do Acervo (gêneros, famílias, subgêneros, nomes das fontes e artistas) e publicá-lo, para que o Acervo agrupe os álbuns como eu decidir, sem esperar uma versão nova do código.

## pt-BR

Origem: o MJRP, em 2026-12-20 01:25, junto da planilha nova de Rock, Eletrônica e Hip Hop e das famílias do Brasil: «Podemos ter no admin uma tela de gestão de gêneros, acho importante».

Regras: R1 o Painel edita o mesmo mapa que o código traz (`shared/content/genreMap.js`): os gêneros com famílias e subgêneros, o Brasil e os outros gêneros · R2 cada gênero, família e subgênero tem os nomes que as fontes usam (um por linha) e os artistas de referência · R3 «Publicar» confere o mapa inteiro antes de mandar; o que não passa não sai, e o Painel diz onde · R4 publicado, o Acervo passa a agrupar por ele; nada publicado, leitura que falha ou mapa fora da forma: vale o do código · R5 as quatro famílias do Brasil que o app usa pelo nome (MPB, Rock, Soul, Pop) não podem ser removidas · R6 outra publicação feita no meio não é sobrescrita
AC:
- Given o Painel aberto em «Gêneros», When o dono escolhe Rock, Then vê as 6 famílias, cada uma com os subgêneros, os nomes das fontes e os artistas  (R1, R2)
- Given um artista acrescentado a um subgênero, When «Publicar», Then `published/genres` é gravado e o Painel diz que está no ar  (R3)
- Given uma família nova sem nome, When «Publicar», Then nada é mandado e o Painel diz onde falta  (R3)
- Given um mapa publicado, When a pessoa abre o Acervo, Then os álbuns são agrupados por ele; sem mapa publicado, pelo do código  (R4)
- Given o Brasil, When o dono olha a família Rock, Then «Remover» está desligado  (R5)
- Given outra publicação feita noutro aparelho, When «Publicar», Then o Painel traz o mapa que está no ar e avisa  (R6)
Fora desta story: o conteúdo do mapa (a planilha nova entra pela F119); importar a planilha direto no Painel.

## en

**As the owner of The Album Blender, I want to manage the inventory's genre map in the admin (genres, families, subgenres, the catalogues' names and the artists) and publish it, so that the inventory groups the albums as I decide, without waiting for a new version of the code.**
