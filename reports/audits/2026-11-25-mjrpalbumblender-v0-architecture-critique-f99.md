---
type: architecture-audit
subject: "F99 · proposta de arquitetura: fonte de ranking própria como dados numa linguagem fechada (lang 1), emenda à ADR-0024"
feature: F99
project: MJRP_AlbumsBalancedPlaylists_v0
moment: decision
judged: "2026-11-25 10:11"
who_judged: separate-agent
verdict: can-go
p0: 0
p1: 8
p2: 4
hygiene_notes: 5
human_decisions: 1
status: closed
supersedes: "none"
closed_by: "ADR-0024 aceita pelo MJRP, 2026-11-30 20:18"
---

# Architecture audit — F99 · fonte de ranking própria como dados (lang 1) · 2026-11-25 10:11

> Momento: decisão (proposta de arquitetura, antes de qualquer ADR)
> Objeto: `design/proposals/f92-own-algorithms/architecture-proposal.md` no ramo `wip/f92-own-algorithms-proposal` (§ 1 a § 11) · Critérios: as regras técnicas de architecture-review (IDs com nome)
> Quem julgou: agente separado — só a skill, a proposta e o código que ela cita; não escreveu a proposta
> Não conferido: `info-arch.md`, `data-model.md`, `constitution.md` e `PRINCIPLES.md` não foram lidos; `arch.md` só por busca (ranking, shared/content); a regra de limite por dia em `/api/admin` não foi conferida no código
> Auditoria anterior: nenhuma sobre este objeto
> Sem código novo; camadas e dependências são as declaradas. O código de hoje foi lido para conferir o que a proposta afirma sobre ele.

## Veredito
**Pode seguir (nenhum P0), com seis correções antes de começar a fatia 1.** A escolha (dados, não código; um intérprete; um validador) é sólida e não se discute aqui. O que falha é a prova: a «equilibrada» escrita na proposta **não é** a que o código faz, e o teste dourado, como está descrito, passaria sem provar nada. Os oito P1 em três temas: **a prova** (1, 2, 4), **o que a linguagem diz** (3, 6, 8) e **falha e evolução** (5, 7). O aceite é do MJRP.

## Vetos
| Veto | Resposta | Evidência (uma linha) |
|---|---|---|
| VT-01 banco compartilhado | passa | `published/rankingSources` tem um escritor só (o super admin, pelo «Salvar») |
| VT-02 cadeia síncrona sem timeout | não se aplica | a chamada de IA só existe no Painel, fora do caminho de quem usa o site (timeout: achado 12) |
| VT-03 mensageria sem DLQ | não se aplica | não há fila |
| VT-04 sem traces | não se aplica | um navegador e um servidor, sem fluxo distribuído |
| VT-05 mutação destrutiva de schema | passa | só acrescenta: documento novo, campo opcional na playlist, a classe de hoje fica até a equivalência |
| VT-06 SDK de terceiro no domínio | passa | validador e intérprete declarados puros; o SDK da IA fica no servidor |

## Achados
| # | Regra | Sev | O achado, em uma linha | Dono |
|---|---|---|---|---|
| 1 | AD-02 Contratos e fronteiras explícitos | P1 | A «equilibrada» do § 4 não é a do código: a 3ª chave não existe na prática e o desempate é outro | mjrp-designing-architecture · corrigir agora |
| 2 | GV-03 Guias são caros, sensores são baratos | P1 | O teste dourado não nomeia a amostra; a amostra do Painel só tem popularidade e o teste passaria vazio | mjrp-designing-architecture · corrigir agora |
| 3 | AD-02 Contratos e fronteiras explícitos | P1 | A semântica de `lang: 1` tem buracos: dado faltante em `order`, empate e álbum de 1 faixa em `score`, pesos decimais, duração 0 | mjrp-designing-architecture · corrigir agora |
| 4 | IV-04 Padrões com endereço | P1 | O passo que extrai os sinais do álbum não tem nome, contrato nem lugar na fatia 1 | mjrp-designing-architecture · corrigir agora |
| 5 | IV-08 Sem falha silenciosa | P1 | Fonte própria inválida «cai no código», mas não há código para ela: hoje viraria a equilibrada, calada | mjrp-designing-architecture · corrigir agora |
| 6 | AD-02 Contratos e fronteiras explícitos (cobertura) | P1 | A geração precisa saber quais sinais a fonte lê e quando a faixa «tem dado»; a linguagem não entrega isso | mjrp-designing-architecture · corrigir agora |
| 7 | CM-03 Evolução de schemas | P1 | «Só acrescentar» dentro de `lang: 1` não diz o que faz um navegador com a versão antiga do site | mjrp-designing-architecture · corrigir agora |
| 8 | AD-04 Ciclo de vida do dado | P1 | O sinal «nota do dono» é, no código, o ranking de quem gera: a mesma fonte dá ordens diferentes por pessoa | MJRP · decisão do humano |
| 9 | IV-05 ETC e DRY | P2 | Depois da prova, a «equilibrada» mora em dois lugares (classe e definição); a proposta não diz qual fica | mjrp-designing-architecture · vigiar |
| 10 | MA-02 Acoplamento e autonomia de deploy | P2 | O intérprete entra em `ranking/`, carregado por todos; se a F99 ganhar interruptor, o código dela carrega mesmo desligada | mjrp-designing-architecture · vigiar |
| 11 | DD-03 Volume e particionamento | P2 | Versões só crescem, num documento lido a cada abertura do site; não há teto | mjrp-designing-architecture · adiar (fatia 2) |
| 12 | RS-02 Retries e proteção a jusante | P2 | A rota de rascunho não declara timeout nem o que o chat mostra quando a IA falha | mjrp-designing-architecture · adiar (fatia 3) |

