---
id: S-89
aliases: [S-89]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-04]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^playlists-apple-folder]]"]
delivered_by: ["86bf55d9"]
---
# S-89 · Como quem exporta playlists para o Apple Music, quero «New folder» no topo e as pastas que usei por último logo abaixo, para que eu escolha a pasta sem rolar a lista inteira.

## pt-BR

Origem: pedido do MJRP de 2026-12-19 20:39: «na hora de exportar para apple, a opcao de New Folder pode ser a primeira a aparecer? (ver prints) hj ela é a última, se for viável nova pastar ser a primeira opcao e depois as mais recentes utilizadas, fica perfeito».

**Critérios de aceite** (escritos em 2026-12-26 do que está na main e o MJRP usa; ele pediu o fecho nesse dia):
- Dado o passo da pasta do Apple Music, Quando ele abre, Então «New folder» vem primeiro, depois a pasta da série, depois as usadas por último, depois o resto da biblioteca, e «No folder» no fim.
- Dada uma exportação para uma pasta, Quando a pessoa exporta de novo, Então essa pasta está no topo das recentes (até 8, sem repetir).

## en

**As someone who exports playlists to Apple Music, I want «New folder» at the top and the folders I used last right below, so that I pick the folder without scrolling the whole list.**
