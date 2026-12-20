---
status: In Progress
lane: fast
solution_type: feature
complexity: 1
criticality: 1
imports: ["[[S-61-build-a-series-on-a-home-that-explains-itself]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F121: Arrastar os álbuns em «Sua série», no Criar
**Approved**: not a gate (via rápida; o MJRP julga)

## Summary
**A feature:** No painel «Sua série» do Criar (computador), cada álbum ganha a alça de arrastar e pode ser levado a outro lugar da lista, no mesmo padrão de «Editar série» (F109). As setas ↑ ↓ e o ✕ continuam. A frase da ordem passa a dizer «Arraste pela alça ou use ↑ ↓ para mudá-la.»

**Por quê:** Palavras do MJRP (2026-12-20, com o print do painel «Sua série»): «aqui deveríamos ter o padrão com a aba pra arrastar e nao depender somente das setas.»

**Como saber que funcionou:** Ele abre «Editar ordem», arrasta um álbum pela alça para outro lugar e a série fica na ordem nova; as setas continuam funcionando.

## Problem Statement
O painel «Sua série» só mudava a ordem pelas setas, uma posição por vez; a janela «Editar série» já arrasta (F109).

## Requirements
- [REQ-01] No painel «Sua série» do computador, cada linha tem a alça e pode ser arrastada para outro lugar; o álbum fica onde foi solto, os outros mantêm a ordem, o álbum que mexeu fica marcado («subiu»/«desceu»); soltar no próprio lugar não muda nada; ↑ ↓ ✕ continuam; no celular a folha segue só com as setas · fixes S-61
  verified_by:: `test/screens/start/Start.drag.test.js`, `test/screens/start/StagingArea.test.js`, `reports/evidence/F121/drag-series-run.txt`

## Observable States
`docs/specs/info-arch.md` `^home-dock-reorder` (a frase da ordem e a alça).

**Prototype**: none — o padrão é o da F109 («Editar série»), já aprovado.

## Success Criteria
- Arrastar o 1º álbum para o 3º lugar deixa 2, 3, 1, 4; arrastar o último para o topo o põe em 1º.

## Out of Scope
- Arrastar no celular (o arrastar do navegador não serve ao toque; as setas de 44 px ficam).

## Open Questions
- Nenhuma.
