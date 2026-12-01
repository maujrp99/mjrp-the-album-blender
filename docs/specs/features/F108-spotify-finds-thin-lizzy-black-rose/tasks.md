# Tasks — Feature F108: O Spotify acha «Black Rose: A Rock Legend» do Thin Lizzy · Plan: [[plan]]
**Approved**: not a gate (o contrato tem `gates: []`)

## Pre-Implementation
- [ ] a causa achada antes do conserto (log de 2026-11-30 19:36) e a feature nascida na `main` (`4b3ae74`)

## Implementation
> As caixas estão feitas (a evidência na linha), mas ficam desmarcadas: marcar a primeira «começa» a feature, e a trava do commit recusa começar uma feature da trilha Humano fora da «Priorizada» (F125). Quando o MJRP arrastar a F108 no board, marcam-se todas, com `rounds:: 1` nas tarefas, e a spec vai a `Done`.

- [ ] TASK-01 o Spotify acha «Black Rose: A Rock Legend» · implements:: REQ-01 · model:: sonnet · evidência: commit `b056cfd` (`KNOWN_WRITINGS` e `IDENTITY_RULE_VERSION` 3 em `shared/albumIdentity.js`; `titlesToSearch` e `fieldValue` na busca do `SpotifyService`); `test/services/spotify/SpotifyAlbumBlackRose.test.js`, `test/shared/albumIdentityRules.test.js`, `test/server/spotifyAlbumIdentity.test.js`

## Verification
- [ ] TASK-02 a reconferência visual independente: nenhuma tela mudou · implements:: REQ-01 · model:: opus · evidência: `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f108.md` (passa, p0 0; capturas em `reports/evidence/F108/recheck/`), commit `33c6727`

## Documentation
- [ ] TASK-03 o passo retroativo da via rápida: spec, plano e tarefas no molde, `behavior.md` (`^spotify-album-known-writing`), a declaração de cada documento · implements:: REQ-01 · model:: sonnet · evidência: o fecho de 2026-12-01 neste ramo
