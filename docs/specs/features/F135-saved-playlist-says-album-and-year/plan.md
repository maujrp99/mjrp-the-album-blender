# Plan — Feature F135: a playlist salva diz o álbum e o ano de cada faixa · Spec: [[spec]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

Escrito em 2026-12-26, no fecho da via rápida, do código que está na main (d4dafb72).

## Architecture Approach
Só a tela das playlists salvas, com a mesma linha de faixa (`TrackRow`) da tela de playlists.

## Technical Design
- `public/js/screens/saved-playlists/seriesAlbums.ts`: os álbuns de uma série, dos carregados ou do `albumQueries` · REQ-01
- `BatchCard.tsx`, `PlaylistDetails.tsx`, `screens/playlists/text.ts`: a linha «Álbum · ano» e a comparação sem notas de edição · REQ-01

## Dependencies
F107 (a linha do álbum) e a regra de identidade de álbum (F68).

## Documents Consulted
- `docs/specs/info-arch.md`: atualizado (Playlists gravadas).
- `docs/specs/behavior.md`: atualizado (`^saved-track-album`, em 2026-12-26).
- `docs/specs/arch.md` e `docs/specs/data-model.md`: sem mudança.

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- Uma faixa de um álbum que a série não guarda mais fica sem o ano.

## Test plan
| REQ | O que prova | Onde |
|---|---|---|
| REQ-01 | Em Playlists › Salvas, cada faixa de uma playlist aberta, no cartão do lote e na janela do olho, diz «Álbum · ano» | `test/screens/saved-playlists/albumUnderSavedTrack.test.tsx`, `test/screens/saved-playlists/SavedPlaylists.sameAsBefore.test.tsx`, `reports/evidence/F135/saved-album-run.txt` |
