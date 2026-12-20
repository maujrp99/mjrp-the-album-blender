---
status: In Progress
lane: fast
solution_type: feature
complexity: 1
criticality: 1
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F131: Aumentar as áreas do «Editar série» arrastando
**Approved**: not a gate (via rápida; o MJRP julga)

## Summary
**A feature:** Na janela «Editar série», a lista «Álbuns da série» e a área dos álbuns do artista (o seletor) ganham, cada uma, uma barra embaixo que a pessoa arrasta para aumentar ou diminuir a área, como o canto de um campo de texto, mas que serve no mouse, no dedo e no teclado. O tamanho fica guardado no navegador e a janela abre como foi deixada.

**Por quê:** Palavras do MJRP (2026-12-20 11:20, com o print da janela): «pra essa tela editar series, na parte de ordenar e procurar um artista, permita que o usuario aumente o espaço para ordenar e ver os albuns que aparecem para selecionar pls, sabe do que estou falando, qdo vc consegue aumentar um campo arrastando o canto?»

**Como saber que funcionou:** Ele abre «Editar série», arrasta a barra embaixo da lista e ela cresce; faz o mesmo com a área dos álbuns do artista; fecha e abre de novo e as duas estão do tamanho que deixou.

## Problem Statement
A lista tinha altura fixa de 200 px e a grade do seletor 320 px: com 13 álbuns, ordenar era rolar uma janelinha de três linhas e meia.

## Requirements
- [REQ-01] No computador, embaixo de «Álbuns da série» e embaixo da área dos álbuns do seletor, uma barra que, arrastada, muda a altura da área (lista: mínimo 120 px; seletor: mínimo 160 px; máximo 1400 px); ↑ ↓ no teclado mudam 40 px, Home e o duplo clique voltam ao tamanho de antes; o tamanho fica guardado no navegador, por área; até a pessoa mexer, a janela é a de antes. No celular a lista já corre pela folha inteira (sem barra) e a área do seletor tem a barra, que o dedo arrasta · fixes S-74
  verified_by:: `test/ui/ResizeHandle.test.tsx`, `test/screens/albums/AlbumWindows.sameAsBefore.test.tsx`, `reports/evidence/F131/resize-boxes-run.txt`

## Observable States
`docs/specs/info-arch.md` `^live-albums-edit-series` (as duas barras).

**Prototype**: none — o padrão é o da barra de arrastar de uma folha (a pílula cinza que acende em laranja), pedido direto do MJRP.

## Success Criteria
- Arrastar a barra da lista 220 px para baixo a deixa com 420 px; reabrir a janela mantém o tamanho; o duplo clique volta a 200 px.

## Out of Scope
- Alargar a janela (fica `max-w-2xl`); o canto nativo do navegador (`resize`), que o iPhone não oferece.

## Open Questions
- Nenhuma.
