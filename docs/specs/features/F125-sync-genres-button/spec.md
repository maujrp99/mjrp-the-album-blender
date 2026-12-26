---
status: Done
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-92-see-my-inventory-by-genre-and-subgenre]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# Feature F125: Um botão «Sincronizar gêneros» no lugar de «Ler gêneros» e «Ler agora»
**Approved**: MJRP, 2026-12-20 01:52 («O botão de gênero deveria ser de Sync para atualizar»; «O do ler agora»); via rápida a pedido dele (2026-12-19 23:40)

## Summary
**A feature:** Acima dos álbuns do Acervo, um botão só, «Sincronizar gêneros» («Sync genres»), com o ícone de sincronizar, substitui «Ler gêneros» e «Ler agora». Ele lê os discos que esperam leitura; se nenhum espera, relê todos cujo gênero a pessoa não escreveu, para atualizar o gênero com as fontes.

**Por quê:** O MJRP quer atualizar os gêneros quando quiser, não só ler os que faltam.

**Como saber que funcionou:** Ele toca em «Sincronizar gêneros» com tudo lido e os discos são relidos.

## Problem Statement
«Ler gêneros» só lia os discos que faltavam: com tudo lido, não havia como atualizar os gêneros pelas fontes, e dois botões diziam quase a mesma coisa.

## Requirements
- [REQ-01] Um botão «Sincronizar gêneros» / «Sync genres», com o ícone de sincronizar, no lugar de «Ler gêneros» e «Ler agora»; o aviso «N álbuns ainda não têm gênero» continua ao lado. · fixes S-92
  verified_by:: `reports/evidence/F125/genre-sync-run.txt`
- [REQ-02] Com discos esperando leitura, ele lê esses; sem nenhum, relê todos cujo gênero a pessoa não escreveu; nunca toca no que ela escreveu. · fixes S-92
  verified_by:: `test/controllers/InventoryGenres.test.js`

## Observable States
- `behavior#^inventory-by-genre`: o botão «Sincronizar gêneros» com o ícone, a contagem dos discos sem gênero, a leitura em curso com «Parar».

## Success Criteria
- Com tudo lido, um toque relê os discos cujo gênero a pessoa não escreveu.
- Nenhum gênero escrito pela pessoa muda.

## Open Questions
- Nenhuma.

## Out of Scope
- Sincronizar sozinho, sem toque; o «Ler de novo» da janela do disco fica como está.

## Decisões do agente (revisáveis)
- Um toque com discos esperando lê só esses (rápido); o segundo toque, com nada esperando, relê tudo. Reler os 300+ a cada toque levaria minutos.
