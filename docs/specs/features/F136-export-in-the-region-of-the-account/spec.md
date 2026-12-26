---
status: Done
lane: fast
complexity: 2
criticality: 2
solution_type: fix
fixes: ["UAT-364"]
imports: ["[[S-80-know-why-the-apple-music-export-failed]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F136: a busca e a exportação na mesma região, a da conta
**Approved**: via rápida. MJRP (2026-12-21 09:20, Brasília): «no Apple Music do Brasil nao tem encontrado o Lovehunter (Bonus Track Version) e na hora de exportar, fica sem as faixas do album ... o que vc propõe?». Às 09:46, depois do diagnóstico: «sim precisa usar a regiao da conta, a do browser poderia ser um fallback ... e a entrada tem que ser igual da saida, saca?»; às 09:47: «vamos de A+B+C entao».

## Summary
**A feature:** (A) Toda chamada ao catálogo da Apple usa a loja da conta assim que a pessoa autorizou (nesta visita ou antes); o navegador só vale antes disso. (B) Ao exportar para a Apple, só vão ids que a loja da conta vende; o de outra loja é trocado pela mesma gravação (ISRC) ou por uma busca pelo título com o álbum sem notas de edição. No Spotify, ISRC primeiro, depois título, artista e álbum sem edição, depois só título e artista, no mercado da conta. (C) O relatório da Apple lista as faixas «indisponíveis na sua região» e diz quantas «entraram na edição da sua região»: nada some em silêncio.

**Por quê:** A série guardava ids da loja da região do navegador, e a exportação os mandava à loja da conta: a Apple descartava as faixas que não vende ali, sem avisar.

**Como saber que funcionou:** Exportar para o Apple Music do Brasil uma playlist com faixas de «Lovehunter (Bonus Track Version)»: as faixas entram (na edição que a loja BR vende) ou aparecem como indisponíveis na região.

## Problem Statement
A busca de álbuns usava a região do idioma do navegador e nunca passava para a da conta; a série guardava ids da loja daquela região; a exportação para a Apple mandava esses ids sem perguntar se a loja da conta os vende, e a Apple descartava as faixas sem avisar. No Spotify, a busca filtrava pelo nome do álbum com a edição («Lovehunter (Bonus Track Version)»), que o Spotify pode não usar. O ISRC de cada faixa era lido e não era usado.

## Requirements
- [REQ-01] Toda chamada ao catálogo da Apple usa a loja da conta depois da autorização, e a do navegador só antes dela · fixes UAT-364
  verified_by:: `test/services/musickit/MusicKitAuth.region.test.js`
- [REQ-02] A exportação para o Apple Music manda só ids que a loja da conta vende; o de outra loja é trocado pela mesma gravação (ISRC) ou por uma busca com o álbum sem notas de edição; o relatório lista as indisponíveis e conta as trocadas · fixes UAT-364
  verified_by:: `test/services/musickit/AppleMusicExport.region.test.js`, `test/ui/AppleExportReport.region.test.tsx`
- [REQ-03] No Spotify, a busca da faixa tenta o ISRC, depois o álbum sem edição, depois sem o álbum, no mercado da conta · fixes UAT-364
  verified_by:: `test/services/spotify/SpotifySearchTrack.region.test.js`

## Observable States
- Janela de exportar, relatório do Apple Music: a lista ⚠ de indisponíveis e a linha ℹ de trocadas.

## Success Criteria
- `test/services/musickit/MusicKitAuth.region.test.js`: região da conta quando autorizado, do navegador antes.
- `test/services/musickit/AppleMusicExport.region.test.js`: id vendido vai como está; de outra loja trocado pelo ISRC ou pela busca sem edição; sem nada, «indisponível»; conferência que falha não muda o envio; recusa para.
- `test/services/spotify/SpotifySearchTrack.region.test.js`: ISRC primeiro, depois álbum sem edição, depois sem álbum, sempre `market=from_token`.
- `test/ui/AppleExportReport.region.test.tsx`: o relatório mostra as duas coisas só quando existem.
- O golden da gravação do MusicKit regravado, com a diferença descrita no cabeçalho do teste.

## Out of Scope
- Conferir depois de criada quantas faixas a playlist da Apple tem: a conferência antes de criar já separa o que a loja não vende, e a lista da biblioteca demora a aparecer.
- O id do Spotify que a faixa já carrega vai como está (o Spotify troca sozinho pela versão do mercado ao tocar).
- Guardar na série a região em que o álbum foi achado.

## Open Questions
- Nenhuma. O MJRP testou no Apple Music do Brasil em 2026-12-21 10:42: «funcionou!!».
