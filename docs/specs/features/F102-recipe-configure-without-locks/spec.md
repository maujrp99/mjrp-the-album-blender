---
status: Draft
lane: fast
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F102: Configurar uma receita sem travas, para o super admin

## Summary
**A feature:** Em «Configurar» de uma receita, o super admin liga qualquer ingrediente para a pessoa ajustar na tela de Mistura, e o motor da receita obedece. A única receita que mantém as travas é «[MJRP] Playlists Equilibradas do Zé» (`mjrp-balanced-cascade`).

**Por quê:** Palavras do MJRP (2026-11-30): «nao deveríamos ter nenhuma trava em configurar para o superadmin, configurar é configurar, para o superadmin, tudo»; «Pra já tire as travas dos algoritmos para o super admin, com excecao do MJRP PZé'w Balanced playist».

## Requirements
- [REQ-01] Em Configurar, nenhum ingrediente fica desligado por trava, exceto na receita `mjrp-balanced-cascade` · fixes S-74
- [REQ-02] «Quantas pular» vale nas receitas do código (Top Spotify, Top BestEverAlbums, As Melhores): o motor pula as N mais bem colocadas antes de pegar · fixes S-74
- [REQ-03] Nas receitas de blocos, «Quantas por álbum» e «Fonte do ranking», quando ligados, valem por cima do bloco correspondente; sem ajuste da pessoa, vale o bloco · fixes S-74
