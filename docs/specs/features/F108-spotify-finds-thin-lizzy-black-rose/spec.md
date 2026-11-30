---
status: Draft
lane: fast
solution_type: fix
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F108: O Spotify acha «Black Rose: A Rock Legend» do Thin Lizzy

## Summary
**A feature:** A busca do álbum no Spotify acha «Black Rose: A Rock Legend» (Thin Lizzy, 1979), que o Spotify lista também como «Black Rose» e «Black Rose (Deluxe Edition)»; a busca deixa de mandar os dois-pontos do título dentro do texto da pesquisa e pede também os títulos que a regra conhece.

**Por quê:** Palavras do MJRP (2026-11-30): «verifique por que o algoritmo do Spotify não encontrou o álbum Black Rose do Thin Lizzy» (o cartão do álbum só tinha o selo do BestEverAlbums).

**Como saber que funcionou:** O álbum mostra o selo do Spotify e as faixas dele ganham a etiqueta verde na playlist.

## Requirements
- [REQ-01] A busca do Spotify acha o álbum pelo título curto quando o pedido usa o título longo, só para a escrita conhecida, sem confundir com outro álbum, um ao vivo ou um single · fixes S-74
