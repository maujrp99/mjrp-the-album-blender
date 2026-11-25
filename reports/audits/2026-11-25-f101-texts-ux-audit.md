---
type: ux-audit
subject: "F101 · Textos do Painel organizados, com os textos do próprio Painel e do menu — três opções (A, B, C) e a Referência"
project: MJRP_AlbumsBalancedPlaylists_v0
moment: discovery
judged: "2026-11-25 17:35"
who_judged: change-of-hat
verdict: passes
p0: 0
p1: 0
p2: 5
human_decisions: 3
status: open
---

# UX audit — F101 · Textos do Painel organizados, rodada 1 · 2026-11-25 17:35

> Momento: Discovery · Gênero: painel de edição (fluxo/formulário) com listas densas · Viewports: 1280 × 900 e 390 × 844
> Objeto: `design/proposals/f101-texts/option-a-side-list.html`, `option-b-areas-in-menu.html`, `option-c-search-first.html`, `reference-today.html` (13 cenários cada) e `compare.html` · Cânone: `docs/wiki/harness/design-canon.md`
> Quem julgou: mesmo agente, troca de chapéu declarada (o mesmo agente que desenhou; a passada olhou as telas renderizadas no navegador, nas duas larguras, e as medidas tiradas por script nas 104 páginas: 4 arquivos × 13 cenários × 2 larguras)

## Veredito
Passa (P0: 0, P1: 0): pode ir ao MJRP para a escolha, que é dele. Dois achados foram consertados nesta passada (abaixo). Ficam três decisões dele e cinco P2.

## Consertado nesta passada (era P1)
| ID | Âncora | O que era | Check, depois do conserto |
|---|---|---|---|
| HI-02 | opção A, `.tx-list` a 1280 × 900 | A lista ao lado, com as 26 telas abertas, passava da janela: a área «O Painel», que é o pedido do MJRP, ficava abaixo da dobra da lista | A 1280 × 900, no cenário «Hoje», as quatro áreas aparecem sem rolar a lista? **S** (a lista termina em 850 px; as áreas sem a tela aberta e sem nada aguardando ficam dobradas numa linha, com a contagem) |
| IN-03 | opção B, `.tx-areas` a 390 | As quatro áreas rolavam de lado e «O Painel» ficava fora da tela | A 390, as quatro áreas estão à vista sem rolar de lado? **S** (quebram em duas linhas; medido: as 4 pílulas dentro dos 390 px) |

## Achados
| # | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|
| 1 | DE-01 | P2 | opção A, `.cms-row` a 1280 | Com a lista ao lado, a linha de um texto fica mais alta: 4 linhas na primeira janela, contra 6 hoje (medido no cenário «Hoje», 1280 × 900, já com a chave e as ações na mesma linha; a B também mostra 4) | A 1280 × 900, a opção A mostra ao menos 5 textos na primeira janela? S/N | médio / médio | linha alta → a linha compacta decidida na versão escolhida | `mjrp-designing-ui` |
| 2 | HI-02 | P2 | opção A, `.tx-list`, cenário «Muitos aguardam você» | Com três áreas abertas (todas têm algo aguardando) a lista rola por dentro (termina em 974 px numa janela de 900) | No cenário de muitos aguardando, a lista cabe na janela ou diz que continua? S/N | baixo / baixo | rola sem aviso → cabe, ou mostra que há mais | `mjrp-designing-ui` |
| 3 | IN-01 | P2 | opção B, `.ak-sub` e `.tx-areas` | No computador as áreas estão no menu do Painel; no celular, em pílulas no alto da página: dois lugares para a mesma navegação, conforme a largura | A navegação entre áreas da opção B está no mesmo lugar nas duas larguras? S/N | médio / médio | menu no computador, pílulas no celular → um lugar só | `mjrp-designing-ui` |
| 4 | DE-07 | P2 | opção B, `.tx-sec` | Uma área com a tela Acervo aberta soma 308 textos na mesma página das outras seis seções; «Ver mais» segura em 30, mas a página de uma área fica longa | Com duas seções abertas, cada uma diz quantos textos faltam? S/N | baixo / baixo | página longa → o limite por seção decidido | `mjrp-designing-ui` |
| 5 | CO-04 | P2 | as três opções, a contagem ao lado da tela | O número ao lado do nome da tela não tem unidade na linha; a legenda no alto da lista diz o que é (A), e o cabeçalho da área diz «textos» (C) | Quem lê só uma linha da lista sabe o que o número conta? S/N | baixo / baixo | número só → número com a unidade onde couber | `mjrp-designing-ui` |

Não há achado de cor nem de tipo: as três opções usam só os tokens do Painel (`--ak-*`) e a Syne; o item apagado da lista, na busca, passou de 45% para 60% de opacidade nesta passada (AH-01).

## Decisões do MJRP
1. **Qual opção:** A, B ou C. A recomendação de quem desenhou é a A. **Respondida em 2026-11-25:** «Podemos ir com A, mas com o menu interno no formato do print (B)?» — virou a A2, julgada em `reports/audits/2026-11-25-f101-texts-a2-ux-audit.md`.
2. **Os nomes novos:** as quatro áreas («Telas do app», «Exportar», «Em todas as telas», «O Painel») e três telas do Painel («Menu e moldura do Painel», «Salvar, confirmar e conflito», «Editor e peças do Painel»).
3. **«Só os que aguardam você» passa a valer para todas as telas** (hoje conta só a tela aberta: em produção mostra «(0)» com 2 aguardando em Avisos). **Respondida em 2026-11-25:** «pode».

## O que está bom, manter
- MP-01: três opções num eixo só, com nome (como se acha a tela de um texto), e a tela de hoje ao lado, com os mesmos textos e os mesmos cenários.
- Os textos são os reais (1.328 do app, 639 do Painel), lidos dos dicionários pelo gerador; o que é de exemplo (o que aguarda, o que mudou, o conflito) está dito na tela.
- Tudo de hoje ficou nas três: inglês e português lado a lado, a busca em todas as telas, «só os que aguardam você», aprovar um, os selecionados e todos de uma tela, a confirmação, o conflito de três versões, lendo e a leitura que falhou.
- Um dono por texto: os oito textos com tela própria (o nome do app, o título da aba, os cinco nomes do menu) aparecem em Textos, a busca os acha, e a linha manda para a tela dona, sem «Editar».
- No celular, a primeira linha de texto sobe: começa em 365 px na A, contra 729 px hoje (a 390 × 844, hoje nenhum texto cabe na primeira tela).
- Nenhum transbordo lateral e nenhum alvo com menos de 44 px no celular (30 px no computador) nas 78 páginas das opções.
- O resultado da busca e do filtro vem agrupado por tela, com a área, «N de M» e «Abrir a tela».

## Fora do cânone
Nada julgado fora do cânone. Sem pesquisa de referências nesta rodada: é o ajuste de uma tela que existe, com padrões que o Painel já tem (o menu lateral, «Nesta tela», as linhas da Visão geral).

## O que não foi visto
As capturas com os IDs do inventário (`design/wireframes/`) não foram gravadas: esta sessão não tem uma ferramenta que grave a captura em arquivo. Não visto: Safari, um celular de verdade, o toque, a versão publicada (nada foi publicado).
