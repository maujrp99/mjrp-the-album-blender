---
status: In Progress
lane: standard
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-82-manage-the-app-identity-from-the-admin]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F100: O admin do The Album Blender com identidade e marca, ícone e aba, texto em arquivo e visão geral
**Approved**: o protótipo v1, pelo MJRP em 2026-11-24 21:40 («2. aprovado»; `docs/specs/info-arch.md` § Protótipos aprovados); a ordem, por ele, em 2026-11-24 (commit `0050f3f`). Construída e na `main`, ainda sem o aceite dele.

## Summary
**A feature:** O Painel (`/admin`) passa ao casco do kit do admin (o menu lateral, como no admin do site profissional) e ganha as telas que ele tem lá: **Visão geral**, **Identidade e marca** (o nome do app, onde ele aparece, o logo), **Ícone e aba** (o ícone e o título da aba do navegador, com a prévia), **Texto em arquivo (.md)** (baixar e subir todos os textos) e, talvez, **Topo e menu** (os nomes e a ordem dos itens do menu do app). As seções de hoje (Textos, Caixa, Receitas da Mistura, Funções) entram no mesmo menu.

**Por quê:** Palavras do MJRP (2026-11-24): «Traga para o admin do blender : identidade e marca, ícone e aba, o texto em arquivo (.md), a visão geral e talvez topo e menu.» Os três admins dele devem seguir um padrão só.

**Como saber que funcionou:** No Painel, o menu lateral lista as seções como no admin do site profissional; trocar o nome do app ou o título da aba ali muda o site sem publicar código.

## Problem Statement
O Painel do V0 tem uma barra feita à mão (Textos, Caixa, Funções · depois, Receitas da Mistura) e nenhuma tela de identidade. Um agente decidiu em 2026-11-23 não usar o casco do kit (`KitApp`) porque ele mostra um idioma por vez e não tem «Descartar», o conflito de três versões nem a aprovação em lote (docs/log.md, 2026-11-23 14:43). O pedido de um padrão de menu e de um README no kit foi levado ao harness (2026-11-24).

## Requirements
- [REQ-01] O Painel usa o casco do kit do admin, com o menu lateral, a visão geral e as seções de hoje no mesmo menu, sem perder o que o Painel já faz (português e inglês lado a lado, «Descartar», o conflito de versões, a aprovação em lote) · fixes S-82
- [REQ-02] Identidade e marca: o nome do app, a lista de onde ele aparece e o logo, editáveis no Painel · fixes S-82
- [REQ-03] Ícone e aba: o ícone e o título da aba do navegador, em português e em inglês, com a prévia da aba · fixes S-82
- [REQ-04] Texto em arquivo (.md): baixar todos os textos num arquivo e subir de volta, conferido antes de valer · fixes S-82
- [REQ-05] Topo e menu (confirmado pelo MJRP em 2026-11-24: «3. fica»): os nomes e a ordem dos itens do menu do app · fixes S-82

## Out of Scope
As seções numeradas, a abertura e os depoimentos do site profissional: o The Album Blender é um app, não um site de uma página.

## Open Questions
- Depende do padrão de menu e do README que o harness vai pôr no kit; e das melhorias do kit para as quatro faltas.
- Topo e menu: decidido, fica (o MJRP, 2026-11-24 21:40).
