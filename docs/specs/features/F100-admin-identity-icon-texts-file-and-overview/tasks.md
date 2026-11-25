# Tasks — Feature F100: O admin com identidade, ícone e aba, texto em arquivo e visão geral · Plan: [[plan]]
**Approved**: pendente (em esboço)

## Pre-Implementation
- [ ] o MJRP põe a F100 na ordem
- [ ] o kit do admin com o padrão de menu e o README (harness, pedido em 2026-11-24)
- [x] o protótipo do Painel no casco do kit, com as telas novas, num comparador, aprovado pelo MJRP · evidência: design/proposals/f100-admin/prototype-v1.html; info-arch.md § Protótipos aprovados; «2. aprovado» (2026-11-24 21:40)

## Implementation
- [x] TASK-01 o Painel no casco do kit, com as seções de hoje, sem perder o que já faz · implements:: REQ-01 · commit: «feat(F100): o Painel no casco do kit do admin» (ramo claude/f100-admin-identity-kit) · evidência: test/screens/admin/{TextsPanel,CratePanel,RecipesPanel}.test.tsx, adapter.test.ts · falta: a conferência no navegador, «Sair» no pé do menu (ADM-02, desenhado e não ligado: a saída mora em `shell/`, que só o `app.js` importa), «Última publicação» (OVW-02, sem lugar que a guarde) e «Descartar · Salvar» na barra do topo (ADM-04: o kit não dá esse lugar; ficam na seção)
- [x] TASK-02 Identidade e marca · implements:: REQ-02 · commit: «feat(F100): Identidade e marca no Painel» · evidência: test/screens/admin/IdentitySection.test.tsx · falta: «Trocar pelo nome» e «Enviar outra marca» (pedem marcador do nome e decisão de arquitetura)
- [x] TASK-03 Ícone e aba · implements:: REQ-03 · commit: «feat(F100): Ícone e aba no Painel» · evidência: test/screens/admin/TabSection.test.tsx, test/architecture/oneTabTitle.test.js, reports/evidence/F100/shell/browser-proof.txt · falta: «Enviar outro ícone» e as abas da página de entrada e do Painel
- [x] TASK-04 Texto em arquivo (.md) · implements:: REQ-04 · commit: «feat(F100): Texto em arquivo (.md) no Painel» · evidência: test/screens/admin/FileSection.test.tsx, reports/evidence/F100/shell/browser-proof.txt · diferença: «Trazer para o Painel» e depois «Salvar», em vez de «Pôr no ar»
- [x] TASK-05 Topo e menu (fica: o MJRP, 2026-11-24) · implements:: REQ-05 · em parte: os nomes das paradas e «Como fica» entregues (commit «feat(F100): Topo e menu no Painel, os nomes»; test/screens/admin/MenuSection.test.tsx) · falta, e por isso continua aberta: a ordem do menu (lugar publicado próprio, regra do banco, o casco do app lendo a ordem) · a ordem do menu entrou (commit «feat(F100): a ordem do menu»; `test/screens/admin/MenuSection.test.tsx`, `test/shared/content/identity.test.js`, `test/services/content/publishedIdentity.test.js`, `test/security/firestoreRules.emulator.js`); a regra do banco é rascunho até o MJRP publicar
