---
status: Draft
lane: standard
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F103: A tela de uma receita com a configuração separada do ajuste de texto

## Summary
**A feature:** A tela de uma receita no Painel separa o que é configuração da receita (ingredientes, onde começam, blocos, aparência) do que é ajuste de texto (nome, descrição, selo, em português e inglês).

**Por quê:** Palavras do MJRP (2026-11-30): «vamos melhorar essa tela de receita, vamos separar o que é configuracao de feature do que é ajuste de texto? consegue desenhar um novo prototipo separando, considere UX e UI pls?».

**Como saber que funcionou:** Na tela de uma receita, os ingredientes ficam num grupo e o texto e a aparência em outro, cada um com o seu nome; o MJRP acha o que quer mudar sem passar por campos do outro grupo. A referência é a opção que ele aprovar em `design/proposals/f103-recipe-screen/compare.html`.

## Requirements
- [REQ-01] A tela de uma receita separa a configuração do ajuste de texto, com hierarquia clara entre as duas · fixes S-74
