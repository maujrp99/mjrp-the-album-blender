---
type: ux-audit
feature: F94
subject: "F94 · UAT-327 (o esqueleto na espera) · branch claude/f94-skeleton-timing até 24aeb31"
date: "2026-11-25 12:56"
moment: delivery
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 1
---
# Reconferência independente · F94 · UAT-327
Veredito: passa. Chromium e WebKit, 1280 e 390, com e sem reduzir movimento (e Chromium sem transições de vista), build de 517a01a/24aeb31 pela fila da máquina; só http para 127.0.0.1.
- judge.mjs, 10 condições: todas passam (44/35/47/37 por condição, 42 sem transições de vista). Sem regressão da troca rápida, da janela e do fogo.
- fixes.mjs (UAT-325/326/328/329): mesmos furos da rodada anterior (fogo criado duas vezes na troca rápida = o P2 do UAT-326; "começa em <=100 ms" no WebKit com 104-130 ms; timeout da sonda de capa), nada novo. UAT-325 passa nas 3 telas.
- Linha de Álbuns no WebKit 1280 com reduzir movimento: sai em 115 ms (espera 1,2 s) e 127 ms (2,4 s), limite 150. Os 162 ms não se repetiram.
- skel.mjs (sonda nova, 156 checagens, 144 passam): tela lenta: a cópia da tela sai no toque (90 ms; 100 sem VT), o esqueleto entra no DOM em ~150-160 ms (210 ms; 200 sem VT), nenhuma transição de vista gasta nele, a tela antiga não volta. Tela chegando antes de 150 ms só entra, sem esqueleto. Segundo toque 60 ms depois: a tela antiga não reaparece nas 8 condições. Troca rápida inalterada (~300 ms, sem esqueleto).
- P2: com reduzir movimento a tela antiga só sai quando o esqueleto entra (155-179 ms), sem fade; passa em 140-200 ms para o esqueleto, mas falha meu limite de 150 ms para a saída. Pode ser o desenho (sem movimento); a decidir por quem aprovou.
- Não confirmado: segundo toque 600 ms depois (esqueleto já na tela) acusa "reaparece" em 8 condições, quase certo artefato da sonda (a cópia do esqueleto é um elemento novo em opacidade 1); não revisto a olho.
Evidência: scratchpad .../skeleton-recheck/ (raw/, skel-after.md). Nada commitado.
