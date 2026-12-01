---
id: S-58
aliases: [S-58]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-06]]"
points_to: ["[[behavior#^phone-only-desktop-unchanged]]", "[[behavior#^phone-one-line]]", "[[behavior#^phone-parts-mount-only-on-phone]]", "[[behavior#^phone-menu-asks-before-clearing]]", "[[behavior#^phone-new-screen-starts-at-top]]", "[[behavior#^phone-windows-as-sheets]]", "[[behavior#^phone-page-held-behind-windows]]", "[[behavior#^phone-ranking-moved-by-buttons]]", "[[behavior#^phone-ranking-reset-undo-rule]]", "[[behavior#^phone-ranking-discard-changes]]", "[[behavior#^phone-playlist-remove-undo]]", "[[behavior#^phone-playlist-one-open]]", "[[behavior#^phone-saved-series-closed]]", "[[behavior#^phone-series-chosen-bar]]", "[[behavior#^phone-series-name-required]]", "[[behavior#^phone-series-remove-undo]]", "[[behavior#^phone-blend-button-reason]]", "[[behavior#^phone-albums-filters-in-sheet]]", "[[behavior#^phone-inventory-chunks]]", "[[behavior#^phone-inventory-jump]]", "[[behavior#^phone-inventory-status-sheet]]", "[[behavior#^phone-inventory-values-sheet]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# S-58 · Como quem usa o Album Blender no celular, quero que cada tela funcione bem no celular, para que eu use o app sem depender do computador.

## pt-BR

Origem: o MJRP, em 2026-11-20 00:52: «a versao responsiva mobile é bem ruim. penso que teremos que ter um redesign pra ser mais funcional na versao mobile. precisar de uma critica de UX».
O primeiro passo é uma crítica de UX das telas no celular (skill `mjrp-critiquing-ux-ui`), que diz o que redesenhar e em que ordem.

Comportamento: `behavior.md` § No celular (F76) (os 22 estados de `points_to`) · julgado: ainda não. Não houve protótipo: o MJRP deu liberdade de desenho em 2026-11-20 («total liberdade pra vc na versao mobile, na f76....quero a melhor usabilidade e design na app mobile (sem impactar a versao web)»; «uso o iphone 15 pro») e o juízo dele ficou para o app em produção, no iPhone dele. O desenho foi decidido pelo agente, a partir da crítica de UX (`reports/audits/2026-11-20-mjrpalbumblender-v0-mobile-ux-audit.md`). Os critérios foram escritos em 2026-11-30, depois da entrega (em produção desde 2026-11-20), a pedido do MJRP («destrave e peça de novo»). O juízo dele sobre eles é o aceite.
Regras: R1 «celular» é a tela de até 767 px; de 768 px para cima nada muda · R2 toda janela do celular é uma folha, e a página de trás fica presa · R3 o que no computador pede arrastar ou passar o mouse tem um toque no celular · R4 o que se desfaz não pergunta antes e oferece «Undo»; o que não se desfaz pergunta · R5 a ação principal de cada tela fica sempre à vista e diz por que está apagada · R6 uma lista longa chega em partes, com um atalho para saltar
AC (celular a 393x852 px, o iPhone 15 Pro):
- Given uma tela de 768 px ou mais, When o app abre, Then nenhuma regra, peça ou comportamento do celular age: o app é o do computador  (R1 · ^phone-only-desktop-unchanged, ^phone-one-line)
- Given o celular, When o app abre, Then a moldura (barra do topo, barra de baixo, «Back to top») é montada; When a tela deixa de ser celular (o aparelho deitado, a janela aumentada), Then a moldura sai e uma folha aberta fecha  (R1 · ^phone-parts-mount-only-on-phone)
- Given o menu do celular aberto, When a pessoa toca «Clear album cache», Then o app pergunta «Clear the album cache?» antes de limpar  (R4 · ^phone-menu-asks-before-clearing)
- Given a barra de baixo, When a pessoa troca de destino, Then a tela nova abre no topo; When ela toca no destino atual, Then a tela volta ao topo  (R5 · ^phone-new-screen-starts-at-top)
- Given qualquer janela no celular, When ela abre, Then é uma folha: de tela cheia quando há o que ler ou editar, de baixo quando é uma escolha curta; prende o foco, fecha por Esc e pelo botão de fechar e devolve o foco a quem abriu; a página de trás não rola e volta ao mesmo lugar ao fechar  (R2 · ^phone-windows-as-sheets, ^phone-page-held-behind-windows)
- Given a janela de ranking no celular, When a pessoa toca numa faixa, Then pode movê-la com «Up», «Down» e «Move to…», sem arrastar  (R3 · ^phone-ranking-moved-by-buttons)
- Given a janela de ranking, When a pessoa toca «Reset», Then a ordem do álbum volta e aparece «Back to the order of the album.» com «Undo»; When ela sai com a ordem mudada e não salva, Then abre «Discard changes?» com «Keep editing» e «Discard»; sem mudança, sai direto  (R4 · ^phone-ranking-reset-undo-rule, ^phone-ranking-discard-changes)
- Given uma playlist aberta no celular, When a pessoa toca «Remove from this playlist», Then a faixa sai sem pergunta e aparece «Removed "…" · Undo»; apagar a playlist inteira pergunta antes  (R4 · ^phone-playlist-remove-undo)
- Given as playlists novas no celular, When a pessoa troca de ficha, Then só uma playlist fica aberta por vez, e levar uma faixa a outra playlist se faz por «Move to another playlist», pelo nome  (R3 · ^phone-playlist-one-open)
- Given as playlists gravadas no celular, When a tela abre, Then cada série vem fechada, com o resumo «n batches · n playlists» na linha  (R6 · ^phone-saved-series-closed)
- Given a criação de uma série no celular, When não há álbum escolhido, Then a barra de ação diz «No albums yet» e o próximo gesto, com «Create series» apagado; When há álbuns, Then a barra mostra a contagem e «Create series» ativo  (R5 · ^phone-series-chosen-bar)
- Given álbuns escolhidos e o nome da série vazio, When a pessoa toca «Create series», Then a série não é criada: a folha da série abre com «Give the series a name first.» e o cursor no campo do nome  (R5 · ^phone-series-name-required)
- Given a folha da série, When a pessoa remove um álbum escolhido, Then aparece «Undo», que o devolve ao mesmo lugar  (R4 · ^phone-series-remove-undo)
- Given o Blend no celular, When falta a série ou a receita, Then «Blend it!» fica à vista, apagado, com «Step 1 of 4: choose a series» ou «Step 2 of 4: choose a recipe»  (R5 · ^phone-blend-button-reason)
- Given a tela de Albums no celular, When a pessoa toca «Filters», Then os filtros, a ordem e a troca entre grade e lista abrem numa folha, e o botão diz quantos filtros estão ligados  (R2 · ^phone-albums-filters-in-sheet)
- Given o inventário no celular com mais de 50 álbuns, When a lista abre, Then vêm 50 linhas, com «Showing 50 of N» e «Show 50 more»; When a pessoa toca «A–Z», Then salta para a letra escolhida  (R6 · ^phone-inventory-chunks, ^phone-inventory-jump)
- Given uma linha do inventário no celular, When a pessoa toca a pílula de status, Then a folha «Status» abre com Owned, Not Owned e Wishlist, e a lista não volta ao topo depois de gravar  (R3 · ^phone-inventory-status-sheet)
- Given o inventário no celular com valores, When a tela abre, Then os dois totais e a moeda ficam na página e o resto (quantos álbuns têm valor, a taxa de câmbio) está na folha «About the values»  (R5 · ^phone-inventory-values-sheet)
Fora desta story: a galeria de capas do inventário no celular (S-71); o menu do celular na linguagem da home (S-70); o app nas lojas (EP-10); o celular deitado (com 852 px de largura recebe o desenho de computador).

## en

**As someone who uses the Album Blender on the phone, I want every screen to work well on the phone, so that I use the app without depending on the computer.**

Origin: the MJRP's request of 2026-11-20 00:52.

Behavior: `behavior.md` § No celular (F76) (the 22 states in `points_to`) · judged: not yet. There was no prototype: the MJRP gave design freedom on 2026-11-20 (the best usability and design on the phone, without touching the desktop version; he uses an iPhone 15 Pro) and left his judgment for the app in production, on his iPhone. The design was decided by the agent, from the UX critique (`reports/audits/2026-11-20-mjrpalbumblender-v0-mobile-ux-audit.md`). The criteria were written on 2026-11-30, after delivery (in production since 2026-11-20), at the MJRP's request. His judgment of them is the acceptance.
Rules: R1 "phone" is a screen up to 767 px wide; from 768 px up nothing changes · R2 every window on the phone is a sheet, and the page behind is held · R3 what asks for dragging or hovering on the desktop has a tap on the phone · R4 what can be undone does not ask first and offers "Undo"; what cannot be undone asks · R5 the main action of each screen stays in view and says why it is disabled · R6 a long list comes in parts, with a shortcut to jump
AC (phone at 393x852 px, the iPhone 15 Pro):
- Given a screen of 768 px or more, When the app opens, Then no phone rule, part or behavior acts: the app is the desktop one  (R1 · ^phone-only-desktop-unchanged, ^phone-one-line)
- Given the phone, When the app opens, Then the frame (top bar, bottom bar, "Back to top") is mounted; When the screen stops being a phone (the device turned, the window made larger), Then the frame leaves and an open sheet closes  (R1 · ^phone-parts-mount-only-on-phone)
- Given the phone menu open, When the person taps "Clear album cache", Then the app asks "Clear the album cache?" before clearing  (R4 · ^phone-menu-asks-before-clearing)
- Given the bottom bar, When the person changes destination, Then the new screen opens at the top; When she taps the current destination, Then the screen goes back to the top  (R5 · ^phone-new-screen-starts-at-top)
- Given any window on the phone, When it opens, Then it is a sheet: full screen when there is something to read or edit, from the bottom when it is a short choice; it holds the focus, closes by Esc and by the close button and gives the focus back to what opened it; the page behind does not scroll and returns to the same place on closing  (R2 · ^phone-windows-as-sheets, ^phone-page-held-behind-windows)
- Given the ranking window on the phone, When the person taps a track, Then she can move it with "Up", "Down" and "Move to…", without dragging  (R3 · ^phone-ranking-moved-by-buttons)
- Given the ranking window, When the person taps "Reset", Then the album order comes back and "Back to the order of the album." shows with "Undo"; When she leaves with the order changed and not saved, Then "Discard changes?" opens with "Keep editing" and "Discard"; with no change, it leaves at once  (R4 · ^phone-ranking-reset-undo-rule, ^phone-ranking-discard-changes)
- Given a playlist open on the phone, When the person taps "Remove from this playlist", Then the track leaves with no question and "Removed "…" · Undo" shows; deleting the whole playlist asks first  (R4 · ^phone-playlist-remove-undo)
- Given the new playlists on the phone, When the person changes chip, Then only one playlist is open at a time, and taking a track to another playlist is done with "Move to another playlist", by name  (R3 · ^phone-playlist-one-open)
- Given the saved playlists on the phone, When the screen opens, Then every series comes closed, with the summary "n batches · n playlists" on its line  (R6 · ^phone-saved-series-closed)
- Given the making of a series on the phone, When no album is chosen, Then the action bar says "No albums yet" and the next gesture, with "Create series" disabled; When there are albums, Then the bar shows the count and "Create series" enabled  (R5 · ^phone-series-chosen-bar)
- Given chosen albums and an empty series name, When the person taps "Create series", Then the series is not created: the series sheet opens with "Give the series a name first." and the cursor in the name field  (R5 · ^phone-series-name-required)
- Given the series sheet, When the person removes a chosen album, Then "Undo" shows and puts it back in the same place  (R4 · ^phone-series-remove-undo)
- Given the Blend on the phone, When the series or the recipe is missing, Then "Blend it!" stays in view, disabled, with "Step 1 of 4: choose a series" or "Step 2 of 4: choose a recipe"  (R5 · ^phone-blend-button-reason)
- Given the Albums screen on the phone, When the person taps "Filters", Then the filters, the order and the switch between grid and list open in a sheet, and the button says how many filters are on  (R2 · ^phone-albums-filters-in-sheet)
- Given the inventory on the phone with more than 50 albums, When the list opens, Then 50 lines come, with "Showing 50 of N" and "Show 50 more"; When the person taps "A–Z", Then it jumps to the chosen letter  (R6 · ^phone-inventory-chunks, ^phone-inventory-jump)
- Given a line of the inventory on the phone, When the person taps the status pill, Then the "Status" sheet opens with Owned, Not Owned and Wishlist, and the list does not go back to the top after saving  (R3 · ^phone-inventory-status-sheet)
- Given the inventory on the phone with values, When the screen opens, Then the two totals and the currency stay on the page and the rest (how many albums have a value, the exchange rate) is in the "About the values" sheet  (R5 · ^phone-inventory-values-sheet)
Out of this story: the cover gallery of the inventory on the phone (S-71); the phone menu in the language of the home (S-70); the app in the stores (EP-10); the phone turned sideways (at 852 px wide it gets the desktop design).
