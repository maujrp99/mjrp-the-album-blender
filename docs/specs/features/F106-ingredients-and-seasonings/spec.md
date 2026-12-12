---
status: In Progress
lane: standard
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F106: Ingredientes e temperos — a receita dividida entre a base e os ajustes

## Summary
**A feature:** As seis perguntas de uma receita se dividem pela regra «base e ajuste». **Ingredientes**, a base que toda receita precisa: qual fonte de ranqueamento, qual prioridade (topo ou fim: as melhores ou as piores, as mais ou as menos populares, as mais ou as pior avaliadas), quantas faixas pular e quantas selecionar. **Temperos**, os ajustes opcionais, que começam em «qualquer»: a duração das faixas, o agrupamento, a estrutura da playlist e a duração total. A divisão vale na tela de Mistura (o que a pessoa ajusta), em «Configurar» e no construtor de blocos, e a regra está escrita em negrito no cabeçalho da seção Receitas da Mistura do Painel. Os textos de cada pergunta seguem a fonte e a prioridade da receita (numa receita do fim, «as menos ouvidas», nunca «Top»), e o valor de partida segue o bloco.

**Por quê:** Palavras do MJRP (2026-11-30): as seis perguntas («Qual fonte de ranqueamento utilizar? Qual prioridade utilizar, Top or Bottom? … Quantas faixas pular? Quantas faixas selecionar? Qual duração das faixas selecionar? Qual o agrupamento utilizar»); «Os blocos de hoje deve prover ao admin e usuário responder essas perguntas, esses são os ingredientes/temperos da playlist … podemos fazer uma analogia e separar entre ingredientes e temperos?»; «duração das faixas pra mim poderia ser tempero?»; «gosto da regra "«base e ajuste»:" e ela deveria estar escrita em negrito no Header da seção Receitas da mistura». E, antes, sobre a receita «As menos ouvidas»: «o texto nao deveria ser top nem Escolha quantas das melhores faixas pegar de cada álbum».

**Como saber que funcionou:** Os requisitos do spec se cumprem, no site: O cabeçalho da seção Receitas da Mistura traz, em negrito, a regra «base e ajuste»: o que são ingredientes e o que são temperos. A tela de Mistura, «Configurar» e o construtor de blocos agrupam as perguntas em Ingredientes (fonte, prioridade, pular, selecionar) e Temperos (duração das faixas, agrupamento, estrutura, duração total). O texto de cada pergunta segue a fonte e a prioridade da receita (as mais ou as menos populares, as mais ou as pior avaliadas, as do seu ranking), sem «Top» numa receita do fim; o valor de partida de um ingrediente segue o bloco da receita.

## Requirements
- [REQ-01] O cabeçalho da seção Receitas da Mistura traz, em negrito, a regra «base e ajuste»: o que são ingredientes e o que são temperos · fixes S-74
  verified_by:: `test/screens/admin/RecipeBaseAndAdjustment.test.tsx` e a reconferência visual independente `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f106.md`
- [REQ-02] A tela de Mistura, «Configurar» e o construtor de blocos agrupam as perguntas em Ingredientes (fonte, prioridade, pular, selecionar) e Temperos (duração das faixas, agrupamento, estrutura, duração total) · fixes S-74
  verified_by:: `test/screens/blend/Blend.ingredientsAndSeasonings.test.tsx`, `test/screens/admin/RecipeBaseAndAdjustment.test.tsx` e `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f106.md`
- [REQ-03] O texto de cada pergunta segue a fonte e a prioridade da receita (as mais ou as menos populares, as mais ou as pior avaliadas, as do seu ranking), sem «Top» numa receita do fim; o valor de partida de um ingrediente segue o bloco da receita · fixes S-74
  verified_by:: `test/screens/blend/Blend.ingredientsAndSeasonings.test.tsx`, `test/screens/admin/RecipeBaseAndAdjustment.test.tsx`
- [REQ-04] O painel de gerar de novo, na tela de playlists, faz as mesmas perguntas da tela de Mistura, com as palavras do MJRP e nos mesmos dois grupos (Ingredientes e Temperos), sem «Top» numa receita do fim; o que ele faz não muda, só os rótulos e o agrupamento · fixes S-74
  verified_by:: `test/screens/playlists/RegeneratePanel.ingredientsAndSeasonings.test.tsx`, `reports/evidence/F106/followups/`
- [REQ-05] O site carrega a fonte Syne no peso 600, para o texto pedido em 600 sair em 600 (antes saía em 700); com ele, as fichas de «Ingredientes já prontos:» voltam ao respiro do protótipo aprovado, desde que as quatro caibam numa linha a 1280 · fixes S-74
  verified_by:: `reports/evidence/F106/followups/` (as quatro fichas numa linha de 28 px a 1280, Chromium e WebKit, com a Syne 600)
