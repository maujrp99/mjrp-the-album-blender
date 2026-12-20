---
status: In Progress
lane: fast
complexity: 3
criticality: 2
solution_type: feature
imports: ["[[S-87-filter-and-fold-the-lists-the-mauctus-way]]", "[[S-86-fold-the-series-and-find-a-series-in-the-filter]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F114: Os filtros e os ícones dos produtos Mauctus nas telas Playlists, Album Series e Acervo
**Approved**: MJRP, 2026-12-19 19:02 («ok, aprovado, pode implementar pls»), sobre o protótipo v3 (https://claude.ai/artifact/REyz4bVFW5uPzrdNZgif5t).
**Vários valores por grupo**: MJRP, 2026-12-19 20:08, «deixar marcar e desmacar vários» (REQ-10).
**Absorve a F113** (recolher as séries e o filtro de séries em ordem alfabética, PR 7 fechado sem merge): MJRP, 2026-12-19 19:11, «se vamos mexer nos filtros pq vem antes e nao pode ser absorvida». Os requisitos dela são o REQ-08 e o REQ-09 abaixo; o código e os testes dela vêm neste ramo.

## Summary
**A feature:** As três telas de lista trocam a barra de filtros pela dos produtos Mauctus — busca recolhida num ícone, um botão de funil com a contagem dos filtros ligados que abre um painel com Ordenar e os grupos de filtro, cada filtro ligado como etiqueta com ✕ e «N de M · Limpar filtros» — e passam aos ícones de traço fino (família Lucide) com nome e dica. As três ganham «Recolher tudo / Abrir tudo» num ícone da barra.

**Por quê:** Palavras do MJRP (2026-12-19 18:30): «ver a questão de iconização e filtros que estamos aplicando para os projetos novos da MAUCTUS e aplicar aqui no album blender tb, na tela de playlists, albums series e acervo … apenas os elementos de filtros e a iconizacao». Às 18:56: «com a quantidade de series e playlists … vc acha que a solução se aplica bem … recolher tudo e expandir deveria ter nas 3 telas».

**Como saber que funcionou:** Ele acha uma série entre dezenas pelo campo de busca do funil, vê quantos filtros estão ligados sem abrir nada, tira um com o ✕, e recolhe tudo nas três telas.

## Problem Statement
Hoje cada filtro é um seletor nativo na barra (quatro em Album Series, dois em Playlists, formato e ordem no Acervo), os ícones vêm de famílias misturadas, a lixeira é vermelha na linha e, com muitas séries, a lista do seletor não tem busca.

## Requirements
- [REQ-01] A barra de filtros (computador): a busca é um ícone que abre o campo no lugar (o campo é o mesmo elemento enquanto a tela vive, UAT-179) e fica aberta enquanto tem texto; o funil leva no canto o número de filtros ligados e abre um painel com «Ordenar» e cada grupo; Esc e o clique fora fecham · fixes S-87
  verified_by:: `test/ui/FilterToolbar.test.tsx`
- [REQ-02] No painel, um grupo de até 8 valores é uma fila de botões (`aria-pressed`); acima de 8, um campo «Buscar …» e uma lista de marcar em ordem alfabética, sem diferenciar acento e caixa, com o valor marcado no topo e a rolagem dentro do painel · fixes S-87
  verified_by:: `test/ui/FilterToolbar.test.tsx`
- [REQ-03] Cada filtro ligado aparece na barra como etiqueta «Grupo: valor» com ✕ (`aria-label` «Tirar o filtro …»); com dois ou mais, «Limpar tudo»; no celular, o funil abre a folha de baixo com o mesmo conteúdo · fixes S-87
  verified_by:: `test/ui/FilterToolbar.test.tsx`
- [REQ-04] «Atualizar», a troca de vista (grade, lista) e «Recolher tudo / Abrir tudo» são botões de ícone de 36 px com alvo de 44 px, `aria-label` com verbo e objeto e dica com o mesmo texto · fixes S-87
  verified_by:: `test/ui/FilterToolbar.test.tsx`
- [REQ-05] Playlists: cada série recolhe pela seta do cabeçalho; «Recolher tudo» recolhe todas; a lixeira da série e do lote é neutra (o vermelho fica na confirmação) · fixes S-87
  verified_by:: `test/screens/saved-playlists/SavedPlaylists.fold.test.tsx`
- [REQ-06] Album Series: o «Recolher todas» da F113 passa a ser o ícone da barra; editar e excluir a série são botões de ícone neutros · fixes S-87
  verified_by:: `test/screens/albums/Albums.toolbar.test.tsx`, `test/screens/albums/SeriesGroups.fold.test.tsx`
- [REQ-07] Acervo (computador): Tenho · Não tenho · Desejos viram um segmentado «Todos · Tenho · Não tenho · Desejos» com a contagem; Formato e Ordenar vão para o funil; a grade e a lista vêm em seções por situação (Tenho, Desejos, Não tenho), com a contagem, que recolhem pela seta e por «Recolher tudo»; «Montar série» fica com ícone e palavra; «Trazer ao acervo os álbuns das séries», «Atualizar notas» e «Atualizar valores» vão para «Mais ações» · fixes S-87
  verified_by:: `test/screens/inventory/Inventory.mauctusBar.test.tsx`
- [REQ-10] Um grupo guarda vários valores: tocar um valor marca, tocar de novo desmarca, os outros ficam; passa o item que bate com qualquer um. Cada valor marcado é uma etiqueta com ✕ que tira só ele, e o funil conta os valores. Em Album Series, uma série marcada é a página dela (como antes); duas ou mais são a página de todas as séries mostrando só as marcadas · fixes S-87
  verified_by:: `test/ui/FilterToolbar.many.test.tsx`, `test/models/filtersMany.test.js`, `test/screens/albums/Albums.toolbar.test.tsx`
- [REQ-11] A página de uma série só (pelo filtro ou pelo endereço) mostra o cabeçalho da série — o nome, a contagem, editar e excluir (no celular, o «⋯») — sobre todos os álbuns dela; sem a seta de recolher. Defeito apontado pelo MJRP em 2026-12-19 21:18, que já existia em produção · fixes S-87
  verified_by:: `test/screens/albums/Albums.toolbar.test.tsx`, `reports/evidence/F114/mauctus-bar-run.txt`
- [REQ-08] (da F113, REQ-01) No painel de todas as séries, «Recolher todas» esconde os álbuns de todas as séries da página (o cabeçalho fica, com o nome, a contagem e as ações) e vira «Expandir todas»; a seta de cada série recolhe ou abre só ela; a página de uma série só não tem o ícone · fixes S-86
  verified_by:: `test/screens/albums/SeriesGroups.fold.test.tsx`, `test/screens/albums/Albums.toolbar.test.tsx`
- [REQ-09] (da F113, REQ-02) A lista de séries do filtro (o painel do funil no computador e a folha do celular) vem em ordem alfabética, sem diferenciar acento e caixa · fixes S-86
  verified_by:: `test/screens/albums/Albums.toolbar.test.tsx`

## Observable States
- Funil sem filtro: só o ícone. Com filtros: o número no canto e as etiquetas na barra.
- Lista longa com busca sem resultado: «Nada com «…»».
- Série, lote ou seção recolhida: só o cabeçalho, com o nome e a contagem.

## Success Criteria
- O MJRP acha uma série entre dezenas pelo campo do funil, em Playlists e Album Series.
- Ele recolhe e abre tudo nas três telas.

## Out of Scope
- O filtro de Gênero e «Agrupar por gênero» do Acervo: entram com a F111.
- O Acervo do celular (barra e folhas próprias): fica como está nesta entrega.
- «Ver mais» depois de 10 séries em Playlists: fica para quando a tela tiver paginação.

## Open Questions
- Nenhuma. Decididos pelo agente, revisáveis: o «ligado» usa o laranja do Album Blender, não o prata do Mauctus; as seções por situação no Acervo começam abertas; o recolhido não é gravado entre visitas (como na F113).
