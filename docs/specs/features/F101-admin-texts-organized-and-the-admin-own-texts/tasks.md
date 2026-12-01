# Tasks — Feature F101: Os Textos do Painel organizados, com os textos do próprio admin e do menu · Plan: [[plan]]
**Approved**: o protótipo A2, pelo MJRP em 2026-11-25 20:41

## Pre-Implementation
- [x] a rodada de protótipo da seção Textos, com opções num comparador (`mjrp-designing-ui`), e a crítica de UX antes de ir ao MJRP · evidência: design/proposals/f101-texts/compare.html; reports/audits/2026-11-25-f101-texts-ux-audit.md, reports/audits/2026-11-25-f101-texts-a2-ux-audit.md
- [x] o MJRP aprova uma opção do protótipo · evidência: A2 (option-a2-side-list-b-index.html), «1. sim»; info-arch.md § Protótipos aprovados
- [x] o MJRP põe a F101 na ordem · evidência: commit c7285a8 (priority.md, Human-prioritized)

## Implementation
- [x] TASK-01 a navegação de Textos com hierarquia, no lugar das pílulas · implements:: REQ-01 · evidência: test/screens/admin/TextsOrganized.test.tsx · commit bfb1d58
- [x] TASK-02 os textos do próprio Painel em Textos · implements:: REQ-02 · evidência: test/screens/admin/TextsOrganized.test.tsx, test/services/content/panelTextsPublished.test.js · commit 7529d69
- [x] TASK-03 os textos do menu e da moldura em Textos, com um dono só para cada texto · implements:: REQ-03 · evidência: test/screens/admin/TextsOrganized.test.tsx · commit 5275be7

Prova no navegador das três tasks (REQ-01, REQ-02, REQ-03), no site construído, em Chromium e WebKit, a 1280 e a 390: `reports/evidence/F101/texts/browser-proof.txt` (148 de 148), roteiro em `reports/evidence/F101/texts/proof.mjs` · commit 1668531

## Verification
- [ ] TASK-04 a reconferência visual independente contra o protótipo aprovado · implements:: REQ-01, REQ-02, REQ-03 · rounds:: 2 · falta: o passo retroativo do plano (seções do molde) para fechar a feature · evidência: a primeira passada reprovou por dois P2 (UAT-347, UAT-348), consertados em bf55e1d; a segunda passada passou (0 P0 · 0 P1 · 0 P2), `reports/audits/2026-12-01-mjrpalbumblender-v0-visual-parity-recheck-f101-uat347-348.md`, ecc6ac1
  - 2026-11-30: a reconferência foi feita por um juiz separado em 2026-11-25 21:37 (`reports/audits/2026-11-25-mjrpalbumblender-v0-visual-parity-recheck-f101.md`): 0 P0, 0 P1, veredito `fail` por dois P2, a UAT-347 (caixas de marcar) e a UAT-348 (respiro na folha do celular), as duas ainda em `fixing (F101)`. Segue aberta até o conserto das duas e a segunda passada (trabalho de agente).
  - 2026-12-01: as duas consertadas no ramo `claude/f101-fix-uat-347-348`, commit bf55e1d (`public/css/admin-skin.css`; teste `test/screens/admin/textsSkin.test.ts`; no navegador `reports/evidence/F101/fix-uat-347-348/verify-proof.txt`, 12 de 12), UAT-347 e UAT-348 em `fixed (F101: bf55e1d …)`. Falta a segunda passada do juiz independente, que fecha as duas e esta task.

## Documentation
- [x] TASK-05 `docs/specs/info-arch.md` e `behavior.md` com a nova organização de Textos · implements:: REQ-01 · evidência: docs/specs/info-arch.md § «Construído · o que foi ao código (F101)», docs/specs/behavior.md § «Os Textos do Painel (F101)», docs/specs/design-system.md § Textos organizados (F101)
