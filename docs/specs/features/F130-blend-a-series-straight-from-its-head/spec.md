---
status: In Progress
lane: fast
complexity: 1
criticality: 1
solution_type: feature
imports: ["[[S-99-blend-a-series-straight-from-its-head]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F130: misturar uma série direto da cabeça dela, indo à receita
**Approved**: via rápida. MJRP (2026-12-20 11:24, Brasília): «daria pra ter um botao , podemos criar um ícone de liquidificador lucide? e colocar em cada album series um botao pra já misturar a series direto indo direto para a escolha da receita?». Ele julga olhando a tela.

## Summary
**A feature:** Na página de todas as séries, cada série ganha o liquidificador do Lucide, «Misturar esta série», como primeiro ícone da cabeça (antes de editar e apagar); no celular, a mesma ação entra em primeiro na folha do «⋯». Tocar abre a Mistura com a série escolhida e a página já na receita.

**Por quê:** Antes, misturar uma série pedia abrir a série (ou ir à Mistura e achá-la na lista) e rolar até a receita.

**Como saber que funcionou:** Ele toca o liquidificador de uma série e cai na Mistura com ela marcada e «Escolha a Sua Receita» no alto.

## Problem Statement
O botão «Misture seus álbuns» do topo só leva uma série quando a página mostra uma série; na página de todas, a Mistura abria sem série e no alto.

## Observable States
- `behavior#^series-blend` — o liquidificador na cabeça e a linha da folha.
- `behavior#^blend-series-from-address` — a Mistura aberta com a série, já na receita.

## Success Criteria
- Um toque da série à receita, no computador e no celular.

## Out of Scope
- Escolher a receita na própria tela de séries; mudar o botão «Misture seus álbuns» do topo (ele também passa a cair na receita quando leva uma série, porque usa o mesmo endereço).

## Requirements
- [REQ-01] O ícone `Blender` (Lucide «blender», ISC) entre os ícones do site · fixes S-99 · verified_by:: `test/ui/Icon.test.tsx`
- [REQ-02] «Misturar esta série» em cada cabeça de série, primeiro dos ícones, e em primeiro na folha do «⋯» no celular; tocar navega a `/blend?seriesId=<id>` · fixes S-99 · verified_by:: `test/screens/albums/SeriesGroups.fold.test.tsx`, `test/screens/albums/Albums.sameAsBefore.test.tsx`, `reports/evidence/F130/blend-series-proof.mjs`
- [REQ-03] A Mistura aberta com uma série no endereço desce uma vez até a seção da receita (no alto, livre da barra); a marcação da tela não muda · fixes S-99 · verified_by:: `test/screens/blend/Blend.fromSeries.test.tsx`, `test/screens/blend/Blend.sameAsBefore.test.tsx`, `reports/evidence/F130/blend-series-proof.mjs`

## Open Questions
- Nenhuma. Decidido pelo agente, revisável: o foco não vai para um cartão de receita (os cartões não recebem foco hoje; mudar isso mexe na paridade F83).
