---
status: In Progress
lane: fast
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F102: Configurar uma receita sem travas, para o super admin

## Summary
**A feature:** Em «Configurar» de uma receita, o super admin liga qualquer ingrediente para a pessoa ajustar na tela de Mistura, e o motor da receita obedece. A única receita que mantém as travas é «[MJRP] Playlists Equilibradas do Zé» (`mjrp-balanced-cascade`). No construtor de uma receita de blocos, os números (pular, pegar, tirar as curtas, tirar as longas) não têm teto: o super admin escreve o número que quiser. Sobra uma regra só: com as duas exclusões de duração ligadas, a máxima precisa passar da mínima.

**Por quê:** Palavras do MJRP (2026-11-30): «nao deveríamos ter nenhuma trava em configurar para o superadmin, configurar é configurar, para o superadmin, tudo»; «Pra já tire as travas dos algoritmos para o super admin, com excecao do MJRP PZé'w Balanced playist». Sobre os limites numéricos do construtor (pular até 10, pegar até 10, os dois juntos até 15, curtas até 5 minutos, longas até 30), perguntado no mesmo dia: «1. tira».

**Como saber que funcionou:** No Painel, «Configurar» de qualquer receita (fora as Playlists Equilibradas) não tem caixa desligada, e o que o dono liga muda o que a tela de Mistura gera. No construtor, o dono salva uma receita com pular 12 e pegar 25, ou uma duração de 1 hora, sem aviso de limite; só a duração máxima abaixo da mínima é recusada.

## Requirements
- [REQ-01] Em Configurar, nenhum ingrediente fica desligado por trava, exceto na receita `mjrp-balanced-cascade` · fixes S-74
- [REQ-02] «Quantas pular» vale nas receitas do código (Top Spotify, Top BestEverAlbums, As Melhores): o motor pula as N mais bem colocadas antes de pegar · fixes S-74
- [REQ-03] Nas receitas de blocos, «Quantas por álbum» e «Fonte do ranking», quando ligados, valem por cima do bloco correspondente; sem ajuste da pessoa, vale o bloco · fixes S-74
- [REQ-04] No construtor de uma receita de blocos, pular, pegar e as duas durações não têm teto: vale qualquer número inteiro a partir do piso (pular 0, pegar 1, durações 0), escrito num campo ao lado dos botões e dos deslizadores. A única regra entre blocos que fica: com as duas exclusões de duração ligadas, a máxima é maior que a mínima; senão a receita é recusada e não entra na lista. Os avisos e as dicas que citavam os tetos antigos saem · fixes S-74
