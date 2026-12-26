---
id: S-100
aliases: [S-100]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-07]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^desktop-inventory-side-panel]]"]
delivered_by: ["1a19a8f9", "3b8a1422"]
---
# S-100 · Como quem coleciona álbuns, quero ver a minha coleção e o valor dela logo na primeira tela do computador, para que eu não role por avisos antes dos discos.

## pt-BR

Esta story nasceu como S-99 e virou S-100 em 2026-12-26: o número já era de «misturar uma série direto da cabeça dela».

Origem: MJRP, 2026-12-20 10:3x: «o que vc poderia propor pra melhorar na view da desktop aqui faltam certamente os icones de exclamacao e (i) info». Escolha às 10:51: «elevar» (comparador https://claude.ai/artifact/5s98BdUvWdJ4LLp8PiLEom).

Regras: R1 a primeira tela de um notebook mostra discos · R2 o valor, a situação, o gênero e os downloads ficam sempre à vista, ao lado · R3 texto que informa leva ℹ, e o que pede atenção, ⚠
AC:
- Given o acervo com 40 álbuns, When a pessoa abre o Acervo num notebook (1280 × 800), Then vê 6 capas inteiras ou mais na primeira tela, 6 por linha  (R1)
- Given o painel lateral, When a pessoa pressiona «Tenho» ou um gênero, Then a grade mostra só esses álbuns, e pressionar de novo mostra todos  (R2)
- Given o painel, Then ele mostra os totais, a moeda e os dois downloads sem rolar  (R2)
- Given uma nota ou aviso dos valores, Then ele começa com o ícone ℹ ou ⚠  (R3)

## en

**As someone who collects albums, I want to see my collection and its value on the first screen of the computer, so that I do not scroll past notices before the records.**

Origin: the MJRP's request of 2026-12-20. The rules and the acceptance criteria are the ones above.
