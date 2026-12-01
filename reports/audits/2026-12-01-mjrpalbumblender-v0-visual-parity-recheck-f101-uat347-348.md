---
type: ux-audit
feature: [UAT-347, UAT-348]
subject: "F101 · reconferência visual independente do conserto da UAT-347 (caixas de marcar de «Textos» 18 px e laranja) e da UAT-348 (respiro da lista na folha «Escolha a tela» do celular), ramo claude/f101-fix-uat-347-348 (último commit de tela: bf55e1d)"
date: "2026-12-01 11:38"
moment: delivery
judged: "o site do ramo montado como o publicado (node scripts/publication-budget.mjs --out <scratchpad>, dublês de mesmo tamanho), o Painel em /admin/texts com o administrador e o banco substitutos em memória do juiz da F101 (nunca o Firebase de produção, nenhum pedido a Apple ou Spotify); Chromium e WebKit sem janela, 1280 × 800 e 375 (toque); referência: protótipo A2 da F101 (design/proposals/f101-texts/option-a2-side-list-b-index.html)"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 78
status: closed
---

# Reconferência visual independente · F101 · UAT-347 e UAT-348

**Veredito: passa (pass), 0 P0 · 0 P1 · 0 P2.** As caixas de marcar de «Textos» têm o tamanho e a cor do protótipo A2, e a lista da folha «Escolha a tela» no celular tem o respiro do protótipo. Nada mais no Painel mudou.

**Como medi:** montei o site do ramo de novo (`machine_load.py run --label f101-judge -- node scripts/publication-budget.mjs`, dentro do orçamento) e rodei de novo a prova de quem consertou (`reports/evidence/F101/fix-uat-347-348/verify.mjs`, DIST e OUT no meu scratchpad): **12 de 12 conferências passam**, nos dois motores. Depois olhei os pares lado a lado.

## UAT-347 · as caixas de marcar (1280)

| | Ramo (o conserto) | Protótipo A2 |
|---|---|---|
| «Só os que aguardam você» | 18 × 18, `accent-color` rgb(249, 115, 22), laranja marcada | 18 × 18, laranja (`.cms-only input{width:18px;height:18px;accent-color:var(--ak-accent)}`) |
| caixa de cada linha (`.cms-chk`) | 18 × 18, laranja marcada, branca desmarcada | 18 × 18, mesma aparência |

Pares: `prod-chromium-1280-only.jpg` (gerado de novo) × `reports/evidence/F101/recheck/proto-chromium-1280-only.jpg`; WebKit em `prod-webkit-1280-only.jpg`. A olho: mesmas caixas, mesmo lugar à esquerda da chave do texto e à esquerda de «Só os que aguardam você». As contagens diferem (12 × 41) porque o banco substituto tem menos textos aguardando: dado, não divergência.

## UAT-348 · a folha «Escolha a tela» (375)

| | Ramo | Protótipo A2 |
|---|---|---|
| `padding` da lista na folha | 10px 10px 12px | 10px 10px 12px (`.tx-list.ix` vence `.tx-sheet .tx-list{padding:0}`) |
| linha da tela aberta (faixa «Criar») | 20 px da borda esquerda, 20 px da direita, 335 de largura | 20 / 20 |
| rolagem lateral · erros no console | nenhuma · nenhum | — |

Pares: `prod-chromium-375-sheet.jpg` × `proto-chromium-375-sheet.jpg` e o par do WebKit. A olho: a faixa de «Criar», os pontos, o trilho vertical e as contagens ficam no mesmo x do protótipo; antes do conserto a faixa ia quase de borda a borda.

## O que não mudou

- O conserto toca só `public/css/admin-skin.css`, duas linhas: a regra nova vale só para `.cms-only input` e `.cms-chk input`, e a outra só tira o `padding: 0` de `.tx-sheet .tx-list`. Essas classes só aparecem em `TextRow.tsx`, `TextsNav.tsx` e `TextsPanel.tsx` (`git grep`): nenhuma outra tela do Painel as usa. A lista ao lado dos textos na tela grande (`.tx-list`, linha 677) não mudou, e na captura de 1280 está como antes.
- Na captura de 375, o cabeçalho da página por trás da folha e os títulos («Escolha a tela», «Fechar», a legenda) ficam onde estavam; a diferença de 3 a 4 px na altura das linhas em relação ao protótipo já existia (o protótipo tem a sua própria barra no alto) e não vem deste conserto.

## Para saber, sem issue

- O sublinhado tracejado nos textos do protótipo é a marcação de anotação do protótipo, não do produto.
- O texto do commit bf55e1d diz que a lista «keeps its 10 px» (o respiro da lista); o efeito na tela é a linha a 20 px da borda da folha (10 da folha + 10 da lista). As duas descrições falam da mesma coisa.