### 1 · AD-02 Contratos e fronteiras explícitos · P1
- **Âncora:** proposta § 4 («A equilibrada na linguagem», «exatamente as quatro regras») · `public/js/ranking/BalancedRankingStrategy.js` linhas 137-155 · `public/js/transformers/TrackTransformer.js` linha 70.
- **Evidência:** (a) a 3ª regra da classe compara `normalizedScore`, campo que a faixa já transformada não tem (o transformador só guarda `acclaimScore`): vale sempre 0, é regra morta; a definição proposta põe `acclaimScore desc` vivo ali. (b) O desempate final da classe é a posição na lista base (`origIndex`: `tracksByAcclaim`, senão a lista consolidada, senão `tracks`), não «a ordem no álbum» que a linguagem fixa. (c) A «nota» da classe é uma cascata de quatro lugares antes da popularidade; faltante vai ao fim (posição) ou vale −1 (nota).
- **Custo se ficar:** a fatia 1 falha sem motivo claro, ou (pior) passa numa amostra pobre e a «equilibrada» em dados ordena diferente da de hoje em produção.
- **Check de aceite:** A definição de referência foi reescrita a partir do código, regra por regra (duas chaves vivas, desempate pela lista base ou a decisão explícita de mudá-lo), e a proposta diz o que fazer com a regra morta? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora. Reproduzir o comportamento de hoje é o mais barato; consertar a regra morta muda a «equilibrada» e seria outra decisão.

### 2 · GV-03 Guias são caros, sensores são baratos · P1
- **Âncora:** proposta § 8, linha 1 («na amostra fixa») e § 10, fatia 1 · `public/js/screens/admin/recipePreview.ts` linhas 2-19.
- **Evidência:** a amostra não é nomeada; a única «série de exemplo» do Painel tem só popularidade do Spotify (sem posição nem nota de aclamados). Nela a primeira chave nunca decide e a prova não prova.
- **Custo se ficar:** o maior risco da proposta (R4, R10) fica marcado como reduzido sem ter sido testado.
- **Check de aceite:** O teste dourado nomeia a amostra e ela cobre, no mínimo: as três listas base, empate em cada chave, faixa sem posição de aclamados, faixa sem nota mas com popularidade, faixa sem nada, dois títulos iguais — comparando os ids em ordem? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora. Os casos de `test/fixtures/golden-core/` já passam pela classe e servem de base.

### 3 · AD-02 Contratos e fronteiras explícitos · P1
- **Âncora:** proposta § 4, «A linguagem lang: 1», e § 3 R3.
- **Evidência:** não está dito: o que `order` faz com faixa sem a chave (as três saídas só existem em `score`); como a normalização por posição trata empates e álbum de uma faixa (divisão por zero); R3 promete «inteiros» e os pesos vão de −1 a 1 (decimais); duração ausente chega como 0 (`TrackTransformer.js` linha 66), igual a uma duração real; «complexidade ≤ 10» não diz como se mede numa definição.
- **Custo se ficar:** cada buraco vira comportamento do intérprete por acaso, e a linguagem só cresce (R5): o acaso fica para sempre.
- **Check de aceite:** Existe uma tabela de semântica (faltante, empate, álbum de uma faixa, pesos inteiros, como se mede a complexidade) e um caso de teste por linha, antes do validador? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora. A forma `score` não é exercida pela prova da fatia 1: ou ganha os seus próprios casos, ou sai da fatia 1 e entra quando tiver uso (MA-01 Simplicidade e prontidão).

