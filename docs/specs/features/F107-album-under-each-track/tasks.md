# Tasks — Feature F107 · Plan: [[plan]]

## Implementation
- [x] TASK-01 o álbum e o ano embaixo de cada faixa · implements:: REQ-01 · `albumLineOf` (`public/js/screens/playlists/text.ts`), a propriedade `albumLine` de `public/js/ui/TrackRow.tsx`, `public/js/screens/playlists/PlaylistCards.tsx`, `PhoneParts.tsx` (`SubLine`), `Playlists.tsx` (`albumsOf`), `public/css/mobile/playlists.css` (`.phone-track__album`) · testes: `test/screens/playlists/albumUnderTrack.test.tsx` (12 casos: com ano, sem ano, sem álbum, a faixa das outras telas igual a antes, o celular); `test/screens/playlists/Playlists.sameAsBefore.test.tsx` compara as páginas que mudaram com `test/fixtures/playlistsAfterF107.json` e guarda que, tirada a linha do álbum, cada uma é a página de antes · no navegador (site construído, Chromium e WebKit, 1280 e 390): `reports/evidence/F107/album-under-track-run.txt` (42 de 42)

## Verification
- [x] TASK-02 lint e tipos (0 erros) · implements:: REQ-01, a suíte inteira (490 arquivos, 6763 testes) e o orçamento de peso no build de publicação (dentro, sem mudar os tetos: 208.268 B no script principal, teto 208.422 B) · mudança pequena, sem juiz, pela palavra permanente do MJRP para mudanças pequenas

## Documentation
- [ ] TASK-03 o passo retroativo da via rápida · implements:: REQ-01, antes do fecho da feature: spec, plan e tasks no molde do SDD e a tela descrita em `docs/specs/info-arch.md` (a variação B só existe no chat) · depois do OK do MJRP na tela
