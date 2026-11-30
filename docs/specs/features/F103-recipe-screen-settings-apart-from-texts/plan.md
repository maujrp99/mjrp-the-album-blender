# Plan — Feature F103: A tela de uma receita com a configuração separada do ajuste de texto · Spec: [[spec]]
**Approved**: o protótipo é a aprovação (MJRP, 2026-11-30 14:02: «opcao C aprovada para essa iteração, pode implementar pls»); o plano foi escrito junto com a construção.

Referência julgada: `design/proposals/f103-recipe-screen/option-c-tabs.html` (as duas abas), com o inventário RCS-01 a RCS-19 e os estados `^f103-*` em `docs/specs/info-arch.md`.

## Architecture Approach
Nada de novo na arquitetura: a seção «Receitas da Mistura» continua uma tela React sobre o casco do kit, com o estado no gancho `useRecipes` e o modelo puro em `recipesModel.ts`. O que muda é só a forma da receita aberta e do construtor.

- **Os dois grupos são do modelo, não da tela.** `recipesModel.ts` ganha `Group` (`ing`, `txt`), `groupChanged` (o que mudou em cada grupo desde a leitura), `groupErrors` (quantos erros cada grupo tem), `textErrors` e `invalidRecipes` (texto fora do limite de `RECIPES_LIMITS`, o mesmo limite que o validador do documento aplica ao salvar).
- **Uma peça só para as duas telas.** `RecipeGroups.tsx` (novo) tem as abas, o painel da aba, os campos de texto com a contagem, a cor e o ícone, o cartão, as linhas de ingrediente e a receita aberta. «Configurar» (`RecipesPanel.tsx`) e o construtor (`RecipeBuilder.tsx`) usam as mesmas peças. O ciclo de importação que havia entre os dois arquivos acabou.
- **A linha da lista não foi tocada** (`RowHead`, `Tags`): «Duplicar» é da F104, em outro ramo.

## Technical Design
| Módulo | O que muda |
|---|---|
| `public/js/screens/admin/RecipeGroups.tsx` (novo) | `GroupTabs` (padrão ARIA de abas: `tablist`, `tab`, `tabpanel`; setas, Home e End trocam a aba e levam o foco; só a aba escolhida entra no Tab), `GroupPanel`, `TextsFields` (contagem a partir de 80% do limite; fora dele o campo fica vermelho e diz quanto tirar), `LookPicker`, `TextAndLook`, as linhas de ingrediente (travada, desligada, «vale por cima do bloco»), `RecipeConfig` |
| `public/js/screens/admin/RecipesPanel.tsx` | a receita aberta é `RecipeConfig`; qual receita está aberta e em que aba sobe para `RecipesSection` (sobrevive ao construtor); o aviso de texto fora do limite com «Ir para o campo»; a barra diz «1 texto fora do limite» e segura o Salvar; a barra aparece também no construtor, com as duas teclas em espera |
| `public/js/screens/admin/RecipeBuilder.tsx` | duas abas: «Ingredientes · os blocos» (blocos 1 a 6, a regra fixa, a prévia) e «Texto e aparência» (os textos, a aparência, o cartão); o bloco 7 saiu; o título é o nome da receita; sem nome, vai para a aba do nome com o foco no campo e diz, junto do botão, onde o nome está |
| `public/js/screens/admin/recipesModel.ts`, `useRecipes.ts` | os grupos e os erros de texto; `invalid` (as receitas com texto fora do limite) segura o `publishable`; `keepBuilder` devolve a receita guardada, para a lista voltar aberta nela |
| `public/css/admin-skin.css` | as regras `.rcp-tabs`, `.rcp-tab`, `.rcp-tabp`, `.rcp-grp-b`, `.rcp-ig.two`, `.rcp-igr.locked`, `.rcp-igr.is-off`, `.rcp-lockn`, `.rcp-cnt`, `.rcp-bcols`, `.rcp-lnk`, copiadas do protótipo; no celular as abas dividem a largura e o cartão sobe para cima dos campos |
| `public/js/i18n/{pt,en}/admin.js` | 26 chaves novas (`admin.recipes.group.*`, `mark.*`, `text.*`, `bar.invalid*`, `invalid.*`, `config.how`, `config.lockNote`, `ingredient.over.*`, `builder.noNameWhere`, `builder.toName`), com o texto do protótipo; o motivo da trava passou a «travado nesta receita: ela não pula faixas» |

