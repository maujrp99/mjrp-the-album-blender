---
status: Done
lane: fast
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-100-see-my-collection-first-on-the-computer]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F133: o Acervo no computador com o painel lateral («Elevar»)
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Summary
**A feature:** No computador, o Acervo ganha um painel lateral fixo à esquerda com o valor (totais, moeda, avisos ⚠ e ℹ do Discogs), a situação, o gênero (com «Sincronizar gêneros») e os dois downloads. As capas ficam com o resto da largura, 6 por linha, com título, artista, a cor da situação e o preço; o resto do cartão (situação, editar, excluir, vender, trocar, onde comprar) aparece ao passar o mouse ou com o foco, e está na janela do álbum. O cabeçalho é uma linha: título e contagem.

**Por quê:** Palavras do MJRP (2026-12-20 10:3x): «o que vc poderia propor pra melhorar na view da desktop aqui faltam certamente os icones de exclamacao e (i) info»; escolha às 10:51: «elevar» / «esoclhi elevar para o computador». Comparador: https://claude.ai/artifact/5s98BdUvWdJ4LLp8PiLEom

**Como saber que funcionou:** Num notebook (1280 × 800), ele abre o Acervo e vê umas 12 capas na primeira tela, com o valor sempre à vista ao lado.

## Problem Statement
No computador, três cartões de aviso, a faixa dos totais, a barra e «Sincronizar gêneros» vinham antes dos discos: a primeira tela de um notebook não mostrava nenhum.

## Observable States
- `behavior#^desktop-inventory-side-panel` — o painel lateral, a grade de 6 por linha, o cabeçalho de uma linha.

## Success Criteria
- A 1280 × 800, ao abrir: 6 capas inteiras ou mais na primeira tela.
- O celular não muda.

## Out of Scope
- O celular; a lista do computador (continua igual); os selos ⚠ com balão do protótipo no lugar dos cartões de aviso do Discogs (os cartões vão para o painel como estão).

## Requirements
- [REQ-01] O painel lateral fixo à esquerda: «Valor» (os totais um abaixo do outro, a moeda, as notas ℹ e os avisos ⚠), «Situação» (Todos, Tenho, Não tenho, Desejos, com contagem; pressionar filtra, pressionar de novo mostra tudo), «Gênero» (os gêneros com contagem; pressionar filtra, de novo mostra tudo; «Sincronizar gêneros» embaixo) e «Baixar» (Planilha do Excel, CSV) · fixes S-100
  verified_by:: `test/screens/inventory/Inventory.sidePanel.test.js`, `reports/evidence/F133/side-proof.mjs`
- [REQ-02] O cabeçalho é uma linha: título e contagem; a situação sai de lá para o painel · fixes S-100
  verified_by:: `test/screens/inventory/Inventory.sidePanel.test.js`
- [REQ-03] Na grade, 6 capas por linha a 1280 px: capa, título, artista com a cor da situação e o preço; a situação, «Editar», «Excluir» e as linhas de vender/trocar/onde comprar aparecem ao passar o mouse ou com o foco · fixes S-100
  verified_by:: `reports/evidence/F133/side-proof.mjs`

- [REQ-04] (MJRP, 2026-12-20 15:23: «ainda tem muita info, vc precisa iconizar melhor, o print 2 pode ser simplesmente um ícone de warning») No painel, cada nota é só um ícone: ℹ ao lado de cada total (quantos têm valor), ⚠ da taxa de câmbio, ⚠ do aviso das configurações de vendedor do Discogs, ⚠ com a contagem de «sem valor» e de «sem gênero»; o texto abre num balão ao passar o mouse, com o foco ou ao pressionar (Esc ou um clique fora fecha) · fixes S-100
  verified_by:: `test/screens/inventory/Inventory.sidePanel.test.js`, `reports/evidence/F133/strip-proof.mjs`
- [REQ-05] (MJRP, 15:25) Um gênero escolhido no painel mostra, acima das capas, os cartões de subgênero desse gênero, como no iPhone; um cartão filtra mais, de novo desfaz; trocar ou soltar o gênero solta o subgênero · fixes S-100
  verified_by:: `test/screens/inventory/Inventory.sidePanel.test.js`, `reports/evidence/F133/strip-proof.mjs`
- [REQ-06] (MJRP, 15:23: «o mesmo vale pra tela de detalhe, quero ver as faixas») Na janela do álbum no computador, Valor estimado, Onde comprar e Gêneros ficam numa faixa, uma linha cada (o valor e os gêneros dobrados, abrem ao pressionar; a nota das lojas atrás de um ℹ); as faixas vêm logo abaixo, na primeira tela · fixes S-100
  verified_by:: `test/ui/albumWindow/AlbumWindow.phone.test.js`, `test/ui/inventoryItem/GenreSection.test.tsx`, `test/ui/albumWindow/AlbumWindow.sameAsBefore.test.tsx`, `reports/evidence/F133/strip-proof.mjs`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: os avisos do Discogs entram no painel como cartões (não como selos com balão); o funil da barra continua com o gênero também.
