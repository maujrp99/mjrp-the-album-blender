# Plan — Feature F133 · Spec: [[spec]]

**Approved**: pendente — via rápida, o MJRP julga a tela.

## Architecture Approach
Só o ramo do computador de `screens/inventory/Inventory.tsx` muda: `div.inv-split` com `SidePanel` (novo, `screens/inventory/SidePanel.tsx`) e a coluna principal (a barra e a grade). `Totals` e os avisos do Discogs (`#inventoryTotals`, `#inventoryNotices`) são os mesmos elementos, movidos para o painel e desenhados em pé pelo CSS. `Header` ganha o modo sem a situação. O cartão (`ItemCard`) mantém o DOM; o CSS do bloco F133 em `public/css/filter-bar.css` o faz ladrilho (6 por linha, detalhes ao passar o mouse); um ponto da situação (`inv-tile__dot`) é o único elemento novo do cartão.

## Dependencies
Nenhuma nova.

## Documents Consulted
`docs/specs/behavior.md` § Inventário; o comparador de 2026-12-20 10:42.

## Risks & Considerations
- Paridade com a tela antiga (F83): o teste põe as duas páginas na mesma forma: tira o painel (devolve os totais e os avisos ao cabeçalho), desfaz a divisão e tira o ponto da situação.

## Test plan
| REQ | Caso | Teste |
|---|---|---|
| REQ-01 | painel: valor, situação filtra, gênero filtra e volta, downloads | `Inventory.sidePanel.test.js`, `side-proof.mjs` |
| REQ-02 | cabeçalho sem a situação | `Inventory.sidePanel.test.js` |
| REQ-03 | 6 por linha, capas na primeira tela a 1280 × 800 | `side-proof.mjs` |
