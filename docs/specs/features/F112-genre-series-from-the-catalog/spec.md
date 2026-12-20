---
status: Backlog
lane: standard
solution_type: feature
imports: ["[[S-50-build-a-series-from-a-genre-or-a-vibe]]"]
---
# Feature F112: Série de gênero a partir do catálogo
**Approved**: pendente (no backlog por pedido do MJRP de 2026-12-19 21:25; entra na ordem quando ele decidir)

## Summary
**A feature:** Uma Série de gênero que vai além do inventário: a pessoa escolhe um gênero (ou um estilo, como Shoegaze ou Bossa Nova) e o app sugere álbuns daquele gênero puxados do catálogo do Discogs ou do Apple Music, incluindo os que ela ainda não tem, para ela escolher e montar a série.

**Por quê:** A F111 (agrupar o inventário por gênero) cria a série de um gênero só com os discos que a pessoa já tem. O MJRP, em 2026-12-19 21:25, sobre o passo seguinte: «ok adicione para o backlog uma feature pra isso».

**Como saber que funcionou:** Ele escolhe um gênero, vê uma lista de álbuns daquele gênero que mistura os dele e os que ele não tem, escolhe alguns e cria a série.

## Problem Statement
Depende da F111: o gênero guardado no inventário e a leitura do Discogs e do Apple Music por gênero. A descobrir antes do desenho: como ordenar a sugestão (aclamação do BestEverAlbums e do Album of the Year, quantos têm no Discogs, popularidade), quantos álbuns sugerir, e se a sugestão por estilo do Discogs (`/database/search?style=`) responde bem dentro da fila de um pedido por segundo.

## Requirements
- [REQ-01] A série de um gênero pode levar discos que a pessoa ainda não tem, sugeridos do catálogo (Discogs ou Apple Music); o detalhe é escrito quando o MJRP puser a feature na ordem. · fixes S-50

## Observable States
A definir quando a feature entrar na fila (está no backlog, pedido do MJRP de 2026-12-19 21:25).

## Success Criteria
A definir quando a feature entrar na fila.

## Out of Scope
O que a F111 já entrega: a série de um gênero com os álbuns que a pessoa já tem no Acervo.

## Open Questions
- De onde vêm os discos que a pessoa não tem: Discogs, Apple Music, ou os dois? Como escolher os «discos de referência» de um gênero?
