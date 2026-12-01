---
id: S-57
aliases: [S-57]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-07]]"
points_to: ["[[behavior#^inventory-value-card]]", "[[behavior#^inventory-where-to-buy]]", "[[behavior#^inventory-value-totals]]", "[[behavior#^inventory-value-of-an-item]]", "[[behavior#^inventory-value-update]]", "[[behavior#^inventory-value-window]]", "[[behavior#^inventory-value-switch]]", "[[behavior#^inventory-value-lowest-for-sale]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# S-57 · Como quem coleciona álbuns, quero ver quanto custa o CD de cada álbum do inventário e ter o link para comprá-lo, para que eu decida o que comprar e onde.

## pt-BR

Origem: pedido do MJRP de 2026-11-20 00:14: «preciso de uma funcionalidade que busque o preço médio dos CDs, pode ser da amazon.com e /ou discogs e da imusic. o botao poderia ser uma busca para todos do inventory, ou clicar por album … e ter um link de compra pra esses 3 lugares? (a ideia é no futuro eu entrar num programa de afiliacao com essas empresa)».
Viabilidade: `reports/audits/2026-11-20-mjrpalbumblender-v0-cd-prices-feasibility.md`.

Propósito, dito pelo MJRP em 2026-11-20 00:14: «a ideia do preço médio é para colecionadores como eu, ter uma estimativa de valor do seu inventory, podendo alterar os valores na mao, como hj já é, a questao agora é automatiza a obtencao do preço e se quiser vc edita».

Atualização, decidida pelo MJRP em 2026-11-21: «quero os dados persistidos sim e o botão serviria para atualizar valores» (a leitura do Discogs fica guardada no banco, com a data; o botão atualiza). F75, REQ-14 a REQ-16.

Comportamento: `behavior.md` § Inventário (os oito estados de `points_to`) · julgado: ainda não. O MJRP escolheu o protótipo `design/inception/inventory-value-v5.1.html` em 2026-11-20 01:20 («yep, a v5.1 é minha preferida tb!») e priorizou a construção às 01:32, mas não há registro dele em `info-arch.md` § Protótipos aprovados; por isso os critérios apontam para o que o app faz. Foram escritos em 2026-11-30, depois da entrega (em produção desde 2026-11-20; a leitura guardada, desde 2026-11-22), a pedido do MJRP («destrave e peça de novo»). O juízo dele sobre eles é o aceite.
Regras: R1 todo cartão do inventário diz o valor do CD e de onde ele veio, ou por que não há valor · R2 o que a pessoa escreve nunca é trocado por uma leitura · R3 cada álbum tem o link de compra no Discogs, na Amazon e na iMusic, sem marca de afiliado · R4 a leitura do Discogs fica guardada no item e o botão a atualiza · R5 a fonte do Discogs tem um interruptor: desligada, nada do Discogs aparece e o resto segue
AC:
- Given o inventário em grade, When a pessoa olha um cartão, Then vê as mesmas cinco linhas em todo cartão: o rótulo do valor («In my collection · worth» no que é dela, «Not mine yet · costs» no resto); a origem e o valor com «≈», ou o motivo de não haver valor e «—»; as duas médias; o rótulo das ações; e as ações  (R1 · ^inventory-value-card)
- Given um item que não é Owned, When a pessoa olha o cartão, Then a quinta linha tem «Discogs ↗», «Amazon ↗» e «iMusic ↗», cada um numa busca pelo artista, pelo título e por CD, em outra aba, sem marca de afiliado; Given um item Owned, When ela toca «Where to buy», Then a janela do álbum abre com os três links e a frase «The app earns nothing from these links today.»  (R3 · ^inventory-where-to-buy)
- Given itens com valor, When o inventário abre, Then a faixa sob o título mostra «Estimated value of what I own:» com «N of M owned albums have a value» e «To buy the rest:» com «N of M albums have a value»; um total sem nenhum valor mostra «—», não «$0.00»  (R1 · ^inventory-value-totals)
- Given um item com valor escrito pela pessoa e com leitura do Discogs, When o cartão é desenhado, Then o valor mostrado é o escrito, com «written by you»; Given um item sem valor escrito, When o cartão é desenhado, Then o valor é a leitura mais nova do Discogs, com a data, e essa leitura aparece ao abrir o inventário em outro aparelho da mesma conta  (R2, R4 · ^inventory-value-of-an-item)
- Given a fonte do Discogs ligada, When a pessoa toca «Update values», Then o app lê de novo, um álbum por vez, todo item sem valor escrito que não foi lido nas últimas seis horas, mostra «Reading values… n of N» com «Stop», muda cada cartão no lugar, não para pela falha de um álbum e diz no fim quantos foram lidos e por que os outros não  (R4 · ^inventory-value-update)
- Given o inventário aberto com itens que nunca tiveram leitura, When a tela aparece, Then nada é lido sozinho: um aviso diz «N albums are waiting for a value.» com «Read them now», que lê só esses  (R4 · ^inventory-value-update)
- Given a janela de um item do inventário, When ela abre, Then a seção «Estimated value» mostra os três estados do disco e «Mean of the three», a edição usada, quando foi lida, «Read again» e o campo «Write your own value»; com valor escrito, «You wrote this value. Reading values from Discogs never changes it.»  (R1, R2 · ^inventory-value-window)
- Given o campo do valor na janela, When a pessoa escreve algo que não é um número maior que zero, Then aparece «Write the value as a number above zero, for example 12.50.» e nada é gravado; When a leitura falha, Then a janela diz o que houve e «The value was not read.», com «Try again»  (R2 · ^inventory-value-window)
- Given a fonte do Discogs desligada, ou um visitante sem conta, When o inventário abre, Then não há «Update values», aviso, valor nem menção ao Discogs; o valor escrito à mão, os totais, a moeda, a ordem por valor e os links de compra das outras lojas seguem  (R5 · ^inventory-value-switch)
- Given o Discogs recusando a sugestão por estado do disco, When o valor é lido, Then o cartão mostra o menor preço à venda como «CD · lowest», a janela diz «Lowest price for sale on Discogs», e um aviso só explica as configurações de vendedor; a edição que ninguém vende mostra «None for sale on Discogs now» e «—» (saída decidida pelo agente, revisável pelo MJRP)  (R1 · ^inventory-value-lowest-for-sale)
Fora desta story: o preço lido da Amazon e da iMusic (sem fonte pública hoje); o programa de afiliados; vender e trocar entre colecionadores; escolher à mão a edição do Discogs.

## en

**As an album collector, I want to see what the CD of each album in my inventory costs and have the link to buy it, so that I decide what to buy and where.**

Origin: the MJRP's request of 2026-11-20 00:14.

Behavior: `behavior.md` § Inventário (the eight states in `points_to`) · judged: not yet. The MJRP chose the prototype `design/inception/inventory-value-v5.1.html` on 2026-11-20 01:20 and prioritized the build at 01:32, but there is no record of it in `info-arch.md` § Protótipos aprovados; so the criteria point to what the app does. They were written on 2026-11-30, after delivery (in production since 2026-11-20; the kept reading since 2026-11-22), at the MJRP's request. His judgment of them is the acceptance.
Rules: R1 every inventory card says what the CD is worth and where the value came from, or why there is none · R2 what the person writes is never replaced by a reading · R3 every album has the link to buy it on Discogs, Amazon and iMusic, with no affiliate tag · R4 the Discogs reading is kept on the item and the button updates it · R5 the Discogs source has a switch: off, nothing of Discogs shows and the rest goes on
AC:
- Given the inventory as a grid, When the person looks at a card, Then every card has the same five lines: the value label ("In my collection · worth" on what is hers, "Not mine yet · costs" on the rest); the origin and the value with "≈", or the reason there is no value and "—"; the two averages; the actions label; and the actions  (R1 · ^inventory-value-card)
- Given an item that is not Owned, When the person looks at the card, Then the fifth line has "Discogs ↗", "Amazon ↗" and "iMusic ↗", each a search by artist, title and CD, in another tab, with no affiliate tag; Given an Owned item, When she taps "Where to buy", Then the album window opens with the three links and the sentence "The app earns nothing from these links today."  (R3 · ^inventory-where-to-buy)
- Given items with a value, When the inventory opens, Then the strip under the title shows "Estimated value of what I own:" with "N of M owned albums have a value" and "To buy the rest:" with "N of M albums have a value"; a total with no value shows "—", not "$0.00"  (R1 · ^inventory-value-totals)
- Given an item with a value the person wrote and a Discogs reading, When the card is drawn, Then the value shown is the written one, with "written by you"; Given an item with no written value, When the card is drawn, Then the value is the newest Discogs reading, with its date, and that reading shows when the inventory opens on another device of the same account  (R2, R4 · ^inventory-value-of-an-item)
- Given the Discogs source on, When the person taps "Update values", Then the app reads again, one album at a time, every item with no written value that was not read in the last six hours, shows "Reading values… n of N" with "Stop", changes each card in place, does not stop when one album fails and says at the end how many were read and why the others were not  (R4 · ^inventory-value-update)
- Given the inventory open with items that never had a reading, When the screen shows, Then nothing is read on its own: a notice says "N albums are waiting for a value." with "Read them now", which reads only those  (R4 · ^inventory-value-update)
- Given the window of an inventory item, When it opens, Then the "Estimated value" section shows the three disc conditions and "Mean of the three", the edition used, when it was read, "Read again" and the field "Write your own value"; with a written value, "You wrote this value. Reading values from Discogs never changes it."  (R1, R2 · ^inventory-value-window)
- Given the value field in the window, When the person writes something that is not a number above zero, Then "Write the value as a number above zero, for example 12.50." shows and nothing is saved; When the reading fails, Then the window says what happened and "The value was not read.", with "Try again"  (R2 · ^inventory-value-window)
- Given the Discogs source off, or a visitor with no account, When the inventory opens, Then there is no "Update values", notice, value or mention of Discogs; the hand-written value, the totals, the currency, the order by value and the buy links of the other stores go on  (R5 · ^inventory-value-switch)
- Given Discogs refusing the suggestion by disc condition, When the value is read, Then the card shows the lowest price for sale as "CD · lowest", the window says "Lowest price for sale on Discogs", and one notice explains the seller settings; the edition nobody sells shows "None for sale on Discogs now" and "—" (a way out decided by the agent, open to the MJRP's review)  (R1 · ^inventory-value-lowest-for-sale)
Out of this story: the price read from Amazon and iMusic (no public source today); the affiliate programme; selling and trading between collectors; picking the Discogs edition by hand.
