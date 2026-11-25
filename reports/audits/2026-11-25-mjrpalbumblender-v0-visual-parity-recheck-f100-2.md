---
type: ux-audit
feature: F100
subject: "F100 · segunda reconferência visual independente do Painel no casco do kit (ramo claude/f100-admin-identity-kit, 485861a)"
date: "2026-11-25 14:00"
moment: delivery
judged: "/admin e as oito seções (build local de 485861a, pt-BR, escuro) × design/proposals/f100-admin/prototype-v1.html, estados da v1, sem a moldura do comparador"
who_judged: separate-agent
verdict: fail
p0: 0
p1: 1
p2: 2
human_decisions: 2
duration_s: 900
status: open
---

# Segunda reconferência visual independente · F100 · o Painel no casco do kit

**Veredito: não passa (fail), 0 P0 · 1 P1 · 2 P2.** Os seis P1 da primeira reconferência estão consertados e tudo o que o MJRP mandou entrar (UAT-335) entrou e funciona nos dois navegadores e nas duas larguras. O que o Painel já fazia continua funcionando. Sobra **um defeito novo, sério e fora do Painel**: o ícone da aba do navegador some em todas as telas do app e na página de entrada (UAT-337). Com `p0: 0` o ramo pode ir para a `main`; a recomendação do juiz é consertar a UAT-337 antes, porque ela chega a todo visitante.

## Como foi rodado
- **Objeto:** o ramo `claude/f100-admin-identity-kit` (485861a) construído no worktree (`npx vite build`, pela fila da máquina), servido em 127.0.0.1 com a mesma regra da hospedagem (endereço que não existe responde a página do app). Português, escuro (o app tem um tema só), 1280 × 800 e 390 × 844, Chromium e WebKit.
- **Bloqueios:** Apple Music, iTunes, Spotify e todo esquema que não é http abortados (0 pedidos); o Firebase de produção respondido pelo dublê `reports/evidence/F92/panel/firestoreStub.mjs` (as gravações da identidade vão para o dublê; a regra do banco de produção não foi tocada); administrador de mentira no armazenamento da página; nenhuma senha, nenhum app do Mac.
- **Os olhos:** `reports/evidence/F100/recheck-2/run/eyes.mjs` (o mesmo da primeira passada): pares `proto-<navegador>-<largura>-<estado>.jpg` × `product-…` em `reports/evidence/F100/recheck-2/eyes/`, e os fluxos antigos em `eyes.json`.
- **As mãos nas telas novas:** `run/hands2.mjs` → `reports/evidence/F100/recheck-2/hands/` (`hands.json` e a captura depois de cada ação); `run/icon.mjs` → `reports/evidence/F100/recheck-2/icon/`.
- **O sensor medido não rodou**, como na primeira passada: `test/visual/visual.config.mjs` não tem cenário do Painel nem a referência da F100. O julgamento é dos pares, olhados um a um. A proposta para o juiz continua: um config do Painel como o `f92-panel.config.mjs`.

## As issues da primeira reconferência
| Issue | O que foi conferido | Segura? |
|---|---|---|
| UAT-330 (gaveta sob as barras) | nenhuma barra do app nem rodapé do site no Painel; a 390 a gaveta inteira, marca no alto e «Sair» no pé, por cima de tudo (`eyes/product-*-390-phone-menu.jpg`) | sim, fechada |
| UAT-331 («Descartar · Salvar») | na barra do topo, com a linha embaixo, «Descartar» antes de «Salvar», no mesmo lugar nas oito telas | sim, fechada |
| UAT-332 (chaves técnicas) | Identidade, Ícone e aba e Topo e menu: nenhuma chave na tela, nenhuma linha de Textos, campos com nome | sim, fechada (o resto vai na UAT-338) |
| UAT-333 (conteúdo colado na borda) | margem interna nos cartões, «Baixar» e «Enviar» laranja, sem cartão em volta de todos | sim, fechada (a revisão do arquivo vai na UAT-338) |
| UAT-334 (Visão geral) | a frase grande com «Aprovar em Textos →», uma linha por área com estado, «Funções» apagada sem «Abrir», «Última publicação» antes («nada foi publicado») e depois («agora · 1 texto de Textos (Português), por você») | sim, fechada |
| UAT-335 (o que não tinha entrado) | a ordem do menu (mover, salvar, o app fora do Painel mostra «Acervo» antes de «Playlists»); o arquivo em um passo («Pôr no ar 1 mudança», sem segunda confirmação, gravado; arquivo errado recusado; chave que não existe recusada); «Trocar pelo nome» (3 oferecidos, some ao trocar) e a marca enviada (na tela, salva, relida depois de recarregar, no topo do app); três faixas de aba, o título do Painel na aba («Painel · juiz») e o ícone enviado na aba | sim; a linha é do MJRP (`prioridade: humano`), só ele fecha |
| UAT-336 (casco) | selo do contador, «Sair», o endereço na marca, a marca em fogo, «Nesta tela» nas telas novas (no celular some, como no protótipo) | sim, fechada; o que ficou de fora vai na UAT-339 |

