# Plan — Feature F127 · Spec: [[spec]]

**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Architecture Approach
Uma regra pura monta a tabela (`models/inventoryExport.js`: as células com tipo, a ordem, o CSV); um escritor de .xlsx sem dependência (`utils/xlsxFile.js`: os XML do Office Open XML num zip guardado, com CRC-32); a ação da tela (`screens/inventory/inventoryActions.ts` `downloadInventory`) pede os dois por `import()` e entrega pelo `utils/downloadFile.js` de sempre. Os botões entram em `CollectionActions`, que o menu do computador e a folha do celular já desenham.

## Technical Design
- As palavras ficam no dicionário (`inventory.export.*`, `inventory.action.xlsx/csv.*`); o modelo recebe uma função `words` e não tem texto.
- Família e subgênero vêm de um `classify` opcional, para o mapa da F119 ligar quando chegar à main.
- Na folha do celular, os dois botões agem no capture do clique (a folha fecha no toque e, com movimento reduzido, some antes do clique).

## Dependencies
Nenhuma nova.

## Documents Consulted
`docs/specs/behavior.md` § Inventário; `docs/specs/constitution.md` (complexidade 10 por função); `public/js/models/inventoryValue.js` (moeda e cotação).

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado (em 2026-12-26).
- `docs/specs/arch.md`: sem mudança.
- `docs/specs/data-model.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- O peso da primeira carga: só os botões e as frases entram; a tabela e o escritor vêm por `import()` ao baixar.

## Test plan
| REQ | Caso | Teste |
|---|---|---|
| REQ-01 | os dois botões no «Mais ações» do computador e no «⋯» do celular, por último | `test/screens/inventory/Inventory.mauctusBar.test.tsx`, `test/screens/inventory/Inventory.phone.test.js`; no navegador, `reports/evidence/F127/download-proof.mjs` |
| REQ-02 | todos os álbuns (o filtro não vale), a ordem, cada coluna, o valor na moeda escolhida | `test/models/inventoryExport.test.js`, `test/screens/inventory/downloadInventory.test.ts` |
| REQ-03 | o zip com as seis partes e o CRC certo; linha fixa, filtro, número e data | `test/models/inventoryExport.test.js` |
| REQ-04 | BOM, «;», vírgula decimal, aspas, datas ISO | `test/models/inventoryExport.test.js` |
| REQ-05 | acervo vazio: nada baixa, o aviso | `test/screens/inventory/downloadInventory.test.ts` |
