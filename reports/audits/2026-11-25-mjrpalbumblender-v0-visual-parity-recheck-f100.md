---
type: ux-audit
feature: F100
subject: "F100 · reconferência visual independente do Painel no casco do kit (ramo claude/f100-admin-identity-kit, 7cc92f0)"
date: "2026-11-25 11:54"
moment: delivery
judged: "/admin e as oito seções (build local de 7cc92f0, pt-BR, escuro) × design/proposals/f100-admin/prototype-v1.html, estados da v1, sem a moldura do comparador"
who_judged: separate-agent
verdict: fail
p0: 0
p1: 6
p2: 1
human_decisions: 1
duration_s: 2400
status: open
---

# Reconferência visual independente · F100 · o Painel no casco do kit

**Veredito: não passa (fail), 0 P0 · 6 P1 · 1 P2.** Nada quebrado: tudo o que o Painel fazia continua funcionando, e as cinco telas novas abrem, salvam e não têm rolagem lateral. Mas a tela construída está longe da aparência que o MJRP aprovou: o casco do kit entrou (menu lateral, gaveta no celular, endereços), o miolo das telas novas não. Sete issues abertas (UAT-330 a UAT-336), uma delas pede decisão do MJRP (UAT-335). Com `p0: 0`, o ramo pode ir para a `main` com as issues; a decisão é dele.

## Como foi rodado
- **Objeto:** o ramo `claude/f100-admin-identity-kit` (7cc92f0) construído no próprio worktree (`npx vite build`, pela fila da máquina), servido em 127.0.0.1. Português (`albumblender:lang = pt`), escuro (o app tem um tema só; não há claro), 1280 × 800 e 390 × 844, Chromium e WebKit.
- **Bloqueios:** Apple Music, iTunes, Spotify e todo esquema que não é http abortados na rede (0 pedidos); o Firebase de produção respondido pelo dublê `reports/evidence/F92/panel/firestoreStub.mjs`; administrador de mentira no armazenamento da página; nenhuma senha, nenhum app do Mac.
- **Os olhos e as mãos:** `reports/evidence/F100/recheck/run/eyes.mjs`. Capturas de página inteira do protótipo (`proto-<navegador>-<largura>-<estado>.jpg`) e do produto (`product-…`) em `reports/evidence/F100/recheck/eyes/` (WebKit 1280 e 390, Chromium 1280) e `reports/evidence/F100/recheck/eyes-chromium/` (Chromium, segunda rodada); o que cada tela disse depois de cada clique em `eyes.json`.
- **O sensor medido não rodou:** `test/visual/visual.config.mjs` (o `sensors.visual` do contrato) não tem cenário do Painel nem a referência da F100, e o prazo desta passada (40 minutos) não coube escrever um. O julgamento é dos pares, olhados um a um. Proposta para o juiz: um config do Painel como o `f92-panel.config.mjs`.

## O que o Painel já fazia, conferido com as mãos
| Fluxo | Chromium 1280 | WebKit 1280 | WebKit 390 | Chromium 390 |
|---|---|---|---|---|
| Textos lado a lado (inglês e português na mesma linha; no celular, um sob o outro) | sim | sim | sim | sim |
| Busca por palavra em todas as telas («playlist»: 231 linhas; sem resultado: o aviso e «Limpar a busca») | sim | sim | sim | sim |
| Aprovar um (187 → 186, gravado) | sim | sim | sim | sim |
| Aprovar os selecionados (2) (186 → 184) | sim | sim | sim | sim |
| Aprovar todos desta tela (184 → 0, o lote some) | sim | sim | sim | sim |
| Conflito: «Como estava · A outra mudança (já no ar) · A sua», «Salvar a minha», «Ficar com a outra»; o que estava no ar não foi sobrescrito | sim | sim | sim | sim |
| Receitas: 6 receitas, mover uma marca «1 mudança não salva» | sim | sim | sim | sim |
| Caixa: abre, com os dois lados, «Adicionar um álbum» e a barra de salvar | abre | abre | abre | abre |
| Erros de página | nenhum | nenhum | nenhum | nenhum |

