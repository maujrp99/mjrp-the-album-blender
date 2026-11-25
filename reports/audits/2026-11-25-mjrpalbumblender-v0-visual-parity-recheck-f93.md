---
type: ux-audit
feature: F93
subject: "F93 · reconferência visual independente: a seção «Funções» do Painel e o Discogs atrás da chave (claude/f93-feature-switches até b9fa9e1)"
date: "2026-11-25 18:37"
moment: delivery
judged: "site CONSTRUÍDO do ramo (b9fa9e1) com os emuladores do login e do banco × protótipo aprovado design/proposals/f82-cms/prototype.html (seção «Funções») e × a main construída (4e605b9) como linha de base do resto; Chromium e WebKit, 1280 × 800 e 390 × 844; português; conta de teste de administrador criada no emulador; o servidor do app respondido pelo próprio teste"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 2
human_decisions: 1
duration_s: 1200
status: open
---

# Reconferência visual independente · F93 · as chaves das funções no Painel e o Discogs atrás da chave

**Veredito: passa (pass), 0 P0 · 0 P1 · 2 P2.** A seção «Funções» bate com o protótipo aprovado nas duas larguras e nos dois navegadores; com o Discogs desligado não sobra elemento nem palavra dele em nenhuma superfície do inventário e nenhum arquivo da função é pedido, também para quem já visitou; ligado, o inventário fica igual ao da `main` pixel a pixel. Duas divergências menores viraram issues (UAT-345, UAT-346); uma diferença declarada no plano fica para o olho do MJRP.

## O que foi conferido

O roteiro do juiz é `reports/evidence/F93/recheck/judge.mjs` (a montagem do construtor — emuladores, build, servidor da prova — com a parte do navegador escrita pelo juiz); a saída inteira está em `reports/evidence/F93/recheck/recheck-run.txt`: **53 de 58** linhas passam; as 5 que não passam estão julgadas abaixo.

| Pedido | Prova | Resultado |
|---|---|---|
| (a) Painel «Funções» × protótipo | Os quatro pares (navegador × largura): três cartões, a etiqueta do estado, «O que faz · Onde aparece · Desligada, a pessoa vê · Para quem», a chave à direita (embaixo, a 390). A chave **pergunta antes** (o estado não muda enquanto pergunta; «Cancelar» não muda nada); «Ligar agora» / «Desligar agora» salvam, o aviso «Ligada/Desligada em produção…» aparece e o estado segura depois de recarregar. A **segunda trava** aparece no cartão e segue o servidor: «não conseguiu ler esta chave. Não é o mesmo que desligada…» em faixa de aviso quando o servidor responde «unknown», «responde ligado» quando liga. «Português para todos» aparece travada (chave desabilitada, nota «Não conectada»). Sem rolagem horizontal. | passa nas 4 condições |
| (b) Discogs desligado | Visitante novo **e** quem já visitou com a função ligada (o mesmo perfil do navegador), com o servidor respondendo «ligado»: nenhum elemento da função, nenhum link e nenhuma ocorrência de «discogs» no HTML da página, da janela do álbum, da edição, da outra vista (1280) e das folhas do telefone «mais», «estado» e «ações» (390); a loja Discogs some de «Onde comprar» (ficam Amazon e iMusic); o rodapé sem a frase; **nenhum arquivo da função pedido** e o servidor nem é perguntado. | passa nas 4 condições |
| (c) Discogs ligado | O ramo ao lado da `main` construída (que segue só o servidor, como a produção hoje): os mesmos elementos em cada superfície (valor, crédito, loja, frase do rodapé, «Atualizar valores»), a rodada começa e termina com o mesmo aviso nos dois lados, e as capturas diferem **0 % a 0,005 %**. | passa nas 4 condições |
| (d) Frases do Discogs em «Textos» | A busca «Discogs» lista 38 frases para editar; a frase do rodapé foi editada em português, salva pelo passo de confirmação, e aparece no rodapé do inventário com a chave ligada; com a chave desligada ela não está na página. | passa (Chromium, 1280) |
| (e) O resto não se moveu | Ramo × `main`, Chromium, 1280 e 390: início, álbuns, playlists, Textos e Receitas do Painel diferem de 0 % a 0,125 % (a animação do início); o inventário com a função desligada difere só onde deve (a loja Discogs, que a `main` ainda mostra com o servidor desligado). | passa |

