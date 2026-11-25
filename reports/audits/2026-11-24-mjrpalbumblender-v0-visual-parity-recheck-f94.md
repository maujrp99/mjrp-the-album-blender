---
type: ux-audit
feature: F94
subject: "F94 · reconferência visual independente das transições entre as telas, maneira C (ramo claude/f94-smooth-transitions até cb73b08, com o 995eb48 do UAT-324)"
date: "2026-11-24 22:42"
moment: delivery
judged: "o build local de wip/f94-judge (claude/f94-smooth-transitions cb73b08), pt-BR, 1280 × 800 e 390 × 844, Chromium e WebKit, com e sem «reduzir movimento», e Chromium sem as transições de vista × design/proposals/f94-transitions/prototype-v1.html #way=c (M.c, SPEC.c) e os estados ^f94-*"
who_judged: separate-agent
verdict: fail
p0: 0
p1: 2
p2: 3
human_decisions: 0
duration_s: 3300
status: open
---

# Reconferência visual independente · F94 · transições entre as telas

**Veredito: não passa (fail), 0 P0 · 2 P1 · 3 P2.** Os sensores avaliaram (saída 1). Nenhum P0: o ramo pode ir para a `main` com as issues abertas (UAT-325 a UAT-329, `fixing (F94)`), e o MJRP decide cada uma. O movimento em si bate com a maneira C: as durações e as curvas são as do protótipo, medidas no relógio de verdade. Os dois P1: no Safari, o título da tela nova ganha um contorno azul de foco em toda troca (UAT-325); e o fogo da barra corre uma segunda vez quando uma tela que demorou chega (UAT-326).

**O pedido do UAT-324 (o «Loading...» entre a página de entrada e o app):** conferido no 995eb48. Da página de entrada (`/home`) para Criar, Álbuns, Mistura, Playlists e Acervo, nas 10 condições: nenhum «Loading...», «Carregando...» ou «Carregando…» aparece enquanto o app carrega (50 de 50 passagens; cada texto da página lido desde o primeiro byte, a cada mudança e a cada quadro). A issue é do MJRP: fica para ele fechar.

## Como foi rodado
- **Objeto:** `claude/f94-smooth-transitions` (cb73b08, com o conserto 995eb48) trazido para `wip/f94-judge` e construído (`npx vite build`, pela fila da máquina), servido em 127.0.0.1 com as regras de endereço do `firebase.json` (`/home` é a página de entrada, o resto o app).
- **Bloqueios:** todo pedido que não é http para 127.0.0.1 é abortado: Apple Music, iTunes, Spotify, todo host do Firebase, qualquer outro host e todo esquema que não é http (`music:`, `itms:`, `spotify:`). Nenhuma conta, chave ou senha; os álbuns são um mundo posto nas lojas da própria página (o encaixe da F83 wave 6c). Nenhum app do Mac aberto. Nenhuma chave nos arquivos de evidência.
- **O sensor do projeto** (`sensors.visual`): `VISUAL_HOME_PATH=/start node mjrp-scripts/visual_parity/run.mjs test/visual/visual.config.mjs` (a Home mudou para `/start` na F85; o interruptor é do próprio config). Saída 1; P0 29 · P1 16 · P2 50. Evidência: `reports/evidence/F94/recheck/sensor/2026-11-24/`.
- **O sensor com o config do juiz** (os dois estados parados da passagem: o esqueleto e a falha): `W=pc|ph node mjrp-scripts/visual_parity/run.mjs reports/evidence/F94/recheck/run/f94.config.mjs`. Saída 1 nas duas larguras; computador P0 2 · P1 2 · P2 4, celular P0 2 · P1 2 · P2 2. Evidência: `reports/evidence/F94/recheck/sensor-f94/`.
- **O relógio e os quadros** (o movimento não é um estado parado): `reports/evidence/F94/recheck/judge.mjs`, nas 10 condições (2 navegadores × 2 larguras × com e sem «reduzir movimento», e o Chromium sem as transições de vista, a reserva da maneira A). Cada toque é seguido quadro a quadro dentro da página (o que se vê e cada animação viva, com o começo e o fim medidos a partir do toque), e o mesmo toque de novo com as animações paradas em 0, 45, 90, 150, 200 e 300 ms para uma foto. 413 conferências, 406 passam. Os quadros do protótipo nos mesmos ms e os pares lado a lado: `proto-frames.mjs` → `reports/evidence/F94/recheck/pairs/`. O fogo que corre de novo: `replay.mjs`.

