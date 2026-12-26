# Plan — Feature F128 · Spec: [[spec]]

**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Architecture Approach
Só o ramo do celular de `screens/inventory/Inventory.tsx` muda. Peças novas em `phone/PhoneTop.tsx` (`PhoneHero`, `PhoneViews`, `PhoneValuePanel`) e `PhoneCover` em `phone/PhoneRow.tsx`, que substitui o cartão da galeria (`PhoneTile`). A vista «Valor» é um estado da tela (não é guardada); «Capas» e «Gêneros» usam a vista guardada de sempre (`mjrp_inventory_view_mode`). `models/inventoryViewMode.js` `viewForPhone` passa a dar a grade a quem nunca escolheu.

## Technical Design
- A ficha do álbum (`phone/Sheets.tsx` ItemSheet) ganha a linha da situação; a folha «Filtros» ganha o grupo da situação (`data-ownership`), o mesmo filtro das contagens do computador.
- `Note` das folhas leva o ícone Info; os avisos do Discogs (`features/discogs/pieces.tsx`) e a linha dos gêneros (`GenreGroups.tsx`) levam Info ou TriangleAlert. O que é do Discogs continua atrás do registro de features: os avisos chegam ao painel «Valor» como `notices`.
- CSS no bloco F128 de `public/css/mobile/inventory.css`.

## Dependencies
Nenhuma nova.

## Documents Consulted
`docs/specs/behavior.md` § Inventário e celular; `docs/specs/constitution.md`; o comparador de 2026-12-20.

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
- Os testes de paridade com a tela antiga (F83): a galeria e «Sobre os valores» acima da lista sumiram; os cenários deles saem da comparação com a nota em `REPLACED_BY_F128`, e a parede tem o seu teste.

## Test plan
| REQ | Caso | Teste |
|---|---|---|
| REQ-01 | quem nunca escolheu vê a parede; quatro por linha; a marca; os fantasmas ao carregar | `test/screens/inventory/Inventory.wall.phone.test.js`, `test/models/inventoryViewMode.test.js`; no navegador `reports/evidence/F128/wall-proof.mjs` |
| REQ-02 | a linha do topo, sem contagens nem totais | `Inventory.wall.phone.test.js` |
| REQ-03 | as três vistas; «Gêneros» em seções; «Valor» com totais, moeda, «Sobre os valores» e downloads | `Inventory.wall.phone.test.js`, `wall-proof.mjs` |
| REQ-04 | capa → ficha → situação em dois toques; «Abrir o álbum» | `Inventory.wall.phone.test.js`, `wall-proof.mjs` |
| REQ-05 | o grupo da situação filtra e conta como filtro | `Inventory.wall.phone.test.js` |
| REQ-06 | os ícones ℹ e ⚠ nas notas e avisos | `Inventory.wall.phone.test.js`, `Inventory.sameAsBefore.test.tsx` (o ícone é a única diferença) |
