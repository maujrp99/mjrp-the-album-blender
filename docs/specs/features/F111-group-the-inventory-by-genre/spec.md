---
status: In Progress
lane: fast
complexity: 3
criticality: 1
solution_type: feature
imports: ["[[S-85-group-my-inventory-by-genre]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# Feature F111: Agrupar o inventário por gênero
**Approved**: MJRP, 2026-12-19 22:12 («podemos implementar tudo agora?»: spec, plano e tarefas aprovados; a tela julgada no navegador, sem protótipo antes)

## Summary
**A feature:** Cada item do inventário passa a ter gêneros e estilos, lidos do Discogs (o Apple Music quando o Discogs não acha) e corrigíveis à mão. A tela ganha um filtro «Genre» e a vista «Group by genre», com contagem e valor por gênero, e cada gênero cria uma série com os seus álbuns.

**Por quê:** Pergunta do MJRP de 2026-12-19 21:20: «como a gente poderia ter o acervo categorizado e agrupado por gênero?». E, às 21:25: «isso, já poderia ser o embrião de criar Series por gênero que hoje está "em breve" ?».

**Como saber que funcionou:** Ele toca «Read genres», o inventário inteiro ganha gênero sem travar a tela, liga «Group by genre», vê as seções com contagem e valor, e cria uma série a partir de um gênero.

## Problem Statement
Hoje o item do inventário não guarda gênero (`shared/data/InventoryRepository.js`, `_itemFor`). O Apple Music manda `genreNames` na busca, mas o modelo do álbum (`public/js/models/Album.js`) não guarda o `raw`, e o gênero se perde depois de decidir se o álbum é eletrônico (`public/js/models/albumType.js`).

**Fontes, analisadas em 2026-12-19** (`/mnt/project-files/acervo-genero/opcoes-genero-acervo.md`, pasta do projeto no Claude):
- Discogs: dois níveis, cerca de 15 gêneros (Rock, Jazz, Electronic, Latin…) e centenas de estilos (Prog Rock, Shoegaze, MPB, Bossa Nova). O servidor já fala com o Discogs para o valor do CD (F75): token, fila de um pedido por segundo e a regra de identidade do álbum.
- Apple Music: um gênero principal por álbum, grosso («Rock», «Alternative»), sempre acompanhado de «Music».
- Spotify: descartado (o gênero do álbum volta vazio; o do artista vem sendo removido desde janeiro de 2026).

**Decisão do MJRP em 2026-12-19 21:24:** Discogs primeiro, Apple Music quando o Discogs não achar, correção manual por cima.

**Decidido pelo agente — revisável:**
- Gênero é dado de catálogo, não preço: fica guardado no item, sem os limites de seis horas do valor do Discogs. A confirmar nos termos da API do Discogs na TASK-01 (pela leitura do agente, só preço de mercado, imagens e dados de usuário são restritos; o resto do banco do Discogs é CC0).
- A série criada de um gênero é uma série de álbuns comum: os álbuns da seção vão para a doca da tela Criar pelo mesmo caminho de «Montar série» (F110, montar uma série a partir do Inventário, PR 5 em aberto), com o gênero como nome sugerido. Depende da F110 entrar na `main` antes. `/genres` deixa de ser «em breve» e leva ao inventário agrupado por gênero.
- Um item de dois gêneros aparece nas duas seções; a seção soma o valor dele nas duas (o total geral do cabeçalho não muda).
- Ordem das seções: a maior primeiro; empate, a ordem alfabética. «No genre yet» por último.
- Encaixe na tela nova do Acervo (ramo claude/project-thread-6008rh, aprovado pelo MJRP em 2026-12-19, protótipo https://claude.ai/artifact/REyz4bVFW5uPzrdNZgif5t): o filtro «Genre» entra como mais uma seção do painel do botão de funil, e «Group by genre» entra como terceira vista, ao lado de grade e lista, com as seções que recolhem que aquele ramo traz. A F111 depende desse ramo entrar na `main` antes da parte da tela.
- O estilo aparece na janela do item e como etiqueta no cartão; subagrupar por estilo fica para depois.

## Requirements
- [REQ-01] O item do inventário guarda o que foi lido (`genreRead`: gêneros, estilos e a origem, Discogs ou Apple Music) e o que a pessoa escreveu (`genresWritten`), que vale por cima; ao adicionar pela busca, guarda os gêneros do Apple Music que vieram com o álbum, sem «Music». · fixes S-85
  verified_by:: `test/repositories/InventoryRepository.genre.test.js`, `test/models/inventoryGenre.test.js`
- [REQ-02] O servidor responde os gêneros de um álbum (`POST /api/album-genres`): Discogs primeiro, pela mesma regra de identidade do valor; Apple Music quando o Discogs não acha ou está desligado; com a origem. · fixes S-85
  verified_by:: `test/server/genreService.test.js`, `test/server/discogsGenres.test.js`
- [REQ-03] «Read genres» lê, um álbum por vez, os itens sem gênero ou só com gênero do Apple Music, com «Reading genres… n of N» e «Stop», troca cada cartão no lugar, não para pela falha de um álbum e diz no fim quantos foram lidos e por que os outros não. Item com gênero escrito pela pessoa não é tocado. · fixes S-85
  verified_by:: `test/controllers/InventoryGenres.test.js`, `reports/evidence/F111/genre-run.txt`
- [REQ-04] A janela do item mostra gêneros e estilos com a origem; a pessoa escreve os seus (gravados com origem `you`, nunca trocados por leitura) ou volta ao lido. · fixes S-85
  verified_by:: `test/ui/inventoryItem/GenreSection.test.tsx`
- [REQ-05] O filtro «Genre», uma seção do painel do funil (computador e celular), soma-se a busca, formato e status; lista os gêneros presentes, com a contagem; «All genres» desfaz. · fixes S-85
  verified_by:: `test/models/inventoryGenre.test.js`, `test/screens/inventory/Inventory.sameAsBefore.test.tsx`, `reports/evidence/F111/genre-run.txt`
- [REQ-06] «Group by genre» é a terceira vista, ao lado de grade e lista: o inventário em seções por gênero que recolhem, cada uma com nome, contagem e valor estimado; vale no computador e no celular; a escolha fica guardada como a da vista. · fixes S-85
  verified_by:: `test/models/inventoryGenre.test.js`, `test/screens/inventory/Inventory.gallery.phone.test.js`, `reports/evidence/F111/genre-run.txt`
- [REQ-07] Cada seção tem «Create a series»: leva os álbuns da seção que a pessoa tem (sem nenhum que ela tenha, todos os da seção) para a doca da tela Criar, com o gênero como nome sugerido, pelo caminho da F110. `/genres` leva ao inventário agrupado por gênero. · fixes S-85
  verified_by:: `test/models/inventoryGroups.series.test.js`, `test/architecture/historyOwnedByRouter.test.js`, `reports/evidence/F111/genre-run.txt`

## Observable States
- Sem gênero ainda: o cartão não mostra etiqueta; o aviso «N albums have no genre yet» com «Read them now».
- Lendo: «Reading genres… n of N» com «Stop»; cada cartão ganha a etiqueta no lugar.
- Com gênero: etiqueta do gênero no cartão (e o estilo, quando há); a janela diz a origem.
- Agrupado: seções por gênero com nome, contagem, valor e «Create a series»; «No genre yet» por último.
- Discogs desligado: «Read genres» usa só o Apple Music; nada do Discogs aparece.

## Success Criteria
- O inventário inteiro do MJRP ganha gênero numa corrida de «Read genres», sem travar a tela.
- Ele acha um disco pelo filtro de gênero e cria uma série de um gênero em poucos toques.

## Open Questions
- Protótipo da tela antes do código ou julgamento no navegador depois (TASK-00).
- Mostrar o gênero do Discogs como vem (inglês) ou traduzir os ~15 gêneros no português.

## Out of Scope
- Série de gênero com discos que a pessoa ainda não tem, puxados do catálogo: a F112 (S-50, montar uma série a partir de um gênero), no backlog.
- Taxonomia própria escrita por IA; subagrupar por estilo; gênero por faixa.

## Decisões do agente na implementação (revisáveis)

- REQ-07: «Create a series» leva os álbuns que a pessoa tem; sem nenhum, leva todos os da seção (no lugar da marca «e os da lista de desejos»: uma marca a mais no cabeçalho, para um caso raro). A dica do botão diz qual dos dois vale.
- A opção «Genres» de «Blend your Music by» continua «em breve»: ela é da mistura (F112), não do Acervo; `/genres` e o menu do celular já levam ao Acervo por gênero.
- O app não manda o id de lançamento do Discogs: a busca vai por artista, título e ano (e o id do Apple Music quando o item tem). O nome do Discogs fica no servidor e nos textos; o app chama as fontes de `first`, `second` e `you`.
- Com a F114 (PR 8), o gênero é um grupo do funil e «By genre» é a terceira vista, ao lado de grade e lista (o `FilterToolbar` ganhou `moreViews` e `onView`); «Collapse all» recolhe os gêneros como recolhe as situações.
- Os textos de gênero ficam num dicionário próprio, carregado com a tela (`i18n/genreTexts.js`), para não pesar no script principal.