## O que bate com a maneira C (medido)
| Item da referência | Medido | Condições |
|---|---|---|
| A tela sai em 90 ms (curva que acelera) e a nova entra em 210 ms depois dela, crescendo de 98 % a 100 % (TRN-01) | 90 ms `cubic-bezier(.4,0,1,1)`; 210 ms com 90 ms de espera, `cubic-bezier(0,0,.2,1)`, `scale(.98)` → 1; a passagem termina 336 a 365 ms depois do toque | com movimento, Chromium e WebKit, 1280 e 390 |
| Sem as transições de vista, cai na A | `#app` sai em 100 ms e entra em 200 ms, só esmaecendo | Chromium sem a API, 1280 e 390 |
| O fogo corre até a parada nova em 280 ms (TRN-03) | 280 ms `cubic-bezier(.3,0,0,1)`, da faixa de Álbuns à de Mistura e de volta ao voltar | com movimento (ver UAT-326) |
| A linha laranja sai (TRN-12) | nenhum `#globalProgress` nem barra de progresso, em nenhuma troca nem espera | todas |
| A tela que demora mostra o esqueleto com «Carregando…» e as barras acesas se mexem (TRN-04) | «Minha coleção» + «Carregando…», blocos parados; a fileira com `waiting` e as barras acesas animando; a tela toma o lugar dele esmaecendo em 150 ms | todas (o momento: ver UAT-327) |
| A falha: «Sem conexão», «Tentar de novo», barras baixas (TRN-05) | os dois textos; a fileira `flat`; nada no meio da animação; «Tentar de novo» traz «Suas séries de playlists» | todas |
| Dois toques seguidos (TRN-10) | Playlists e Acervo a 20, 60 e 160 ms: só Acervo chega; Playlists nunca desenhada depois do segundo toque; nenhuma cópia segurada, nenhuma animação viva no fim | todas |
| A folha de baixo do celular sobe em 280 ms e desce em 200 ms (TRN-08) | 280 ms `cubic-bezier(.3,0,0,1)`, termina ~300 ms depois do toque; 200 ms `cubic-bezier(.3,0,1,1)` | 390, com movimento |
| A janela do álbum nasce da capa e volta para ela (TRN-07) | recorte do retângulo da capa à janela inteira, 280 ms `cubic-bezier(.3,0,0,1)`; volta em 220 ms `cubic-bezier(.3,0,.8,.15)` | com movimento (a forma: ver UAT-328) |
| O foco vai para o título da tela nova (TRN-11) | o h1 «O Menu de Mistura» recebe o foco, também com um toque de verdade | todas (o contorno no Safari: UAT-325) |
| «Reduzir movimento» troca na hora (TRN-09) | nenhuma animação de tela, nenhum fogo correndo, folha e janela sem movimento; o esqueleto e «Carregando…» continuam, as barras paradas | com «reduzir movimento» |
| «álbuns», nunca «discos» | nenhum «disco» no que a passagem mostrou | todas |

## As divergências reais (issues abertas agora, `fixing (F94)`)
| Issue | Grav. | Âncora | O que | Evidência | Conserto |
|---|---|---|---|---|---|
| UAT-325 | P1 | ^f94-screen-change, TRN-11 (o protótipo dá `outline: none` ao título) | no Safari (WebKit), depois de cada troca por toque, o título da tela nova fica dentro de um contorno azul de foco; no Chrome não | `frames/webkit-1280-full-01b-blend-real-touch.jpg` × `frames/chromium-1280-full-01b-blend-real-touch.jpg`; `raw/judge-webkit-*.txt` (4 de 4 condições WebKit) | tirar o contorno do título que recebe o foco da passagem (`#app h1[tabindex="-1"]:focus { outline: none }` em `public/css/screen-motion.css`), como o protótipo |
| UAT-326 | P1 | TRN-03, ^f94-screen-waiting | o fogo corre de novo quando a tela que demorou chega (a faixa acesa volta a Álbuns e corre até Acervo outra vez); em toda troca ele também para ~50 ms no começo e recomeça, e sem as transições de vista volta ao começo em ~140 ms | `frames/chromium-1280-11-slow-arrived-fire-again.jpg`, `raw/replay.txt`; `raw/*-full.json` (`slow`: duas corridas, 9–292 ms e 2409–2692 ms, nas 4 combinações) | a barra seguir a parada de destino até ser desenhada de novo (não voltar ao `path` antigo quando a passagem fica `idle`): `public/js/shell/BarMenu.tsx`, `fireTravel.ts` |
| UAT-327 | P2 | TRN-04, ^f94-screen-waiting | o esqueleto começa a aparecer ~300 ms depois do toque e termina ~510 ms; a tela deixada fica inteira até 150 ms. No protótipo a tela sai no toque e o esqueleto entra aos 150 ms | `raw/chromium-1280-full.json` (`slow.anims`), `raw/chromium-1280-full-novt.json` | a saída da tela no toque (ou o esqueleto entrar sem a saída inteira) em `public/js/utils/screenPassage.js` |
| UAT-328 | P2 | TRN-07, TRN-08, ^f94-window-open-close | a janela cresce do retângulo da capa, mas a capa não voa até o lugar dela e o texto aparece desde o primeiro quadro; no celular, perto de 90 ms, a janela é transparente e a lista aparece por cima da grade | `pairs/chromium-1280-07-window-at-090ms.pair.jpg`, `pairs/chromium-390-07-window-at-090ms.pair.jpg` | a capa voando e o texto entrando depois de um terço, e o fundo opaco desde o começo: `public/js/ui/albumWindow/growFromCover.ts` |
| UAT-329 | P2 | ^f94-screen-waiting | no computador, esperando Acervo, a faixa de abas de Álbuns («Por álbum · Por artista…») continua sob o menu | `sensor-f94/pc/2026-11-24/pairs/webkit-w1280-dark/pc-waiting.pair.jpg` | a faixa de abas seguir a tela de destino durante a espera, como o celular já faz com o nome |

