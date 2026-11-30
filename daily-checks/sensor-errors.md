# Erros bloqueantes -- historico

> O erro em si ja bloqueia o `doctor`/`stop_gate` ao vivo; este arquivo so registra QUANDO cada um apareceu e foi corrigido, pra dar pra ver o que fica se repetindo.

<!-- sensor:doctor:start -->
### doctor.py (erros correntes)

**Abertos**

| Desde | Item |
|---|---|
| 2026-11-19 | [F1] MEMORY.md: o ## Now para em 2026-11-30 18:13, a última entrada do docs/log.md é de 2026-11-30 19:40 — atualize o ## Now com o estado de agora (S-61) |
| 2026-11-24 | [I5] a cópia do kit do admin 1.0.1 foi mexida neste projeto (1): o sensor herdado do kit test/admin-kit/check.mjs chega e nada o roda: declare-o em `sensors:` do contrato (`admin_kit: "node <tools_path>/check.mjs --ui <ui_path> --core <core_path> --root <tools_path> --project . --skin <skin> [--no-complexity-exceptions]"`). O kit não se edita aqui: edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit --version X.Y.Z` neste projeto |
| 2026-11-24 | [A1] sensor 'board_states' reprovou (exit 1):   … e mais 3 |
| 2026-11-30 | [I4] CLAUDE.md local existe — o AGENTS.md é o único arquivo de instruções: leve o conteúdo dele ao AGENTS.md e apague-o |
| 2026-11-30 | [I5] 1 arquivo(s) vendorizado(s) DIVERGENTE(S) da fonte: mjrp-scripts/structure_rules.json — rode `new_project.py --refresh-kernel <pasta>` |
| 2026-11-30 | [F1] 19 entrada(s) do log.md fora do formato '## [AAAA-MM-DD HH:MM] tipo — título' (ex.: '## [2026-11-30 19:20] docs — F107 born on main: the album (and year) u') — sem o prefixo, o log deixa de responder por data e por grep |
| 2026-11-30 | [A1] sensor 'test' reprovou (exit 1): ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯ |
| 2026-11-30 | [A1] sensor 'sdd_shape' reprovou (exit 1): sdd_shape_check: 1 feature(s) FECHADA(S) fora do molde do SDD - escreva a seção (molde: mjrp-skills/mjrp-sw-factory/buil |
| 2026-11-30 | [I6] feature-track@2: falta lane: e solution_type: no frontmatter de cada feature (as duas vias e o tipo) — 1 arquivo(s) de docs/specs/features/*/spec.md sem `fixes:` no frontmatter (F108-spotify-finds-thin-lizzy-black-rose); CM-0083 consta em `conformance.applied`, mas a checagem reprova (exigido desde 2026-10-13, nasceu de auditoria de lacunas do fin-control, 2026-10-13 (kernel instalado, doctor verde, artefatos canônicos ausentes); F11 do Control Center já declara `track: Fix`; v2: decisão do MJRP de 2026-10-25 12:23 — o `track:` virou dois campos, `lane` (a via do PDLC v12: standard | fast) e `solution_type` (o tipo: feature | fix)) → rode mjrp-specifying-sdd-artifacts (nota CM-0083) · erro |
| 2026-11-30 | [I6] evidence-folder@4: falta reports/evidence/<TASK-ID>/ (a evidência de cada feature mora ali, não só a pasta) — a evidência não mora em reports/evidence/<TASK-ID>/: docs/specs/features/F93-feature-toggles-in-the-cms/tasks.md: cita `reports/evidence/F93/browser-proof-signed-in.txt`, que não está no disco: a evidência foi para outro lugar ou nunca foi gravada -> mjrp-implementing-tasks | docs/specs/features/F98-apple-music-export-says-why-it-failed/tasks.md: cita `reports/evidence/F98/raw/golden`, que não está no disco: a evidência foi para outro lugar ou nunca foi gravada -> mjrp-implementing-tasks; lista inteira: `python3 mjrp-scripts/evidence_folder_check.py .`; CM-0080 consta em `conformance.applied`, mas a checagem reprova (exigido desde 2026-10-13, nasceu de auditoria de lacunas do fin-control, 2026-10-13 (kernel instalado, doctor verde, artefatos canônicos ausentes)) → rode mjrp-implementing-tasks (nota CM-0080) · erro |
| 2026-11-30 | [I6] product-structure@15: falta a estrutura de produto que o Control Center mostra (resultados, épicos, releases, stories no Board, features e UAT) — o Control Center não mostra o produto inteiro: [Delivery] docs/specs/features/F104-duplicate-a-recipe-from-the-list/spec.md:10: F104: o `## Summary` não está em três parágrafos (**A feature:** · **Por quê:** · **Como saber que funcionou:**): falta **Como saber que funcionou:** → mjrp-specifying-sdd-artifacts | [Delivery] docs/specs/features/F105-save-publishes-without-a-confirm-step/spec.md:10: F105: o `## Summary` não está em três parágrafos (**A feature:** · **Por quê:** · **Como saber que funcionou:**): falta **Como saber que funcionou:** → mjrp-specifying-sdd-artifacts | [Delivery] docs/specs/features/F106-ingredients-and-seasonings/spec.md:10: F106: o `## Summary` não está em três parágrafos (**A feature:** · **Por quê:** · **Como saber que funcionou:**): falta **Como saber que funcionou:** → mjrp-specifying-sdd-artifacts; lista inteira: `python3 mjrp-scripts/product_structure_check.py .`; CM-0106 consta em `conformance.applied`, mas a checagem reprova (exigido desde 2026-10-14, nasceu de o Board vazio do fin-control, 2026-10-14 19:57 (épicos certos, nenhum ^REL nem planned_for; o releases@1 só pedia algum ^REL) · v7 (2026-10-18): o PRD (§ Entregue) é cruzado com o status: dos specs (avisos entregue_status_mismatch e entregue_done_not_cited); auditoria do pedroso-incorp, 2026-10-18, ponto 4 · v8 (2026-10-18): o nome do épico na tabela do PRD é exigido como a tela o lê (`epic_name_missing`, uma lacuna por linha) — no MJRPpersonal a tela mostrava «EP-01 · OUT-03» em todo épico, porque o leitor tomava a coluna Serve por nome e o check copiava o leitor; terceira vez no dia que o check não exige o que a tela exige · v9 (2026-10-19): sai a comparação do PRD (§ Entregue) com o status dos specs (`entregue_status_mismatch`, `entregue_done_not_cited`, da v7): o modelo do PRD perdeu a seção Entregue (prd@2, CM-0077); o check só perde dois avisos, nada novo · v10 (2026-10-19): o leitor aceita o cabeçalho de nove colunas do uat.md (`Reportado por`, uat@3 / CM-0081); só afrouxa · v11 (2026-10-29): a medida do resultado é opcional (roadmap@7, CM-0088, F127): `sem medida` não é lacuna e o resultado alcançado sem medida não deve `Valor medido`; só afrouxa · v13 (2026-11-02): a célula de máquina numa issue do MJRP não muda o estado que o leitor do `uat.md` devolve (F159, UAT-461) · v14 (2026-11-02): o leitor do `uat.md` aceita o `fixing` sem feature na linha de `Tipo` `copy` (F158, S-208); só afrouxa) → rode mjrp-pdlc-bootstrap (nota CM-0106) · erro |

