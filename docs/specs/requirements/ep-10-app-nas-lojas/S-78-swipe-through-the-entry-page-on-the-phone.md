---
id: S-78
aliases: [S-78]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-10]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[info-arch#^f96-phone-opening]]", "[[info-arch#^f96-phone-how-it-works]]", "[[info-arch#^f96-phone-crate-row]]", "[[info-arch#^f96-phone-create-opens-app]]"]
delivered_by: ["0991eda", "c0c22e8", "8b7f4d9", "4d53a35", "d168da0", "bd6c842"]
---
# S-78 · Como quem chega à página de entrada do Album Blender pelo celular, quero passar de lado, com o dedo, o que ela ensina, para que a tela fique limpa e eu entenda o produto sem rolar uma página longa.

## pt-BR

Origem: o MJRP, em 2026-11-23, sobre a página de entrada (F80) no celular: «Para a versão mobile, to pensando aqui que em vez de a home ser vertical, se nao seria melhor os passos do que ela ensina, ser em formato de swipe para o usuario como num carrossel com os labels Lado A · 1 — Criar...Lado B · 2 — Inventário. Acho que a experiencia e o unclutter da tela ficariam melhor, o que nosso expert de UX e UI diria? Ah e abaixo do carrossel teria a caixa do The Album Blender em Swipe, aí...aí neste caso, no primeiro swipe teríamos somente o os elementos de UI ilustrativos pra como funcionaria a app.» E a estrutura, nas palavras dele: «Entao ficaria assim no mobile: 1. Hero/Header com a caixa na diagonal - o botao criar creio que poderia sair, pois já aparece no top nav 2. Swipe 1 - a parte educativa da app 3. Swipe 2 - a parte da caixa do the album blender 4. footer».
Hoje a página de entrada no celular é uma página vertical longa. Nada está decidido sobre como a pessoa descobre que há mais para passar, se o botão «Criar» sai do alto, a caixa na diagonal no celular nem o que o computador mantém (ele falou só do celular): são as perguntas da rodada de protótipo. A F96 registra o pedido.
**Depois do protótipo (o MJRP, 2026-11-23):** «escolho a do especialista, mas com essa landing aqui, muito melhor». A página fica vertical, com a caixa na diagonal na abertura e sem botão grande; os cinco passos se leem rolando; o único trecho que se passa de lado é a caixa «Na caixa do The Album Blender», no fim («só vai ter swipe para a caixa, certo?»; sim). O título desta story fica como nasceu; o que vale está na F96.
Relacionadas: [[S-62-meet-the-album-blender-on-an-entry-page]] (a página de entrada, F80) e [[S-77-see-the-entry-page-albums-as-a-blender-curation]] (a curadoria «Na caixa do The Album Blender», F95, que no celular vira o segundo swipe).

**Critérios de aceite** (do que o MJRP aprovou na prévia no iPhone, 2026-11-23 18:14, «perfeito home do cle approvada»; estados `info-arch#^f96-phone-opening`, `^f96-phone-how-it-works`, `^f96-phone-crate-row`, `^f96-phone-create-opens-app`):
- Dado o celular, Quando a pessoa abre a página de entrada, Então vê o título, a caixa de álbuns na diagonal, a legenda com o álbum e o ano e «Ouça no Apple Music», sem botão grande, com ou sem conta.
- Dada a parte que ensina, Quando a pessoa rola, Então lê «Como funciona» e os cinco passos, cada um na ordem rótulo, título, texto e ilustração, com a troca de passo marcada por rótulo laranja, linha e faixa de fundo; nenhum gesto de lado.
- Dado o fim da página, Quando a pessoa chega à fileira «Na caixa do The Album Blender», Então é o único deslize de lado: a ponta do álbum seguinte à vista, setas que se tocam, nada anda sozinho, cada álbum com o nome inteiro e «Ouça no Apple Music».
- Dado um visitante sem conta, Quando toca «Criar» na barra de baixo, Então o app abre; «Entrar» segue no alto.
- Dada a página sem script ou com «reduzir movimento», Quando ela abre, Então lê-se inteira e nada se move.

## en

**As someone arriving at the Album Blender's entry page on the phone, I want to swipe sideways through what it teaches, so that the screen stays uncluttered and I understand the product without scrolling a long page.**

Origin: the MJRP's words of 2026-11-23 (above): on the phone, the entry page in four parts (the header with the crate in diagonal, a first swipe with the educational part, a second swipe with The Album Blender's crate, the footer). How a visitor discovers there is more to swipe, whether the «Criar» button leaves the top, the crate in diagonal on the phone and what the computer keeps are not decided; a prototype round comes first.

After the prototype (the MJRP, 2026-11-23): the page stays vertical, opening with the crate in diagonal and no big button; the five steps are read by scrolling; the only sideways swipe is The Album Blender's crate, at the end. This story's title stays as it was born; what holds is in F96.

**Acceptance criteria** (from what the MJRP approved on the preview on his iPhone, 2026-11-23 18:14):
- Given the phone, When the person opens the entry page, Then they see the title, the crate on the diagonal, the caption with album and year and «Listen on Apple Music», with no big button, signed in or not.
- Given the teaching part, When the person scrolls, Then they read «How it works» and the five steps, each as label, title, text and illustration, the change of step marked by an orange label, a line and a background band; no sideways gesture.
- Given the end of the page, When the person reaches the «In The Album Blender's crate» row, Then it is the only sideways swipe: the next album's edge in view, arrows to tap, nothing moving by itself, each album with its whole name and «Listen on Apple Music».
- Given a visitor with no account, When they tap «Create» in the bottom bar, Then the app opens; «Sign in» stays at the top.
- Given the page without script or with reduced motion, When it opens, Then it reads whole and nothing moves.
