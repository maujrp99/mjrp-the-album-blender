---
id: S-74
aliases: [S-74]
type: requirement
format: story
status: In progress
epic: "[[prd#^EP-02]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[info-arch#^f92-blend-catalog]]", "[[info-arch#^f92-admin-recipes-list]]", "[[info-arch#^f92-admin-recipes-configure]]", "[[info-arch#^f92-admin-builder-new]]", "[[info-arch#^f92-blend-deep-cuts-slider]]", "[[behavior#^blend-published-recipes]]", "[[behavior#^spotify-album-known-writing]]"]
delivered_by: ["2677809", "27420bc", "7e59e0e", "034827b", "b056cfd"]
---
# S-74 · Como dono do Album Blender, quero criar e acrescentar algoritmos de mistura e decidir no CMS como aparecem na tela de Blend, para que a plataforma cresça com receitas novas sem eu mexer no código.

## pt-BR

Origem: o MJRP, em 2026-11-22: «Importante: uma das ideias dessa plataforma seria a de ir eu ir criando e acrescentando algoritmos para o blend. Por exemplo um algoritmo de deep cuts, um algoritmo das menos ouvidas o oposto do top. Eu eu precisa no CMS ter uma seção especial para criar e gerar algoritmos e gerenciar o aparecimento e configuração deles na tela de blend. Isso implica que a tela de blend tem que ser altamente configurável tb.»
Hoje as receitas são módulos de código num registro. A F92 registra o pedido; depende do CMS (F82).

Acréscimo do MJRP em 2026-11-24 (a criação de verdade é a fonte do ranking, com ajuda de IA): «o começar de é legal, mas depois que criarmos o deep cuts e as menos ouvidas, nao faria mais sentido continuar no CMSm lá. E o ponto mais importante a fonta do ranking, é aí que de fato mora a criacao, é criacao de algoritmos propios como o meu ze balanced....é criar algoritmos, e aí creio que poderíamos ter ajudar da IA. As receitas/algoritmos vão alem e independem de spotify e BEA»

**Critérios de aceite** (do que o MJRP aprovou na tela: o protótipo v1 das receitas e o Painel em produção, F92, 2026-11-24 — «aprovado, publica»; o Configurar sem travas e o construtor sem tetos, F102, 2026-11-30 — «1. aprovado»; a busca do Spotify que acha «Black Rose», F108; estados `info-arch#^f92-blend-catalog`, `^f92-admin-recipes-list`, `^f92-admin-recipes-configure`, `^f92-admin-builder-new`, `^f92-blend-deep-cuts-slider`, `behavior#^blend-published-recipes`, `behavior#^spotify-album-known-writing`):
- Dado o Painel, Quando o dono esconde uma receita, muda a ordem ou troca a recomendada e salva, Então a tela de Blend muda sem publicar código, com uma só «★ RECOMENDADA».
- Dado o construtor, Quando o dono monta uma receita por blocos (fonte, sentido, pular, pegar, tirar curtas e longas), Então a prévia numa série de exemplo mostra o que entra, o que é pulado e o que fica fora, e a receita nova nasce escondida.
- Dadas «Deep cuts» e «As menos ouvidas», Quando a pessoa gera com elas, Então a faixa sem dado nunca conta e o desempate é pela outra fonte e depois pela ordem no álbum.
- Dada uma playlist guardada, Quando a receita dela é escondida ou redefinida, Então as faixas guardadas não mudam.
- Dado «Configurar» de qualquer receita menos a «[MJRP] Playlists Equilibradas do Zé», Então nenhum ingrediente fica travado, e o construtor aceita qualquer número a partir do piso (só a duração máxima abaixo da mínima é recusada).
- Dado um álbum que o Spotify escreve de outro jeito e que a regra conhece, Quando o app o busca, Então o Spotify o acha e o cartão ganha o selo do Spotify.

## en

**As the owner of the Album Blender, I want to create and add blend algorithms and decide in the CMS how they appear on the Blend screen, so that the platform grows with new recipes without me touching the code.**

Origin: the MJRP's words of 2026-11-22 (above). Examples he gave: «deep cuts» and «least listened» (the opposite of the top).

**Acceptance criteria** (from what the MJRP approved on screen: the recipes prototype and the Painel in production, F92, 2026-11-24; configure without locks and the builder without ceilings, F102, 2026-11-30; the Spotify search that finds «Black Rose», F108):
- Given the Painel, When the owner hides a recipe, changes the order or the recommended one and saves, Then the Blend screen changes without publishing code, with one «★ RECOMMENDED».
- Given the builder, When the owner makes a recipe of blocks, Then the preview on a sample series shows what goes in, what is skipped and what is left out, and the new recipe is born hidden.
- Given «Deep cuts» and «Least played», When someone generates with them, Then a track with no data never counts and ties are broken by the other source, then the album order.
- Given a saved playlist, When its recipe is hidden or redefined, Then its saved tracks do not change.
- Given «Configure» of any recipe but «[MJRP] Playlists Equilibradas do Zé», Then no ingredient is locked, and the builder takes any number from its floor.
- Given an album Spotify writes otherwise and the rule knows, When the app searches it, Then Spotify finds it and the card gets the Spotify seal.