### 4 · IV-04 Padrões com endereço · P1
- **Âncora:** proposta § 5 (opção A, «exige tirar de BalancedRankingStrategy a extração dos sinais»), § 3 R10, § 4 «Novos blocos» e § 10 fatia 1.
- **Evidência:** a extração é a costura entre o álbum e a linguagem (escolha da lista base, cascata de nota, enriquecimento do Spotify), mas não aparece entre os blocos novos nem na fatia 1.
- **Custo se ficar:** o intérprete nasce com a extração embutida ou copiada; a prova compara duas coisas que dividem o mesmo código e deixa de ser independente.
- **Check de aceite:** O passo de extração tem arquivo, contrato (sinal ausente = nulo, nunca 0) e está na fatia 1, com a classe de hoje intocada até a prova passar? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora.

### 5 · IV-08 Sem falha silenciosa · P1
- **Âncora:** proposta § 6 («definição inválida é recusada inteira e a receita cai no código») · `public/js/ranking/index.js` linhas 29-34 · `public/js/algorithms/selectByBlocks.js` linha 79.
- **Evidência:** uma fonte própria não tem código para onde cair. Hoje um id de ranking desconhecido vira a equilibrada e uma fonte desconhecida usa a regra de «tem dado» do Spotify, sem aviso.
- **Custo se ficar:** o dono (ou um visitante) gera uma playlist com o nome da fonte dele e a ordem de outra.
- **Check de aceite:** O validador e o intérprete devolvem recusa com motivo (inclusive `lang` desconhecida), e a proposta diz que receita com fonte própria recusada fica indisponível com aviso, nunca gerada com outra ordem — com teste? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora (o tipo de retorno é da fatia 1; o registro de fontes é da fatia 4).

### 6 · AD-02 Contratos e fronteiras explícitos (cobertura) · P1
- **Âncora:** proposta § 4 («a fonte entra onde hoje entra uma fonte») · `public/js/models/recipeSources.js` (`SOURCES_BY_RANKING`, `FALLBACK_BY_RANKING`) · `selectByBlocks.js` linhas 18-23.
- **Evidência:** quem gera espera só as fontes de dados que o ranking lê e avisa o que acontece sem elas; os blocos deixam de fora a faixa «sem dado». As duas tabelas são fixas por nome de fonte; uma definição precisa dizer isso por si.
- **Custo se ficar:** a fatia 4 reabre a linguagem (ou o intérprete) para acrescentar o que faltou.
- **Check de aceite:** A fatia 1 exporta, para uma definição, a lista de sinais que ela lê e a regra de «esta faixa tem dado», com teste? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora.

### 7 · CM-03 Evolução de schemas · P1
- **Âncora:** proposta § 3 R5 («campo lang: 1; só acrescentar») · ADR-0024 (cópia no navegador por até 30 dias).
- **Evidência:** acrescentar um sinal sem subir `lang` faz um site antigo, ainda aberto ou em cópia, receber uma definição que o validador dele não conhece; a proposta não diz se isso sobe a versão nem o que o leitor antigo mostra.
- **Custo se ficar:** a primeira ampliação da linguagem quebra ou muda playlists de quem não recarregou.
- **Check de aceite:** Está escrito o que sobe `lang`, o que o leitor antigo faz com o que não conhece (recusa inteira e visível, achado 5) e que a linguagem só congela na primeira fonte salva (fatia 2) — com um teste de definição «do futuro»? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora.

### 8 · AD-04 Ciclo de vida do dado · P1
- **Âncora:** proposta § 4 (sinais: «nota do próprio dono (ranking próprio)») e § 2 (determinismo) · `public/js/ranking/UserRankingStrategy.js`.
- **Evidência:** no código esse dado é o ranking **de quem está gerando** (`album.userRanking`), e é uma posição, não uma nota. Uma fonte publicada que o use dá ordens diferentes a cada pessoa, e ordem do álbum a quem não ranqueou.
- **Custo se ficar:** a prévia do dono mostra uma coisa e o visitante recebe outra; a promessa «mesma fonte, mesmos álbuns, mesmas faixas» só vale por pessoa.
- **Check de aceite:** A proposta diz de quem é o sinal, chama-o pelo que é (posição no ranking de quem gera) e ajusta a promessa de determinismo? S/N
- **Dono · recomendação:** MJRP · decisão do humano (abaixo).

