# Tasks — Feature F119 · Plan: [[plan]]
**Approved**: MJRP, 2026-12-20 01:02 (via rápida)

## Pre-Implementation
- [x] TASK-00 o mapa de famílias e subgêneros, decidido pelo MJRP (01:02), e a regra do brasileiro (00:51) · implements:: REQ-01, REQ-02 · decidido:: sem protótipo; a tela julgada no navegador

## Implementation
- [x] TASK-01 `genreFamilies.js`: a tabela e `classifyGenre` · implements:: REQ-01, REQ-02
- [x] TASK-02 `genreOfItem`, o filtro e a contagem por gênero único · implements:: REQ-03
- [x] TASK-03 `groupByFamily` e a tela das famílias e subgêneros, com os textos · implements:: REQ-04
- [x] TASK-06 o mapa da planilha nova (Rock, Eletrônica, Hip Hop) e o Brasil como dado, `useGenreMap`, «Por gênero» no menu e a série por subgênero · implements:: REQ-01, REQ-02, REQ-04, REQ-05

## Verification
- [x] TASK-04 lint, tipos, suíte, orçamento de peso e a prova no navegador (`reports/evidence/F119/genre-families-run.txt`: 22 de 22 no Chromium; WebKit fica para o Mac) · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05

## Documentation
- [x] TASK-05 `behavior.md` § Inventário (^inventory-by-genre), `info-arch.md`, `docs/log.md` e a S-92 com `points_to` · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05
