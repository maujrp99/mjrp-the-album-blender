# Plan — Feature F110 · Spec: [[spec]]
**Approved**: not a gate (via rápida; o MJRP julga)

Via rápida. O Inventário escolhe; o Criar nomeia e cria. Nada novo é gravado fora do que «Criar série» já grava.

## Architecture Approach
A tela do Inventário escolhe e a tela Criar cria. Entre as duas há só uma passagem em memória (`stores/seriesHandoff.js`), tomada uma vez; nenhuma camada nova, nenhum documento novo no Firestore.

## Technical Design
O toque num álbum com a escolha ligada põe o item na lista da escolha (`SeriesPick.tsx`), na ordem dos toques. «Montar série» converte cada item num álbum da doca com a consulta pronta (`models/inventorySeries.js`), deixa a lista na passagem e navega ao Criar, que a toma ao abrir (`StartController.ts`). Os arquivos estão na tabela abaixo.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| O álbum da doca que um item do inventário vira (com a consulta já escrita por `toAlbumQuery`), a escolha na ordem dos toques | `public/js/models/inventorySeries.js` | REQ-02 |
| A passagem dos álbuns do Inventário para o Criar (só nesta visita da página, tomada uma vez) | `public/js/stores/seriesHandoff.js` | REQ-02 |
| O estado da escolha (React, da tela), o botão, a marca do lugar, o botão redondo do computador e a barra | `public/js/screens/inventory/SeriesPick.tsx` | REQ-01 |
| O toque que escolhe em vez de abrir a janela; a barra | `public/js/screens/inventory/Inventory.tsx` | REQ-01 |
| O botão na linha de filtros (computador) e no «⋯» (celular, em primeiro: pedido do MJRP em 2026-12-19) | `Filters.tsx`, `phone/Sheets.tsx` | REQ-01 |
| A marca do lugar e o anel nos cartões, nas linhas e nas capas | `ItemCard.tsx`, `ItemRow.tsx`, `phone/PhoneRow.tsx`, `public/css/mobile/inventory.css` | REQ-01 |
| A doca do Criar recebe os álbuns ao abrir; «Criar série» usa a consulta que cada um trouxe | `public/js/screens/start/StartController.ts` | REQ-02 |
| As frases (`inventory.pick.*`) | `public/js/i18n/pt/inventory.js`, `public/js/i18n/en/inventory.js` | REQ-01 |

## Decisões de construção
- **O Criar cria.** Em vez de uma janela nova no Inventário, os álbuns vão para a doca do Criar: o nome sugerido, a ordem, «Criar série», «Misturar agora» e o caso de quem não entrou já estão lá.
- **A consulta não inventa id.** Um item sem id do Apple Music vai com `appleMusicId: null` (procurado por artista e título); a doca o identifica por `inventory:<id do item>`.
- **A escolha é da tela, não do controlador.** Escolher redesenha só os cartões (contexto do React), nunca o inventário inteiro; os filtros e a busca continuam valendo e o que saiu da vista continua escolhido.
- **No «⋯» do celular, «Montar série» vem em primeiro** e a ação antiga passou a se chamar «Trazer ao acervo os álbuns das séries» (pt), pedido do MJRP em 2026-12-19, testando a prévia: o nome antigo («Adicionar os álbuns das minhas séries») se confundia com o novo.
- **No «⋯» do celular o botão liga na captura.** A folha fecha no mesmo toque; sem animação (movimento reduzido) ela some antes de o clique chegar ao botão, então o botão age na fase de captura e só liga (não alterna).
- **As telas de antes não mudam.** `Inventory.sameAsBefore` tira só o que a F110 acrescentou (o botão e o grupo dele) e prova que o resto é a página de antes.

## Dependencies
Nenhuma nova. Usa a doca do Criar (F79) e o Inventário (F71, F76).

## Documents Consulted
- `docs/specs/behavior.md`: atualizado (`^inventory-build-series`).
- `docs/specs/info-arch.md`: atualizado (`^live-inventory-build-series`).
- `docs/specs/arch.md` e `docs/specs/data-model.md`: sem mudança (a série gravada tem o formato de sempre).

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- A escolha vive só na visita: recarregar a página começa de novo (fora de escopo no spec).
- Um item sem id do Apple Music é procurado por artista e título, e pode cair em outra edição.

## Test plan
| REQ | O que prova | Onde |
|---|---|---|
| REQ-01 | ligar a escolha, escolher, soltar, o lugar na série, a barra e «Cancelar», no computador e no celular | `test/screens/inventory/Inventory.buildSeries.test.js`, `reports/evidence/F110/build-series-run.txt` |
| REQ-02 | os álbuns na doca, na ordem; uma série de um álbum só; a consulta com e sem id | `test/models/inventorySeries.test.js`, `test/screens/start/Start.fromInventory.test.js` |

## Como se prova
- `test/models/inventorySeries.test.js`, `test/screens/inventory/Inventory.buildSeries.test.js` (computador e celular), `test/screens/start/Start.fromInventory.test.js`.
- `test/screens/inventory/Inventory.sameAsBefore.test.tsx` com a guarda da F110.
- No navegador, no site construído, Chromium, a 1280 e a 390: `reports/evidence/F110/build-series-proof.mjs`, resultado em `reports/evidence/F110/build-series-run.txt` (17 de 17). WebKit não está instalado no contêiner da nuvem: rodar no Mac com `ENGINES=chromium,webkit`.
