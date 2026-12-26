---
status: Done
lane: fast
complexity: 1
criticality: 1
solution_type: fix
fixes: ["UAT-362"]
imports: ["[[S-87-filter-and-fold-the-lists-the-mauctus-way]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F134: a barra e a seta das séries do Álbuns no iPhone
**Approved**: via rápida. MJRP (2026-12-20 13:11, Brasília), com o print do iPhone: «Ui aqui tá zoada? Vc está usando os ícones lucide da Mauctus Glass?». Às 13:13, o print da lista recolhida: «tenho achado deselegante essa lista com esse expandir desse jeito». Ele julga olhando a tela. Às 14:53, depois do comparador (https://claude.ai/artifact/MC2AC3QaQFbhqYYG2qBmd5): «Ok pode implementar, mas talvez eu mude depois no desktop» e «Implementar a D».

## Summary
**A feature:** No celular, a barra da F114 herdava regras da barra antiga. O campo de busca desenhava duas caixas (o `#genericSearch` antigo dava ao input fundo, canto e altura próprios, por cima do campo novo) e o funil encolhia o ícone a 6 px (o `.filters-phone-button` antigo punha 14 px de recuo num botão de 36). E a cabeça da série empilhava a seta numa linha só dela, acima do nome. Agora o campo é uma caixa só, o funil e «Recolher tudo» têm 44 px como o campo, a seta fica na linha do nome, e as séries recolhidas vêm como linhas de lista, sem o vão de 28 px entre elas. Depois, a opção D do comparador (B + C): na página de todas as séries, cada série é uma linha com as três primeiras capas empilhadas, o nome, «N álbuns · 1970–1979», o liquidificador e o ⋯ (no computador, liquidificador, editar e apagar); a linha inteira abre e recolhe a série; a série aberta, na vista de grade, é uma estante de capas numa linha só que desliza para o lado (no computador, com setas). A vista de lista não muda.

**Por quê:** O MJRP viu a tela «zoada» no iPhone e perguntou se os ícones são os Lucide da Mauctus Glass. Eles já são desenhos da Lucide (os mesmos traços, `utils/iconShapes.js`), com traço 1,75 na barra. Fica uma diferença com o mapa da Mauctus: o funil é `funnel`, e o mapa pede `sliders-horizontal` para Filtros (decisão da F114, revisável).

**Como saber que funcionou:** No iPhone, a busca é uma caixa só, o funil tem o ícone inteiro, e cada série é uma linha com as capas empilhadas que abre numa estante deslizante.

## Problem Statement
No celular, as regras de CSS da barra antiga valiam por cima da barra da F114: a busca desenhava duas caixas, o funil encolhia a 6 px e a seta da série ficava sozinha numa linha acima do nome.

## Requirements
- [REQ-01] No celular, a busca é uma caixa só, o funil e «Recolher tudo» têm 44 px e o ícone inteiro, e a seta fica na linha do nome da série · fixes UAT-362
  verified_by:: `reports/evidence/F134/albums-phone-run.txt`
- [REQ-02] Na página de todas as séries, cada série é uma linha com três capas empilhadas, o nome, a contagem, os anos e as ações; aberta, na vista de grade, é uma estante de capas numa linha que desliza (no computador, com setas) · fixes UAT-362
  verified_by:: `test/screens/albums/Albums.sameAsBefore.test.tsx`, `reports/evidence/F134/albums-phone-run.txt`

## Observable States
- Álbuns (`/albums`) e Playlists (`/saved-playlists`), abaixo de 900 px: a barra com busca, funil e «Recolher tudo».
- Álbuns, página de todas as séries: a linha de cada série (capas empilhadas, anos, liquidificador) e a estante da série aberta, no celular e no computador.

## Success Criteria
- O input fica dentro do campo, sem caixa própria; o ícone do funil tem 18 px; a seta e o nome ficam na mesma linha; a linha da série traz 3 capas e os anos; a série aberta é uma linha só de capas que desliza; tocar o nome recolhe (`reports/evidence/F134/albums-phone-run.txt`).

## Out of Scope
- A vista de lista (com a tabela de faixas no computador).
- A versão do computador pode mudar depois, a pedido do MJRP.

## Open Questions
- Nenhuma.
