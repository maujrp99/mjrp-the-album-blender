<!-- docs/specs/features/Fxx-slug/tasks.md — WHEN. Every TASK implements at least one REQ of the spec beside
     it; every REQ is implemented by at least one TASK. -->
# Tasks — Feature F64: Um caminho só, testado, para produção · Plan: [[plan]]
**Approved**: not a gate (via rápida; o MJRP julga)

> As tarefas como foram feitas em 2026-11-19, escritas depois (passo retroativo da via rápida). A marca `model::` diz a classe do trabalho (opus: desenho de código; sonnet: mecânico), como o molde pede.

## Pre-Implementation
- [x] lidos os dois scripts antigos, o `cloudbuild.yaml`, o `server/Dockerfile`, a automação, as três issues e os passos feitos à mão no `docs/log.md`; lida do serviço a origem da imagem em produção
- [x] ramo criado: `fix/f64-one-tested-way-to-production`
- [x] conferência cruzada da spec e do plano: feita no fecho — REQs da spec cobertos pelas tasks e plano preenchido, conferido em 2026-11-19

## Implementation
- [x] TASK-01 `scripts/lib/deploy-common.sh` e `scripts/deploy-site.sh`: publicar o site da `main` commitada, com `--dry-run` — commit `fca0108` · implements:: REQ-01, REQ-03 · model:: opus · rounds:: 2
- [x] TASK-02 `scripts/deploy-server.sh`: publicar o servidor da `main` commitada, com a subida local do contexto e `--dry-run` — commit `fca0108` · implements:: REQ-02, REQ-03 · model:: opus · rounds:: 2
- [x] TASK-03 uma receita da imagem: `cloudbuild.yaml` removido; `server/Dockerfile` em `node:26-slim` e `npm ci --omit=dev` — commit `fca0108` · implements:: REQ-04 · model:: opus · rounds:: 1
- [x] TASK-04 `scripts/deploy-prod.sh` e `scripts/deploy-backend.sh` removidos; `deploy:site`, `deploy:server` e as variantes `:dry-run` no `package.json` — commit `fca0108` · implements:: REQ-06 · model:: sonnet · rounds:: 1
- [x] TASK-05 `.github/workflows/ci.yml` (era `ci-firebase.yml`): só os testes unitários, em push e pull request, sem publicação — commit `fca0108` · implements:: REQ-05 · model:: opus · rounds:: 1

## Verification
- [x] TASK-06 os dois ensaios até o fim na `main` em `e54c80e` (493 testes), pasta temporária removida; recusa com a `main` suja e com o Client ID vazio; `reports/evidence/F64-one-tested-way-to-production/` · implements:: REQ-01, REQ-02, REQ-03 · model:: opus · rounds:: 1
- [x] TASK-07 o servidor no Node 26: subida local com as dependências do lockfile, ES256 com chave descartável, `cheerio` e `axios` carregados · implements:: REQ-04 · model:: opus · rounds:: 1
- [x] TASK-08 primeira publicação real com os scripts, do site e do servidor (com o Node 26) — site publicado por `npm run deploy:site` (`docs/log.md` 2026-11-19 16:31) e servidor por `npm run deploy:server` (2026-11-19 17:12, Node 24 pela ADR-0020, no lugar do 26) · implements:: REQ-01, REQ-02, REQ-04 · model:: opus · rounds:: 1
- [ ] TASK-09 a automação do GitHub roda uma vez e o job `unit-tests` passa · implements:: REQ-05 · model:: sonnet · waiting:: human — o push é do MJRP e a automação só roda no GitHub · action:: o MJRP faz o push; depois, abrir a aba de automação do repositório e conferir o resultado
  - 2026-11-30: a automação já rodou no GitHub (quatro vezes, a última em 2026-11-24, no push `order: ordem das features pelo MJRP`), e o job `unit-tests` falhou em todas; na última, o passo «Unit tests» parou em `test/ui/albumWindow/AlbumWindow.sameAsBefore.test.tsx`. Segue aberta: falta o job passar (conserto de agente; o push seguinte é do MJRP).
- [x] TASK-11 a aba aberta antes de uma publicação carrega a versão nova uma vez (`utils/staleBuild.js`, roteador) e a página sai com `Cache-Control: no-cache` (`firebase.json`) · implements:: REQ-07 · model:: opus · rounds:: 1

