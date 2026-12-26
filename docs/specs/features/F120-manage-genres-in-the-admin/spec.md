---
status: Done
lane: fast
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-93-manage-the-genre-map-from-the-admin]]"]
planned_for: "[[ROADMAP#^REL-40]]"
---
# Feature F120: Gerir o mapa de gêneros no Painel
**Approved**: MJRP, 2026-12-20 01:25 («Podemos ter no admin uma tela de gestão de gêneros, acho importante»); via rápida a pedido dele (2026-12-19 23:40, «vamos tudo com fast lane»)

## Summary
**A feature:** Uma seção nova do Painel, «Gêneros», onde o dono edita o mapa pelo qual o Acervo agrupa os álbuns (os gêneros com famílias e subgêneros, o Brasil e os outros gêneros, cada um com os nomes das fontes e os artistas) e publica como faz com as receitas. O Acervo lê o mapa publicado.

**Por quê:** O mapa da F119 mora no código; cada ajuste dele pedia uma versão nova.

**Como saber que funcionou:** Ele acrescenta um artista no Painel, publica, abre o Acervo e o álbum daquele artista está no subgênero novo.

## Problem Statement
O mapa que dá gênero, família e subgênero a cada álbum morava só no código (F119): acrescentar um artista ou trocar uma família pedia uma versão nova do site.

## Requirements
- [REQ-01] A seção «Gêneros» no Painel edita gêneros, famílias, subgêneros, nomes das fontes e artistas, com acrescentar, remover e mudar a ordem · fixes S-93
  verified_by:: `test/screens/admin/GenresSection.test.tsx`
- [REQ-02] Um validador só (`shared/content/genres.js`) para o Painel, o repositório e o site; o que não passa não é mandado, e o Painel diz onde · fixes S-93
  verified_by:: `test/shared/content/genres.test.js`
- [REQ-03] `published/genres` gravado numa transação guardada pelo `rev`; quem salvou em `cmsWork/save_genres`; a regra `validGenres` em `firestore.rules` · fixes S-93
  verified_by:: `test/shared/data/PublishedGenresRepository.test.js`
  verified_by:: `test/security/firestoreRules.emulator.js`
- [REQ-04] O Acervo lê o mapa publicado uma vez por visita, com prazo; sem ele, vale o do código · fixes S-93
  verified_by:: `test/services/content/publishedGenres.test.js`

- [REQ-05] O Painel diz o que o mapa do código tem e o mapa aberto não tem, e traz para o mapa com um botão (só acrescenta) · fixes S-93 (MJRP, 2026-12-20 11:37 e 11:39: os artistas da F130 e da planilha devem aparecer no Painel)
  verified_by:: `test/shared/content/genres.test.js`
  verified_by:: `test/screens/admin/GenresSection.test.tsx`

## Observable States
- `behavior#^inventory-genre-map-admin`: a seção «Gêneros», «Publicar» com o mapa certo e com erro, o conflito com outra publicação, «Trazer para o mapa».

## Success Criteria
- Um artista acrescentado no Painel e publicado muda o lugar dos álbuns dele no Acervo na visita seguinte.
- Um mapa fora da forma não é gravado, e o Painel diz onde está o erro.

## Out of Scope
- Importar a planilha direto no Painel; o conteúdo do mapa (F119, F124, F130).

## Open Questions
- Nenhuma. A regra `validGenres` foi publicada, e o MJRP publicou o mapa (rev 2) em 2026-12-20 às 11:35.

## Decisões do agente [revisável]
- Nomes e artistas um por linha (há nomes com vírgula: «folk, world, & country», «Tyler, the Creator»).
- As famílias br-mpb, br-rock, br-soul e br-pop do Brasil não se removem: a regra do Brasil as usa pelo id.
- Os ids de gêneros e famílias são do Painel, nunca digitados.
- O Acervo usa só o mapa publicado: o que o código ganha depois entra pelo «Trazer para o mapa» do Painel (somar sozinho desfaria uma remoção feita no Painel).
- O Acervo lê o mapa ao abrir (uma leitura por visita); quem nunca abre o Acervo não lê nada.

## Para o MJRP
- Publicar o `firestore.rules` no Firebase: até lá o «Publicar» de Gêneros é recusado, e o Painel diz isso.