**Resolvidos (ultimos 20)**

| Aberto em | Resolvido em | Item |
|---|---|---|
| 2026-11-24 | 2026-11-30 | [A1] sensor 'build' reprovou (exit 1):     at ModuleJob.syncLink (node:internal/modules/esm/module_job:277:33) |
| 2026-11-24 | 2026-11-30 | [A1] sensor 'test' reprovou (exit 1): } |
| 2026-11-24 | 2026-11-30 | [A1] sensor 'lint' reprovou (exit 2):   Try `npm i --save-dev @types/react-dom` if it exists or add a new declaration (.d.ts) file containing `declare module  |
| 2026-11-24 | 2026-11-30 | [F1] 'Where the Work Stopped' com 11538 caracteres, acima de 1500 (memory.stopped_max_chars): o bloco diz onde o trabalho está agora; o histórico é do log — reescreva, não acrescente |
| 2026-10-28 | 2026-11-24 | [A1] sensor 'build' não executa: > mjrp-playlist-generator@3.19.0 build
> vite build

sh: vite: command not found |
| 2026-10-28 | 2026-11-24 | [A1] sensor 'test' não executa: > mjrp-playlist-generator@3.19.0 test
> vitest --run

sh: vitest: command not found |
| 2026-10-28 | 2026-11-24 | [A1] sensor 'lint' não executa: > mjrp-playlist-generator@3.19.0 lint
> eslint .

sh: eslint: command not found |
| 2026-11-07 | 2026-11-24 | [I5] 3 sensor(es) do processo chegam ao filho mas nada os roda (o contrato não os declara em `sensors:`): pdlc_vocabulary_check.py → `python3 mjrp-scripts/pdlc_vocabulary_check.py .` · requirements_graph_check.py → `python3 mjrp-scripts/requirements_graph_check.py .` · sdd_shape_check.py → `python3 mjrp-scripts/sdd_shape_check.py .`. Declare cada um em `sensors:` do .mjrp-project.yml (nota de migração CM-0107) |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint23-ranking-refactor/plan.md: link para '../../../manual/00_MJRP_Album_Blender_Ref_Guide_Index.md' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint20-user-ranking-ext/plan.md: link para '../../public/js/services/PlaylistGenerationService.js' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint20-user-ranking-ext/plan.md: link para '../../public/js/components/blend/BlendRecipeCard.js' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint20-user-ranking-ext/plan.md: link para '../../public/js/components/blend/BlendIngredientsPanel.js' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint20-user-ranking-ext/plan.md: link para '../../manual/31_UI_Style_Guide.md' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint20-user-ranking-ext/plan.md: link para '../../manual/18_Frontend_Logic_Core.md' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint20-user-ranking-ext/plan.md: link para '../../manual/07_Frontend_Data_Infra.md' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint20-user-ranking-ext/plan.md: link para '../../manual/01_System_Architecture.md' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint19-frontend-modularization/tasks-track-b.md: link para 'file:///c:/Users/Mauricio%20Pedroso/VibeCoding/MyProjects/MJRP_AlbumsBalancedPlaylists_v0/docs/technical/specs/sprint19-frontend-modularization/plan-track-b.md' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint19-frontend-modularization/tasks-track-b.md: link para 'file:///c:/Users/Mauricio%20Pedroso/VibeCoding/MyProjects/MJRP_AlbumsBalancedPlaylists_v0/docs/technical/specs/sprint19-frontend-modularization/spec.md' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint19-frontend-modularization/spec.md: link para 'file:///c:/Users/Mauricio%20Pedroso/VibeCoding/MyProjects/MJRP_AlbumsBalancedPlaylists_v0/docs/technical/refactoring_recommendations.md' não existe |
| 2026-10-28 | 2026-11-24 | [I3] docs/technical/specs/archive/sprint19-frontend-modularization/refactoring_recommendations.md: link para 'file:///c:/Users/Mauricio%20Pedroso/VibeCoding/MyProjects/MJRP_AlbumsBalancedPlaylists_v0/docs/manual/01_System_Architecture.md' não existe |
<!-- sensor:doctor:end -->
