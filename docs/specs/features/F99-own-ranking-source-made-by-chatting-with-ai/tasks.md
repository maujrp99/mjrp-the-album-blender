# Tasks — Feature F99: Fonte de ranking própria, criada conversando com a IA · Plan: [[plan]]
**Approved**: pendente (em esboço; a fatia 1 foi construída com as três decisões do MJRP de 2026-11-25 10:07)

## Pre-Implementation
- [x] o protótipo da tela (chat à esquerda, prévia na série à direita), num comparador publicado, aprovado pelo MJRP · evidência: design/proposals/f99-ai-source/prototype-v1.html; info-arch.md § Protótipos aprovados; o MJRP, 2026-11-24 17:50: «1. Aprovado 2. Abas»
- [x] a crítica da proposta de arquitetura e as três decisões do MJRP (§ 9) · evidência: `docs/log.md` 2026-11-25 10:07 («Sim, sim, sim para a fonte com IA»); a crítica em `reports/audits/2026-11-25-mjrpalbumblender-v0-architecture-critique-f99.md` (ramo `claude/f99-architecture-critique`, `f6c970c`): nenhum bloqueio, correções aplicadas na fatia 1 (plan.md § Technical Design)
- [ ] a ADR que emenda a ADR-0024 (fontes próprias são dados numa linguagem fechada; o CMS segue sem ligar código), com o aceite do MJRP

## Implementation
Fatia 1 (sem tela, sem IA), ramo `claude/f99-source-language`:
- [x] TASK-01a a linguagem `lang: 1` e o validador único, com mensagens claras de recusa e o que uma definição diz a quem gera (sinais lidos, enriquecimentos a esperar, «a faixa tem dado») · implements:: REQ-03 — feito: `shared/content/rankingSource.js`, `test/shared/content/rankingSource.test.js` · commit `7d5d82c`
- [x] TASK-01b a leitura dos sinais do álbum e o intérprete único, puro e determinístico, com a recusa em vez da troca calada e a porta de carregamento tardio · implements:: REQ-03 — feito: `public/js/ranking/trackSignals.js`, `DeclarativeRankingStrategy.js`, `index.js` (`createOwnRankingStrategy`), `test/ranking/DeclarativeRankingStrategy.test.js` (a tabela de significados S1 a S12 e o determinismo) · commit `7d5d82c`
- [x] TASK-01c o teste dourado: a «equilibrada» escrita na linguagem dá a mesma ordem que a de hoje na amostra dourada · implements:: REQ-03 — feito: `test/ranking/balancedAsSource.golden.test.js`, `test/fixtures/ranking-source/balancedGoldenSample.js` (16 álbuns) · commit `e125cc6`
- [x] TASK-01d os sensores: nada roda código de fora, um validador só, o intérprete carregado tarde por uma porta só · implements:: REQ-03 — feito: `test/architecture/rankingSourceIsData.test.js` · commit `e125cc6`

Fatias seguintes:
- [ ] TASK-02 a tela do Painel: o chat e a prévia numa série de exemplo · implements:: REQ-01, REQ-02
- [ ] TASK-03 a rota de rascunho com IA no servidor (saída estruturada, validada) · implements:: REQ-03
- [ ] TASK-04 a ligação com o construtor de receitas e a fonte salva como fonte do ranking (o registro de fontes; a receita com fonte recusada fica indisponível com aviso) · implements:: REQ-04
- [ ] TASK-05 a forma por pesos (`score`), se tiver uso: a tabela de significados dela (empate, álbum de uma faixa, pesos) e os testes, antes do validador · implements:: REQ-03

## Verification
- [x] TASK-06 a prova da fatia 1: o teste dourado passa nos 16 álbuns da amostra (mesmos lugares, mesmos títulos e, nos 5 álbuns próprios, mesmos ids); o teste de determinismo passa (duas execuções iguais byte a byte); um teste por linha da tabela de significados; a suíte inteira verde (450 arquivos, 6284 testes) · implements:: REQ-03
- [ ] TASK-07 a prova das fatias 2 a 4: no navegador, a tela a 1440 e 393 px (o chat, a prévia que muda a cada proposta, salvar, gerar uma playlist com a fonte na Mistura); a recusa visível de uma definição inválida; uma playlist guardada que não muda ao redefinir a fonte · implements:: REQ-01, REQ-02, REQ-03, REQ-04

## Documentation
- [ ] `docs/specs/arch.md` (o intérprete único e a leitura dos sinais, ao lado das estratégias de ranking), `data-model.md` (a linguagem `lang: 1`; o documento das fontes, na fatia 2), `behavior.md` e `info-arch.md` (a tela, nas fatias 2 e 4): no fecho
- A fazer fora desta feature: a ADR que emenda a ADR-0024 (acima, em Pre-Implementation); o defeito achado na «equilibrada» (a terceira regra que nunca decide, plan.md § Defeito achado) registrado como issue própria na `main`
