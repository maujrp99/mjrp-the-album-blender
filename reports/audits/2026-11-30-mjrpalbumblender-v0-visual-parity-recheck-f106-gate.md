---
type: ux-audit
moment: delivery
feature: F106
subject: "Reconferência visual do botão «Tempere!» (passo 4 trancado até o fim do passo 3), contra o v2 aprovado"
project: mjrpalbumblender-v0
date: 2026-11-30
judged: true
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
duration_s: 43
status: done
---

# Reconferência visual — F106, o botão «Tempere!»

**Veredito: passa, sem P0, P1 nem P2.** Referência: `design/proposals/f106-ingredients-and-seasonings/blend-option-a-v2-fewer-words-chips.html`.

## Como foi feito
- Ramo `claude/f106-seasonings-gate` (04feadf), site construído de novo por mim (`vite build`, pela fila da máquina) e servido pelo roteiro de prova do próprio ramo (`gate-proof.mjs`), Chromium e WebKit, 1280 e 390 px. Maçã, Spotify e Firebase de produção abortados; dados de mentira; nenhum app aberto.
- Resultado do roteiro: 48 de 48 (`reports/evidence/F106/gate-recheck/run.txt`, `gate-facts.json`).
- Olhei as capturas (Chromium, 1280 e 390: esperando e aberto) e usei o fluxo: botão apertado pelo teclado, receita trocada (passo 4 tranca de novo), receita com tudo pronto (abre sozinho).

## O que se viu
- **Passo 4 trancado** (cadeado, esmaecido, «Conclua os passos anteriores para liberar») tem o mesmo aspecto do passo 5 trancado, nos dois tamanhos.
- **Botão «Tempere!»** no fim do passo 3: visível, com nome, 160 x 50 px (acima de 44 px no celular), em Chromium e WebKit.
- **Depois de apertar:** o passo 4 abre com seus controles, o foco vai ao título do passo 4, o rastreador passa de 3 para 4, «Misture!» abre; o botão some. Receita nova: tranca de novo e o botão volta.
- **Celular:** a barra de baixo diz «Passo 3 de 5: conclua os ingredientes» (Misturar! apagado) até o passo 4 abrir; depois mostra a receita e libera.
- **Resto da tela** (chips «Ingredientes já prontos:», grade Top 1–10, «Temperos já prontos:», agrupamento): sem diferença visível do v2; sem rolagem lateral; sem erro de console.

## Limite
Comparação do resto da tela com o v2 foi a olho, nas capturas; não rodei o sensor lado a lado completo (teto de tempo da reconferência).
