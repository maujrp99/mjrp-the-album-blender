# Plan — Feature F137: a exportação para o Apple Music mostra quanto já andou · Spec: [[spec]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

Escrito em 2026-12-26, no fecho da via rápida, do código que está na main (8e2762ab).

## Architecture Approach
O serviço de exportação já avisava cada passo; o passo `exporting` passa a levar a contagem, e a tela a desenha.

## Technical Design
- `services/AppleMusicExportService.js`: `done` e `total` no passo `exporting` · REQ-01
- `i18n/exportTexts.js` (`appleProgressText`, `appleProgressShare`), `ui/AppleFolderStep.tsx` (`ExportBar`), `ui/PlaylistExportWindow.tsx`: o texto e a barra · REQ-01

## Dependencies
F136 (a conferência das faixas, que é o que demora).

## Documents Consulted
- `docs/specs/behavior.md`: atualizado (o progresso do envio ao Apple Music).
- `docs/specs/info-arch.md`: atualizado (Exportar).
- `docs/specs/arch.md` e `docs/specs/data-model.md`: sem mudança.

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- «Tentar de novo» no relatório ainda não tem barra (fora de escopo no spec).

## Test plan
| REQ | O que prova | Onde |
|---|---|---|
| REQ-01 | Durante a exportação para o Apple Music, o botão diz «N de M faixas» (M é o total de todas as playlists) e uma barra embaixo dele enche junto | `test/ui/AppleExportProgress.test.tsx`, `test/services/musickit/AppleMusicExport.test.js`, `reports/evidence/F137/browser-proof.mjs` |