## As diferenças declaradas pelo construtor, julgadas contra o aprovado
| # | Diferença | Julgamento | Issue |
|---|---|---|---|
| 1 | «Descartar · Salvar» dentro da seção | **P1** real: o protótipo põe na barra do topo, no mesmo lugar em toda tela; aqui muda de lugar de tela para tela, e «Salvar» vem antes de «Descartar» | UAT-331 |
| 2 | Contador como texto («Textos · 1328») | P2 real | UAT-336 |
| 3 | «Funções · depois» apagada mas abre um aviso | P2 real | UAT-336 |
| 4 | «Sair» desenhado e não ligado | P2 real: na tela construída «Sair» nem aparece; a conta continua na barra do app | UAT-336 |
| 5 | Sem «Última publicação» | P1, junto da Visão geral (o `info-arch.md` já registra a lacuna: o Painel não guarda quem publicou) | UAT-334 |
| 6 | Identidade sem «Trocar pelo nome» e sem enviar a marca | decisão do MJRP (lacunas registradas no `info-arch.md`) | UAT-335 |
| 7 | Ícone e aba só com a aba do app, sem enviar ícone | decisão do MJRP: duas das três faixas aprovadas não entraram | UAT-335 |
| 8 | Texto em arquivo em dois passos | decisão do MJRP: mais seguro que o aprovado, mas é outro fluxo | UAT-335 |
| 9 | Topo e menu sem a ordem | **P1**, decisão do MJRP: a ordem era o que só essa tela traria; sem ela a tela repete Textos › Menu e moldura | UAT-335 |
| 10 | A barra do app acima do casco | **P1** real: no celular a gaveta fica coberta em cima e embaixo | UAT-330 |
| 11 | Sem os cartões numerados «Nesta tela» em Textos, Caixa e Receitas | P2 real; «Nesta tela» também falta nas telas novas | UAT-336 |

## O que o olho achou e a lista do construtor não diz
| Achado | Par | Gravidade | Issue |
|---|---|---|---|
| No celular, a gaveta do menu abre sob a barra de cima e a barra de baixo do app: somem a marca e o pé («Você», «Ver o site») | `proto-webkit-390-phone-menu.jpg` × `product-webkit-390-phone-menu.jpg` | P1 | UAT-330 |
| Identidade, Ícone e aba e Topo e menu mostram as linhas de Textos com a chave técnica, caixa de seleção e «Aprovar o português», no lugar dos campos com nome; em «Onde o nome aparece», três lugares têm a chave como nome e o texto em inglês | `…-1280-identity.jpg`, `…-1280-menu.jpg`, `…-390-identity.jpg` | P1 | UAT-332 |
| O conteúdo dos cartões novos encosta na borda; «Baixar» e «Enviar» são botões apagados, não o laranja; um cartão a mais em volta de todos | `…-1280-file.jpg`, `…-1280-tab.jpg` | P1 | UAT-333 |
| Visão geral sem a frase grande com o botão, e sem o estado e o selo de cada área | `…-1280-overview.jpg` | P1 | UAT-334 |
| «A marca» mostra o ícone do app, não a imagem do nome em fogo; a marca do menu sem o endereço; a barra do topo sem a linha embaixo do título | `…-1280-identity.jpg` | P2 | UAT-336, UAT-331 |

## Falsos positivos de dado (sem issue)
- «1328 textos para aprovar» contra «12» do protótipo: o dublê não tem aprovações gravadas; a forma é a mesma.
- A Caixa com 0 álbum e os dois lados em vermelho: o dublê não tem caixa publicada e a busca da Apple está bloqueada.
- Imagens quebradas na primeira rodada (a marca, o ícone, o logo do rodapé): o servidor do juiz não servia `/assets/images`; corrigido na segunda rodada.

## Issues novas
UAT-330 (P1) · UAT-331 (P1) · UAT-332 (P1) · UAT-333 (P1) · UAT-334 (P1) · UAT-335 (P1, prioridade do humano: decidir) · UAT-336 (P2). Todas `fixing (F100)`, abertas por agente (juiz da F100).

## O que fica com o MJRP
- **UAT-335:** o que foi aprovado e não entrou (a ordem do menu; as abas da página de entrada e do Painel e o envio do ícone; «Trocar pelo nome» e o envio da marca; o arquivo em um passo) entra nesta entrega, vira outra, ou fica como está.

## O que não foi comparado
- O sensor medido (acima). Os estados do protótipo que pedem dado de outro aparelho ou falha de leitura: «Não carregou», «Salvando», «Arquivo aplicado», «Há mudanças não salvas: salve antes de enviar». A revisão do arquivo enviado foi olhada só na prova do construtor (`reports/evidence/F100/shell/`).
- A Caixa com álbuns (mover, trocar de lado, buscar): sem dado no dublê.
- Tema claro: não existe no app.
- Chromium a 390: na primeira rodada a Visão geral não ficou pronta em 20 s e a passada parou ali (`eyes/run1.log`); na segunda rodou inteira (`eyes-chromium/run2.log`). Uma vez só, não reproduzido: sem issue.
simNOTE

## Como rodar de novo
`npx vite build --outDir <scratch>/dist` e `DIST=<scratch>/dist PROTO=design/proposals/f100-admin OUT=<pasta> [ENGINES=chromium,webkit] node reports/evidence/F100/recheck/run/eyes.mjs`, os dois pela fila da máquina.
