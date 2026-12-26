# Plan — Feature F136: a busca e a exportação na mesma região, a da conta · Spec: [[spec]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

Escrito em 2026-12-26, no fecho da via rápida, do código que está na main (8e3cf1e7).

## Architecture Approach
A região vira uma pergunta só (`MusicKitAuth.getStorefront`), usada pela busca e pela exportação. A conferência fica no serviço de exportação, antes de criar a playlist.

## Technical Design
- `services/musickit/MusicKitAuth.js` (`getStorefront`) · REQ-01
- `services/musickit/MusicKitCatalog.js` (`availableSongs`, `sameRecordingInStore`), `services/AppleMusicExportService.js` (`_catalogIdsOf`), `ui/AppleExportReport.tsx` · REQ-02
- `services/SpotifyService.js` (`searchTrack`) · REQ-03

## Dependencies
F98 (o relatório da exportação para a Apple) e F97 (a do Spotify).

## Documents Consulted
- `docs/specs/behavior.md`: atualizado (a mesma região na entrada e na saída).
- `docs/specs/info-arch.md`: atualizado (Exportar).
- `docs/specs/arch.md`: atualizado (a região da conta, em 2026-12-26).
- `docs/specs/data-model.md`: sem mudança.

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- Se a conferência da loja falha, os ids seguem como antes, e a Apple pode descartar faixas sem avisar.

## Test plan
| REQ | O que prova | Onde |
|---|---|---|
| REQ-01 | Toda chamada ao catálogo da Apple usa a loja da conta depois da autorização, e a do navegador só antes dela | `test/services/musickit/MusicKitAuth.region.test.js` |
| REQ-02 | A exportação para o Apple Music manda só ids que a loja da conta vende | `test/services/musickit/AppleMusicExport.region.test.js`, `test/ui/AppleExportReport.region.test.tsx` |
| REQ-03 | No Spotify, a busca da faixa tenta o ISRC, depois o álbum sem edição, depois sem o álbum, no mercado da conta | `test/services/spotify/SpotifySearchTrack.region.test.js` |
