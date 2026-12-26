---
status: Done
lane: fast
complexity: 1
criticality: 1
solution_type: fix
fixes: ["UAT-363"]
imports: []
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F135: a playlist salva diz o álbum e o ano de cada faixa
**Approved**: via rápida. MJRP (2026-12-21 09:20, Brasília), com o print de Playlists › Salvas: «Na playlist tb precisa aparecer o album e ano».

## Summary
**A feature:** Em Playlists › Salvas, as faixas de uma playlist aberta (no cartão do lote e na janela do olho) diziam só o título. Agora dizem, embaixo do título, «Álbum · ano», como a tela de playlists já diz desde a F107 (mesma linha, mesmo cinza, mesmo `TrackRow`). O ano vem dos álbuns da série já carregados; quando não estão, do que a série guarda de cada álbum (`albumQueries`: título, ano, id da Apple). Nada é pedido à rede. A faixa que traz uma edição («Lovehunter (Bonus Track Version)») acha o álbum que a série guarda sem ela («Lovehunter»): o título é comparado também sem as notas de edição (`titleWithoutEditionNotes`, a mesma regra da identidade de álbum).

**Por quê:** Sem o álbum, a playlist salva não diz de onde veio cada faixa, e a tela de playlists diz.

**Como saber que funcionou:** Abrir um lote salvo e uma playlist: cada faixa mostra «Álbum · ano» embaixo do título.

## Problem Statement
A tela de playlists diz o álbum e o ano sob cada faixa desde a F107; a playlist salva dizia só o título.

## Requirements
- [REQ-01] Em Playlists › Salvas, cada faixa de uma playlist aberta, no cartão do lote e na janela do olho, diz «Álbum · ano»; o ano vem dos álbuns carregados, senão do que a série guarda, sem pedido à rede; a faixa com nota de edição acha o álbum guardado sem ela · fixes UAT-363
  verified_by:: `test/screens/saved-playlists/albumUnderSavedTrack.test.tsx`, `test/screens/saved-playlists/SavedPlaylists.sameAsBefore.test.tsx`, `reports/evidence/F135/saved-album-run.txt`

## Observable States
- Playlists › Salvas (`/saved-playlists`), no computador: a playlist aberta dentro do lote e a janela do olho.

## Success Criteria
- `test/screens/saved-playlists/albumUnderSavedTrack.test.tsx`: o ano vem do `albumQueries`; a edição acha o álbum sem ela; o cartão aberto mostra «Lovehunter (Bonus Track Version) · 1979».
- `SavedPlaylists.sameAsBefore`: tirada a linha do álbum, a tela é a de antes.

## Out of Scope
- A disponibilidade por região na exportação (proposta à parte, no mesmo pedido).

## Open Questions
- Nenhuma.