## As linhas dos sensores, julgadas
**Config do juiz (o esqueleto e a falha):**
- `font: body` (P0) e `font-size: body` (P1), nos dois estados e nas duas larguras: o `body` do protótipo é a página que o emoldura (fonte do sistema, 14 px), não a tela; o do produto é o do app. **Falso positivo do juiz** (a regra lê o `body`, fora da raiz `[data-judge-root]`); proposta abaixo.
- `header-height` (P2, computador): 72 px × 117 px. Na espera é real (as abas de Álbuns, UAT-329); na falha, as abas são as de Playlists, a tela de destino, que o protótipo não desenha: **falso positivo de dado**.
- `token-names` (P2): os nomes das variáveis do protótipo e do app são outros. **Falso positivo do juiz.**
- O painel da falha no produto tem o título e o texto menores que no protótipo: é o painel de hoje, sem mudança na F94 (Content Map «de hoje, sem mudança»); o protótipo o redesenhou de memória. **Não é divergência desta entrega.**

**Sensor do projeto (a Home em `/start` e a página de entrada):** as 95 linhas caem em telas que a F94 não mudou (nenhuma mudança em `public/splash*`, `public/js/screens/start/`, `TopNav.tsx`, `Footer.tsx`); `shell-order` (20 P0: a referência da Home é de antes do menu do topo da F88), `capture` (7 P0: os encaixes do config que sumiram com a F95 e a F96, `scrollIntoView` da página de entrada, o «abrir» do celular da Home) e `font: cardTitle` (2 P0, página de entrada) já existiam. **Não são da F94; nenhuma issue.** Proposta abaixo.

## O que fica com o humano
- Nenhuma decisão nova. As cinco issues voltam à F94 (`fixing (F94)`); o MJRP decide se cada uma segue antes ou depois da produção.

## Propostas para os juízes
- **Config do projeto** (`test/visual/visual.config.mjs`, dono: quem mantém o sensor do projeto, F84): o padrão da Home passar a `/start`; os encaixes da página de entrada (F80 a2, a3, a5, b1, b2) e o do celular da Home (reorder, removed) atualizados; a referência da Home trocada pela aprovada depois do menu da F88. Hoje ele roda, mas quase só mede o que mudou de lugar.
- **Kit** (`facts.mjs`): `font: body` e `font-size: body` lidos dentro de `facts.root` quando o config dá um, para um protótipo-comparador não virar P0. Incidente: esta rodada.

## O que não foi comparado, e por quê
- Os quadros do protótipo depois de 90 ms na troca de tela não servem de par: o protótipo espera a saída terminar para pôr a tela nova, e a saída parada no relógio nunca termina. A entrada foi conferida pelos números (duração, espera, curva, escala) e pelos quadros do produto.
- «Uma nova versão do app foi publicada» (TRN-06): recarrega a página; não exercitado.
- O gesto de voltar do Safari no iPhone: só num aparelho.
- A janela pequena «Ordenar» do computador: no produto é uma lista nativa do navegador, sem janela para animar (a diferença está registrada no info-arch pela construção).
- Sem as transições de vista (a reserva A), o fogo segue correndo em vez de saltar como na A do protótipo: lido como mais perto da C aprovada, sem issue (o recomeço dele está no UAT-326).

## Como rodar de novo
```
MJRP_MACHINE_HOME=$HOME/.mjrp/album-blender MJRP_HEAVY_NICE=off python3 mjrp-scripts/machine_load.py run --label f94-judge --wait 3600 -- npx vite build
MJRP_MACHINE_HOME=$HOME/.mjrp/album-blender MJRP_HEAVY_NICE=off python3 mjrp-scripts/machine_load.py run --label f94-judge-runs --wait 3600 -- bash reports/evidence/F94/recheck/run-all.sh
MJRP_MACHINE_HOME=$HOME/.mjrp/album-blender MJRP_HEAVY_NICE=off python3 mjrp-scripts/machine_load.py run --label f94-judge-more --wait 3600 -- bash reports/evidence/F94/recheck/run-more.sh
```
