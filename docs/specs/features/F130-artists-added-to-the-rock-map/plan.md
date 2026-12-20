# Plan — Feature F130 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 10:57 (via rápida)

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| Os três artistas nos subgêneros do Rock | `shared/content/genreMap.js` | REQ-01, REQ-02, REQ-03 |
| O gerador do mapa guarda os artistas novos (`EXTRA`) | `/mnt/project-files/acervo-genero/make-genre-map.py` | REQ-01, REQ-02, REQ-03 |

## Test plan
- REQ-01 e REQ-02: os discos dos sete artistas com os nomes da Wikipedia caem nos lugares dos prints. `test/models/genreArtistsOfTheMap.test.js`
