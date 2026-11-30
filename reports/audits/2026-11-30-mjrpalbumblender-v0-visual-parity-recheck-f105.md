---
type: ux-audit
feature: F105
subject: "F105 · reconferência visual independente, segunda passada: o Salvar do Painel põe no ar direto e a mensagem «Salvo e no ar» é trazida para a janela (claude/f105-save-without-confirm em 076588c)"
date: "2026-11-30 14:42"
moment: delivery
judged: "build local do ramo (076588c, vite build feito pelo juiz pela fila da máquina) × o spec da F105 (REQ-01, REQ-02) e as mensagens do próprio Painel (via rápida: não há protótipo aprovado da mensagem nova); pt-BR, Chromium e WebKit, 1280 × 800 e 390 × 844; administrador de prova (registro substituto, sem senha), banco substituto em memória; seções usadas: Textos, Caixa de Álbuns e Funções"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 2
human_decisions: 1
duration_s: 258
status: open
---

# Reconferência visual independente · F105 · segunda passada (076588c)

**Veredito: passa (pass), 0 P0 · 0 P1 · 2 P2.** Os três achados da primeira passada estão consertados nas duas larguras e nos dois navegadores, e o resto não regrediu. Ficam dois pontos menores, novos, sobre o salto da página.

**Sobre o tempo:** esta passada levou 258 s (build, roteiro e olho), dentro do teto de 5 minutos. A primeira (em f254ec3) levou 441 s e passou do teto; este relatório a substitui.

## Os achados da primeira passada

| # | Era | Agora |
|---|---|---|
| 1 (P1) | Salvando com a página rolada, «Salvo e no ar» ficava fora da janela | **Consertado.** Em Textos e na Caixa a mensagem aparece inteira na janela logo após o clique, abaixo da barra de cima, sem nada por cima. Vale também para «Não salvou…» e para o aviso de conflito. `textos-chromium-1280-3-saved-where-the-person-was.jpg`, `textos-chromium-390-3-saved-where-the-person-was.jpg`, `caixa-chromium-1280-3-saved-where-the-person-was.jpg`, `textos-webkit-390-7-conflict-where-the-person-was.jpg` |
| 2 (P2) | Em Funções a mensagem era um aviso cinza, sem «✓» | **Consertado.** Verde como nas outras seções, com «✓», contraste 8,5:1. `funcoes-chromium-1280-2-saved-off.jpg` |
| 3 (P2) | Em Funções, a 390, a mensagem caía abaixo da dobra | **Consertado.** Com o interruptor no pé da janela, a página sobe o bastante para a mensagem caber inteira. Rolando para longe depois, a página não volta sozinha. `funcoes-chromium-390-2-saved-off.jpg` |

## Fumaça do resto (228 conferências, 224 passam)

Um clique salva, sem quadro de confirmação, nas três seções; uma gravação por salvar; os resumos certos (2 e 6 textos, a Caixa com quem entrou e saiu, o interruptor ligado e desligado); texto inválido recusado sem gravar; conflito com outro aparelho parando o salvar em Textos, na Caixa e em Funções; barra de volta a «Tudo salvo»; barra de cima, menu e título no mesmo lugar; sem rolagem lateral; sem erro de página. As 4 que falham são o ponto A abaixo. Saída em `judge-proof.txt`, medidas em `judge-facts.json`.

## O que fica em aberto (2 P2, novos, do conserto)

| # | Gravidade | O que é | Onde | Como ver |
|---|---|---|---|---|
| A | P2 | Uma **segunda recusa seguida** não é trazida para a janela: a página só vai até a mensagem quando o estado do salvar muda, e de «recusado» para «recusado» ele não muda. Quem conserta um de dois textos inválidos e salva de novo fica sem ver o «Não salvou…». | Textos, 1280 e 390, os dois navegadores. `Said` em `public/js/screens/admin/SaveBar.tsx` (o efeito depende só de `step`) | `/admin/texts/panelSave` → num texto do fim da lista, tirar o `{count}` do português → «Salvar» (a mensagem aparece) → rolar de volta até o texto → «Salvar» de novo: a mensagem fica 3 200 px acima (5 500 px a 390). `judge-proof.txt`, linhas «refused a SECOND time» |
| B | P2 | O **salto leva a página ao topo** e tira de vista o texto que a pessoa editava (de 3 500 px para 0 a 1280; de 6 000 px para 0 a 390). Depois de um salvar que deu certo é só perder o lugar na lista. Na recusa incomoda mais: a pessoa é levada para longe do texto a consertar, e a mensagem não diz qual é. | Textos (lista longa); na Caixa o salto é curto | editar um texto do meio da lista e salvar: a tela mostra o topo. `judge-facts.json`, «the jump» |

**Dono dos dois:** quem implementou a F105. **Decisão que fica com o MJRP (1):** o ponto B é uma troca (ver a mensagem × não perder o lugar); vale olhar e dizer se fica assim.

**Issues:** não abri as linhas em `docs/specs/uat.md` nem a entrada no `docs/log.md`: o pedido proíbe tocar em docs fora da evidência e deste relatório. Ficam para quem pediu, com `Reportado por: juiz`, `**Aberta por:** agente (juiz da F105)` e `fixing (F105)`.

## O que não foi conferido, e por quê

- **Identidade e marca, Ícone e aba, Topo e menu, Texto em arquivo**: usam o mesmo `Said` pelo código, mas não foram usadas na tela.
- **O sensor visual do projeto não rodou**: não há protótipo aprovado da mensagem nova; a metade mensurável foi o roteiro do juiz.
- **Inglês**; falha de gravação («Tentar de novo»); a pergunta ao sair com mudanças; a Caixa com o conjunto fixo da página de entrada (a Caixa abriu sobre uma caixa publicada de prova, com os 15 álbuns reais do código).
- **Receitas da Mistura** fica com a outra entrega, como combinado.
- Nada foi publicado, nenhum link da Apple ou do Spotify foi clicado, o Firebase de produção nunca foi chamado.

## Como rodar de novo

`npx vite build --outDir <pasta fora do repositório>` pela fila da máquina, depois
`DIST=<pasta> OUT=reports/evidence/F105/recheck [ENGINES=chromium,webkit] [ONLY=texts,crate,switches] node reports/evidence/F105/recheck/judge.mjs`.
As capturas guardadas são as do Chromium e uma do WebKit; as demais foram para `_backups/` (fora do git).
