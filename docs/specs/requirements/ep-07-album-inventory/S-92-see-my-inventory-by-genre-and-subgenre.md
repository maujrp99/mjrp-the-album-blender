---
id: S-92
aliases: [S-92]
type: requirement
format: story
status: In progress
epic: "[[prd#^EP-07]]"
planned_for: "[[ROADMAP#^REL-40]]"
points_to: ["[[behavior#^inventory-by-genre]]"]
---
# S-92 · Como quem coleciona álbuns, quero ver o inventário por gênero e subgênero, com o rock nas grandes famílias, para que as seções sejam poucas e digam algo de cada disco.

## pt-BR

Origem: o MJRP, em 2026-12-20, logo depois da F111 (S-85) ir para produção. 00:50: «as classificações de gênero vão ficar muito granular, talvez tenhamos que agrupar melhor, principalmente quando se trata de rock». 00:51: «tem album do jorge ben sendo classificado como latin jazz, WTF?!?! Jorge Ben é MPB (Samba Rock, Bossa nova...)». 01:02: «Tudo bem Gênero e Subgênero pra mim (…) no rock precisamos limitar nos grandes gêneros do rock», com o mapa dele de 27 subgêneros em 6 famílias, e as bandas de cada um.

Regras: R1 cada álbum tem um gênero só e um subgênero, tirados dos nomes que as fontes deram (os escritos pela pessoa primeiro, depois os estilos, depois os gêneros) · R2 um nome brasileiro (MPB, Bossa Nova, Samba, Samba Rock, Tropicália, Baião, Forró, Choro…) dá MPB, acima de Latin e Jazz · R3 o rock se divide nas 6 famílias do MJRP (Raízes, Blues e Grooves Americanos · Peso, Riffs e Estádios · Experimentação, Conceito e Técnica · Melodia, Rádio e Polimento de Estúdio · Urgência, Ruptura e Sintetizadores · Cena Alternativa, Indie e Atmosferas) e nos 27 subgêneros do mapa dele; o rock sem subgênero lido vai pelo artista que ele pôs no mapa, senão para «Outros do rock» · R4 a correção da pessoa continua acima de tudo
AC:
- Given um álbum do Jorge Ben com Latin Jazz e Samba Rock lidos, When o inventário é agrupado, Then ele fica em MPB  (R2)
- Given álbuns de rock com estilos lidos (Blues Rock, Prog Rock, Punk…), When a pessoa vê «By genre», Then a seção Rock mostra as famílias na ordem do MJRP, cada uma com contagem, valor e «Create a series», e, dentro dela, os álbuns sob o nome do subgênero  (R1, R3)
- Given um álbum de rock só com «Rock» lido, de um artista do mapa (Led Zeppelin), When agrupado, Then fica no subgênero do mapa (Hard Rock); de outro artista, em «Outros do rock»  (R3)
- Given o filtro «Genre», When a pessoa escolhe um gênero, Then passam os álbuns cujo gênero único é aquele; cada álbum conta num gênero só  (R1)
- Given um álbum com gênero escrito pela pessoa, When agrupado, Then vale o que ela escreveu  (R4)
Fora desta story: filtro por família ou subgênero; trocar o mapa pela tela.

## en

**As an album collector, I want to see my inventory by genre and subgenre, with rock in its big families, so that the sections are few and say something about each record.**
