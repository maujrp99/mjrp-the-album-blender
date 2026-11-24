# Tasks — Feature F99: Fonte de ranking própria, criada conversando com a IA · Plan: [[plan]]
**Approved**: pendente (em esboço)

## Pre-Implementation
- [x] o protótipo da tela (chat à esquerda, prévia na série à direita), num comparador publicado, aprovado pelo MJRP · evidência: design/proposals/f99-ai-source/prototype-v1.html; info-arch.md § Protótipos aprovados; o MJRP, 2026-11-24 17:50: «1. Aprovado 2. Abas»
- [ ] a crítica da proposta de arquitetura e as três decisões do MJRP (§ 9)

## Implementation
- [ ] TASK-01 a linguagem das fontes, o validador único, o intérprete e o teste dourado da «equilibrada» (sem tela, sem IA) · implements:: REQ-03
- [ ] TASK-02 a tela do Painel: o chat e a prévia numa série de exemplo · implements:: REQ-01, REQ-02
- [ ] TASK-03 a rota de rascunho com IA no servidor (saída estruturada, validada) · implements:: REQ-03
- [ ] TASK-04 a ligação com o construtor de receitas e a fonte salva como fonte do ranking · implements:: REQ-04
