---
status: Done
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-96-download-my-inventory-as-a-spreadsheet]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F127: baixar o acervo numa planilha (Excel ou CSV)
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Summary
**A feature:** No menu de ações do Acervo (o «Mais ações» do computador e o «⋯» do celular), «Baixar planilha do Excel» e «Baixar CSV» baixam todos os álbuns do acervo, um por linha, em 22 colunas.

**Por quê:** Palavras do MJRP (2026-12-20 08:29 e 08:32): «O quão complicado seria o user ter uma funcionalidade de exportar seu acervo para xlsx ou para csv?» e «Considere no protótipo o download das infos do acervo, mas já pode implementar isso.» Protótipo: https://claude.ai/artifact/4JW4fBUFGjQSDPVQFhLxcd

**Como saber que funcionou:** Ele toca no download e abre o arquivo no Excel ou no Numbers, com os acentos certos, os valores como número e as datas como data.

## Problem Statement
O acervo só existia dentro do app: não havia como levar a coleção para uma planilha, somar por gênero, imprimir ou guardar uma cópia.

## Observable States
- `behavior#^inventory-download` — os dois botões, o nome do arquivo, as colunas e o aviso do acervo vazio.

## Success Criteria
- O arquivo tem todos os álbuns, mesmo com filtros ligados na tela.
- O .xlsx abre no Excel, Numbers e LibreOffice com a primeira linha fixa e o filtro; o CSV abre no Excel em português sem quebrar colunas.

## Out of Scope
- Escolher colunas; baixar só o que está filtrado; importar uma planilha de volta; família e subgênero enquanto o mapa de gêneros (F119, PR 13) não estiver na main (as colunas saem vazias e se preenchem quando ele chegar).

## Requirements
- [REQ-01] «Baixar planilha do Excel» e «Baixar CSV» no menu de ações, no computador e no celular, por último · fixes S-96
  verified_by:: `test/screens/inventory/Inventory.mauctusBar.test.tsx`, `test/screens/inventory/Inventory.phone.test.js`, `reports/evidence/F127/download-proof.mjs`
- [REQ-02] A tabela: todos os álbuns por artista, ano e título, nas colunas Artista, Álbum, Ano, Situação, Formato, Gênero, Família, Subgênero, Estilos, Fonte do gênero, Valor, Moeda, Origem do valor, Valor lido em, Preço pago, Data da compra, Estado, Nota (BestEverAlbums), Notas, Entrou no acervo, Link do Discogs, Link do Spotify; o valor na moeda escolhida na tela · fixes S-96
  verified_by:: `test/models/inventoryExport.test.js`, `test/screens/inventory/downloadInventory.test.ts`
- [REQ-03] O .xlsx sem biblioteca (`utils/xlsxFile.js`, carregado só ao baixar): primeira linha em negrito, fixa e com filtro, números como número, datas como data · fixes S-96
  verified_by:: `test/models/inventoryExport.test.js`
- [REQ-04] O CSV em UTF-8 com BOM, «;» e vírgula decimal, datas AAAA-MM-DD · fixes S-96
  verified_by:: `test/models/inventoryExport.test.js`
- [REQ-05] O acervo vazio não baixa nada e avisa · fixes S-96
  verified_by:: `test/screens/inventory/downloadInventory.test.ts`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: o CSV no jeito português («;», vírgula decimal), também com o app em inglês; o arquivo leva tudo, não só o filtrado.
