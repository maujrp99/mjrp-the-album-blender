---
id: S-96
aliases: [S-96]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-07]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^inventory-download]]"]
delivered_by: ["fed31684"]
---
# S-96 · Como quem coleciona álbuns, quero baixar o meu acervo numa planilha, para que eu possa olhar, filtrar e somar a coleção fora do app.

## pt-BR

Origem: pergunta do MJRP de 2026-12-20 08:29: «O quão complicado seria o user ter uma funcionalidade de exportar seu acervo para xlsx ou para csv? E quais colunas vc sugeriria ter na planilha?». Pedido de 08:32: «Considere no protótipo o download das infos do acervo, mas já pode implementar isso.»

Regras: R1 o download leva todos os álbuns do acervo, mesmo com filtros ligados · R2 o arquivo é montado no navegador, sem servidor · R3 .xlsx com a primeira linha fixa e filtrável, números como número e datas como data · R4 CSV em UTF-8 com «;» e vírgula decimal, que abre certo no Excel em português · R5 as palavras (colunas, situação, formato, origens) saem no idioma do app
AC:
- Given o acervo com álbuns e um filtro ligado, When a pessoa toca «Baixar planilha do Excel» no menu de ações (⋯), Then baixa `acervo-album-blender-AAAA-MM-DD.xlsx` com todos os álbuns, um por linha, nas 22 colunas  (R1, R2, R3)
- Given o acervo, When a pessoa toca «Baixar CSV», Then baixa o mesmo conteúdo em CSV, com «;» e vírgula nos centavos  (R4)
- Given o acervo vazio, When a pessoa toca um download, Then nada baixa e o aviso diz que não há o que baixar  (R1)

## en

**As someone who collects albums, I want to download my inventory as a spreadsheet, so that I can look at, filter and add up the collection outside the app.**

Origin: the MJRP's request of 2026-12-20. The rules and the acceptance criteria are the ones above.
