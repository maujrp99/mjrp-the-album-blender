---
status: Done
lane: fast
solution_type: fix
imports: ["[[S-80-know-why-the-apple-music-export-failed]]"]
fixes: ["UAT-307", "UAT-308"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F98: A exportação para o Apple Music diz por que falhou
**Approved**: not a gate (via rápida; o MJRP julga)

> **Via rápida.** O MJRP, 2026-11-23, sobre consertar a exportação para o Apple Music (issue UAT-307): «2.sim». Conserto de um defeito com causa confirmada: a construção parte deste resumo; os documentos se completam no passo retroativo, antes de a feature fechar.

## Summary
**A feature:** Quando o Apple Music recusa a conta de quem exporta, ou quando uma busca de faixa falha, a exportação diz o que aconteceu de verdade e o que fazer. «Faixa não encontrada» passa a valer só quando o Apple Music respondeu e não tinha a faixa. O fim da exportação aparece na própria janela de exportar, com «Tentar de novo». E toda frase da exportação e do aviso de «carregamento em pausa» sai no idioma do app.

**Por quê:** O MJRP exporta para o Apple Music: é o caminho de primeira classe. Hoje, uma queda de rede durante a busca faz a exportação dizer que as faixas não existem no Apple Music. É a mesma mentira que a exportação para o Spotify contava (UAT-302, F97). E, com o app em português desde 2026-11-23, parte das frases ainda sai em inglês.

**Como saber que funcionou:** Com a busca do Apple Music falhando, a janela diz «não foi possível conferir», separado de «não encontrada», e oferece «Tentar de novo». Com o Apple Music recusando a conta, a janela diz isso e o próximo passo, e nunca «faixas não encontradas». Uma exportação que deixou faixas de fora não tem título de sucesso. Com o app em português, nenhuma frase da exportação sai em inglês.

## Problem Statement
A issue UAT-307 (aberta em 2026-11-23 19:40 pelo construtor da F97): «Na exportação para o Apple Music, a busca de uma faixa no catálogo engole qualquer erro e devolve "nada" (`MusicKitCatalog.findTrackFromAlbum`), a mesma resposta de "o catálogo não tem"; com todas as buscas falhando, a janela diz que nenhuma faixa foi encontrada.» O MJRP, 2026-11-23, sobre consertar: «2.sim».

A issue UAT-308 (aberta em 2026-11-23 19:40 pelos juízes da F97 e da F81): com o app em português, ficam em inglês as frases que o serviço de exportação escreve por conta própria («No tracks found on Spotify», reconectar, limite de chamadas) e os avisos de «carregamento em pausa» (`holdNotice`).

No código (conferido na `main` em 2026-11-23; só leitura):
- `public/js/services/musickit/MusicKitCatalog.js` (`findTrackFromAlbum`, `findTrack`): toda falha da busca é escrita no console e devolvida como `null`.
- `public/js/services/AppleMusicExportService.js` (`_catalogIdsOf`): `null` vai para `notFound`; uma playlist sem nenhuma faixa vai para `empty` («No track was found in Apple Music»).
- `public/js/services/musickit/MusicKitLibrary.js` (`createOrGetFolder`): toda falha vira «a pasta não pôde ser criada», também a recusa da conta.
- O fim da exportação para o Apple Music aparece só em avisos que somem (`appleExportMessages`, 12 segundos), escritos em inglês dentro do serviço; não há «Tentar de novo».
- `public/js/services/SpotifyExportService.js` e `public/js/models/albumLoadState.js` (`holdNotice`) escrevem frases em inglês.
- A janela do Spotify dá o título «Export Complete!» a uma exportação que deixou faixas sem conferir (P2 do juiz da F97).

**Regras de texto, do MJRP:** o produto se chama «The Album Blender», inteiro, sem artigo antes em português; em português diz-se «álbum» e «álbuns», nunca «disco».

**Prototype**: none — conserto de comportamento: o relatório do Apple Music usa os mesmos quadros, listas e botões que a janela do Spotify já tem (decidido pelo agente, revisável: o MJRP julga a tela).

## Requirements
- [REQ-01] A busca de uma faixa no catálogo do Apple Music tem três respostas: achou, o catálogo não tem, não foi possível conferir. Uma faixa só conta como «não encontrada» quando o Apple Music respondeu e não tinha nenhuma; a busca que falhou (rede, erro 5xx, tempo esgotado) é contada e mostrada à parte, como «não foi possível conferir» · fixes S-80
  verified_by:: `test/services/musickit/AppleMusicExport.test.js`, `reports/evidence/F98/proof.md`
- [REQ-02] Quando o Apple Music recusa a pessoa (sem assinatura, autorização revogada, 401 ou 403 da API) em qualquer chamada da exportação (autorizar, ler ou criar a pasta, buscar, criar a playlist), a exportação para e a janela diz isso com o próximo passo. Nunca aparece como «faixas não encontradas» · fixes S-80
  verified_by:: `test/services/musickit/musicKitErrors.test.js`, `test/services/musickit/AppleMusicExport.test.js`, `test/ui/PlaylistExportWindow.test.js`
- [REQ-03] Quando nada pôde ser conferido, a janela diz isso e oferece «Tentar de novo» · fixes S-80
  verified_by:: `test/services/musickit/AppleMusicExport.test.js` (`nothingCreatedOf`), `test/ui/PlaylistExportWindow.test.js`
- [REQ-04] O fim da exportação para o Apple Music aparece na janela de exportar: o que foi criado, o que não foi, as faixas que faltaram e por quê. Um resultado parcial (faixas sem conferir) não tem título de sucesso: diz o que ficou de fora e oferece tentar de novo. Vale igual para a janela do Spotify · fixes S-80
  verified_by:: `test/ui/PlaylistExportWindow.test.js`, `test/ui/SpotifyExportWindow.test.js`, `reports/evidence/F98/proof.md`
- [REQ-05] O evento de uso `playlists_exported` leva, para o Apple Music, os mesmos valores de `reason` do Spotify (a conta recusada; nada pôde ser conferido) · fixes S-80
  verified_by:: `test/services/usage/eventsOfPlaylists.test.js`
- [REQ-06] Toda frase que os serviços de exportação (Spotify e Apple Music) e o aviso de «carregamento em pausa» escrevem vem dos dicionários, em inglês e em português: o serviço e o modelo devolvem um código e os dados, e quem mostra traduz. Um teste de guarda falha quando um deles devolve uma frase pronta · fixes S-80
  verified_by:: `test/architecture/exportsDoNotSpeak.test.js`, `test/i18n/exportTexts.test.js`
- [REQ-07] O texto da recusa do Spotify é verdadeiro para qualquer 403 e mantém o passo «peça para incluir o seu e-mail»; em inglês, «the list has only a few places» · fixes S-80
  verified_by:: `test/i18n/exportTexts.test.js`, `test/ui/SpotifyExportWindow.test.js`
- [REQ-08] Nas duas janelas, o resultado da exportação é anunciado a leitores de tela (`role="status"`) e o foco vai para o título do resultado quando ele aparece · fixes S-80
  verified_by:: `test/ui/SpotifyExportWindow.test.js`, `test/ui/PlaylistExportWindow.test.js` (`ReportHeading`)

## Observable States
O que foi construído, em `behavior.md` (a janela de exportar não tem estado próprio no `info-arch.md`):
- exportação completa, com a pasta e as faixas de cada playlist (`behavior#^apple-export-done`);
- a conta recusada pelo Apple Music, a autorização não dada, nada conferido, nada no catálogo e o resultado parcial sem título de sucesso (`behavior#^apple-export-failed`);
- as faixas «não conferidas» separadas das «não encontradas», nas duas janelas (`behavior#^spotify-export-unchecked`);
- o resultado anunciado e com o foco no título (`behavior#^export-report-announced`);
- português e inglês; 1280 px e 390 px; Chromium e WebKit.

## Success Criteria
- **REQ-01** · Dada uma busca no catálogo que falha, Quando o envio termina, Então a faixa conta como «não foi possível conferir», nunca como «não encontrada».
- **REQ-02** · Dado um 401 ou 403 (ou a recusa do MusicKit) em autorizar, na pasta, na busca ou ao criar a playlist, Então o envio para e a janela diz que o Apple Music não permitiu, com o próximo passo.
- **REQ-03** · Dado que nada pôde ser conferido, Então nada é criado, a janela diz isso e oferece «Tentar de novo».
- **REQ-04** · Dado o fim do envio ao Apple Music, Então a janela mostra o relatório (criadas, não criadas, não encontradas, não conferidas); um resultado parcial não tem título de sucesso, também na janela do Spotify.
- **REQ-05** · Dado um envio recusado ou sem nada conferido, Então o evento `playlists_exported` leva `reason` `refused` ou `unchecked`.
- **REQ-06** · Dado o app em português, Então toda frase da exportação e do aviso de pausa vem do dicionário, e o teste de guarda falha com uma frase pronta num serviço.
- **REQ-07** · Dado um 403 do Spotify, Então o texto da recusa vale para qualquer 403 e diz «the list has only a few places».
- **REQ-08** · Dado um relatório novo, Então ele é anunciado (`role="status"`) e o foco vai ao título.

Prova: `reports/evidence/F98/proof.md` (904 de 904 no navegador, MusicKit e Apple simulados).

## Out of Scope
A conta de desenvolvedor da Apple e a chave do MusicKit (são do dono); a exportação que atualiza uma playlist já criada (a decisão dele: cria nova); o carregamento de álbuns pelo Apple Music (outras chamadas do catálogo); as frases que outros serviços escrevem fora da exportação e do aviso de pausa; tornar o app do Spotify público.

## Open Questions
Nenhuma aberta com o MJRP.

**A conferir na construção (não é pergunta para ele):**
- **Os textos.** A redação em português e em inglês nasce nos dicionários e passa pela aprovação dele no Painel, como os outros textos do app.
- **O 403 do Spotify.** Se o corpo da resposta permite separar com segurança a recusa do modo de desenvolvimento dos outros 403; se não, o texto fica verdadeiro para qualquer 403.