## Escolhas feitas (o protótipo não respondia, ou outra feature mudou)
1. **O estado «Confirmar o que vai ao ar» (`^f103-recipe-confirm`) não foi construído.** A F105 (MJRP, 2026-11-30) tirou o passo de confirmar: «Salvar» publica na hora. O resumo que o quadro dava (o que aparece e em que ordem, as escondidas, a recomendada) passou para a mensagem «Salvo e no ar». O conflito com outro aparelho e o texto fora do limite continuam parando o salvar.
2. **O estado «fora dos limites» do construtor é o da F102.** Os tetos de pular e pegar saíram na F102; o que o validador ainda recusa é a duração máxima abaixo da mínima. É esse o caso que marca o bloco 5 em vermelho, põe «1 erro» na aba «Ingredientes · os blocos», apaga o botão e deixa a prévia em espera.
3. **A barra do topo aparece no construtor com «Descartar» e «Salvar» em espera.** O protótipo mostra a barra ali; antes ela sumia. Ficam em espera porque o que está no construtor ainda não entrou na lista.
4. **Depois de «Guardar os blocos» ou «Pôr na lista, escondida», a lista volta com a receita aberta em «Ingredientes»**, como no protótipo. Antes voltava com tudo fechado.
5. **Ligar, desligar e ligar de novo um ingrediente não conta como mudança**: a ordem dos ingredientes guardados é a da tela, não a ordem em que foram ligados.
6. **Achados P2 da crítica fechados aqui:** 9 (a frase «Dê um nome à receita…» fica junto do campo do nome, não três campos abaixo), 13 (os seis ingredientes são um grupo com nome para o leitor de tela; ao abrir o construtor o foco vai para o título), 17 («Ir para o campo» pousa o campo no meio da janela). Os 11, 12, 16 e 18 já vinham resolvidos no protótipo e foram construídos assim.
7. **P2 que ficam abertos:** 7 (a barra conta receitas, os grupos contam grupos) e 8 (a linha fechada não leva marca de mudança nem de erro). O 8 mexe na linha da lista, que é da F104.
8. **O cadeado é desenhado no próprio arquivo do Painel**: o conjunto de ícones do site não tem cadeado, e pôr um lá pesaria no script principal.
9. **Peso:** a tela da F103 fica toda no arquivo do Painel, baixado à parte. Depois de juntar a `main` (a tesoura e as seis cores novas, que entram no script principal), o medido passou a 207.652 B no script principal e 281.740 B depois da primeira tela; os tetos de `scripts/bundle-budget.json` foram refeitos pela regra do arquivo (medido + 150 B), com a nota `//f103`.
10. **As 14 cores ficam em 7 por linha também no celular** (pedido do MJRP de 2026-11-30, vindo da `main`): a 390 px as casas estreitam para caber na coluna (cerca de 40 px, abaixo dos 44 px do alvo de toque), em vez de sair da tela.
11. **Da reconferência visual (2 P1, a 390 px), consertados:** a marca da aba («1 erro», «falta o nome») não quebra mais em duas linhas, e as caixas «Começa em» têm 44 px de altura. Dos P2: a contagem fica logo depois do rótulo, a caixa desligada esmaece a 55% e os campos de texto têm 44 px. Ficam abertos, por serem do casco do Painel e não desta tela: a barra do topo alta no celular e a margem lateral de 32 px.

## Dependencies
Nenhuma dependência nova: o commit da construção (`fab4f7d`) não toca `package.json`. A tela usa o casco do kit do admin e as peças da F92; conviveu no mesmo dia com a F102 (o construtor sem tetos), a F104 («Duplicar») e a F105 (salvar sem confirmar), juntadas pela `main`.

## Documents Consulted
- `info-arch.md` — atualizado: o protótipo aprovado, o inventário RCS-01 a RCS-19, os estados `^f103-*` e § «Construído · o que foi ao código (F103)»
- `design-system.md` — atualizado: § «A tela de uma receita (F103)», com o que está em uso desde a construção
- `arch.md` — sem mudança
- `data-model.md` — sem mudança
- `behavior.md` — sem mudança
- `tech-stack.md` — sem mudança
- `constitution.md` — sem mudança

## Risks & Considerations
- A 390 px as casas de cor e ícone ficam com cerca de 40 px, abaixo dos 44 px do alvo de toque (item 10 das escolhas; P2 da reconferência).
- Os textos novos da tela seguem propostos pelo agente até a palavra do MJRP (`docs/specs/info-arch.md` § Content Map da F103).
- O peso: os tetos de `scripts/bundle-budget.json` foram refeitos depois de juntar a `main` (item 9 das escolhas).
