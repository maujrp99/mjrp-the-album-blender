---
id: S-70
aliases: [S-70]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-01]]"
points_to: ["[[behavior#^app-main-menu]]", "[[behavior#^app-mobile-drawer]]", "[[behavior#^app-account-panel]]", "[[behavior#^phone-bar-like-the-home]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# S-70 · Como quem usa o Album Blender, quero que o menu do topo do app tenha a cara e o jeito do menu da nova home, para que ir da home ao app seja uma transição suave, não a troca de um site por outro.

## pt-BR

Origem: o MJRP, em 2026-11-21: «o que mudaria pra home ir pra prod agora, já fazer o redesign completo do top nave, aí a transicao fica mais suave, o que acha?» e, à proposta do orquestrador (redesenhar o menu na linguagem da home, construí-lo em React dentro da migração F83, e a home esperar o fim da migração para home, menu novo e telas migradas chegarem juntos à produção): «siga».

Comportamento: `behavior.md` § Mensagens e navegação do app (os quatro estados de `points_to`) · julgado: ainda não. O MJRP viu os dois níveis do protótipo (`design/inception/f88-top-menu-elevar-v1.html` e `design/inception/f88-top-menu-transformar-v1.html`; crítica de UX em `reports/audits/2026-11-21-f88-top-menu-round-1-ux-audit.md`) e escolheu em 2026-11-21 16:21: «Elevar no cel e transformar na web»; à Apple Music no menu, «2.sim»; em 2026-11-22, a letra Syne no menu do computador. Nenhum dos dois protótipos tem registro em `info-arch.md` § Protótipos aprovados; por isso os critérios apontam para o que o app faz. Foram escritos em 2026-11-30, depois da entrega (em produção desde 2026-11-21), a pedido do MJRP («destrave e peça de novo»). O juízo dele sobre eles é o aceite.
Regras: R1 no computador, o menu do app é a barra da home: a mesma marca, os mesmos cinco destinos, o destino atual aceso · R2 no celular, o menu de antes ganha a cara da home · R3 a conta e as conexões com Apple Music e Spotify ficam num lugar só, e cada conexão diz o estado verdadeiro · R4 nada do que o menu fazia se perde
AC:
- Given uma tela de 768 px ou mais, When qualquer tela do app abre, Then o topo é a barra da home: a marca em fogo, que leva à home; os cinco destinos Create · Albums · Blend · Playlists · Inventory sobre a fila de barras; «Sign In» para quem não entrou; e o botão da conta. A partir de 1280 px a barra tem a mesma altura, a mesma marca e a mesma posição que a da home  (R1 · ^app-main-menu)
- Given o app no computador, When a pessoa vai de uma tela a outra, Then o destino da tela atual fica aceso (laranja, com o seu trecho de barras em fogo) e acompanha cada navegação  (R1 · ^app-main-menu)
- Given Albums ou Playlists no computador, When a tela abre, Then uma linha sob a barra mostra, em Albums, «By Album» e os três tipos que vêm («By Artist», «By Genre», «By Track») como «Soon», sem navegar; em Playlists, «Saved», «New» e «Series»  (R4 · ^app-main-menu)
- Given o computador, When a pessoa abre o botão da conta, Then um painel mostra quem entrou («Signed in as») ou como entrar, «Connections» com Apple Music e Spotify, «Clear album cache» e «Sign Out»; fecha por Esc, com o foco de volta ao botão, ou clicando fora  (R3, R4 · ^app-account-panel)
- Given o painel da conta ou o menu do celular aberto, When o estado de uma conexão ainda não é sabido, Then ela diz «Checking…»; depois diz «Not connected» com «Connect», «Connected» com «Disconnect» (que pergunta antes), ou «Could not connect» com «Try again»  (R3 · ^app-account-panel)
- Given uma tela de até 767 px, When o app abre, Then a barra do computador não aparece e não há gaveta ☰: vale o menu do celular  (R2 · ^app-mobile-drawer)
- Given o celular, When o app abre, Then o topo mostra a marca em fogo da home, que leva à home, o nome da tela e o botão do menu; a barra de baixo mantém os ícones e os rótulos e ganha a fila de barras da home, com o trecho da aba atual aceso  (R2 · ^phone-bar-like-the-home)
Fora desta story: o idioma no menu (PT · EN) e «pular para o conteúdo», que o protótipo mostrava e não foram construídos; a faixa de 768 a 899 px, em que a home usa a barra de baixo e o app a do topo (espera decisão do MJRP); a animação da passagem entre as telas.

## en

**As someone using the Album Blender, I want the app's top menu to look and behave like the new home's menu, so that going from the home to the app is one smooth transition, not a switch from one site to another.**

Origin: the MJRP's words of 2026-11-21 (above).

Behavior: `behavior.md` § Mensagens e navegação do app (the four states in `points_to`) · judged: not yet. The MJRP saw the two levels of the prototype (`design/inception/f88-top-menu-elevar-v1.html` and `design/inception/f88-top-menu-transformar-v1.html`; UX critique in `reports/audits/2026-11-21-f88-top-menu-round-1-ux-audit.md`) and chose on 2026-11-21 16:21: Elevar on the phone and Transformar on the desktop; yes to Apple Music in the menu; on 2026-11-22, the Syne typeface in the desktop menu. Neither prototype has a record in `info-arch.md` § Protótipos aprovados; so the criteria point to what the app does. They were written on 2026-11-30, after delivery (in production since 2026-11-21), at the MJRP's request. His judgment of them is the acceptance.
Rules: R1 on the desktop, the app's menu is the home's bar: the same brand, the same five destinations, the current one lit · R2 on the phone, the menu of before gets the look of the home · R3 the account and the connections to Apple Music and Spotify are in one place, and each connection says its true state · R4 nothing the menu did is lost
AC:
- Given a screen of 768 px or more, When any screen of the app opens, Then the top is the home's bar: the brand in fire, which leads to the home; the five destinations Create · Albums · Blend · Playlists · Inventory over the row of bars; "Sign In" for who has not signed in; and the account button. From 1280 px up the bar has the same height, brand and position as the home's  (R1 · ^app-main-menu)
- Given the app on the desktop, When the person goes from one screen to another, Then the destination of the current screen is lit (orange, with its stretch of bars in fire) and follows every navigation  (R1 · ^app-main-menu)
- Given Albums or Playlists on the desktop, When the screen opens, Then a line under the bar shows, on Albums, "By Album" and the three kinds to come ("By Artist", "By Genre", "By Track") as "Soon", not navigating; on Playlists, "Saved", "New" and "Series"  (R4 · ^app-main-menu)
- Given the desktop, When the person opens the account button, Then a panel shows who is signed in ("Signed in as") or how to sign in, "Connections" with Apple Music and Spotify, "Clear album cache" and "Sign Out"; it closes by Esc, with the focus back on the button, or by clicking outside  (R3, R4 · ^app-account-panel)
- Given the account panel or the phone menu open, When the state of a connection is not known yet, Then it says "Checking…"; afterwards it says "Not connected" with "Connect", "Connected" with "Disconnect" (which asks first), or "Could not connect" with "Try again"  (R3 · ^app-account-panel)
- Given a screen up to 767 px, When the app opens, Then the desktop bar does not show and there is no ☰ drawer: the phone menu is the one  (R2 · ^app-mobile-drawer)
- Given the phone, When the app opens, Then the top shows the home's brand in fire, which leads to the home, the screen name and the menu button; the bottom bar keeps its icons and labels and gets the home's row of bars, with the stretch of the current tab lit  (R2 · ^phone-bar-like-the-home)
Out of this story: the language in the menu (PT · EN) and "skip to content", which the prototype showed and were not built; the range from 768 to 899 px, where the home uses the bottom bar and the app the top one (waits for the MJRP's decision); the motion of the passage between screens.