- [x] TASK-12 (fatia do lint, ramo `fix/f58-layers-and-lint-gate`) os erros de lint consertados, de 22 para 1, com teste antes onde o comportamento podia mudar: `no-useless-escape` 17 (`public/js/utils/NormalizationUtils.js`, `server/lib/normalize.js`, `server/lib/scrapers/besteveralbums.js`; `test/server/textCleaningPatterns.test.js` e `test/utils/NormalizationUtils.test.js`), `no-dupe-keys` 1 de 2 (`public/js/components/Icons.js`; `test/components/Icons.test.js`), `no-async-promise-executor` 1 (`public/js/services/AlbumLoader.js`; `test/services/AlbumLoader.test.js`), `no-case-declarations` 1 (`public/js/components/series/SeriesEventHandler.js`), `no-empty` 1 (`public/js/components/blend/BlendSeriesSelector.js`); os avisos mecânicos removidos, de 78 para 24 · implements:: REQ-08 · model:: opus · rounds:: 1
- [x] TASK-13 (fatia do lint) ligar o portão, pelo integrador, depois de juntar este ramo e o `fix/f70-small-defects`: (1) tirar a chave `sorting` duplicada de `public/js/controllers/InventoryController.js:44-47` (as duas são iguais) e conferir que `npx eslint .` termina com 0 erros; (2) em `.github/workflows/ci.yml`, antes de «Unit tests», o passo `npx eslint .`; (3) em `scripts/lib/deploy-common.sh`, a função `run_lint` (roda `npx eslint . --quiet` na cópia limpa e para com `die` quando falha), chamada em `scripts/deploy-site.sh` e `scripts/deploy-server.sh` logo depois de `install_root_dependencies`; (4) `npm run deploy:site:dry-run` e `npm run deploy:server:dry-run` até o fim; (5) trocar no manual e no cabeçalho do `eslint.config.mjs` a frase «não está ligado» · implements:: REQ-09 · model:: sonnet · rounds:: 1

## Documentation
- [x] fatia do lint: `docs/manual/00_Deployment_and_Setup.md` (seção 2.5), o cabeçalho do `eslint.config.mjs` e esta spec, plano e tarefas dizem o estado do lint em 2026-11-19
- [x] `docs/manual/00_Deployment_and_Setup.md` (seções 1 e 2), `.env.example` e as instruções em `.github/` descrevem o caminho único
- [x] spec, plano e tarefas escritos do que foi feito (passo retroativo, 2026-11-19)
- [x] `docs/specs/arch.md` e `docs/specs/tech-stack.md`: tirar os scripts antigos, o `cloudbuild.yaml` e o Node 18 das linhas de implantação (fora dos caminhos desta entrega; fica para a integração) — `arch.md` diz que o `cloudbuild.yaml` foi removido e descreve só os dois scripts; o Node do servidor é o 24
- [ ] TASK-15 fechar chamando a `mjrp-ensuring-sdd` antes do Done; só então `status: Done` (depende da TASK-09: a automação do GitHub rodar uma vez com o `unit-tests` passando; o aceite do MJRP não é tarefa, é dele no UAT depois do `Done`) · implements:: REQ-01 · model:: sonnet
- [ ] TASK-14 o que a trava do passo retroativo ainda cobra antes do `Done` (`python3 mjrp-scripts/retro_step_check.py . --staged` com a feature em `Done`, conferido em 2026-11-21): Reconferência visual: a feature mexeu na tela e não há relatório `visual-parity-recheck` nem nota de Touch ID (`mjrp-visual-ok`) que a cubra; Issues: a UAT-202 na docs/specs/uat.md não está `fixed (F64: <commit> · <teste ou passos → resultado>)` (o Status diz «open»). É trabalho de agente; nenhum item é do MJRP. O que falta de verdade é a reconferência visual independente (relatório `reports/audits/<data>-F64-visual-parity-recheck.md`, por quem não implementou, num navegador): nenhum merge traz nota de Touch ID. «Prototype: none» já está gravada na spec (MJRP, 2026-11-20 00:10). · implements:: REQ-01 · model:: opus
  - 2026-11-30: conferido de novo com a trava (`retro_step_check.py --staged`): ela já não cobra a reconferência visual (a do lote de 2026-11-21 cobre a feature: `reports/audits/2026-11-21-mjrpalbumblender-v0-shell-start-visual-parity-recheck.md`); cobra só a UAT-202 como `fixed (F64: <commit> · <teste ou passos → resultado>)` em `docs/specs/uat.md`, que é de quem conserta (`mjrp-debugging`).

## For the owner at UAT
- O MJRP confere uma publicação feita pelos scripts e dá o OK na UAT-202 e na UAT-22.
