---
id: S-80
aliases: [S-80]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-04]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^apple-export-done]]", "[[behavior#^apple-export-failed]]", "[[behavior#^export-report-announced]]", "[[behavior#^spotify-export-unchecked]]"]
delivered_by: ["817cb01", "5bedb07", "6090bb5"]
---
# S-80 · Quando o Apple Music recusa a minha conta ou uma busca de faixa falha, quero que a exportação me diga o motivo verdadeiro e o que fazer, para que eu não pense que as minhas músicas não existem no Apple Music.

## pt-BR

Origem: a issue UAT-307, achada ao consertar a UAT-302 (F97): na exportação para o Apple Music, a busca de uma faixa no catálogo engole qualquer erro e devolve «nada», a mesma resposta de «o catálogo não tem»; com todas as buscas falhando, a exportação diz que nenhuma faixa foi encontrada. É o mesmo engano que a exportação para o Spotify tinha ([[S-79-know-why-the-spotify-export-failed]]). O MJRP, em 2026-11-23, sobre consertar o Apple Music: «2.sim». Ele exporta para o Apple Music: é o caminho de primeira classe ([[S-72-export-a-playlist-from-the-saved-playlists-screen]]).
Junto, a issue UAT-308: com o app em português, as frases que a exportação e o aviso de «carregamento em pausa» escrevem por conta própria ainda saem em inglês. Toda frase na tela vem do dicionário do idioma.
A F98 registra o conserto.

**Critérios de aceite** (do que o MJRP aprovou na tela com o Touch ID no merge da F98, 2026-11-24 15:47; estados `behavior#^apple-export-done`, `^apple-export-failed`, `^export-report-announced`):
- Dado um envio ao Apple Music em que uma busca de faixa falha (rede, erro 5xx, tempo esgotado), Quando o envio termina, Então a faixa aparece em «não foi possível conferir», separada das «não encontradas», e o resultado não tem título de sucesso.
- Dado que o Apple Music recusa a pessoa (sem assinatura, autorização revogada, 401 ou 403) em qualquer passo, Quando a recusa chega, Então o envio para e a janela diz que o Apple Music não permitiu para a conta, com o próximo passo, nunca «faixas não encontradas».
- Dado que nenhuma faixa pôde ser conferida, Quando o envio termina, Então nada é criado, a janela diz isso e oferece «Tentar de novo».
- Dado o app em português, Quando a exportação ou o aviso de pausa escrevem, Então toda frase sai em português, dos dicionários.
- Dado qualquer fim de envio, Quando o relatório aparece, Então um leitor de tela o anuncia e o foco vai para o título dele.

## en

**When Apple Music refuses my account or a track search fails, I want the export to tell me the real reason and what to do, so that I do not think my songs are missing from Apple Music.**

Origin: issue UAT-307, found while fixing UAT-302 (F97): the Apple Music catalogue search swallowed every error and answered «nothing», the same answer as «the catalogue has none», so an export whose searches all failed said no track was found. The MJRP, 2026-11-23, on fixing it: «2.sim». With it, issue UAT-308: with the app in Portuguese, the sentences the export and the «loading is paused» notice write by themselves were still in English. F98 registers the fix.

**Acceptance criteria** (from what the MJRP approved on screen with his Touch ID at the F98 merge, 2026-11-24 15:47):
- Given an Apple Music export where a track search fails, When it ends, Then the track is listed as «could not be checked», apart from «not found», and the result has no success title.
- Given Apple Music refuses the person at any step, When the refusal comes, Then the export stops and the window says Apple Music did not allow it for the account, with the next step, never «tracks not found».
- Given no track could be checked, When the export ends, Then nothing is created and the window says so with «Try again».
- Given the app in Portuguese, When the export or the paused-loading notice writes, Then every sentence is Portuguese, from the dictionaries.
- Given any end of an export, When the report shows, Then a screen reader announces it and the focus goes to its title.
