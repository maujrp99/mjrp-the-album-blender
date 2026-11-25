---
type: ux-audit
feature: F94
subject: "F94 · reconferência visual independente dos consertos das transições (ramo fix/f94-transition-fixes até 6084550: UAT-325, 326, 328, 329)"
date: "2026-11-25 11:16"
moment: delivery
judged: "o build local de fix/f94-transition-fixes (6084550), pt-BR, 1280 × 800 e 390 × 844, Chromium e WebKit, com e sem «reduzir movimento», e Chromium sem as transições de vista × design/proposals/f94-transitions/prototype-v1.html #way=c e os estados ^f94-*"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 1
human_decisions: 0
duration_s: 3000
status: open
---

# Reconferência visual independente · F94 · consertos das transições

**Veredito: passa (pass), 0 P0 · 0 P1 · 1 P2 (resto do UAT-326).** Os sensores avaliaram (saída 1, só falsos positivos já julgados na rodada anterior). Os quatro consertos se sustentam nos dois navegadores e nas duas larguras; nada regrediu nas transições que a rodada anterior aprovou. UAT-327 (o esqueleto perto de 280–300 ms, não 150 ms) segue aberta de propósito e foi medida igual.

## Como foi rodado
- **Objeto:** `fix/f94-transition-fixes` (6084550), construído (`npx vite build`, pela fila da máquina) e servido em 127.0.0.1.
- **Bloqueios:** todo pedido que não é http para 127.0.0.1 é abortado (Apple Music, iTunes, Spotify, Firebase, qualquer esquema que não http). Nenhuma conta, chave ou senha. Nenhum app do Mac aberto.
- **O método da rodada anterior, de novo** (`reports/evidence/F94/fixes-recheck/run-all.sh`): `judge.mjs` nas 10 condições; o sensor com o config do juiz nas duas larguras; `proto-frames.mjs` e os pares lado a lado.
- **O olhar do juiz sobre cada conserto** (`fixes.mjs`, `fixes-window.mjs`): toque de verdade, tela lenta (1,2 s e 2,4 s), cada quadro lido dentro da página; a janela parada em 0, 45, 90, 100, 150, 200 e 280 ms.
- **O sensor do projeto** (`sensors.visual`) não foi rodado de novo: as 95 linhas da rodada anterior caem em telas que este ramo não toca (o diff contra a `main` só mexe em `screen-motion.css`, `BarMenu.tsx`, `TopNav.tsx`, `passageDestination.ts`, `growFromCover.ts`, `screenPassage.js`).

## Os consertos, um a um
| Issue | Veredito | Medido | Evidência |
|---|---|---|---|
| UAT-325 (contorno azul no Safari) | consertado | toque de verdade em Mistura, Acervo e Playlists: o foco vai para o h1, `outline: none`, sem sombra; WebKit 1280 e 390 (`:focus-visible` verdadeiro, sem contorno) e Chromium | `frames/webkit-1280-full-01b-blend-real-touch.jpg`; `raw/judge-webkit-*.txt` (4 de 4 passam; antes 0 de 4) |
| UAT-326 (o fogo corre de novo) | consertado no P1; resta um P2 | tela lenta: uma animação só do fogo (antes duas: no toque e ~2400 ms), nas 6 condições com movimento; a parada acesa muda uma vez e não volta. Sem as transições de vista: a segunda animação continua de onde a primeira estava (termina ~298 ms; antes 431 ms). **Resto (P2):** na troca rápida com transições de vista, a animação do fogo ainda é criada duas vezes (a primeira cancelada em ~15–35 ms, a segunda corre 280 ms e termina ~335 ms); não se vê uma segunda corrida | `raw/*-full.json` (`slow.anims`, `change.anims`); `raw/fixes.txt` |
| UAT-328 (a janela do álbum) | consertado | a capa voa da capa tocada ao lugar dela (cópia em [90,636,199] → [177,149,128] no computador; [16,249,173] → [16,64,112] no celular), as duas capas de verdade escondidas enquanto isso; o texto em 0 até 90 ms, 0,29 em 150 ms, 0,56 em 200 ms; a janela e o fundo em opacidade 1 desde o quadro 0 (o fundo escurece pela cor); aberta e fechada de uma vez (Esc em 110 ms): nenhuma capa escondida, nenhuma cópia perdida; com «reduzir movimento» nada se move | `pairs/chromium-1280-07-window-at-090ms.pair.jpg`, `pairs/chromium-390-07-window-at-090ms.pair.jpg`, `pairs/chromium-390-07-window-at-180ms.pair.jpg`, `frames/webkit-390-full-07-window-at-090ms.jpg`; `raw/fixes-window.txt` (45 de 46; a falha é da sonda: dois elementos sem desenho no WebKit, o quadro mostra o texto entrando por igual) |
| UAT-329 (as abas de Álbuns sob o menu) | consertado | Álbuns → Acervo lento: a linha de Álbuns sai no toque (≤ 133 ms) e não volta; Álbuns → Playlists lento: a linha de Playlists durante a espera; Playlists → Acervo: sem linha; voltar do navegador e tocar Álbuns de novo durante a espera: o menu termina em Álbuns. O sensor não acusa mais `header-height` na espera | `sensor-f94/pc/2026-11-25/pairs/webkit-w1280-dark/pc-waiting.pair.jpg`; `raw/fixes.txt` |

## O que não regrediu
`judge.mjs`, 10 condições: 411 de 413 passam (antes 406). As duas que falham são «o esqueleto ~150 ms» sem as transições de vista (283 e 288 ms): é o UAT-327, aberto de propósito. Durações e curvas da troca (90 / 210 ms), o fogo (280 ms), a folha do celular (280 / 200 ms), a janela (280 / 220 ms), dois toques seguidos, a falha («Sem conexão», «Tentar de novo»), «reduzir movimento», nenhum «Loading...» vindo de `/home`, nenhuma linha laranja, nenhum «discos», nenhum erro na página.

## As linhas do sensor, julgadas
Config do juiz: computador P0 2 · P1 2 · P2 3, celular P0 2 · P1 2 · P2 2, saída 1. `font: body` (P0) e `font-size: body` (P1): falso positivo do juiz (lê o `body` do protótipo-comparador). `token-names` (P2): falso positivo do juiz. `header-height` (P2, só na falha): falso positivo de dado (as abas de Playlists, a tela de destino). Nenhuma divergência real.

## O que fica com o humano
- Nenhuma decisão nova. O resto do UAT-326 (P2) volta à F94.

## O que não foi comparado, e por quê
- O sensor do projeto inteiro (acima). «Uma nova versão do app foi publicada» (TRN-06) e o gesto de voltar do Safari no iPhone: como na rodada anterior.
- O fechar da janela (220 ms) foi medido, não redesenhado: o conserto é da abertura.
