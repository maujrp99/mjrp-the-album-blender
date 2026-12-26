---
status: Done
lane: fast
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-97-see-my-collection-first-on-the-phone]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F128: o Acervo no celular é a parede de capas («Transformar»)
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Summary
**A feature:** No celular, o Acervo abre na parede de capas, quatro por linha e de borda a borda; em cima, uma linha só (título, quantos álbuns, quanto vale o que tenho e um ⚠ quando há valores esperando) e, sob a busca, as vistas «Capas · Gêneros · Valor». Os totais, a moeda, os avisos dos valores e os dois downloads da F127 vão para a vista «Valor». Tocar numa capa abre a ficha do álbum, que agora muda a situação. A situação entra na folha «Filtros». Todo texto que informa leva o ícone ℹ, e o que pede atenção, o ⚠.

**Por quê:** Palavras do MJRP (2026-12-20 08:29): «olha a ui no iPhone como está ruim, vc quer ver o acervo e na primeira tela não vê.» Ele escolheu o nível «Transformar» do comparador às 08:50 («Vamos de transformar!»). Regra dele para o site todo (08:32): «qual texto informativo no site deve usar o ícones de i ou de exclamação ⚠️». Protótipo: https://claude.ai/artifact/4JW4fBUFGjQSDPVQFhLxcd

**Como saber que funcionou:** Ele abre o Acervo no iPhone e vê umas 20 capas na primeira tela, em vez de nenhuma.

## Problem Statement
No iPhone, o título, as contagens, os totais, a moeda, os avisos e a barra ocupavam a primeira tela inteira: nenhum disco aparecia sem rolar.

## Observable States
- `behavior#^phone-inventory-wall` — a parede, a linha do topo, as vistas, a ficha que muda a situação, o filtro de situação.
- `behavior#^inventory-view-mode-remembered` — quem nunca escolheu vê a parede no celular.

## Success Criteria
- A 390 × 844, ao abrir: 16 capas inteiras ou mais na primeira tela (medido: 20).
- O computador não muda.

## Out of Scope
- O computador; a lista do celular (continua, escolhida em «Filtros»); arrastar para mudar a situação; capas maiores ou menores por gesto.

## Requirements
- [REQ-01] Quem nunca escolheu uma vista vê a parede de capas: quatro por linha, de borda a borda, a marca da situação em cada capa (✓ tenho, ♡ desejo, ○ não tenho), 50 por vez como antes · fixes S-97
  verified_by:: `test/screens/inventory/Inventory.wall.phone.test.js`, `test/models/inventoryViewMode.test.js`, `reports/evidence/F128/wall-proof.mjs`
- [REQ-02] O topo é uma linha: título, «N álbuns · valor do que tenho» e o botão ⚠ «N sem valor» quando há valores esperando; sem contagens nem totais em cima · fixes S-97
  verified_by:: `test/screens/inventory/Inventory.wall.phone.test.js`
- [REQ-03] As vistas «Capas · Gêneros · Valor» sob a busca; «Gêneros» mostra a parede em seções por gênero; «Valor» mostra os totais, a moeda, os avisos dos valores, «Sobre os valores» e os downloads da F127 · fixes S-97
  verified_by:: `test/screens/inventory/Inventory.wall.phone.test.js`, `reports/evidence/F128/wall-proof.mjs`
- [REQ-04] Tocar numa capa abre a ficha do álbum (na escolha de «Montar série», escolhe); a ficha tem «Situação: … Mudar», que abre a folha da situação · fixes S-97
  verified_by:: `test/screens/inventory/Inventory.wall.phone.test.js`, `reports/evidence/F128/wall-proof.mjs`
- [REQ-05] A situação é um grupo da folha «Filtros» e conta como filtro ligado · fixes S-97
  verified_by:: `test/screens/inventory/Inventory.wall.phone.test.js`
- [REQ-06] Texto que informa leva o ícone ℹ (Lucide Info) e o que pede atenção o ⚠ (Lucide TriangleAlert): as notas das folhas, os avisos dos valores, a linha dos gêneros que faltam (também no computador) · fixes S-97
  verified_by:: `test/screens/inventory/Inventory.wall.phone.test.js`, `test/screens/inventory/Inventory.sameAsBefore.test.tsx`

- [REQ-07] Correção «como no protótipo» (MJRP, 2026-12-20 10:52): o topo é «Acervo», «N · valor» e o ⋯ das ações (com um ponto âmbar quando há valores esperando); uma linha só com «Capas · Gêneros · Valor» e «Filtros»; a busca vai para a folha «Filtros»; «Gêneros» mostra cartões com mosaico de 4 capas que deslizam na horizontal, e tocar num cartão filtra a parede abaixo (tocar de novo mostra tudo; sair de «Gêneros» limpa o filtro); «Valor» abre uma folha («Valor do acervo») sem trocar a parede; «Ler gêneros» só aparece na lista, ou em «Gêneros» quando há gêneros esperando · fixes S-97
  verified_by:: `test/screens/inventory/Inventory.wall.phone.test.js`, `reports/evidence/F128/wall-proof.mjs`
- [REQ-08] Pedido do MJRP (2026-12-20 11:33): «Capas» passa a «Álbuns»; nova vista «Subgêneros» depois de «Gêneros», com os mesmos cartões de mosaico, um por subgênero (gênero + subgênero, o mais cheio primeiro), que filtram a parede (tocar de novo mostra tudo; sair da vista solta o filtro); em «Gêneros» e «Subgêneros» a folha «Filtros» não mostra o grupo «Gênero» · fixes S-97
  verified_by:: `test/screens/inventory/Inventory.wall.phone.test.js`, `reports/evidence/F128/wall-proof.mjs`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: a capa não mostra valor nem nome (o nome está no rótulo para leitor de tela); a lista continua para quem a escolher.
