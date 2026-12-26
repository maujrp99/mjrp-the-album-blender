---
id: S-97
aliases: [S-97]
type: requirement
format: story
status: Done
epic: "[[prd#^EP-07]]"
planned_for: "[[ROADMAP#^REL-41]]"
points_to: ["[[behavior#^phone-inventory-wall]]"]
delivered_by: ["a47dabc3", "03b05923", "1a19a8f9"]
---
# S-97 · Como quem coleciona álbuns, quero ver a minha coleção logo na primeira tela do celular, para que eu reconheça os meus discos sem rolar.

## pt-BR

Origem: MJRP, 2026-12-20 08:29: «olha a ui no iPhone como está ruim, vc quer ver o acervo e na primeira tela não vê.» Escolha às 08:50: «Vamos de transformar!» (comparador https://claude.ai/artifact/4JW4fBUFGjQSDPVQFhLxcd). Regra de 08:32: texto informativo com ícone ℹ ou ⚠.

Regras: R1 a primeira tela mostra discos, não números · R2 os números (totais, moeda, avisos) ficam a um toque, na vista «Valor» · R3 a situação muda e filtra no celular sem a pílula em cada disco · R4 texto que informa leva ℹ, e o que pede atenção, ⚠
AC:
- Given o acervo com 40 álbuns e nenhuma vista escolhida, When a pessoa abre o Acervo no celular, Then vê a parede de capas, quatro por linha, com 16 capas inteiras ou mais na primeira tela  (R1)
- Given a parede, When a pessoa toca «Valor», Then vê os totais, a moeda, «Sobre os valores» e os downloads no lugar das capas  (R2)
- Given a parede, When a pessoa toca numa capa e depois em «Situação», Then escolhe Tenho, Não tenho ou Desejos e a marca da capa muda  (R3)
- Given a folha «Filtros», When a pessoa escolhe uma situação, Then a parede mostra só essa situação e o botão conta um filtro ligado  (R3)
- Given uma nota de uma folha ou um aviso dos valores, Then ele começa com o ícone ℹ ou ⚠  (R4)

## en

**As someone who collects albums, I want to see my collection on the first screen of the phone, so that I recognise my records without scrolling.**

Origin: the MJRP's request of 2026-12-20. The rules and the acceptance criteria are the ones above.
