---
type: ux-audit
subject: "F100 · o Painel no casco do kit do admin (Visão geral, Texto em arquivo, Identidade e marca, Ícone e aba, Topo e menu, e as seções de hoje) — protótipo v1"
project: MJRP_AlbumsBalancedPlaylists_v0
moment: discovery
judged: "2026-11-24 21:22"
who_judged: change-of-hat
verdict: passes
p0: 0
p1: 0
p2: 3
human_decisions: 2
status: open
---

# UX audit — F100 · o Painel no casco do kit, protótipo v1 · 2026-11-24 21:22

> Momento: Discovery · Gênero: painel de edição (fluxo/formulário) com uma visão geral (dados) · Viewports: 1280 × 900 e 390 × 844
> Objeto: `design/proposals/f100-admin/prototype-v1.html` (22 estados pelo seletor e pelos cliques, mais «Referência» e «Modelo»), `design/proposals/f100-admin/compare.html`; capturas com os IDs em `design/wireframes/f100-admin-v1-*.png` · Cânone: `docs/wiki/harness/design-canon.md`
> Quem julgou: mesmo agente, troca de chapéu declarada (o mesmo agente que desenhou; a passada leu só o protótipo renderizado, as medidas tiradas no navegador sem rede, o `info-arch.md`, o `design-system.md` e o cânone)

## Veredito
Passa (P0: 0, P1: 0): pode ir ao MJRP para a aprovação, que é dele. Ficam duas decisões dele (Topo e menu fica ou sai; o arquivo .md vai ao ar direto da revisão) e três P2.

## Achados
| # | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|
| 1 | HI-02 | P2 | `topBar()` / `.ak-top .savebox` no celular | A 390 × 844, a barra do topo tem 119 px em toda tela; com «Tudo salvo», 56 px dela são o estado e dois botões apagados. O veredito da Visão geral começa em 131 px | A 390 × 844, com nada para salvar, a barra do topo tem até 70 px? S/N | baixo / médio | estado e botões sempre numa linha própria → a linha só aparece quando há o que salvar (ou o estado ao lado do título) | `mjrp-designing-ui` |
| 2 | IN-03 | P2 | `.cms-chip` em Textos, no celular | A 390 × 844, 17 alvos com menos de 44 px na tela de Textos (as pílulas das telas, 36 px); o Painel de hoje tem os mesmos 17. As pílulas ocupam 204 px e a primeira linha de texto começa em 652 px | Em Textos a 390 × 844, todo alvo tem ao menos 44 px e a primeira linha de texto começa antes de 500 px? S/N | baixo / baixo | 11 pílulas de 36 px → pílulas de 44 px numa faixa que rola de lado, ou uma lista de escolha | `mjrp-designing-ui` |
| 3 | IN-06 | P2 | Todas as telas (o casco) | Há «Não carregou», «Não salvou» e o conflito; não há o que o Painel diz sem internet | O protótipo mostra o Painel sem internet, ou o `info-arch.md` registra que valem «Não carregou» / «Não salvou»? S/N | baixo / baixo | sem estado → uma linha decidida | `mjrp-designing-ui` |

## O que está bom, manter
- O padrão pedido é visível: o comparador põe hoje, a v1 e o «Modelo» lado a lado, e a v1 repete o casco do modelo (marca, grupo, entradas, pé com «Ver o site ↗» e «Sair», título com a linha embaixo, «Nesta tela», cartões numerados).
- HI-01 e HI-02 na Visão geral: a primeira coisa, e a maior (Syne 26 px), é o que espera o MJRP, com o botão para resolver; a última publicação vem logo depois.
- O que o kit não tem ficou, e no mesmo lugar para toda tela: «Descartar» ao lado de «Salvar», o conflito de três versões, a confirmação, a aprovação em lote em Textos, português e inglês lado a lado.
- Os números honestos: os 14 lugares do nome e os títulos das abas são os de hoje, lidos do código, e a tela diz o que muda na hora, o que pede «Trocar pelo nome» e o que só muda numa entrega; os números de exemplo estão marcados.
- A revisão do .md diz o que muda, o que foi recusado e por quê (com as regras de hoje), e trava «Pôr no ar» até a escolha na linha que mudou nos dois lados; a contagem segue a escolha.
- Nenhum transbordo lateral nas 56 capturas (os 22 estados, hoje e os 5 do modelo, × 2 larguras); sem erro de script.
- O texto do agente está marcado (sublinhado tracejado); «álbuns», nunca «discos»; «The Album Blender» por inteiro.

## Próximos checks (Discovery)
1. Os três checks de aceite acima, numa passada só dos checks, depois da reação do MJRP.
2. As duas decisões dele, registradas no `info-arch.md` § O Painel no casco do kit (F100) · Decisões.

## Fora do cânone (candidatos)
- Nenhum: o padrão vem do kit do próprio MJRP e do admin do site profissional, que ele já aprovou.
