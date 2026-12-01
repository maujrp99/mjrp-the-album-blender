# Plan — Feature F108: O Spotify acha «Black Rose: A Rock Legend» do Thin Lizzy · Spec: [[spec]]
**Approved**: not a gate (o contrato tem `gates: []`; via rápida)

## Architecture Approach
Nenhuma peça nova: a regra única de identidade do álbum (`shared/albumIdentity.js`, arch.md § Uma regra só para dizer que é o mesmo álbum) ganha um fato na lista das escritas conhecidas, e a busca do Spotify pede cada título que a regra manda pedir.

## Technical Design
Como foi construído (commit `b056cfd`, ramo `claude/f108-spotify-black-rose`):
- `shared/albumIdentity.js`: em `KNOWN_WRITINGS`, Thin Lizzy «Black Rose: A Rock Legend» = «Black Rose», com onde foi visto; `IDENTITY_RULE_VERSION` passa de 2 a 3 (um «não tem» carimbado com a versão antiga deixa de valer).
- `public/js/models/askedAlbum.js` e `public/js/services/SpotifyService.js`: a busca pede, do mais estreito ao mais largo, cada título de `titlesToSearch` (o título sem notas de edição, depois as outras escritas conhecidas), o título como escrito e os álbuns do artista; `fieldValue` tira aspas, parênteses e o «:» do valor de um campo da busca.
- Testes: `test/services/spotify/SpotifyAlbumBlackRose.test.js` (com a resposta gravada `test/fixtures/spotify/thin-lizzy-black-rose.json`), `test/shared/albumIdentityRules.test.js`, `test/server/spotifyAlbumIdentity.test.js`, `test/architecture/albumIdentityRule.test.js`; o corpus dourado regravado na linha do caso.

## Dependencies
F55 e F68 (a regra única de identidade do álbum); F69 (a popularidade do Spotify).

## Documents Consulted
`docs/specs/arch.md` § Uma regra só para dizer que é o mesmo álbum; `shared/albumIdentity.js`; as páginas públicas do catálogo do Spotify (2026-11-30).

Declaração dos documentos (passo retroativo, 2026-12-01):
- `behavior.md` — atualizado: `^spotify-album-known-writing`
- `arch.md` — sem mudança (a seção da regra já descreve `KNOWN_WRITINGS` e `titlesToSearch`; a F108 acrescenta um fato à lista)
- `data-model.md` — sem mudança
- `tech-stack.md` — sem mudança
- `constitution.md` — sem mudança
- `design-system.md` — sem mudança (nenhuma tela mudou)
- `wiki` — sem mudança

## Risks & Considerations
- Uma escrita conhecida vale só para o artista e os títulos listados: não abre a porta a um álbum curto qualquer.
- A versão nova da regra invalida os «não tem» guardados com a versão antiga: alguns álbuns são perguntados de novo uma vez.
