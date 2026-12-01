---
status: In Progress
lane: fast
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F109: Mudar a ordem dos álbuns ao editar uma série

## Summary
**A feature:** Na janela «Editar série», a lista «Álbuns da série» deixa mudar a ordem dos álbuns: arrastar, e setas para cima e para baixo (que também servem no celular e no teclado). A nova ordem vale ao «Salvar alterações».

**Por quê:** Palavras do MJRP (2026-11-30, com o print da janela «Editar série»): «na tela de editar série não consigo alterar a ordem, deveria poder alterar a ordem dos álbuns também».

**Como saber que funcionou:** Ele muda a ordem de um álbum, salva, e a série aparece na ordem nova.

## Requirements
- [REQ-01] Em «Editar série», cada álbum da lista pode subir e descer (arrastar e setas), e a ordem nova é a da série depois de «Salvar alterações»; «Cancelar» desfaz · fixes S-74
