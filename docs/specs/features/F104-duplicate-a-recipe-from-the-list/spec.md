---
status: In Progress
lane: fast
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F104: Duplicar uma receita direto da lista de Receitas da Mistura

## Summary
**A feature:** Cada linha da lista de Receitas da Mistura ganha «Duplicar»: a cópia nasce logo abaixo da original, escondida, com o nome «<nome> (cópia)», a mesma aparência, os mesmos ingredientes e os mesmos blocos, pronta para mudar. Hoje copiar só existe dentro do construtor, e só para as receitas de blocos.

**Por quê:** Palavras do MJRP (2026-11-30): «ah seria legal na lista de receitas pode duplicar uma receita!».

**Como saber que funcionou:** Os requisitos do spec se cumprem, no site: Toda receita da lista tem «Duplicar»; a cópia nasce escondida, logo abaixo da original, com «(cópia)» no nome nos dois idiomas, e vai ao ar com o Salvar. Uma receita do código que tem forma em blocos (as «Top N») duplica como receita de blocos com os mesmos blocos; a «[MJRP] Playlists Equilibradas do Zé» (`mjrp-balanced-cascade`), que não cabe em blocos, não oferece «Duplicar», e a linha diz por quê.

## Requirements
- [REQ-01] Toda receita da lista tem «Duplicar»; a cópia nasce escondida, logo abaixo da original, com «(cópia)» no nome nos dois idiomas, e vai ao ar com o Salvar · fixes S-74
- [REQ-02] Uma receita do código que tem forma em blocos (as «Top N») duplica como receita de blocos com os mesmos blocos; a «[MJRP] Playlists Equilibradas do Zé» (`mjrp-balanced-cascade`), que não cabe em blocos, não oferece «Duplicar», e a linha diz por quê · fixes S-74
