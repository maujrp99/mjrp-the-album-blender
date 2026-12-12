---
status: Done
lane: fast
solution_type: fix
fixes: ["UAT-361"]
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F108: O Spotify acha «Black Rose: A Rock Legend» do Thin Lizzy
**Approved**: not a gate (o contrato tem `gates: []`; via rápida, pedido do MJRP de 2026-11-30)

## Summary
**A feature:** A busca do álbum no Spotify acha «Black Rose: A Rock Legend» (Thin Lizzy, 1979), que o Spotify lista também como «Black Rose» e «Black Rose (Deluxe Edition)»; a busca deixa de mandar os dois-pontos do título dentro do texto da pesquisa e pede também os títulos que a regra conhece.

**Por quê:** Palavras do MJRP (2026-11-30): «verifique por que o algoritmo do Spotify não encontrou o álbum Black Rose do Thin Lizzy» (o cartão do álbum só tinha o selo do BestEverAlbums).

**Como saber que funcionou:** O álbum mostra o selo do Spotify e as faixas dele ganham a etiqueta verde na playlist.

## Problem Statement
Pedido do MJRP (2026-11-30): «verifique por que o algoritmo do Spotify não encontrou o álbum Black Rose do Thin Lizzy»; o cartão do álbum só tinha o selo do BestEverAlbums. A causa (log de 2026-11-30 19:36): o Spotify lista o álbum também como «Black Rose» e «Black Rose (Deluxe Edition)»; a regra de identidade recusa, de propósito, um álbum de título curto para um pedido de título longo; e a busca mandava os dois-pontos do título dentro de `album:`, onde «:» separa o campo do valor, e nunca pedia «Black Rose».

**Prototype**: none — nenhuma tela mudou: a reconferência independente comparou a tela de álbuns do ramo com a da `main`, a 1280 e 390 px (`reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f108.md`, passa); decidido pelo agente no passo retroativo de 2026-12-01, revisável.

## Requirements
- [REQ-01] A busca do Spotify acha o álbum pelo título curto quando o pedido usa o título longo, só para a escrita conhecida, sem confundir com outro álbum, um ao vivo ou um single · fixes S-74
  verified_by:: `test/services/spotify/SpotifyAlbumBlackRose.test.js`, `test/shared/albumIdentityRules.test.js`, `test/server/spotifyAlbumIdentity.test.js`, `test/architecture/albumIdentityRule.test.js`

## Observable States
Sem tela nova: o estado é de comportamento, `behavior.md` `^spotify-album-known-writing` — o álbum pedido com o título longo é achado no Spotify pelo título curto que a regra conhece, e o cartão ganha o selo do Spotify; nenhum outro álbum, ao vivo ou single é aceito no lugar.

## Success Criteria
- **REQ-01** · Dado «Thin Lizzy — Black Rose: A Rock Legend» numa série, Quando o app busca no Spotify, Então a busca pede também «Black Rose», sem os dois-pontos dentro de `album:`, e o álbum certo é aceito pela regra (escrita conhecida, `KNOWN_WRITINGS`); um álbum de outro artista, um ao vivo ou um single segue recusado.

## Out of Scope
Uma regra geral de título curto para título longo (a regra recusa de propósito; cada caso entra como fato em `KNOWN_WRITINGS`, com onde foi visto); as outras fontes (BestEverAlbums, Apple Music).

## Open Questions
Nenhuma.
