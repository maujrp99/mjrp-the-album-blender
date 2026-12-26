---
status: Done
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-92-see-my-inventory-by-genre-and-subgenre]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# Feature F130: artistas que o MJRP acrescentou ao mapa de Rock
**Approved**: MJRP, 2026-12-20 10:57 («pra corrigir e adicionar no mapeamento de gênero», com os prints de 10:57, 11:02 e 11:03); via rápida a pedido dele (2026-12-19 23:40)

## Summary
**A feature:** O mapa de gêneros ganha, no Rock, Dire Straits (Folk Rock / Roots Rock e Pop Rock), The Black Keys, The Black Crowes, Grateful Dead e Uriah Heep, e põe New Order (Post-Punk, New Wave) e Depeche Mode (New Wave) também no Rock, sem tirá-los de Synth-Pop / Electropop.

**Por quê:** Esses artistas não estavam na planilha, ou só tinham lugar na Eletrônica: os discos deles caíam onde o MJRP não queria.

**Como saber que funcionou:** no Acervo por gênero, cada disco desses artistas fica num dos lugares dos prints, o que o primeiro nome da Wikipedia nomeia, senão o lugar principal.

## Problem Statement
Dire Straits, The Black Keys, The Black Crowes, Grateful Dead e Uriah Heep não estavam na planilha, e New Order e Depeche Mode só tinham lugar na Eletrônica: os discos deles caíam fora do lugar que o MJRP quer.

## Requirements
- [REQ-01] Dire Straits é artista de exemplo de Folk Rock / Roots Rock (principal) e Pop Rock, e não de Heartland nem de Arena Rock. · fixes S-92
  verified_by:: `test/models/genreArtistsOfTheMap.test.js`
- [REQ-02] New Order é artista de exemplo de Post-Punk e New Wave, e Depeche Mode de New Wave, além de Synth-Pop / Electropop. · fixes S-92
  verified_by:: `test/models/genreArtistsOfTheMap.test.js`
- [REQ-03] The Black Keys (Blues Rock, Garage Rock / Proto-Punk, Indie Rock com marca de fase), The Black Crowes (Blues Rock, Southern Rock, Roots Rock com marca), Grateful Dead (Roots Rock, Country Rock, Psychedelic Rock) e Uriah Heep (Hard Rock principal, Progressive Rock com marca). · fixes S-92
  verified_by:: `test/models/genreArtistsOfTheMap.test.js`

## Observable States
- `behavior#^inventory-by-genre`: a mesma tela; muda só o lugar dos discos desses artistas.

## Success Criteria
- Cada disco dos sete artistas cai num dos lugares dos prints de 2026-12-20.

## Out of Scope
- Mudar a tela do Acervo ou a do Painel; reler os discos.

## Open Questions
- Nenhuma.

## Decisões do agente (revisáveis)
- «Com pé em» e «secundário» viram marca de fase: o lugar só ganha quando o disco o nomeia.
- Os discos não precisam ser relidos: o gênero é calculado na tela, a partir do que já foi lido, pelo mapa novo.
