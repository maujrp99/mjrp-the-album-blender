# Plan — Feature F84: O sensor visual do projeto, com o Playwright · Spec: [[spec]]
**Approved**: pendente

## Architecture Approach
O kit do harness (`mjrp-scripts/visual_parity/`) com uma configuração do projeto em `test/visual/visual.config.mjs`. O trabalho já existe, sem commit, num worktree (`.claude/worktrees/agent-acfc7b768bff35219`, ramo `chore/visual-sensor-setup`): o gancho de nomes recusou o ramo, que precisa ser `claude/f84-<slug>` depois de a feature estar na «Priorizada».

## Technical Design
`@playwright/test` 1.63.0 (a versão do harness; a 1.56.1 não baixou o WebKit); `vitest.config.js` exclui `test/visual/**`; `sensors.visual` com `when: pre-merge`. As regiões da casca na configuração são as do app (`#header-container nav.top-nav`, `#app`, `footer.site-footer`), não as etiquetas genéricas; a rota da Home vem de `VISUAL_HOME_PATH` (padrão `/home`; `/start` depois da F85).

## Dependencies
O kit `mjrp-scripts/visual_parity/`.

## Documents Consulted
`reports/audits/2026-11-20-mjrpalbumblender-v0-f80-visual-parity-recheck.md`, `reports/audits/2026-11-21-mjrpalbumblender-v0-f79-visual-parity-recheck-2.md`.

Declarações do passo retroativo (conferidas nos commits que citam a F84, em 2026-12-01):
- `docs/specs/constitution.md` — sem mudança (nenhum padrão novo de código)
- `docs/specs/arch.md` — sem mudança (o sensor é ferramenta de verificação, não peça do app)
- `docs/specs/data-model.md` — sem mudança (nenhum dado)
- `docs/specs/tech-stack.md` — atualizado: a linha do `@playwright/test` 1.63.0, que faltava (commit desta arrumação, que cita a F84)
- `docs/specs/design-system.md` — sem mudança (o sensor compara com o que existe; não muda token nem peça)
- `docs/specs/behavior.md` — sem mudança (nada que a pessoa veja)
- `wiki` — sem mudança (nenhum commit que cita a F84 toca uma página da wiki do projeto)

## Risks & Considerations
Um sensor que acusa diferença falsa vira ruído e passa a ser ignorado: os seletores da Home precisam ser acertados antes de ele valer no pré-merge.
Os navegadores do Playwright moram num cache da máquina, comum a todos os projetos: `npx playwright install` sem nome de navegador remove as versões que outros projetos usam (aconteceu em 2026-11-21 com o WebKit 2215 do MJRPpersonal, já reposto por eles). Instalar sempre pelo nome (`npx playwright install chromium webkit`). Se o WebKit travar ao descompactar: baixar o zip da URL que o `--dry-run` mostra, descompactar numa pasta `webkit-<build>` e criar os marcadores `INSTALLATION_COMPLETE` e `DEPENDENCIES_VALIDATED` (relato da orquestradora do MJRPpersonal).

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-02 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
