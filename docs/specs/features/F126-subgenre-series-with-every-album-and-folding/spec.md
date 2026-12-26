---
status: Done
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-92-see-my-inventory-by-genre-and-subgenre]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# Feature F126: A série de um gênero, família ou subgênero leva todos os álbuns, e o subgênero recolhe
**Approved**: MJRP, 2026-12-20 02:07 («Peguei um bug ao criar uma série por subgênero, não está adicionando todos os álbuns, parece que tá havendo algum limitador pra adicionar muitos álbuns, e não deveria ter. Ademais, os subgêneros deveriam poder recolher e expandir também»); via rápida a pedido dele (2026-12-19 23:40)

## Summary
**A feature:** «Criar uma série» de um gênero, de uma família ou de um subgênero leva todos os álbuns que a seção mostra, tenha ou não tenha, sem limite. Cada subgênero recolhe e expande como o gênero e a família, e entra no «Recolher tudo». «Sincronizar gêneros» continua de onde parou: um novo clique segue com os álbuns que ainda não foram lidos nesta rodada, e só recomeça quando todos foram.

**Por quê:** A regra da F111 levava só os álbuns que a pessoa tem (os outros só quando ela não tinha nenhum): para ele, um limitador. E cada clique em «Sincronizar» relia os 300+ álbuns desde o primeiro.

**Como saber que funcionou:** a série de um subgênero leva todos os álbuns mostrados, inclusive os que ele não tem; o subgênero recolhe pela seta; parar a sincronização e clicar de novo continua do álbum seguinte.

## Problem Statement
A série de um gênero levava só os álbuns que a pessoa tem (regra da F111), o subgênero não recolhia, e cada clique em «Sincronizar» relia o acervo desde o primeiro disco.

## Requirements
- [REQ-01] A série leva todos os álbuns da seção, na ordem mostrada, tenha ou não tenha, sem limite; os filtros da tela já escolhem quais a seção mostra. · fixes S-92
  verified_by:: `test/models/inventoryGroups.series.test.js`
  verified_by:: `reports/evidence/F126/subgenre-series-run.txt`
- [REQ-02] Cada subgênero recolhe e expande pela seta do título, e o «Recolher tudo» recolhe também os subgêneros. · fixes S-92
  verified_by:: `reports/evidence/F126/subgenre-series-run.txt`
- [REQ-03] «Sincronizar gêneros» continua de onde parou: guarda neste aparelho quando a rodada começou, lê primeiro os álbuns lidos há mais tempo, e um novo clique segue só com os que ainda não foram lidos depois desse início; com todos lidos, começa uma rodada nova. Pedido do MJRP em 2026-12-20 02:15 («Tem como a sincronização continuar de onde ele parou e não recomeçar do zero toda vez que clica em sincronizar?»). · fixes S-92
  verified_by:: `test/controllers/InventoryGenres.test.js`

## Observable States
- `behavior#^inventory-by-genre`: a seção com a série de todos os álbuns mostrados, o subgênero recolhido, a sincronização que continua.

## Success Criteria
- A série de uma seção tem o mesmo número de álbuns que a seção mostra.
- Parar a sincronização e clicar de novo continua no disco seguinte.

## Out of Scope
- Guardar o início da rodada entre aparelhos.

## Open Questions
- Nenhuma.

## Decisões do agente (revisáveis)
- A dica do botão diz quantos álbuns vão; o texto «você ainda não tem nenhum álbum de…» sai.
- O início da rodada fica no aparelho (localStorage), não no Firestore: outro aparelho começa a sua própria rodada, mas também lê primeiro os mais antigos.
- O que a seção mostra segue os filtros (Tenho, Não tenho, Desejos): quem quiser só os que tem filtra antes.
