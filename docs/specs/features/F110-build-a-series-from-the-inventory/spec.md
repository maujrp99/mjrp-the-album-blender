---
status: In Progress
lane: fast
solution_type: feature
complexity: 2
criticality: 1
imports: ["[[S-84-build-a-series-from-albums-of-my-inventory]]"]
planned_for: "[[ROADMAP#^REL-41]]"
accepted_in: "MJRP na prévia, 2026-12-19 18:31"
---
# Feature F110: Montar uma série a partir do Inventário
**Approved**: not a gate (via rápida; o MJRP julga)

## Summary
**A feature:** Na tela do Inventário, «Montar série» liga a escolha de álbuns: cada toque num álbum o escolhe (e mostra o seu lugar na série: 1, 2, 3…) em vez de abrir a janela dele; uma barra embaixo diz quantos foram escolhidos e tem «Cancelar» e «Montar série». «Montar série» leva os álbuns, na ordem em que foram escolhidos, para a tela Criar, onde a série ganha o nome sugerido e é criada pelo «Criar série» de sempre. Um álbum só já basta.

**Por quê:** Palavras do MJRP (2026-12-19): «Quero ter a possibilidade de escolher os álbuns de inventory para montar uma série, inclusive uma série de um álbum só.»

**Como saber que funcionou:** Ele liga «Montar série», toca em um ou mais álbuns, aperta «Montar série», chega no Criar com os álbuns na doca e cria a série.

## Problem Statement
O MJRP, em 2026-12-19: «Vamos fazer uma nova feature proveniente da tela de inventory. Quero ter a possibilidade de escolher os álbuns de inventory para montar uma série, inclusive uma série de um álbum só.» Hoje o inventário não leva nenhum álbum a uma série: a série só nasce no Criar, buscando cada álbum de novo.

## Requirements
- [REQ-01] No Inventário (computador: na linha de filtros; celular: no «⋯» das ações da coleção), «Montar série» liga a escolha; com ela ligada, um toque num cartão, linha ou capa escolhe o álbum ou o solta, mostra o lugar dele na série e não abre a janela; a barra diz quantos foram escolhidos; «Cancelar» solta todos · fixes S-84
  verified_by:: `test/screens/inventory/Inventory.buildSeries.test.js`, `reports/evidence/F110/build-series-run.txt`
- [REQ-02] «Montar série» (desligado sem nenhum álbum) leva os álbuns escolhidos, na ordem da escolha, para a doca da tela Criar, com o nome sugerido; uma série de um álbum só é aceita; «Criar série» grava a consulta de cada álbum: com o id do Apple Music quando o item do inventário o tem, e só por artista e título quando não tem · fixes S-84
  verified_by:: `test/models/inventorySeries.test.js`, `test/screens/start/Start.fromInventory.test.js`, `reports/evidence/F110/build-series-run.txt`

## Observable States
`docs/specs/behavior.md` `^inventory-build-series`; `docs/specs/info-arch.md` `^live-inventory-build-series`.

- Escolha desligada: o Inventário de sempre (a única diferença é o botão «Montar série»).
- Escolha ligada, nada escolhido: barra «Toque nos álbuns da série», «Montar série» desligado.
- Escolha ligada, N escolhidos: anel laranja e o número do lugar em cada escolhido; barra «N álbuns escolhidos».
- Depois de «Montar série»: a tela Criar com os álbuns na doca (no celular, a doca já aberta).

**Prototype**: none — via rápida; as capturas da prova no navegador estão em `reports/evidence/F110/`. O MJRP aprovou a tela na prévia em 2026-12-19.

## Success Criteria
- Com 2 álbuns escolhidos (Vitalogy e depois Ten), a doca do Criar mostra Vitalogy, Ten e o nome «Seleção de Pearl Jam»; «Criar série» grava uma série com as duas consultas nessa ordem.
- Com 1 álbum escolhido, a série é criada com ele só.

## Out of Scope
- Criar a série sem passar pelo Criar (o nome e a criação ficam no lugar que já faz isso).
- Acrescentar álbuns do inventário a uma série que já existe.
- Guardar a escolha entre visitas (recarregar a página começa de novo).

## Open Questions
- Escolhido pelo agente, revisável: a série é nomeada e criada na tela Criar (reaproveita a doca, a ordem, o nome sugerido e o «Misturar agora»), em vez de uma janela nova no Inventário.
