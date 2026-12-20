---
status: In Progress
lane: fast
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-92-see-my-inventory-by-genre-and-subgenre]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# Feature F119: Gênero, família e subgênero no inventário, pelo mapa do MJRP
**Approved**: MJRP, 2026-12-20 01:02 e 01:25/01:35 (a planilha «TAB Genres Subgenres Maps 1.xlsx» para Rock, Eletrônica e Hip Hop; o Brasil em MPB, Samba, Pop, Bossa Nova, Baião, Soul e Rock com Pop Rock, Samba Rock, Metal, Mangue-Rock e Alternativo/Indie; «já monte também o menu Genre, para montar séries por gêneros»; «Tudo bem Gênero e Subgênero pra mim (…) no rock precisamos limitar nos grandes gêneros do rock», com o mapa de 27 subgêneros em 6 famílias); via rápida a pedido dele (2026-12-19 23:40, «vamos tudo com fast lane»)

## Summary
**A feature:** Cada álbum do inventário passa a ter um gênero, uma família e um subgênero, tirados dos nomes que o Discogs e o Apple Music deram (a correção da pessoa por cima), pelo mapa de gêneros (`shared/content/genreMap.js`), feito da planilha do MJRP. Rock (6 famílias, 27 subgêneros), Eletrônica (7, 36) e Hip Hop (6, 22) se dividem em famílias e subgêneros; o Brasil, nas famílias que ele deu; os outros gêneros têm um nível. Na vista «By genre», cada gênero dividido mostra as famílias, e cada família os álbuns sob o nome do subgênero; gênero, família e subgênero criam uma série. «Por gênero» deixa de ser «em breve» no menu do computador e leva ao inventário por gênero.

**Por quê:** Com a F111 em produção, o MJRP viu seções demais (o Apple Music manda nomes finos como «Hard Rock» e «Prog-Rock/Art Rock», e cada um virava uma seção) e o Jorge Ben em Latin Jazz.

**Como saber que funcionou:** Ele liga «By genre» e vê poucas seções; abre Rock e acha as 6 famílias dele; o Jorge Ben está em MPB.

## Problem Statement
A F111 agrupava pelos gêneros como as fontes os dão. O Discogs dá cerca de 15 gêneros, mas, quando é o Apple Music quem responde, vem um nome fino por álbum, e cada nome virava uma seção; um álbum de dois gêneros aparecia em duas. O Discogs põe a música brasileira sob Latin e diz que é MPB só nos estilos, que a F111 guardava e não usava para agrupar.

## Requirements
- [REQ-01] O mapa da planilha: Rock em 6 famílias e 27 subgêneros, Eletrônica em 7 e 36, Hip Hop em 6 e 22, pelos nomes das fontes; um nome que só dá a família (Trance, House, Techno) dá a família; álbum sem subgênero lido vai pelo artista da planilha, senão «Outros». · fixes S-92
  verified_by:: `test/models/genreFamilies.test.js`
- [REQ-02] O Brasil: o artista de uma família do Brasil ou um nome só brasileiro (MPB, Samba Rock, Bossa Nova, Baião, Mangue Beat…) dá Brasil, acima de Latin e Jazz, nas famílias MPB, Samba, Pop, Bossa Nova, Baião, Soul e Rock (Pop Rock, Samba Rock, Metal, Mangue-Rock, Alternativo/Indie); o rap brasileiro fica em Hip Hop › Rap Brasileiro, como na planilha. · fixes S-92
  verified_by:: `test/models/genreFamilies.test.js`
- [REQ-03] Um gênero só por álbum, para o filtro, a contagem e as seções; os nomes escritos pela pessoa primeiro, depois os estilos, depois os gêneros lidos. · fixes S-92
  verified_by:: `test/models/genreFamilies.test.js`
  verified_by:: `test/models/inventoryGenre.test.js`
- [REQ-04] Os gêneros divididos mostram as famílias na ordem do mapa, cada uma com contagem, valor, «Create a series» e o recolher; dentro, os álbuns sob o nome do subgênero, cada subgênero com o seu «Create a series». · fixes S-92
  verified_by:: `test/models/genreFamilies.test.js`
  verified_by:: `reports/evidence/F119/genre-families-run.txt`
- [REQ-05] «Por gênero» no menu do computador é um link para `/genres` (o inventário por gênero); o mapa publicado pelo Painel vai por cima do mapa do código (`useGenreMap`; a seção do Painel é a F120). · fixes S-92
  verified_by:: `test/shell/Menu.test.tsx`
  verified_by:: `test/models/genreFamilies.test.js`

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
- Filtro por família ou subgênero; a seção «Gêneros» do Painel (F120, outra thread); nova leitura das fontes (os estilos já estão guardados em cada item pela F111); a opção «Genres» de «Blend your Music by» (F112).

## Decisões do agente (revisáveis)
- O mapa é dado puro em `shared/content/genreMap.js`, gerado da planilha (o gerador fica em `/mnt/project-files/acervo-genero/make-genre-map.py`, pasta do projeto no Claude); o servidor e o banco não mudam, e nada precisa ser lido de novo.
- Os nomes das fontes de cada subgênero (minúsculas, sem acento) são do agente: a planilha traz o subgênero, as bandas e a era.
- Artista que a planilha põe em mais de um subgênero vai para o primeiro em que aparece sem época; o que só aparece com época, para o primeiro (Queen e U2: Hard Rock e Arena Rock / AOR; Pink Floyd: Progressive Rock). Só vale quando a fonte não deu subgênero.
- Os artistas de cada família do Brasil são uma primeira lista do agente (Caetano, Cartola, João Gilberto, Luiz Gonzaga, Tim Maia, Titãs, Jorge Ben, Sepultura, Chico Science…), para o MJRP corrigir no Painel.
- Fora dos gêneros divididos, o subgênero é o primeiro nome que não é o nome principal de um gênero (Hard Bop em Jazz, Salsa em Latin); os nomes dos gêneros e das famílias vêm do mapa, em inglês e português.
- O álbum de dois gêneros deixa de aparecer nas duas seções (F111): fica no gênero do nome mais específico.
- Os textos de gênero entram em «Textos» do Painel (estavam fora desde a F111, num dicionário separado).
