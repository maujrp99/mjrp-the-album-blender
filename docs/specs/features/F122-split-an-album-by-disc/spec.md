---
status: In Progress
lane: fast
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-95-split-an-album-of-several-discs-by-disc]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F122: Dividir um álbum de vários discos em um álbum por disco
**Approved**: via rápida. MJRP (2026-12-19 22:44, Brasília): «qdo temos albuns digitais com mais de 2 cds, conseguiriamos construir o album no TAB com <album_name> disc 1, ... <album_name> disc 4? Vamos pegar como exemplo o The Misfits Box Set»; no card (22:46) escolheu «Sim, mas eu escolho dividir». Ele julga olhando a tela.

## Summary
**A feature:** Na tela de álbuns, o cartão de um álbum inteiro de 2 ou mais discos ganha «Dividir por CD» («Split by disc»). Confirmando, a série troca o pedido do álbum por um pedido por disco, e cada disco vira um álbum «<álbum> Disc N» com as faixas daquele disco. De passagem, a ordem original de qualquer álbum de vários discos passa a ir disco a disco.

**Por quê:** Um box set de 4 discos e 105 faixas (The Misfits Box Set) num álbum só não serve para montar playlist por álbum. E a Apple Music já diz o disco de cada faixa: o app lia e jogava fora.

**Como saber que funcionou:** Ele põe o The Misfits Box Set numa série, toca a tesoura, confirma, e a série mostra The Misfits Disc 1 a Disc 4, cada um com as faixas do seu disco.

## Problem Statement
O número da faixa da Apple recomeça em cada disco, e o app ordenava só por ele: num álbum de vários discos a ordem original saía intercalada (1-1, 2-1, 3-1, 1-2…). E não havia como tratar cada disco como um álbum.

## Observable States
- `behavior#^album-split-by-disc` — a tesoura, a janela, a série com um álbum por disco, a edição da série.
- `behavior#^album-disc-order` — a ordem original disco a disco.
- `behavior#^start-split-by-disc` — a oferta na base do Criar, antes de a série existir.

## Success Criteria
- The Misfits Box Set dividido: 4 álbuns no lugar dele, Disc 1 a Disc 4, cada um com as faixas do disco na ordem.
- Um álbum de um disco não mostra a tesoura; o disco de um álbum dividido também não.
- Notas do BestEverAlbums e popularidade do Spotify de um disco são pedidas pelo título do álbum inteiro.

## Out of Scope
- Dividir sozinho ao carregar (a opção automática, que ele não escolheu).
- Juntar de novo com um toque (por ora: tirar os discos e adicionar o álbum).
- Álbuns que só a segunda fonte (servidor, IA) acha: não têm disco por faixa.

## Requirements
- [REQ-01] A ordem original de um álbum de vários discos vai disco a disco, e em cada disco pelo número da faixa; o álbum diz quantos discos tem (`metadata.discCount`, só quando são 2 ou mais) · fixes S-95 · verified_by:: `test/services/albums/catalogDiscs.test.js`, `test/models/albumDiscs.test.js`
- [REQ-02] Um pedido de um disco (`disc: N`) carrega o álbum daquele disco só, com o título «<álbum> Disc N», id próprio e `metadata.disc` = { number, of, title } · fixes S-95 · verified_by:: `test/services/albums/catalogDiscs.test.js`
- [REQ-03] «Dividir por CD» («Split by disc») aparece só no álbum inteiro de 2 ou mais discos vindo da Apple Music (cartões do computador e folha do celular), pergunta antes e troca, no mesmo lugar da série, o pedido do álbum por um pedido por disco · fixes S-95 · verified_by:: `test/screens/albums/splitByDisc.test.tsx`, `test/services/SeriesService.splitByDisc.test.js`, `test/models/albumDiscs.test.js`
- [REQ-04] O álbum de um disco é, para a regra de identidade e para as fontes de notas (BestEverAlbums, Spotify), o álbum inteiro; tirar um disco tira só o pedido daquele disco · fixes S-95 · verified_by:: `test/models/albumDiscs.test.js`, `test/services/albums/catalogDiscs.test.js`
- [REQ-05] Um álbum guardado no navegador antes da F122 (faixas sem disco) aprende os discos sozinho ao carregar, com um pedido só à Apple e sem pedir de novo as notas; o registro guardado é atualizado · fixes S-95 · verified_by:: `test/services/albums/keptAlbumDiscs.test.js`
- [REQ-06] No Criar, antes de criar a série, a base oferece «"<álbum>" tem N CDs.» com «Dividir por CD» para o álbum escolhido de 2 ou mais discos; um toque troca o álbum por Disc 1…N no mesmo lugar e «Criar série» grava um pedido por disco · fixes S-95 · verified_by:: `test/screens/start/Start.splitByDisc.test.js`, `test/screens/start/StagingArea.test.js`, `reports/evidence/F122/start-split-proof.mjs`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: o título é «<álbum> Disc N» (as palavras do MJRP); a tesoura fica entre Del e Refetch; um álbum já guardado no navegador antes desta mudança aprende os discos sozinho (REQ-05, depois do relato do MJRP de 2026-12-20 de que a tesoura não apareceu).
