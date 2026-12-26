---
id: S-92
aliases: [S-92]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-07]]"
planned_for: "[[ROADMAP#^REL-40]]"
points_to: ["[[behavior#^inventory-by-genre]]"]
delivered_by: ["51a573a1", "c9b87a76", "1c1eacff", "0f3932d1", "403e98ef", "4d22db72"]
---
# S-92 · Como quem coleciona álbuns, quero ver o inventário por gênero e subgênero, com o rock nas grandes famílias, para que as seções sejam poucas e digam algo de cada disco.

## pt-BR

Origem: o MJRP, em 2026-12-20, logo depois da F111 (S-85) ir para produção. 00:50: «as classificações de gênero vão ficar muito granular, talvez tenhamos que agrupar melhor, principalmente quando se trata de rock». 00:51: «tem album do jorge ben sendo classificado como latin jazz, WTF?!?! Jorge Ben é MPB (Samba Rock, Bossa nova...)». 01:02: «Tudo bem Gênero e Subgênero pra mim (…) no rock precisamos limitar nos grandes gêneros do rock», com o mapa dele de 27 subgêneros em 6 famílias, e as bandas de cada um. 01:25 e 01:35: a planilha «TAB Genres Subgenres Maps» (a versão atualizada) para Rock, Eletrônica e Hip Hop; «Para Brasil vamos de gêneros: MPB, Samba, Pop, Bossa Nova, Baião, Soul e Rock com subgêneros: Pop Rock, Samba Rock e Metal, Mangue-Rock, Alternativo/indie»; «já monte também o menu Genre, para montar séries por gêneros». 04:07 e 04:09 (F124): «Acho melhor pegar a classificação da Wikipedia»; «A minha planilha maps tem exemplos dos artistas nos gêneros, seus álbuns ficaram em gêneros estranhos, muitos erros com trance, Fiona Apple When the Pawn como soft rock».

Regras: R1 cada álbum tem um gênero só e um subgênero, tirados dos nomes que as fontes deram (os escritos pela pessoa primeiro, depois os estilos, depois os gêneros) · R2 um nome brasileiro (MPB, Bossa Nova, Samba, Samba Rock, Tropicália, Baião, Forró, Choro…) ou um artista brasileiro do mapa dá Brasil, acima de Latin e Jazz; o rap brasileiro fica no Hip Hop · R3 Rock, Eletrônica e Hip Hop se dividem nas famílias e subgêneros da planilha do MJRP; o Brasil, nas famílias que ele deu; o álbum sem subgênero lido vai pelo artista da planilha, senão para «Outros» · R5 gênero, família e subgênero criam uma série; «Por gênero» no menu leva ao inventário por gênero · R4 a correção da pessoa continua acima de tudo · R6 o artista que a planilha dá como exemplo cai num dos lugares em que o MJRP o pôs; para os outros, o primeiro nome manda · R7 a Wikipedia é a primeira fonte; o Discogs e o Apple Music, a reserva
AC:
- Given um álbum do Jorge Ben com Latin Jazz e Samba Rock lidos, When o inventário é agrupado, Then ele fica em Brasil › Rock › Samba Rock  (R2)
- Given álbuns de rock com estilos lidos (Blues Rock, Prog Rock, Punk…), When a pessoa vê «By genre», Then a seção Rock mostra as famílias na ordem do MJRP, cada uma com contagem, valor e «Create a series», e, dentro dela, os álbuns sob o nome do subgênero  (R1, R3)
- Given um álbum de rock só com «Rock» lido, de um artista do mapa (Led Zeppelin), When agrupado, Then fica no subgênero do mapa (Hard Rock); de outro artista, em «Outros»  (R3)
- Given o menu do computador, When a pessoa está em Albums, Then «Por gênero» é um link para o inventário por gênero, e cada subgênero tem «Criar uma série»  (R5)
- Given o filtro «Genre», When a pessoa escolhe um gênero, Then passam os álbuns cujo gênero único é aquele; cada álbum conta num gênero só  (R1)
- Given um álbum com gênero escrito pela pessoa, When agrupado, Then vale o que ela escreveu  (R4)
- Given um álbum do Ferry Corsten com «Trance, house, electro» lidos, When agrupado, Then fica no Trance, onde a planilha o pôs  (R6)
- Given *When the Pawn...* da Fiona Apple, When os gêneros são lidos, Then vêm da Wikipedia (Alternative pop) e ele sai de Soft Rock  (R7)
Fora desta story: filtro por família ou subgênero; editar o mapa no Painel (S-93, F120).

## en

**As an album collector, I want to see my inventory by genre and subgenre, with rock in its big families, so that the sections are few and say something about each record.**
