---
status: Done
lane: fast
complexity: 1
criticality: 1
solution_type: fix
fixes: ["UAT-365"]
imports: ["[[S-80-know-why-the-apple-music-export-failed]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F137: a exportação para o Apple Music mostra quanto já andou
**Approved**: via rápida. MJRP (2026-12-21 10:42, Brasília), depois de testar a F136 no Apple Music BR: «funcionou!! com um caveat, enqto está processando a exportacao falta um indicador de progresso, pq demora um pouco».

## Summary
**A feature:** Enquanto confere as faixas, o botão «Exportar» diz «Exportando <playlist>... N de M faixas» (M é o total da exportação inteira, todas as playlists) e uma barra laranja embaixo dele enche junto. Antes da contagem (conectando, autorizando, pasta) o botão diz o passo, sem barra; no relatório, a barra some.

**Por quê:** Com a F136, cada faixa de outra loja é conferida e buscada de novo: uma playlist de 142 faixas leva um tempo, e o botão parado em «Exportando...» parecia travado.

**Como saber que funcionou:** Exportar uma playlist grande para o Apple Music: o número sobe e a barra enche até o relatório.

## Problem Statement
O passo «exporting» só dizia o nome da playlist, uma vez por playlist; nada mudava enquanto as faixas eram conferidas.

## Requirements
- [REQ-01] Durante a exportação para o Apple Music, o botão diz «N de M faixas» (M é o total de todas as playlists) e uma barra embaixo dele enche junto; antes da contagem o botão diz o passo, sem barra; no relatório a barra some · fixes UAT-365
  verified_by:: `test/ui/AppleExportProgress.test.tsx`, `test/services/musickit/AppleMusicExport.test.js`, `reports/evidence/F137/browser-proof.mjs`

## Observable States
- Janela de exportar para o Apple Music, passo da pasta, durante a exportação: o texto com a contagem e a barra (`data-apple-export-bar`, `role="progressbar"`).

## Success Criteria
- `test/ui/AppleExportProgress.test.tsx`: a contagem vai de 0 a M pela exportação inteira; o texto e a fração; a barra aparece com a contagem, enche e some no fim.
- Golden do MusicKit regravado: só as linhas de `progress` mudaram (cabeçalho de `AppleMusicExport.recording.test.js`).
- Chromium 1280 e 390: `reports/evidence/F137/`.

## Out of Scope
- A barra no «Tentar de novo» do relatório (segue com o texto).
- O Spotify, que já tinha barra própria.

## Open Questions
- Nenhuma.
