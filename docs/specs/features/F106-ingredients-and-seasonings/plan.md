# Plan — Feature F106 · Spec: [[spec]]

Via padrão, com protótipo aprovado: constrói-se o que a v2 mostra.

## Referência aprovada
- MJRP, 2026-11-30 16:07: «v2 da tela aprovado! pode implementar pls». Registro: `docs/specs/info-arch.md` § Protótipos aprovados › «Ingredientes e temperos, a regra «base e ajuste» (F106) · v2».
- Tela de Mistura: `design/proposals/f106-ingredients-and-seasonings/blend-option-a-v2-fewer-words-chips.html`. Painel: `panel-ingredients-and-seasonings-v2-his-questions.html`. Larguras 1280 e 390.
- Valem literais as palavras dele: as seis perguntas, «Tempere!», «Ingredientes já prontos:», «Qual a configuração de playlists? Uma ou mais.». A aba de «Configurar» segue «Ingredientes». As fichas são neutras, com o ícone laranja.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| As palavras de uma receita pela fonte e pela prioridade (a chave do dicionário, a frase do «pular», a duração das faixas) | `public/js/models/recipeWords.js` | REQ-03 |
| A base de uma receita (fonte, prioridade, se pega pela duração) | `baseOf` em `public/js/algorithms/recipeCatalog.js` | REQ-03 |
| Onde um ingrediente começa: um «Top N» do código começa no próprio 3 | `startsOf` em `public/js/models/recipeIngredients.js` | REQ-03 |
| Os passos 3 e 4 da tela de Mistura: as fichas, as perguntas, os controles | `public/js/ui/recipe/RecipeSteps.tsx` (usa os dois deslizadores de `Ingredients.tsx`) | REQ-02, REQ-03 |
| Cinco passos, a faixa com cinco marcas, «Misture!» no 5 | `public/js/screens/blend/Blend.tsx` | REQ-02 |
| O celular: cinco marcas, as fichas uma por linha, o passo 4 | `public/css/mobile/blend.css` | REQ-02 |
| A regra em negrito no cabeçalho | `RecipesRule` em `public/js/screens/admin/RecipesPanel.tsx`, posta em `PanelShell.tsx` | REQ-01 |
| Os dois grupos de «Configurar», as linhas «a receita decide», o resumo dos blocos | `public/js/screens/admin/RecipeQuestions.tsx` (novo; `RecipeGroups.tsx` fica com as abas e o texto) | REQ-02, REQ-03 |
| Os blocos 1 a 4 sob Ingredientes e 5 e 6 sob Temperos | `public/js/screens/admin/RecipeBuilder.tsx` | REQ-02, REQ-03 |
| O visual do Painel (`.rcp-rule`, `.rcp-sg`, `.rcp-igr.is-fixed`…) | `public/css/admin-skin.css` | REQ-01, REQ-02 |
| Os textos | `public/js/i18n/{pt,en}/ui.js` (`ui.recipe.ask.*`, `words.*`, `ready.*`, `says.*`), `blend.js`, `admin.js` | todos |

## Decisões de construção
- **O painel de gerar de novo (tela de playlists) ficou como estava na primeira entrega.** Ele usava a lista antiga de `Ingredients.tsx`, com os rótulos de antes; o REQ-02 nomeia a tela de Mistura, «Configurar» e o construtor. Levar as seis perguntas para lá era uma decisão do MJRP: ele respondeu «Sim, levar» (2026-11-30), e o REQ-04 leva. O painel desenha `BaseIngredients` e `Seasonings` de `RecipeSteps.tsx` dentro de dois grupos com nome; o valor de partida continua o das playlists na tela (o painel não aplica o início do bloco, como antes).
- **Chaves novas, nenhuma reaproveitada.** «Tempere!» é `blend.seasonings.title`; `blend.step4.title` continua «Misture!» (agora no passo 5), para um texto que o dono já tenha mudado em «Textos» não trocar de lugar.
- **Quando a pessoa escolhe a fonte, as palavras seguem a fonte escolhida** (a ficha da prioridade da receita do Zé passa de «Top · melhores» a «Top · mais populares» ao escolher o Spotify).
- **A ficha da duração das faixas diz o que os blocos guardam** («Faixas de até 4:00», «Faixas de 1:30 a 8:00»), não só «qualquer»: o protótipo só tinha receitas sem limite.
- **`.rcp-igr.is-fixed`, não `.fixed`** como no protótipo: `fixed` é uma classe do estilo do site (prende o elemento à janela) e quebrava a linha.
- **A faixa da regra** é o primeiro elemento da seção; o fundo é desenhado até as bordas da coluna da página.
- **A tela de Mistura mantém o foco como era** (volta à página depois de um botão); o protótipo o deixava no botão. Fora do pedido.

## P2 da auditoria fechados nesta construção
- **5** O leitor de tela ouve cada ficha uma vez, e a lista leva o nome da sua linha.
- **6** A legenda «1 = a menos ouvida» tem 13 px no computador.
- **12** «Ingredientes» e «Temperos» são títulos de segundo nível; «Os blocos», de terceiro.
- **4** não aparece: a 1280 as quatro fichas cabem numa linha.

Ficam abertos (pedem decisão ou desenho): 7 (os temperos escondidos não viram ficha), 8 e 9 (nomes antigos no texto corrido; «menos ouvidas» × «menos populares»; «pula 0» no resumo), 10 (a altura da linha da prioridade em «Configurar»).

## Testes
- `test/screens/blend/Blend.ingredientsAndSeasonings.test.tsx`: um teste por estado `^f106-blend-*`.
- `test/screens/admin/RecipeBaseAndAdjustment.test.tsx`: um teste por estado `^f106-panel-*` e `^f106-builder-*`.
- `test/screens/blend/Blend.sameAsBefore.test.tsx`: as páginas que a F106 mudou comparam com `test/fixtures/blendAfterF106.json`; o foco e o que a tela pede ao mundo seguem comparados com a tela feita à mão.

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | `test/screens/admin/RecipeBaseAndAdjustment.test.tsx` (já existente) | `verified_by` do spec | componente | sim |
| REQ-01 | `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f106.md` (já existente) | `verified_by` do spec | componente | sim |
| REQ-02 | `test/screens/blend/Blend.ingredientsAndSeasonings.test.tsx` (já existente) | `verified_by` do spec | componente | sim |
| REQ-02 | `test/screens/admin/RecipeBaseAndAdjustment.test.tsx` (já existente) | `verified_by` do spec | componente | sim |
| REQ-02 | `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f106.md` (já existente) | `verified_by` do spec | componente | sim |
| REQ-03 | `test/screens/blend/Blend.ingredientsAndSeasonings.test.tsx` (já existente) | `verified_by` do spec | componente | sim |
| REQ-03 | `test/screens/admin/RecipeBaseAndAdjustment.test.tsx` (já existente) | `verified_by` do spec | componente | sim |
| REQ-04 | `test/screens/playlists/RegeneratePanel.ingredientsAndSeasonings.test.tsx` (já existente) | `verified_by` do spec | componente | sim |
| REQ-04 | `reports/evidence/F106/followups/` (já existente) | `verified_by` do spec | componente | sim |
| REQ-05 | `reports/evidence/F106/followups/` (já existente) | `verified_by` do spec | componente | sim |
| REQ-06 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
