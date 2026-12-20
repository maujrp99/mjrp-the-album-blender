---
id: S-85
aliases: [S-85]
type: requirement
format: story
status: In progress
epic: "[[prd#^EP-07]]"
planned_for: "[[ROADMAP#^REL-40]]"
points_to: ["[[behavior#^inventory-by-genre]]"]
delivered_by: ["f068a279", "cca296fa", "8411f95e", "49d98284", "d6fe0693", "ecdb4df3"]
---
# S-85 · Como quem coleciona álbuns, quero ver o inventário por gênero, filtrado e agrupado, para que eu enxergue de que é feita a minha coleção e ache um disco pelo gênero.

## pt-BR

Origem: pergunta do MJRP de 2026-12-19 21:20: «como a gente poderia ter o acervo categorizado e agrupado por gênero?». A análise das fontes está em `/mnt/project-files/acervo-genero/opcoes-genero-acervo.md` (pasta do projeto no Claude).
Decisão do MJRP de 2026-12-19 21:24, no cartão «Qual fonte de gênero usar no Acervo?»: «Discogs + Apple Music + manual» — gênero e estilo do Discogs; o gênero do Apple Music quando o Discogs não achar o álbum; a correção da pessoa por cima.
Fonte descartada: o Spotify (o gênero do álbum volta vazio; o do artista vem sendo removido desde janeiro de 2026, sem resposta oficial).

Regras: R1 todo item pode ter gêneros e estilos, e diz de onde vieram (Discogs, Apple Music ou a pessoa) · R2 o que a pessoa escreve nunca é trocado por uma leitura · R3 o Discogs vem primeiro; o Apple Music só quando o Discogs não acha o álbum ou está desligado · R4 o gênero fica guardado no item e só é lido de novo quando a pessoa pede · R5 a pessoa filtra por gênero e vê o inventário agrupado por gênero, com a contagem e o valor de cada grupo · R6 cada grupo de gênero cria uma série com os seus álbuns: o embrião das Séries de gênero, hoje «em breve»
AC:
- Given um álbum adicionado ao inventário pela busca, When o item é gravado, Then ele guarda os gêneros do Apple Music que vieram na busca (sem «Music»), com a origem «Apple Music»  (R1, R3)
- Given itens sem gênero ou só com gênero do Apple Music, When a pessoa toca «Read genres», Then o app lê o Discogs um álbum por vez, mostra «Reading genres… n of N» com «Stop», troca o gênero no lugar quando o Discogs acha, usa o Apple Music quando não acha, não para pela falha de um álbum e diz no fim quantos foram lidos e por que os outros não  (R3, R4)
- Given um item com gênero escrito pela pessoa, When os gêneros são lidos, Then esse item não é tocado  (R2)
- Given a janela de um item, When ela abre, Then mostra os gêneros e os estilos com a origem, e deixa a pessoa escrever os seus ou voltar ao lido  (R1, R2)
- Given o inventário, When a pessoa escolhe um gênero no filtro «Genre», Then só ficam os itens daquele gênero, somado aos filtros de busca, formato e status; «All genres» desfaz  (R5)
- Given o inventário, When a pessoa liga «Group by genre», Then os itens aparecem em seções por gênero, a maior primeiro, cada uma com o nome, a contagem e o valor estimado; um item de dois gêneros aparece nas duas; os sem gênero ficam na última seção, «No genre yet»  (R5)
- Given a fonte do Discogs desligada, When a pessoa toca «Read genres», Then só o Apple Music é lido, e nada do Discogs aparece  (R3)
- Given o inventário agrupado por gênero, When a pessoa toca «Create a series» numa seção, Then os álbuns daquela seção que ela tem (e, se ela marcar, os da lista de desejos) vão para a doca da tela Criar com o gênero como nome sugerido, pelo caminho de «Montar série» (S-84); `/genres` e a opção «Genres» de «Blend your Music by» levam ao inventário agrupado por gênero  (R6)
Pergunta do MJRP de 2026-12-19 21:25: «isso, já poderia ser o embrião de criar Series por gênero que hoje está "em breve" ?» — sim, por R6.
Fora desta story: uma Série de gênero com discos que a pessoa ainda não tem, puxados do catálogo (S-50, no backlog, pela F112); uma taxonomia própria escrita por IA; gêneros por faixa.

## en

**As an album collector, I want to see my inventory by genre, filtered and grouped, so that I see what my collection is made of and find a record by its genre.**

Origin: the MJRP's question of 2026-12-19; on 2026-12-19 he chose Discogs first, Apple Music as fallback, and his own correction on top.
