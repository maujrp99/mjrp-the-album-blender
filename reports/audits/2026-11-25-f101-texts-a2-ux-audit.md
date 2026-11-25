---
type: ux-audit
subject: "F101 · Textos do Painel organizados, rodada 2 — A2: a lista ao lado da opção A no formato do índice da B"
project: MJRP_AlbumsBalancedPlaylists_v0
moment: discovery
judged: "2026-11-25 20:11"
who_judged: change-of-hat
verdict: passes
p0: 0
p1: 0
p2: 4
human_decisions: 1
status: open
---

# UX audit — F101 · Textos do Painel organizados, rodada 2 (A2) · 2026-11-25 20:11

> Momento: Discovery · Gênero: painel de edição com listas densas · Viewports: 1280 × 900 e 390 × 844
> Objeto: `design/proposals/f101-texts/option-a2-side-list-b-index.html` e `compare.html` · Cânone: `docs/wiki/harness/design-canon.md`
> Quem julgou: mesmo agente, troca de chapéu declarada. Passada curta, só sobre o que mudou da A para a A2 (a lista ao lado e o comparador): a tela renderizada no navegador nas duas larguras e medidas por script em sete cenários (hoje, muitos aguardam, só os que aguardam, busca, um texto do Painel, um nome do menu, editando). O resto da tela é o da A, julgado na rodada 1 (`2026-11-25-f101-texts-ux-audit.md`).

## Veredito
Passa (P0: 0, P1: 0): pode ir ao MJRP para a confirmação. Um achado foi consertado nesta passada. Ficam quatro P2, dois deles herdados da A.

## Consertado nesta passada (era P1)
| ID | Âncora | O que era | Check, depois do conserto |
|---|---|---|---|
| IN-01 | `.tx-list.ix`, a cada toque | A lista voltava ao topo a cada toque (dobrar uma área, aprovar um texto) e, com três áreas abertas, passava do fim da janela (terminava em 978 px numa janela de 900): a tela aberta podia ficar fora da vista | Depois de dobrar uma área, a lista fica onde estava, e ao abrir a última tela da lista ela está à vista? **S** (medido a 1280 × 900: a lista termina em 884 px em todos os cenários; guarda a rolagem entre um toque e outro; ao abrir «Editor e peças do Painel», a última, a linha dela termina em 871 px) |

## Achados
| # | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|
| 1 | HI-02 | P2 | `.tx-ix button::before` | Todos os pontos são laranja, como no print do MJRP; a tela aberta se distingue pelo anel em volta do ponto e pelo fundo, não pela cor do ponto (na B, só o ponto da seção aberta era laranja) | Num relance, a tela aberta se destaca das outras seis do bloco? S/N (medido: é a única linha com fundo; o MJRP confirma olhando) | pontos todos iguais → o que ele confirmar | `mjrp-designing-ui` |
| 2 | HI-02 | P2 | `.tx-list.ix`, cenário «Muitos aguardam você» | Com três áreas abertas a lista rola por dentro, agora sem passar da janela; nada diz que ela continua além da barra de rolagem | A lista diz que continua quando rola por dentro? S/N | rola sem aviso → mostra que há mais | `mjrp-designing-ui` |
| 3 | DE-01 | P2 | `.cms-row` a 1280 | Herdado da A (medido de novo): 4 textos na primeira janela, contra 6 hoje | A 1280 × 900, a A2 mostra ao menos 5 textos na primeira janela? S/N | linha alta → a linha compacta | `mjrp-designing-ui` |
| 4 | CO-04 | P2 | a contagem ao lado da tela | Herdado da A: o número não tem unidade na linha; a legenda no alto da lista diz o que ele conta | Quem lê só uma linha sabe o que o número conta? S/N | número só → com a unidade onde couber | `mjrp-designing-ui` |

Medidas: nenhum transbordo lateral nas duas larguras; nenhum nome cortado (os longos quebram em duas linhas, a linha junta os pontos do mesmo jeito); alvos de 36 px no computador e 44 px ou mais na folha do celular (31 botões); no cenário «Hoje», a 1280 × 900, no comparador, as quatro áreas aparecem sem rolar a lista (termina em 843 px; na A, 850). Cor e tipo: só os tokens do Painel (`--ak-*`); o ponto `#f97316` sobre `#101014` passa de 3:1.

## Decisão do MJRP
1. **A A2 é o que você pediu?** A lista ao lado no formato do print, com o resto da A.

## O que está bom, manter
- O pedido foi feito estreito: só o desenho da lista mudou; a A e a B que ele viu ficaram intactas, ao lado, no comparador.
- O formato do print cabe na largura da lista da A (236 px) com as 26 telas e os nomes longos.
- O que aguarda continua com o selo laranja de hoje, ao lado do total.

## O que não foi visto
As capturas com os IDs do inventário (`design/wireframes/`) não foram gravadas. Não visto: Safari, um celular de verdade, o toque; nada foi publicado.
