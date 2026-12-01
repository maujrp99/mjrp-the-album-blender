# MEMORY

## Now

**Where the Work Stopped.** (2026-12-01 08:22) **Página de entrada (F80/F96) no ar, versão 8660732**, com o conserto do «cache» no primeiro carregamento (UAT-358): a caixa, a legenda e a fileira aparecem uma vez, já com a caixa publicada. Antes, no mesmo dia, a6920b0 (UAT-353 a UAT-357, UAT-285…301). Nada em curso na página de entrada; não conferido num celular de verdade nem com rede lenta.
**Pending on Agent.** Aplicar o stash `f66-close-docs-waiting-priority-20261120` (o fecho da F66) quando a F66 aparecer em `priority.md`. F78: Ref-B (série por transação) só depois de um dia de uso do site sobre a Ref-A; S6 (custo de hoje); a rodada de desenho das telas do app. F79 e F80: registrar a escolha do MJRP e seguir para a construção depois da priorização. Sobras: a série de visitante «F78 port check» no Firestore de produção; `PlaylistBalancingMixin` sem uso. Passos retroativos de F71 a F77.

**Pending on Human.** F79: aprovar ou reagir à Transformar v2 (a cor A ou B, os defaults D1–D9 marcados na tela, `design/proposals/f79-home/proposal.md` § Rodada 2). Escolher a direção da página de entrada (F80) e responder as perguntas da proposta. Carimbar o ADR-0022 (commit dele com `Human-accepted: adr:ADR-0022`) e o ADR-0024 (`Human-accepted: adr:ADR-0024`; aceito em conversa em 2026-11-23). Conta de desenvolvedor da Apple e conta no Expo (para ler os dados reais e chegar ao TestFlight). Chave do PostHog no `.env` (`VITE_POSTHOG_KEY`). Publicar `firestore.rules` (com as ressalvas do log). Pôr a F66 na «Priorizada» (ele disse que priorizou; não chegou ao `priority.md`). Enviar os e-mails ao BestEverAlbums e ao MusicBrainz, se quiser. Decidir: horas de manutenção por mês, quanto tempo o site continua, se o app público vale sem o BestEverAlbums, `shared/` em TypeScript, monitor de erros no site, UAT-226. Aceite e carimbos de F71 a F77; push.

**Do Not Forget.** Uma tarefa pesada por vez, pela fila da máquina: `python3 /Users/maujrp/mjrp/projects/mjrp-harness/mjrp-scripts/machine_load.py run --label <nome> --wait 3600 -- <comando>` (a fila não tem ordem de chegada: espera longa). Aceite não se infere. Depois de todo merge, procurar marcas de conflito. Protótipo sempre em comparador publicado como artifact do Claude; fogo e equalizadores são da identidade. Ramo de desenho de feature não priorizada: `wip/…`, nunca `feat/fNN-…`. Não entrar (cd) na pasta de trabalho de um agente: a trava de fim de turno passa a ler de lá. O secret `discogs-token` nunca é lido por agente.

## Ways of Working