- [REQ-06] Na tela de Mistura, o passo 4 «Tempere!» fica travado (como os passos anteriores ficam até o anterior ser concluído) até a pessoa terminar o passo 3: no fim do passo 3, o botão «Tempere!» libera o passo 4 e leva o foco ao título dele. Numa receita sem nada para ajustar no passo 3 (todos os ingredientes «já prontos»), o passo 4 abre sozinho, sem botão. «Misture!» abre junto com o passo 4. Trocar de receita trava o passo 4 de novo. A faixa de progresso conta os cinco passos e avança conforme eles abrem · fixes S-74

## Notas da rodada de protótipo (2026-11-30)
Protótipo e comparador em `design/proposals/f106-ingredients-and-seasonings/` (`compare.html`); a descrição está em `docs/specs/info-arch.md` § Ingredientes e temperos, a regra «base e ajuste» (F106). Duas instruções do MJRP no meio da rodada mudam o que os requisitos pedem; ficam aqui com as palavras dele, para a escrita dos requisitos:
- **Dois passos na tela de Mistura.** «ingredientes e temperos deveriam estar separados na tela do blend, não devem ser o mesmo passo». O protótipo desenha Ingredientes no passo 3, Temperos num passo novo, o 4, e «Misture!» no 5 (REQ-02).
- **Os rótulos das seis perguntas são as palavras dele**, sem mudar: «Qual fonte de ranqueamento utilizar?» · «Qual prioridade utilizar, Top or Bottom? (melhores ou piores, mais populares ou menos populares, mais bem avaliadas ou pior avaliadas.)» · «Quantas faixas pular?» · «Quantas faixas selecionar?» · «Qual duração das faixas selecionar? Qualquer, curtas ou longas» · «Qual o agrupamento utilizar». A tela de Mistura e «Configurar» mantêm a pergunta e põem embaixo a linha da receita («Quantas das menos ouvidas por álbum»), que é o que o REQ-03 pede.

## Notas da rodada 2 de protótipo (2026-11-30)
A v2 está no mesmo comparador; a descrição, em `docs/specs/info-arch.md` § Ingredientes e temperos (F106) · rodada 2 de desenho. O que o MJRP decidiu ou pediu, com as palavras dele, para a escrita dos requisitos:
- **A opção A na tela de Mistura.** «2 é seguir a opção A do protótipo»: o passo «Tempere!» aberto, não dobrado.
- **Menos texto na tela de Mistura.** «clutter:, excesso de infor:» sobre as frases explicativas e a linha embaixo de cada pergunta; «e tá bem feio o que está no print» sobre «Ingredientes já prontos:». Na v2 a palavra da receita (REQ-03) vive nos controles: os botões 1 a 10 numa receita do fim, a legenda do «pular», a ficha da prioridade.
- **A nomenclatura dele em todo rótulo do Painel.** «vi que os labels dos blocos não estão seguindo minha nomenclatura definida, gostaria que arrumasse isso»: nenhum rótulo de hoje ao lado das seis perguntas, também no resumo dos blocos e nas opções.
- **A pergunta da estrutura.** «Uma ou várias Playlists?» => «Qual a configuração de playlists? Uma ou mais.»
- **Em aberto:** o nome da aba de «Configurar».

## Notas depois da construção (2026-11-30)
Duas escolhas que a construção e a reconferência visual deixaram para o MJRP, e o que ele respondeu:
- **O painel de gerar de novo (REQ-04).** A pergunta: levar as seis perguntas e os dois grupos também para o painel de gerar de novo, na tela de playlists? Ele: «Sim, levar».
- **O peso 600 da Syne (REQ-05).** A pergunta: carregar o peso 600 da fonte Syne no site, para as fichas e as perguntas ficarem como no protótipo aprovado? Ele: «Sim, carregar».
- **O passo 4 só depois dos ingredientes (REQ-06).** O relato dele: «os passos só são liberados quando você completa o passo anterior, e o progresso não está seguindo isso, e o Tempere está aparecendo junto com o ingrediente; só liberar quando terminar os ingredientes». A solução proposta, um botão com o nome do passo seguinte no fim do passo 3; ele: «sim, segue com o botão Tempere!». Uma leitura feita na construção, para ele confirmar: «Misture!» abre junto com o passo 4, sem um segundo botão (os temperos são opcionais); na faixa, o passo 4 é o atual enquanto há tempero para ajustar, e «Misture!» passa a ser o atual quando não há ou enquanto a mistura roda.
