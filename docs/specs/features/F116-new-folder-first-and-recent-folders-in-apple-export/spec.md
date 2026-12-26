---
status: Done
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-89-new-folder-first-and-recent-folders-in-apple]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F116: «New folder» primeiro e as pastas recentes no export para o Apple Music
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Summary
**A feature:** No passo «Folder in Apple Music» da janela de exportar, «New folder» passa a ser a primeira linha; depois vêm a pasta da série («(default)», que continua escolhida), as pastas usadas mais recentemente (em qualquer série, a última primeiro) e o resto da biblioteca na ordem do Apple Music; «No folder» fica por último.

**Por quê:** Palavras do MJRP (2026-12-19 20:39): «na hora de exportar para apple, a opcao de New Folder pode ser a primeira a aparecer? (ver prints) hj ela é a última, se for viável nova pastar ser a primeira opcao e depois as mais recentes utilizadas, fica perfeito». Com dezenas de pastas, «New folder» exigia rolar a lista inteira.

**Como saber que funcionou:** Ele abre o passo e digita o nome da pasta nova sem rolar; as pastas para onde exportou por último estão logo abaixo.

## Problem Statement
A lista vinha na ordem do Apple Music, com «New folder» depois de todas as pastas da biblioteca; e as pastas que ele usa com frequência ficavam misturadas às outras.

## Observable States
- `behavior#^playlists-apple-folder` — a ordem das linhas do passo e a memória das pastas recentes.

## Success Criteria
- «New folder» é a primeira linha, com o campo de digitar à vista ao abrir o passo.
- As pastas usadas nos últimos exports aparecem logo depois da pasta da série, a última usada primeiro.

## Out of Scope
- Um título de seção «Recentes»; ordenar o resto da biblioteca; ler a data de uso do próprio Apple Music; preencher as recentes a partir das escolhas por série já guardadas (não têm data).

## Requirements
- [REQ-01] A lista do passo vem na ordem: «New folder», a pasta da série «(default)», as pastas recentes que a biblioteca ainda tem (a última usada primeiro), as outras pastas da biblioteca na ordem do Apple Music, «No folder» · fixes S-89
  verified_by:: `test/ui/AppleFolderStep.test.js`, `test/ui/PlaylistExportWindow.sameAsBefore.test.tsx`
- [REQ-02] Cada export para uma pasta (não «No folder») põe o nome dela no topo das recentes, sem repetir (sem diferenciar caixa), guardando no máximo 8 (`localStorage`, chave `mjrp_apple_music_folder_recent`) · fixes S-89
  verified_by:: `test/ui/AppleFolderStep.test.js`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: a pasta da série fica em segundo (continua a escolha padrão); a lista de recentes começa vazia e se forma a partir do próximo export.
