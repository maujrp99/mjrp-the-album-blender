# Tasks — Feature F108: O Spotify acha «Black Rose: A Rock Legend» do Thin Lizzy · Plan: [[plan]]
**Approved**: not a gate (o contrato tem `gates: []`)

## Pre-Implementation
- [x] a causa achada antes do conserto (log de 2026-11-30 19:36) e a feature nascida na `main` (`4b3ae74`)

## Implementation
> Marcadas em 2026-12-01: o MJRP pediu o board inteiro em «Pronto para UAT» («atualize todo board»); a F108 foi registrada lá e as caixas, já com a evidência na linha, foram marcadas.

- [x] TASK-01 o Spotify acha «Black Rose: A Rock Legend» · implements:: REQ-01 · model:: sonnet · rounds:: 1 · evidência: commit `b056cfd` (`KNOWN_WRITINGS` e `IDENTITY_RULE_VERSION` 3 em `shared/albumIdentity.js`; `titlesToSearch` e `fieldValue` na busca do `SpotifyService`); `test/services/spotify/SpotifyAlbumBlackRose.test.js`, `test/shared/albumIdentityRules.test.js`, `test/server/spotifyAlbumIdentity.test.js`

## Verification
- [x] TASK-02 a reconferência visual independente: nenhuma tela mudou · implements:: REQ-01 · model:: opus · rounds:: 1 · evidência: `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f108.md` (passa, p0 0; capturas em `reports/evidence/F108/recheck/`), commit `33c6727`

## Documentation
- [x] TASK-03 o passo retroativo da via rápida: spec, plano e tarefas no molde, `behavior.md` (`^spotify-album-known-writing`), a declaração de cada documento · implements:: REQ-01 · model:: sonnet · rounds:: 1 · evidência: o fecho de 2026-12-01 neste ramo
