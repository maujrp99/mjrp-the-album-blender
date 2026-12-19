# Tasks — Feature F114 · Plan: [[plan]]
**Approved**: MJRP, 2026-12-19 19:02.

## Implementation
- [x] TASK-01 a barra nova e os ícones · implements:: REQ-01, REQ-02, REQ-03, REQ-04
- [x] TASK-02 Playlists: barra, seta da série, recolher tudo, lixeira neutra · implements:: REQ-05
- [x] TASK-03 Album Series: barra, recolher no ícone, ações neutras · implements:: REQ-06
- [x] TASK-04 Acervo do computador · implements:: REQ-07

- [x] TASK-08 vários valores por grupo (barra, modelos, Album Series) · implements:: REQ-10

## Verification
- [x] TASK-05 suíte, `tsc`, `eslint`, `doctor.py` · implements:: REQ-01..REQ-07
- [x] TASK-06 prova no navegador (Chromium, 1280 e 390) · implements:: REQ-01..REQ-07
- [ ] TASK-07 o MJRP confere no Mac (WebKit) · waiting:: human

Evidence: TASK-06 — `reports/evidence/F114/mauctus-bar-run.txt` (27 de 27, Chromium 1280 e 390), capturas na mesma pasta. TASK-05 — suíte sem as falhas da F114 (o teste de tempo de `test/server/rankingPipeline.test.js` já falhava na main), `tsc` e `eslint` limpos, doctor só com I5 (configuração do clone da nuvem).
