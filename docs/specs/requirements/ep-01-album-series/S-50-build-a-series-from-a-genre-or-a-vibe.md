---
id: S-50
aliases: [S-50]
type: requirement
format: story
status: Backlog
epic: "[[prd#^EP-01]]"
planned_for: "[[ROADMAP#^REL-40]]"
---
# S-50 · Montar uma série a partir de um gênero ou de uma vibe

## pt-BR

Como quem cura playlists a partir de álbuns, quero montar uma série a partir de um gênero ou de uma vibe, e misturá-la, para que eu cure pelo clima da música, não só por álbuns que já conheço.
Hoje (fato lido do código): a rota de séries por gênero mostra «Coming Soon», o item do menu aparece como «Soon» e o menu de mistura deixa «Genres» desligado. A documentação descreve o fluxo («quero curar uma vibe ou gênero»); decisão de entrar na ordem é do MJRP.
Origem: inventário do V1: CS1, B2, T2 (`views/ComingSoonView.js:19-66`); Prod_Vision:26-34 (`GenreSeries`); PRD, Candidatos (Intake). Proposta pelo agente a partir do inventário; nada foi entregue.
Atualização de 2026-12-19: a F111 (agrupar o inventário por gênero, S-85) cria a série de um gênero com os álbuns que a pessoa já tem. O MJRP pediu, em 2026-12-19 21:25: «ok adicione para o backlog uma feature pra isso» — o passo seguinte, uma Série de gênero com discos que a pessoa ainda não tem, puxados do catálogo do Discogs ou do Apple Music. Feature no backlog: F112.

## en

**Build a series from a genre or a vibe**

As someone who curates playlists from albums, I want to build a series from a genre or a vibe, and blend it, so that I curate by the mood of the music, not only by albums I already know.
Today (read from the code): the genre-series route shows “Coming Soon”, the menu item shows as “Soon” and the blending menu leaves “Genres” disabled. The documentation describes the flow (“I want to curate a vibe or genre”); the decision to schedule it is the MJRP's.
Origin: the V1 inventory of the v0: CS1, B2, T2 (`views/ComingSoonView.js:19-66`); Prod_Vision:26-34 (`GenreSeries`); PRD, Candidates (Intake). Proposed by the agent from the inventory; nothing was delivered.
