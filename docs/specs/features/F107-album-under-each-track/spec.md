---
status: In Progress
lane: fast
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F107: O álbum embaixo de cada faixa da playlist

## Summary
**A feature:** Na tela das playlists de uma série, cada faixa mostra embaixo do nome, em letra menor, itálica e cinza, o álbum de onde veio e o ano: «Jailbreak · 1976».

**Por quê:** Palavras do MJRP (2026-11-30): «quando mostra as faixas aqui daria pra mostrar o álbum embaixo das faixas com fonte menor e de repente em itálico?»; das quatro variações mostradas, «vamos com B» (itálico com o ano).

**Como saber que funcionou:** Ele abre uma playlist e sabe de que álbum é cada faixa sem sair da lista.

## Requirements
- [REQ-01] Cada faixa da playlist mostra embaixo do nome o álbum e o ano («<álbum> · <ano>»), menor, itálico e cinza; sem o ano conhecido, só o álbum · fixes S-74
  verified_by:: `test/screens/playlists/albumUnderTrack.test.tsx`; `test/screens/playlists/Playlists.sameAsBefore.test.tsx`; `reports/evidence/F107/album-under-track-run.txt` (42 de 42, Chromium e WebKit, a 1280 e a 390 px)
