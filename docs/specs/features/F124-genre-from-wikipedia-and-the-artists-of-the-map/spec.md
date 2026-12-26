---
status: Done
lane: fast
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-92-see-my-inventory-by-genre-and-subgenre]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# Feature F124: O gênero pela Wikipedia, e os artistas da planilha onde o MJRP os pôs
**Approved**: MJRP, 2026-12-20 04:07 («Acho melhor pegar a classificação da Wikipedia»), 04:09 («A minha planilha maps tem exemplos dos artistas nos gêneros, seus álbuns ficaram em gêneros estranhos, muitos erros com trance, Fiona Apple When the Pawn como soft rock») e o cartão de decisão de 04:09 («Wikipedia + corrigir regras»); via rápida a pedido dele (2026-12-19 23:40)

## Summary
**A feature:** A classificação da F119 erra em dois pontos, e esta feature corrige os dois. (1) Os artistas que a planilha do MJRP dá como exemplo passam a cair sempre num dos lugares em que ele os pôs, diga o catálogo o que disser; quando ele pôs o artista em mais de um subgênero, o nome do disco escolhe entre eles. Para os outros artistas, o primeiro nome que a fonte dá manda, e os seguintes só refinam. (2) A Wikipedia (o campo «Genre» da página do álbum em inglês) passa a ser a primeira fonte do gênero; o Discogs e o Apple Music ficam de reserva para o disco sem página.

**Por quê:** Em produção, ele viu os álbuns dos artistas da planilha em gêneros estranhos, muitos erros no Trance (Ferry Corsten em Electro, porque o subgênero mais fino de qualquer nome vencia a ordem dos nomes) e o *When the Pawn...* da Fiona Apple em Soft Rock (é o que o Discogs diz; a Wikipedia diz Alternative pop).

**Como saber que funcionou:** Ele relê os gêneros e acha o Ferry Corsten no Trance, a Fiona Apple em Pop, e cada artista da planilha onde ele o pôs.

## Problem Statement
O subgênero mais fino de qualquer nome lido vencia a ordem dos nomes, e o Discogs era a primeira fonte. Discos de artistas da planilha caíam em gêneros errados: Ferry Corsten em Electro, *When the Pawn...* em Soft Rock.

## Requirements
- [REQ-01] Um artista que a planilha dá como exemplo cai num dos lugares que ela lhe dá: o primeiro cujo subgênero ou família um nome do disco nomeia, senão o primeiro sem época, senão o primeiro com época; vale para Rock, Eletrônica, Hip Hop e Brasil. Artistas comparados sem acento e sem pontuação. · fixes S-92
  verified_by:: `test/models/genreArtistsOfTheMap.test.js`
- [REQ-02] Para outro artista, o primeiro nome que o mapa conhece manda: um subgênero dá o subgênero; uma família, a família (um nome seguinte pode dar um subgênero dela); um gênero, o gênero (um nome seguinte pode dar um subgênero ou uma família dele). Um nome escrito de outro jeito conta pelo nome do mapa em que termina, senão pelo que contém («political hip-hop» é Hip Hop, «baroque pop» é Pop). · fixes S-92
  verified_by:: `test/models/genreArtistsOfTheMap.test.js`
  verified_by:: `test/models/genreFamilies.test.js`
- [REQ-03] O servidor pergunta à Wikipedia primeiro (busca + a infobox da página, aceita só pela regra de identidade do álbum); sem página ou sem resposta, o Discogs, depois o Apple Music, como na F111. A resposta diz de onde veio (`reference`) e o que a Wikipedia respondeu. · fixes S-92
  verified_by:: `test/server/wikipediaGenres.test.js`
  verified_by:: `test/server/genreService.test.js`
- [REQ-04] «Ler gêneros» relê os discos lidos antes da Wikipedia, ou quando ela não respondeu; nunca os que a pessoa escreveu. A janela do disco diz «Da Wikipedia». · fixes S-92
  verified_by:: `test/models/inventoryGenre.test.js`
  verified_by:: `test/controllers/InventoryGenres.test.js`

## Observable States
- A janela do disco: os gêneros lidos e «Da Wikipedia», «Do Discogs» ou «Do Apple Music».
- O acervo antes de reler: o botão «Ler gêneros» conta os discos lidos antes da Wikipedia.

## Success Criteria
- Os artistas da planilha caem onde ele os pôs; o Trance só tem artistas de Trance.
- *When the Pawn...* sai de Soft Rock.

## Open Questions
- Backlog, a pedido do MJRP (2026-12-20 01:43): «Sempre também não está correto, um artista pode fazer um disco com mais de um gênero ou de outro gênero. Mas por agora está ok.» O artista da planilha não deve vencer sempre: um disco de outro gênero, ou de mais de um, precisa poder sair do lugar do artista.

## Out of Scope
- A Wikipedia em português (as páginas brasileiras raramente têm o campo gênero); a Wikidata; guardar no servidor o que a Wikipedia respondeu.

## Decisões do agente (revisáveis)
- A Wikipedia em inglês, pelo campo «Genre» da infobox, e não a Wikidata: é o que testei com discos reais (9 de 9 conhecidos com gênero) e o que ele vê na página.
- Ritmo com a Wikipedia: um pedido por vez, 200 ms entre dois; se ela disser «pedidos demais», o disco vai para o Discogs. No container da nuvem ela recusou pedidos seguidos (IP compartilhado); no servidor de produção o comportamento não foi medido.
- Artista em vários lugares sem nome do disco que escolha: o primeiro lugar sem época (o Ferry Corsten fica em Uplifting Trance).
- Um disco lido antes desta feature conta como «a Wikipedia não foi perguntada» e entra na próxima leitura.
