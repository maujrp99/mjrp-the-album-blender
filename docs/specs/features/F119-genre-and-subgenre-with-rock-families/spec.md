---
status: In Progress
lane: fast
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-92-see-my-inventory-by-genre-and-subgenre]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# Feature F119: Gênero e subgênero no inventário, com o rock nas famílias do MJRP
**Approved**: MJRP, 2026-12-20 01:02 («Tudo bem Gênero e Subgênero pra mim (…) no rock precisamos limitar nos grandes gêneros do rock», com o mapa de 27 subgêneros em 6 famílias); via rápida a pedido dele (2026-12-19 23:40, «vamos tudo com fast lane»)

## Summary
**A feature:** Cada álbum do inventário passa a ter um gênero só e um subgênero, tirados dos nomes que o Discogs e o Apple Music deram (a correção da pessoa por cima). Na vista «By genre», a seção Rock se divide nas 6 famílias do MJRP, e cada família mostra os álbuns sob o nome do subgênero. Um nome brasileiro dá MPB, acima de Latin e Jazz.

**Por quê:** Com a F111 em produção, o MJRP viu seções demais (o Apple Music manda nomes finos como «Hard Rock» e «Prog-Rock/Art Rock», e cada um virava uma seção) e o Jorge Ben em Latin Jazz.

**Como saber que funcionou:** Ele liga «By genre» e vê poucas seções; abre Rock e acha as 6 famílias dele; o Jorge Ben está em MPB.

## Problem Statement
A F111 agrupava pelos gêneros como as fontes os dão. O Discogs dá cerca de 15 gêneros, mas, quando é o Apple Music quem responde, vem um nome fino por álbum, e cada nome virava uma seção; um álbum de dois gêneros aparecia em duas. O Discogs põe a música brasileira sob Latin e diz que é MPB só nos estilos, que a F111 guardava e não usava para agrupar.

## Requirements
- [REQ-01] Os 27 subgêneros do rock nas 6 famílias do MJRP, pelos nomes das fontes; rock sem subgênero lido vai pelo artista do mapa dele, senão «Outros do rock». · fixes S-92
  verified_by:: `test/models/genreFamilies.test.js`
- [REQ-02] Um nome brasileiro dá MPB, acima de Latin e Jazz. · fixes S-92
  verified_by:: `test/models/genreFamilies.test.js`
- [REQ-03] Um gênero só por álbum, para o filtro, a contagem e as seções; os nomes escritos pela pessoa primeiro, depois os estilos, depois os gêneros lidos. · fixes S-92
  verified_by:: `test/models/genreFamilies.test.js`
  verified_by:: `test/models/inventoryGenre.test.js`
- [REQ-04] A seção Rock mostra as famílias na ordem do MJRP, cada uma com contagem, valor, «Create a series» e o recolher; dentro, os álbuns sob o nome do subgênero. · fixes S-92
  verified_by:: `test/models/genreFamilies.test.js`
  verified_by:: `reports/evidence/F119/genre-families-run.txt`

## Observable States
- «By genre»: uma seção por gênero (Rock, MPB, Jazz, Soul / Funk…), a maior primeiro, «No genre yet» por último.
- A seção Rock: as famílias na ordem do MJRP, só as que têm álbuns, «Outros do rock» por último; cada família recolhe e cria uma série com o nome dela.
- Dentro da família: o nome do subgênero com a contagem, e os álbuns dele; os sem subgênero em «Sem subgênero».

## Success Criteria
- O inventário do MJRP em «By genre» cabe em poucas seções, e o rock nas 6 famílias dele.
- O Jorge Ben aparece em MPB.

## Open Questions
- Filtro por família do rock: fica para quando ele pedir.

## Out of Scope
- Filtro por família ou subgênero; editar o mapa pela tela; nova leitura das fontes (os estilos já estão guardados em cada item pela F111).

## Decisões do agente (revisáveis)
- A tabela é uma regra pura no app (`public/js/models/genreFamilies.js`): o servidor e o banco não mudam, e nada precisa ser lido de novo.
- Artista que o MJRP pôs em mais de um subgênero vai para o primeiro em que ele o pôs sem época (Queen: Hard Rock; Pink Floyd: Progressive Rock; The Beatles: Pop Rock; David Bowie: Art Rock); o U2, que só aparece com época, fica no primeiro (Arena Rock / AOR). Só vale quando a fonte não deu subgênero.
- Heavy Metal fica dentro do Rock, na família Peso, como no mapa dele.
- Fora do rock, o subgênero é o primeiro nome que não é o próprio gênero (Hard Bop em Jazz), sem mais agrupamento; os gêneros grandes ficam em inglês, como na F111 (Soul / Funk, Electronic, Hip Hop, Folk / Country, Soundtrack), e o brasileiro como MPB.
- O álbum de dois gêneros deixa de aparecer nas duas seções (F111): fica no gênero do nome mais específico.
