---
id: S-77
aliases: [S-77]
type: requirement
format: story
status: In progress
epic: "[[prd#^EP-10]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[info-arch#^f95-crate-seal]]", "[[info-arch#^f95-published-crate]]", "[[info-arch#^f96-phone-crate-row]]"]
delivered_by: ["5813f61", "188011d", "937f10f"]
---
# S-77 · Como quem chega à página de entrada do Album Blender, quero ver os álbuns dela como uma curadoria do The Album Blender, para que eu saiba que são uma escolha da casa e tenha vontade de ouvi-los.

## pt-BR

Origem: o MJRP, em 2026-11-23, sobre os álbuns da página de entrada (F80): «E pensando que esses albuns que temos na home, tenhamos alguma forma de deixar como indicacao/curadoria da semana do The Album Blender, o que acha? Acha que precisa prototipar?» O orquestrador respondeu que a ideia é boa, que «da semana» é uma promessa de trocar os álbuns toda semana e que «Seleção do Blender» diz o mesmo sem prazo, e recomendou uma rodada curta de protótipo com as duas formas; o MJRP respondeu: «2. faça».
Hoje os álbuns do caixote da página de entrada aparecem sem dizer por que estão ali. Nada está decidido sobre o nome, o rótulo, onde ele aparece nem de quanto em quanto tempo os álbuns mudam: são as perguntas da rodada de protótipo. A F95 registra o pedido.
Relacionadas: [[S-62-meet-the-album-blender-on-an-entry-page]] (a página de entrada, F80) e [[S-64-edit-the-site-content-from-an-admin]] (o dono escolhe no CMS os álbuns da página de entrada, F82 REQ-03 e REQ-11).

**Critérios de aceite** (do que o MJRP aprovou: o nome, 2026-11-23; a prévia da «Caixa», «2. Ótimo!», 2026-11-23; e em produção, «funcionou, ficou muito top!!!», 2026-11-24 10:11; estados `info-arch#^f95-crate-seal`, `^f95-published-crate`, `^f96-phone-crate-row`):
- Dada a página de entrada no computador com os álbuns reais, Quando ela abre, Então o selo «Na caixa do The Album Blender» aparece no canto da caixa, no lugar do rótulo dos álbuns fictícios.
- Dado o celular, Quando a pessoa chega ao fim da página, Então a fileira tem o mesmo nome, «Na caixa do The Album Blender».
- Dado um álbum indicado, Quando a pessoa toca «Ouça no Apple Music», Então chega à página do álbum no Apple Music.
- Dada uma caixa salva pelo dono no Painel, Quando a página carrega, Então mostra os álbuns dele; sem caixa publicada, ou com a leitura falhando, o conjunto fixo.
- Dada a página sem script ou com «reduzir movimento», Quando ela abre, Então lê-se inteira, nada se move e as capas reais seguem com o crédito.

## en

**As someone arriving at the Album Blender's entry page, I want to see its albums as a curation by The Album Blender, so that I know they are the house's pick and feel like listening to them.**

Origin: the MJRP's words of 2026-11-23 (above), and his «2. faça» to the orchestrator's recommendation of a short prototype round with both forms («of the week», which promises a weekly change, and «Blender's Selection», which says the same with no deadline). The name, the label, where it appears and how often the albums change are not decided; a prototype round comes first.

**Acceptance criteria** (from what the MJRP approved: the name, 2026-11-23; the «Caixa» preview; and in production, 2026-11-24 10:11):
- Given the entry page on the computer with the real albums, When it opens, Then the seal «In The Album Blender's crate» shows at the crate's corner, in place of the fictional-albums tag.
- Given the phone, When the person reaches the end of the page, Then the row carries the same name.
- Given a picked album, When the person taps «Listen on Apple Music», Then they reach the album's page on Apple Music.
- Given a crate the owner saved in the Painel, When the page loads, Then it shows his albums; with none published, or the read failing, the fixed set.
- Given the page without script or with reduced motion, When it opens, Then it reads whole, nothing moves and the real covers keep their credit.
