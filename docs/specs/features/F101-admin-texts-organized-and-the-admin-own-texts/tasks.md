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
- [ ] TASK-04 a reconferência visual independente contra o protótipo aprovado · implements:: REQ-01, REQ-02, REQ-03

## Documentation
- [x] TASK-05 `docs/specs/info-arch.md` e `behavior.md` com a nova organização de Textos · implements:: REQ-01 · evidência: docs/specs/info-arch.md § «Construído · o que foi ao código (F101)», docs/specs/behavior.md § «Os Textos do Painel (F101)», docs/specs/design-system.md § Textos organizados (F101)