### 9 a 12 · P2
- **9 · IV-05 ETC e DRY:** dizer se, depois da prova, a classe `BalancedRankingStrategy` sai ou fica ao lado da definição (com o teste dourado segurando as duas).
- **10 · MA-02 Acoplamento e autonomia de deploy:** a regra «feature desligada não carrega código» (NFR-03) ainda é proposta do agente, não decisão; se for aceita e a F99 tiver interruptor, o intérprete carrega só quando uma receita usa fonte própria.
- **11 · DD-03 Volume e particionamento:** dizer um teto de versões guardadas por fonte.
- **12 · RS-02 Retries e proteção a jusante:** timeout da chamada, e o que o chat mostra na falha; a F99 é uma conversa (várias chamadas), não «uma chamada por pedido».

Não se aplica: MA-04 FinOps (custo desprezível, declarado) · DD-01 Transacionalidade, DD-02 Concorrência (um escritor, um documento) · CM-01 Semântica de entrega, CM-02 Latência em cascata (sem fila; IA fora do caminho de quem usa) · AD-03 SPOFs (nenhum processo novo).

## O que está bom, manter
- A escolha de fundo: o que muda muito (a fonte) vira dado; o que muda pouco (linguagem, intérprete) fica código com teste; a distribuição não é programável.
- Nada executa texto da IA; a IA não vê dado de álbum; a IA não grava; a CSP segue sem `unsafe-eval`, com sensor (§ 8).
- Um validador só em `shared/content`, como já é a receita por blocos (`recipeDefinition.js`), e recusa da definição inteira.
- A ordem das fatias: provar a expressividade antes de tela e IA; a classe de hoje fica até a equivalência passar (R10).
- Versão inteira por fonte, nunca reaproveitada, e a playlist guarda id e versão; fonte nasce escondida.

## Análise estrutural
| Componente | Camada (declarada) | Observação / achado |
|---|---|---|
| Linguagem e validador (`shared/content/rankingSource.js`) | regras, puro | achados 3, 6, 7 |
| Extração de sinais (sem nome) | adaptador entre o álbum e as regras | achado 4 |
| Intérprete (`ranking/DeclarativeRankingStrategy.js`) | regras, função pura | achados 1, 5, 10 |
| Rota de rascunho (`/api/admin/ranking-sources/draft`) | adaptador de entrada no servidor | achado 12 |
| `published/rankingSources` | dado publicado | achados 7, 11 |

Direção das dependências: nada declarado aponta para fora.

## Recomendações
1. Corrigir agora, antes da fatia 1 — a prova: reescrever a «equilibrada» de referência a partir do código (1), nomear a amostra que cobre os ramos (2), dar endereço à extração de sinais (4).
2. Corrigir agora, antes da fatia 1 — a linguagem: a tabela de semântica e a decisão sobre `score` (3), os sinais lidos e o «tem dado» (6), a recusa com motivo (5), a regra de versão (7).
3. Vigiar: 9, 10. Adiar para a fatia delas: 11, 12.

## Higiene da decisão
- AD-06 Premissas verdadeiras: «exatamente as quatro regras de BalancedRankingStrategy.rank» não confere (achado 1) — o designer.
- AD-06 Premissas verdadeiras: o cabeçalho ainda diz F92 e REQ-11; a feature hoje é a F99; o § 9 segue como pergunta, e o MJRP já respondeu em 2026-11-25 — o designer.
- AD-07 Evidência bem aplicada: a decisão 2 registrada cita três sinais (posição no álbum, duração, a nota dele); a linguagem lista seis, e a prova da «equilibrada» precisa dos de aclamados e do Spotify. Dizer no ADR que «sinais que o app já tem» inclui esses — o designer.
- AD-14 Restrições respeitadas: o § 11 emenda a ADR-0024, que ainda está em `Proposed`; a emenda entra com o aceite dela ou depois, pela via do MJRP — o designer.
- AD-13 Arquivos impactados: o § 11 não lista arquivos; a decisão toca também `models/recipeSources.js`, `algorithms/selectByBlocks.js`, `ranking/index.js` e o transformador de faixas — o designer.

## Decisões do humano
- **O sinal «a sua nota» numa fonte publicada é de quem?** (a) de quem está gerando, como hoje (cada pessoa recebe uma ordem; quem não ranqueou recebe a ordem do álbum) — não custa nada; (b) a do dono, publicada para todos — é dado novo, outra feature. Recomendação: (a), dito com todas as letras na tela e no ADR.
