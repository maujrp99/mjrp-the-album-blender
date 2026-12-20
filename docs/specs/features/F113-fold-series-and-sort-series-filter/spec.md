---
status: In Progress
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-86-fold-the-series-and-find-a-series-in-the-filter]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F113: Recolher as séries e o filtro de séries em ordem alfabética
**Approved**: absorvida pela F114 (MJRP, 2026-12-19 19:11, «se vamos mexer nos filtros pq vem antes e nao pode ser absorvida»): os requisitos abaixo são o REQ-08 e o REQ-09 da F114, que fecha esta junto; o PR 7 foi fechado sem merge. O «Recolher todas» saiu de cima dos grupos para um ícone da barra de filtros Mauctus.

## Summary
**A feature:** Na tela de séries de álbuns (`/albums`, todas as séries), um botão «Recolher todas / Expandir todas» sobre os grupos e uma seta no cabeçalho de cada série, que recolhe ou abre só ela. A lista do filtro «Todas as séries» passa a vir em ordem alfabética.

**Por quê:** Palavras do MJRP (2026-12-19 18:27): «um ajuste fácil na tela de album series, um ícone de recolher/expandir para todas as series. outro ajuste, organizar a lista do filtro de todas as séries em ordem alfabetica».

**Como saber que funcionou:** Ele recolhe todas, abre só uma, e acha uma série pelo nome na lista do filtro sem procurar fora de ordem.

## Problem Statement
Com muitas séries, a tela de todas as séries é uma rolagem longa de grades, sem como ver só os nomes; e a lista do filtro de séries vem na ordem em que as séries foram lidas, então achar uma pelo nome pede ler a lista inteira.

## Observable States
- `behavior#^library-fold-series` — o botão «Collapse all / Expand all» e a seta de cada série; a série recolhida só com o cabeçalho.
- `behavior#^library-series-filter-alpha` — a lista do filtro de séries em ordem alfabética.

## Success Criteria
- O MJRP recolhe todas, abre uma só e volta a expandir todas, na grade e na lista.
- O MJRP acha uma série na lista do filtro pela ordem alfabética.

## Out of Scope
- Guardar o recolhido entre visitas; recolher na página de uma série só; mudar a ordem dos grupos na tela (é a do «Sort»).

## Requirements
- [REQ-01] No painel de todas as séries, «Recolher todas» esconde os álbuns de todas as séries da página (o cabeçalho fica, com o nome, a contagem e as ações) e vira «Expandir todas»; a seta de cada série recolhe ou abre só ela · fixes S-86 · verified_by:: `test/screens/albums/SeriesGroups.fold.test.tsx`, `test/screens/albums/Albums.toolbar.test.tsx`
- [REQ-02] A lista de séries do filtro (computador e folha do celular) vem em ordem alfabética, sem diferenciar acento e caixa; «Todas as séries» fica em primeiro · fixes S-86 · verified_by:: `test/screens/albums/Albums.toolbar.test.tsx`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: o recolhido não é gravado (vale enquanto a tela está aberta); a página de uma série só não tem o botão.
