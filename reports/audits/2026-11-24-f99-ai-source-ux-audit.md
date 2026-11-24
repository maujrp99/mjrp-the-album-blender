---
type: ux-audit
subject: "F99 · a tela «Fonte própria, com IA» do Painel (conversa e prévia) e a entrada e a saída no construtor — protótipo v1"
project: MJRP_AlbumsBalancedPlaylists_v0
moment: discovery
judged: "2026-11-24 17:31"
who_judged: change-of-hat
verdict: passes
p0: 0
p1: 1
p2: 3
human_decisions: 1
status: open
---

# UX audit — F99 · fonte própria com IA, protótipo v1 · 2026-11-24 17:31

> Momento: Discovery · Gênero: fluxo (conversa que cria) com uma prévia de dados · Viewports: 1280 × 900 e 390 × 844
> Objeto: `design/proposals/f99-ai-source/prototype-v1.html` (12 estados pelo seletor e pelos cliques), `design/proposals/f99-ai-source/compare.html`; capturas em `design/wireframes/f99-ai-source-v1-*.png` · Cânone: `docs/wiki/harness/design-canon.md`
> Quem julgou: mesmo agente, troca de chapéu declarada (o mesmo agente que desenhou; a passada leu só o protótipo renderizado, o `info-arch.md`, o `design-system.md` e o cânone)

## Veredito
Passa (P0: 0): pode ir ao MJRP para a aprovação, que é dele. Fica um P1 que é decisão dele (a forma do celular).

## Achados
| # | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|
| 1 | MP-01 | P1 | `aiScreen()` / `.ptabs` em `prototype-v1.html` | No celular, conversa e prévia viraram duas abas sem uma segunda forma renderizada ao lado (o pedido deixou a forma para o agente propor) | O MJRP escolheu a forma do celular entre ao menos duas renderizadas, ou aceitou as abas no comparador? S/N | baixo / médio | uma forma decidida pelo agente → a escolha dele (abas ou empilhado), em prévia se ele quiser ver a outra | `mjrp-designing-ui` |
| 2 | HI-02 | P2 | `.pvp .pvguide` no celular | Na aba «Prévia» a 390 × 844, o «Como ler» tem 147 px; a faixa «A playlist que sairia» começa em 399 px e a primeira faixa em 608 px (a 1280 × 900: 320 e 478) | Na aba «Prévia» a 390 × 844, a primeira faixa do primeiro álbum começa antes de 500 px? S/N | baixo / baixo | guia de 6 linhas → guia de 2 a 3 linhas no celular, o resto atrás de «mais» | `mjrp-designing-ui` |
| 3 | IN-06 | P2 | `convItem()` estado `error` | Há «A IA não respondeu a tempo»; não há o estado sem internet desta tela (o Painel inteiro depende da rede) | O protótipo mostra o que esta tela diz sem internet, ou o `info-arch.md` registra que vale o estado do Painel? S/N | baixo / baixo | sem estado → uma linha decidida | `mjrp-designing-ui` |
| 4 | IN-09 | P2 | `builder('saved')` | A fonte salva aparece no construtor, mas não há onde renomear, mudar ou esconder uma fonte própria | O protótipo mostra onde editar e esconder uma fonte própria, ou a ausência está escrita como decisão? S/N | médio / médio | só criar → criar, ver, editar e esconder (ou a decisão escrita; está em § Lacunas) | `mjrp-designing-ui` |

Corrigidos nesta mesma passada (rechecados, fora da contagem): **IA-02** — «nota» nomeava duas coisas (a conta da fonte e a nota do BestEverAlbums); a conta agora é «pontos» na regra, na prévia e no construtor (check: «nota» na tela só aparece ligada ao BestEverAlbums? S). **IN-05** — «Recomeçar» apagava a conversa e as versões com um clique; agora pede «Apagar e recomeçar» ou «Manter» (check: «Recomeçar» tem confirmação? S).

## O que está bom, manter
- A resposta vem primeiro na prévia: «A playlist que sairia: 9 faixas · 44 min» acima dos álbuns (HI-02), e o «Como ler» acima, com peso de guia (CO-03, CO-08).
- Toda faixa diz o porquê da posição em palavras («seu nº 3 · Spotify 80 · 65 pontos», «faixa 7 de 12 · abre o lado B»), e o selo diz o resultado com texto, não só cor (AH-02).
- Cada estado fala e diz o que ainda vale (IN-06, RC-08): recusada, dado que falta e erro dizem «a prévia não mudou»; o vazio diz o que vai aparecer e oferece exemplos (IN-10).
- Os dados de exemplo estão marcados como inventados; os álbuns são reais e públicos; nenhuma capa de terceiros.
- A regra sai em português antes dos dados; «Ver como dados» fica fechado (CO-06).
- A pele é a do Painel, sem cor nova: os tokens `--ak-*` da F92; nenhum alvo abaixo de 44 px (medido nas duas larguras).
- A IA admite o que não sabe («"Lado B" não está nos dados») em vez de fingir.

## Próximos checks (Discovery)
1. Depois da escolha do MJRP sobre o celular: rodar só o check do achado 1.
2. Se ele quiser a guia curta no celular: medir de novo a primeira faixa (achado 2).
3. Para a proposta de arquitetura (não é UX): o exemplo «as faixas que abrem o lado B» pede «a partir da metade» na posição do álbum, que a `lang: 1` ainda não diz.

## Fora do cânone (candidatos)
- A prévia de um artefato gerado por IA fica fora da bolha de conversa, num cartão próprio — Cloudscape Design System, *Generative AI patterns · Artifact previews* (cloudscape.design, consultado em 2026-11-24). Usado no cartão da regra; não é achado, fica como referência.