## O que o Painel já fazia, conferido com as mãos
| Fluxo | Chromium 1280 | Chromium 390 | WebKit 1280 | WebKit 390 |
|---|---|---|---|---|
| Textos lado a lado (no celular, um sob o outro) | sim | sim | sim | sim |
| Busca («playlist»: 231 linhas; sem resultado: o aviso e «Limpar a busca») | sim | sim | sim | sim |
| Aprovar um (187 → 186, gravado) | sim | sim | sim | sim |
| Aprovar os selecionados (186 → 184) | sim | sim | sim | sim |
| Aprovar todos desta tela (184 → 0) | sim | sim | sim | sim |
| Conflito (as três colunas, os dois botões, o que estava no ar intacto) | sim | sim | sim | sim |
| Receitas (6; mover marca «1 mudança não salva») | sim | sim | sim | sim |
| Caixa (abre, com a barra de salvar) | abre | abre | abre | abre |
| Rolagem lateral nas oito telas | nenhuma | nenhuma | nenhuma | nenhuma |
| Erros de página | nenhum | nenhum | nenhum | nenhum |

## O que o olho e as mãos acharam
| Achado | Par | Julgamento | Issue |
|---|---|---|---|
| O ícone da aba some: 3 segundos depois de abrir qualquer tela do app, e a página de entrada, o endereço do ícone vira `/favicon.png`, que o site construído não tem (resposta `200 text/html`, imagem com 0 px). Em «Ícone e aba» o cartão «O ícone» mostra imagem quebrada e as prévias ficam sem ícone | `icon/icon.json`; `eyes/proto-chromium-1280-tab.jpg` × `eyes/product-chromium-1280-tab.jpg`; `eyes/product-chromium-390-tab.jpg` | **P1 real**, regressão de função em produção (UAT-192), fora do Painel | UAT-337 |
| Diferenças pequenas de forma nas telas novas (Visão geral, lugares com o mesmo nome, selos esticados no celular, as três abas num cartão só, a prévia que mostra o texto de campo vazio, «Parada «Create»», a revisão do arquivo num cartão dentro de outro) | os pares de `eyes/` e `hands/product-chromium-390-file-review.jpg` | P2 real | UAT-338 |

## As lacunas declaradas pelo construtor, julgadas
| Lacuna | Julgamento |
|---|---|
| O menu da página de entrada não segue a ordem | P2 real: a ordem promete valer em toda barra; não observado com dado salvo (a página de entrada foi olhada só com o banco novo) |
| Textos, Caixa e Receitas sem cartões numerados | P2 real; o conteúdo e as funções estão inteiros |
| A ordem sem alça de arrastar | P2 real; as setas fazem o trabalho, no celular inclusive |
| «Funções · depois» abre pelo teclado | P2 real, confirmado: Enter leva a `/admin/switches`, que só mostra um aviso |
| A página de entrada mostra por um instante o do arquivo | P2, aceito como declarado; não medido aqui |
Todas na UAT-339, para o MJRP decidir.

## Falsos positivos de dado (sem issue)
- «1328 textos para aprovar» e as 15 pílulas em «Espera você»: o dublê não tem aprovações gravadas; com 4 telas a frase cabe numa linha, como no protótipo.
- A Caixa com 0 álbum: o dublê não tem caixa publicada e a busca da Apple está bloqueada.
- A marca e o ícone enviados aparecem como um quadrado azul: é a imagem de teste de 1 px.
- A barra do topo desenhada no meio da captura de página inteira a 390 (`hands/product-*-390-menu-moved.jpg`): efeito da captura, a barra fica presa no alto.

## Issues
Fechadas por este recheck (abertas por agente): UAT-330, UAT-331, UAT-332, UAT-333, UAT-334, UAT-336. Novas: UAT-337 (P1, `prioridade: humano — ver`), UAT-338 (P2), UAT-339 (P2, `prioridade: humano — decidir`). Todas `fixing (F100)`.

## O que fica com o MJRP
- **UAT-337:** vai para a `main` assim, ou conserta antes. Recomendação: consertar antes (uma constante em dois arquivos; o ícone some para todo visitante).
- **UAT-339:** cada uma das cinco lacunas entra depois ou fica como está.
- **UAT-335:** o aceite é dele; tudo o que ela pedia foi visto funcionando.

## O que não foi comparado
- O sensor medido (acima). Os estados «Não carregou», «Salvando», «mudou nos dois lados» da revisão do arquivo. A Caixa com álbuns. Tema claro: não existe no app.
- A regra do banco de produção para gravar a identidade: não publicada ainda; as gravações foram no dublê. O teste das regras no emulador (`npm run test:rules`) é do construtor e não foi rodado de novo aqui.
- Uma vez em três rodadas do Chromium a 1280, «Identidade e marca» não ficou pronta em 20 s depois de abrir «Funções · depois» pelo teclado (`hands/run.log`); nas outras duas (`hands-b/`, `hands-c/`) abriu. A primeira passada viu algo parecido uma vez. Não reproduzido: sem issue, anotado.

## Como rodar de novo
`npx vite build --outDir <scratch>/dist`, depois `DIST=<scratch>/dist PROTO=design/proposals/f100-admin OUT=<pasta> [ENGINES=chromium,webkit] node reports/evidence/F100/recheck-2/run/eyes.mjs` (e `hands2.mjs`, `icon.mjs`), todos pela fila da máquina.
