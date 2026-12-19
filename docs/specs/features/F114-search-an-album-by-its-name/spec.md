---
status: In Progress
lane: standard
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-87-search-an-album-by-its-name-when-building-a-series]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F114: Buscar um álbum pelo nome no Criar e na edição de série
**Approved**: MJRP, 2026-12-19 19:50 (protótipo `design/proposals/f114-search-by-album/prototype-v1.html`, «aprovado para implementar»).

## Summary
**A feature:** Um seletor «Artista | Álbum» no campo de busca do Criar (dentro do campo no computador, numa linha acima dele no celular) e na peça de escolher álbuns da janela de edição de série. No lado Álbum, o campo pede o nome de um álbum e a grade mostra os álbuns com aquele nome, de qualquer artista, com o artista em cada capa, sem as fichas de tipo e sem «Adicionar todos».

**Por quê:** Palavras do MJRP (2026-12-19 19:27): «como podemos permitir que no create vc possa colocar o nome de um album tb?». Das três opções (campo único com busca dupla, seletor, o mínimo «Artista - Álbum»), ele escolheu o seletor.

**Como saber que funcionou:** Ele acha um álbum que lembra pelo nome, sem lembrar o artista, e o põe na série com um toque.

## Problem Statement
O campo do Criar só busca artista: pega o primeiro artista que o catálogo devolve e lista a discografia. Quem lembra o nome do álbum e não o artista, ou quer álbuns de vários artistas com o mesmo nome, precisa colar uma lista «Artista - Álbum», que pede o artista.

## Observable States
- `behavior#^home-search-kind` — o seletor, os dois lados, o lado lembrado.
- `behavior#^home-search-by-album` — a grade do lado Álbum.
- `behavior#^home-search-by-album-empty` — nada achado oferece o outro lado.
- `behavior#^series-edit-search-kind` — o seletor na edição de série.

## Success Criteria
- O MJRP busca «Blue» no lado Álbum, vê álbuns de vários artistas com o artista em cada capa e põe um na série.
- Trocar o lado busca de novo o texto do campo; a próxima visita abre no lado escolhido por último.

## Out of Scope
- Busca dupla num campo só; busca por faixa; filtros de tipo no lado Álbum; mais de 25 álbuns por busca (o limite do catálogo).

## Requirements
- [REQ-01] O lado Álbum pede ao catálogo os álbuns com o nome digitado (até 25, a ordem do catálogo, as edições do mesmo álbum do mesmo artista juntas), sem a lista da IA, com o mesmo prazo de 15 segundos; cada capa diz o título, o artista e o ano, e entra na série com um toque · fixes S-87 · verified_by:: `test/services/album-search/AlbumSearchService.albumTitle.test.js`, `test/ui/albumPicker/pickerController.kind.test.ts`, `test/screens/start/Start.searchKind.test.js`
- [REQ-02] No Criar, o seletor «Artista | Álbum» fica dentro do campo no computador e numa linha acima dele no celular; o texto de ajuda segue o lado; trocar o lado busca de novo o texto do campo; o lado é lembrado no navegador; no lado Álbum não há fichas de tipo nem «Adicionar todos»; nada achado oferece buscar no outro lado · fixes S-87 · verified_by:: `test/screens/start/Start.searchKind.test.js`, `test/screens/start/Start.sameAsBefore.test.tsx`
- [REQ-03] A janela de edição de série tem o mesmo seletor acima do campo, com as mesmas regras (sem fichas no lado Álbum, o artista em cada cartão) · fixes S-87 · verified_by:: `test/ui/albumPicker/AlbumPickerPanel.kind.test.tsx`, `test/screens/albums/AlbumWindows.sameAsBefore.test.tsx`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: o lado lembrado vale para as duas telas; o lado Artista continua o padrão de quem nunca escolheu.
