# Tasks — Feature F84: O sensor visual do projeto, com o Playwright · Plan: [[plan]]
**Approved**: pendente

## Pre-Implementation
- [x] o MJRP põe a F84 na «Priorizada»; o ramo vira `claude/f84-visual-sensor-with-playwright`

## Implementation
- [x] TASK-01 commitar o que já está montado: o Playwright, a configuração, `sensors.visual`, a exclusão no vitest, o manual · implements:: REQ-01 · model:: sonnet
- [x] TASK-02 conferir os 18 P0 par a par e acertar os seletores de região da Home · implements:: REQ-02 · model:: sonnet

## Verification
- [x] TASK-03 o doctor sem o A2; a suíte inteira passa; uma rodada do sensor com cada achado explicado · implements:: REQ-01 · model:: sonnet · rounds:: 1 · evidência (2026-11-25): o doctor lê o A2 sem achado («paridade visual declarada e alcançável», rodada de 2026-11-25 10:08); a bateria passou no trem de merge (`79f767d`); a rodada com cada achado explicado em `reports/evidence/F84/2026-11-21-sensor-findings.md` (`833bf91`)

- [ ] TASK-04 o que a trava do passo retroativo ainda cobra antes do `Done` (`python3 mjrp-scripts/retro_step_check.py . --staged` com a feature em `Done`, conferido em 2026-11-25): a S-66 sem `delivered_by:`, sem `points_to:` e sem critérios de aceite (Dado, Quando, Então); o `plan.md` § Documents Consulted sem declarar `constitution.md`, `arch.md`, `data-model.md`, `tech-stack.md`, `design-system.md`, `behavior.md` e `wiki` como «atualizado» ou «sem mudança»; a TASK-01 e a TASK-02 fechadas sem `rounds::`. É trabalho de agente (a `mjrp-syncing-docs` e a `mjrp-writing-reqs`); nenhum item é do MJRP · implements:: REQ-01 · model:: sonnet

## Documentation
- [x] o manual (`docs/manual/24_Test_Suite.md`) e a evidência em `reports/evidence/F84/`
