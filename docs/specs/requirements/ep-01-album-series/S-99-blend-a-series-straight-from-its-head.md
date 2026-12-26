---
id: S-99
aliases: [S-99]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-01]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^series-blend]]", "[[behavior#^blend-series-from-address]]"]
delivered_by: ["da0bd50b"]
---
# S-99 · Como quem monta séries de álbuns, quero um botão em cada série que já a mistura, para que eu vá direto da série à escolha da receita.

## pt-BR

Origem: pedido do MJRP de 2026-12-20 11:24, com a captura da página de todas as séries: «daria pra ter um botao , podemos criar um ícone de liquidificador lucide? e colocar em cada album series um botao pra já misturar a series direto indo direto para a escolha da receita?»

Regras: R1 o ícone é o liquidificador do Lucide («blender») · R2 o botão está em cada série da página de todas as séries, antes de editar e apagar; no celular, em primeiro no «⋯» da série · R3 tocar abre a Mistura com a série escolhida e a página já na receita
AC:
- Given a página de todas as séries no computador, When a pessoa olha a cabeça de uma série, Then o primeiro ícone é o liquidificador, «Misturar esta série»  (R1, R2)
- Given o celular, When a pessoa toca o «⋯» de uma série, Then a folha começa com «Misturar esta série»  (R2)
- Given o botão ou a linha da folha, When a pessoa toca, Then a Mistura abre com aquela série escolhida e a seção «Escolha a Sua Receita» no alto da tela  (R3)

## en

**As someone who builds album series, I want a button on each series that blends it, so that I go straight from the series to choosing the recipe.**

Origin: the MJRP's request of 2026-12-20. The rules and the acceptance criteria are the ones above.