## O olho nos pares

- **Painel, 1280** (`chromium-1280-on-painel-2-ask.png` × `chromium-1280-prototype-2-ask.png`): mesma ordem e mesmos componentes; a pergunta em faixa com a borda laranja e os dois botões; a trava dentro do cartão, antes da pergunta. Diferenças reais: a etiqueta «ligada em produção» sem o verde (UAT-345) e a linha das candidatas sem a caixa (UAT-346).
- **Painel, 390** (`chromium-390-on-painel-2-ask.png` × `chromium-390-prototype-2-ask.png`): tudo empilhado como no protótipo, a chave abaixo do texto, os botões da pergunta numa linha.
- **Inventário desligado** (`*-off-returning-inventory*.png`, `*-off-new-inventory*.png`): sem buraco onde ficavam o botão, o crédito e os avisos; o cartão diz «Ainda sem valor».
- **Inventário ligado** (`*-on-branch-*` × `*-on-main-*`): iguais.

## Divergências reais (issues abertas, P2, `fixing (F93)`)

| Issue | O que é | Com quem |
|---|---|---|
| UAT-345 | A etiqueta «ligada em produção» é cinza como a «desligada»; no protótipo é verde | o construtor da F93 |
| UAT-346 | A linha «Candidatas a ganhar chave depois» é texto solto; no protótipo é uma caixa tracejada com o título em negrito | o construtor da F93 |

A lacuna já aceita (UAT-344, o comando da rodada ainda no controlador do inventário) não foi julgada de novo.

## As 5 linhas que não passaram, julgadas

Todas no WebKit, todas a mesma: o navegador registra «Fetch API cannot load …/google.firestore.v1.Firestore/Listen|Write/channel» quando a página é recarregada ou fechada com o canal do banco aberto. **Falso positivo da montagem da prova** (o canal passa pelo servidor da prova até o emulador e é cortado na troca de página): nas mesmas condições o salvar, a releitura depois de recarregar, os álbuns e todas as checagens de função passam. Não é issue.

## Fica com o MJRP

- **«Para quem» é texto, não um controle.** O protótipo desenha «Todos · Só pessoas nomeadas» como botões (marcado «estado de exemplo»); o site diz que isso é definido no servidor (a variável `DISCOGS_VALUES_FOR`), como o plano da F93 declara. Bate com o plano, difere do desenho: a decisão de manter assim é dele.

## Limites

- A chave em «não foi possível ler» (a leitura do banco falhando no Painel) não foi forçada no navegador; está nos testes da seção (`test/screens/admin/SwitchesSection.test.tsx`). O «unknown» conferido aqui é o do servidor, na segunda trava.
- A 1280, para quem já visitou, a janela do álbum na vista de cartões não abriu no roteiro (aparece «absent»); está coberta pela janela na outra vista no mesmo perfil, pelo visitante novo e pelo telefone.
- A 390 o botão «Atualizar valores» fica na folha de ações: foi visto lá (igual à `main`), a rodada foi disparada só a 1280.
- No WebKit a 390, a captura de página inteira do Painel desenha o cabeçalho fixo no meio da página (`webkit-390-off-painel-3-saved.png`); lido como artefato da captura com o cabeçalho fixo, não confirmado numa captura só da janela. O cabeçalho é do casco do Painel, anterior à F93.
- O Firebase do site é trocado, no build da prova, pelo dublê do construtor (`test/visual/support/firebaseOnTheEmulator.js`); o servidor do app é respondido pelo teste. Nenhum endereço fora desta máquina foi atendido (recusados: apis.google.com, cdn.jsdelivr.net, fonts.googleapis.com).
- Comparação com a `main` por contagem de pixels do juiz, não pelo sensor visual do projeto (não há cenário dele para esta seção).

## Como rodar de novo

```
git archive main | tar -x -C <pasta fora do repositório>   # e um link de node_modules para o do ramo
F93_MAIN_ROOT=<essa pasta> VITEST_MIN_THREADS=1 MJRP_HEAVY_NICE=off MJRP_MACHINE_HOME=$HOME/.mjrp/album-blender python3 mjrp-scripts/machine_load.py run --label f93-judge --wait 3600 -- node reports/evidence/F93/recheck/judge.mjs
```
