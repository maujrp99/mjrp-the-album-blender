---
type: architecture-audit
subject: "ADR-0025 · fontes de ranking próprias são dados numa linguagem fechada (`lang: 1`), nunca código; o que um leitor faz com uma versão mais nova (emenda a ADR-0024)"
feature: F99
project: MJRP_AlbumsBalancedPlaylists_v0
moment: decision
judged: "2026-11-25 11:39"
who_judged: separate-agent
verdict: can-go
p0: 0
p1: 4
p2: 5
hygiene_notes: 6
human_decisions: 2
status: closed
supersedes: "none"
closed_by: "ADR-0024 aceita pelo MJRP, 2026-11-30 20:18"
---

# Architecture audit — ADR-0025 · fontes de ranking próprias como dados numa linguagem fechada · 2026-11-25 11:39

> Momento: decisão (ADR em `Proposed`), com a deriva conferida contra o código que já existe: a fatia 1 na `main` e a fatia 3 no ramo `claude/f99-ai-draft-route` (3 commits à frente da `main`, sem merge)
> Objeto: `docs/decisions/0025-own-ranking-sources-are-data-in-a-closed-language.md` (na `main`, c194ce9) e os arquivos da sua seção Files: `shared/content/rankingSource.js`, `public/js/ranking/DeclarativeRankingStrategy.js`, `public/js/ranking/trackSignals.js` (main); `server/lib/claude/claudeMessages.js`, `server/lib/rankingSourceDraft/claudeSourceDrafter.js`, `server/lib/services/rankingSourceDraftService.js`, `server/routes/admin.js`, `server/lib/auth/guards.js`, `public/js/services/content/publishedContentReader.js` (ramo) · Critérios: as regras técnicas de architecture-review (IDs com nome)
> Quem julgou: agente separado — só a skill, a ADR, as duas críticas anteriores e o código; não escreveu a ADR nem o código
> Não conferido: `MEMORY.md`, `VISION.md`, `PRINCIPLES.md`, `constitution.md`, `data-model.md`, `info-arch.md` e a página architecture-review não foram relidos (prazo de 25 minutos; os nomes das regras vêm das críticas de hoje); os testes não rodaram; o preço por chamada do modelo não foi conferido; o prazo de resposta do Cloud Run e o do navegador para a rota de rascunho não foram lidos; as outras leituras do Firestore que o site faz (álbuns, séries) não foram contadas
> Auditoria anterior: `…-architecture-critique-f99.md` (a proposta; 0 P0, 8 P1) e `…-architecture-critique-adr-0024.md` (0 P0, 2 P1), ambas de agente separado, lidas como contexto
> O sensor `adr_header_check.py` passou (saída 0). O registro tem 5.996 caracteres, de um teto de 6.000.
> Esta passada não gravou antes o relatório com `verdict: running` (o prazo; o ramo é local e não aparece no board).

## Veredito
**Pode ir ao aceite (nenhum P0), com quatro P1; dois deles são uma frase a corrigir na própria ADR antes de ele ler.** A escolha de fundo está construída como escrita e bem guardada: um validador só, usado pelo site e pelo servidor; a IA só sugere, e o que ela escreve é julgado; recusa é diferente de falha; a chamada tem prazo e uma tentativa só. O que falha: a regra «mapa de chaves, lido chave a chave» não é o que o código faz com as receitas (e é por uma receita que a fonte própria vai chegar ao visitante); a ADR promete «mesma definição, mesma ordem» sem dizer que um dos sinais é de quem gera; a decisão de dinheiro vai a ele sem número; e o que `lang` congela não inclui o significado dos sinais. O aceite é do MJRP (produto, dinheiro e segurança, como a própria ADR declara), não do tech lead.

## Vetos
| Veto | Resposta | Evidência (uma linha) |
|---|---|---|
| VT-01 banco compartilhado | passa | a rota de rascunho não grava nada; o documento das fontes (fatia 2) terá um escritor só, o administrador, pela regra da ADR-0024 |
| VT-02 cadeia síncrona sem timeout | passa | `claudeMessages.js`: prazo de 30 s e `maxRetries: 0`; estourou, a falha tem nome (`service-unavailable`) |
| VT-03 mensageria sem DLQ | não se aplica | não há fila |
| VT-04 sem traces | não se aplica | um navegador e um servidor; uma linha de log por rascunho (`cms_ranking_source_draft`), sem conteúdo |
| VT-05 mutação destrutiva de schema | passa | só acrescenta: um documento novo, uma rota nova; a classe da «equilibrada» fica intocada |
| VT-06 SDK de terceiro no domínio | passa | `shared/content/rankingSource.js` é puro, com sensor (`test/architecture/rankingSourceIsData.test.js`); só `claudeMessages.js` conhece o SDK da Anthropic; o serviço de rascunho não conhece provedor |

## Achados
| # | Regra | Sev | O achado, em uma linha | Dono |
|---|---|---|---|---|
| 1 | CM-03 Evolução de schemas | P1 | «Mapa de chaves, lido chave a chave» não vale para as receitas: o leitor recusa o documento inteiro na primeira receita que não conhece | mjrp-designing-architecture · corrigir agora |
| 2 | AD-04 Ciclo de vida do dado | P1 | A ADR promete «mesma definição, mesmas faixas, mesma ordem» e não diz que o sinal `ownRank` é de quem gera (decisão do MJRP das 10:42, fora do registro) | mjrp-recording-decisions · corrigir agora |
| 3 | MA-04 FinOps e economia unitária | P1 | A decisão de dinheiro vai a ele sem número: nem custo por rascunho, nem teto por dia; o código permite 40 chamadas por hora, sem teto diário | MJRP · decisão do humano |
| 4 | CM-03 Evolução de schemas | P1 | O que `lang` congela é o vocabulário; o significado de cada sinal mora numa leitura que passa pela classe da «equilibrada», fora da regra | mjrp-designing-architecture · corrigir agora (antes da fatia 2) |
| 5 | IV-08 Sem falha silenciosa | P2 | O registro de rankings ainda devolve a «equilibrada» para um id desconhecido; nada segura o caminho receita → fonte própria (fatia 4) | mjrp-implementing-tasks · vigiar |
| 6 | AD-02 Contratos e fronteiras explícitos | P2 | O texto livre do modelo (`explanation`, `unmet`) chega ao Painel só cortado no tamanho; a ADR não diz que ele é só texto | mjrp-implementing-tasks · adiar (fatia do chat) |
| 7 | CM-03 Evolução de schemas | P2 | A ADR não diz que as versões anteriores da linguagem ficam legíveis para sempre, nem o que custa subir `lang` a cada sinal novo | mjrp-designing-architecture · vigiar |
| 8 | MA-04 FinOps e economia unitária | P2 | A conta da cota (12.500 aberturas) só soma os documentos publicados; a cota de 50.000 é do projeto inteiro | mjrp-designing-architecture · vigiar |
| 9 | DD-03 Volume e particionamento | P2 | A forma do documento das fontes (versões, teto, o que a playlist guarda) não está na ADR nem em Files | mjrp-designing-architecture · adiar (fatia 2) |

### 1 · CM-03 Evolução de schemas · P1
- **Âncora:** ADR § Consequences, primeiro item («A *map of keys* (texts, switches, recipes, crate) is read key by key… an unknown or bad key is refused alone… the others go on») · `shared/content/recipes.js`, `readRecipesDocument` («The published document, checked WHOLE») e `recipesProblem` · `shared/content/crate.js`, `readCrate` (linhas 167-168).
- **Evidência:** textos e interruptores fazem o que a ADR diz (lista `rejected`, o resto segue). As receitas não: a primeira receita recusada recusa o documento inteiro, e o site volta às receitas do código. A caixa de álbuns recusa um álbum sozinho, mas recusa a caixa inteira se um lado sai da contagem.
- **Custo se ficar:** a fonte própria chega ao visitante por uma receita (fatia 4). Se a receita ganhar um campo ou valor novo para apontar a fonte, quem está com o site antigo aberto, ou com a cópia de até 30 dias, perde **todas** as receitas publicadas pelo dono, não só a nova. É o caso que a emenda existe para responder.
- **Check de aceite:** A ADR diz, documento por documento, o que o leitor faz (receitas: inteiro; caixa: álbum sozinho, lado pela contagem), e como uma receita que aponta uma fonte própria chega a um leitor antigo sem derrubar as outras, com um teste de «receita do futuro»? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora. Corrigir a frase custa pouco; a forma como a receita aponta a fonte é a decisão que falta, e é mais barata antes da fatia 4.

### 2 · AD-04 Ciclo de vida do dado · P1
- **Âncora:** ADR § Options, opção A («the same definition on the same tracks gives the same order») e linha Deciders (só a conversa das 10:07) · `docs/log.md`, `[2026-11-25 10:42] decision — F99: «a sua nota» é o ranking de quem gera` · `shared/content/rankingSource.js`, sinal `ownRank` · `public/js/ranking/trackSignals.js`.
- **Evidência:** o código está certo e diz de quem é o sinal (`WHO GENERATES`, teste S11). A ADR, que é o registro difícil de desfazer, não menciona o sinal, nem a decisão dele, e mantém a promessa sem a ressalva: a mesma fonte dá ordens diferentes por pessoa.
- **Custo se ficar:** quem construir a prévia do Painel (fatia 2) ou guardar uma ordem por fonte e álbum lê na ADR que a ordem só depende da definição e das faixas; a prévia do dono mostra uma coisa e o visitante recebe outra.
- **Check de aceite:** A ADR diz que `ownRank` é o ranking de quem gera, cita a decisão das 10:42 em Deciders e escreve a promessa como «mesma definição, mesmos sinais»? S/N
- **Dono · recomendação:** mjrp-recording-decisions · corrigir agora. É uma frase; o registro está a 4 caracteres do teto, então outra sai.

### 3 · MA-04 FinOps e economia unitária · P1
- **Âncora:** ADR § Consequences, «Money and the door» («costs more per call than the translation's small one: his to confirm») · `claudeSourceDrafter.js` (`DEFAULT_MODEL = 'claude-opus-5-5'`, `MAX_OUTPUT_TOKENS = 8000`) · `server/lib/auth/guards.js` (`RANKING_DRAFT_CALLS_PER_HOUR`, padrão 40) · `server/lib/rateLimit.js` (contagem em memória, por conta, por instância do servidor).
- **Evidência:** a ADR pede a ele que confirme um custo que não escreve. Não há custo por rascunho, nem o pior caso: o limite é por hora (40), sem teto por dia, e a contagem recomeça em cada instância do servidor. Não há alerta de gasto.
- **Custo se ficar:** ele aceita uma decisão de dinheiro sem saber quanto; o pior caso (uma conversa longa, ou a conta de administrador usada por um script) não tem teto escrito.
- **Check de aceite:** A ADR (ou o cartão que vai a ele) diz o custo de um rascunho no modelo padrão, o pior caso por dia no limite, e qual modelo ele escolheu? S/N
- **Dono · recomendação:** MJRP · decisão do humano (abaixo); o número é do mjrp-designing-architecture, antes de a ADR ir a ele.

### 4 · CM-03 Evolução de schemas · P1
- **Âncora:** ADR § Consequences («`lang` rises on every change to what a definition may say or to the order it gives; `lang: 1` freezes at the first saved source») · `public/js/ranking/trackSignals.js`, `signalRowsOfAlbum` (`new BalancedRankingStrategy().rank(album)`) · `test/ranking/balancedAsSource.golden.test.js`.
- **Evidência:** a ordem que uma fonte dá depende da definição **e** de como cada sinal é lido do álbum (a lista base, a cadeia da nota, o que vale como «sem dado»). Essa leitura sai do resultado da classe da «equilibrada», que a ADR não cita e cujo destino não decide (achado 9 da crítica da proposta, ainda aberto). O teste dourado compara a classe com o intérprete alimentado pela própria classe: uma mudança nela muda os dois lados e passa. Os casos S7 e S9 a S11 seguram parte.
- **Custo se ficar:** depois da primeira fonte salva, consertar a classe (a terceira regra morta, por exemplo) muda a ordem de toda fonte guardada, sem `lang` subir e sem teste que acuse.
- **Check de aceite:** A ADR põe o contrato dos sinais (`trackSignals.js`) dentro do que `lang` congela, e existe um teste de sinais esperados por álbum de amostra, escrito à mão e independente da classe, antes da fatia 2? S/N
- **Dono · recomendação:** mjrp-designing-architecture · corrigir agora, antes da fatia 2 (é quando `lang: 1` congela).

### 5 a 9 · P2
- **5 · IV-08 Sem falha silenciosa:** `public/js/ranking/index.js`, `createRankingStrategy`: o `default` ainda devolve a «equilibrada». A porta das fontes próprias (`createOwnRankingStrategy`) recusa com motivo, com teste. Falta, na fatia 4, um teste de que uma receita com fonte própria nunca passa pela porta por id. Vigiar.
- **6 · AD-02 Contratos e fronteiras explícitos:** `rankingSourceDraftService.js` devolve `explanation` e `unmet` do modelo, cortados no tamanho. «Nothing a definition says is ever run» não cobre esse texto: a tela do chat o mostra como texto puro, com teste. Adiar para a fatia do chat.
- **7 · CM-03 Evolução de schemas:** o comentário do código diz «lê a sua versão e as anteriores»; a ADR não. Hoje `langFault` recusa qualquer `lang` diferente de 1 e `written()` regrava `lang` com a versão atual. Dizer que uma versão anterior nunca deixa de ser lida, e que cada sinal novo deixa as abas antigas sem nenhuma fonte da versão nova (o preço da regra). Vigiar.
- **8 · MA-04 FinOps e economia unitária:** 50.000 ÷ 4 = 12.500 e ÷ 5 = 10.000 conferem, mas a cota grátis é de todas as leituras do projeto; as dos álbuns e séries de cada pessoa não entram na conta. O gatilho (ele olhar a página de uso em 25.000) é um compromisso que a ADR nomeia; o número de aberturas é otimista. Vigiar.
- **9 · DD-03 Volume e particionamento:** versões por fonte, teto, e que a playlist guarda id e versão (proposta § 4) não estão na ADR; `data-model.md` não está em Files. Adiar para a fatia 2, com a ordem de publicação que a ADR já escreve.

Não se aplica: DD-01 Transacionalidade, DD-02 Concorrência (a rota não grava; um escritor) · CM-01 Semântica de entrega, CM-02 Latência em cascata (sem fila; a IA fora do caminho de quem usa o site) · AD-03 SPOFs (nenhum processo novo) · RS-02 Retries e proteção a jusante passa (uma tentativa, prazo, limite próprio depois da porta do administrador: `server/index.js` linhas 134 e 136 do ramo).

## O que está bom, manter
- Um validador só, de verdade: o servidor carrega o mesmo módulo (`contentCore.js`), o esquema da resposta e a instrução ao modelo são montados das constantes da linguagem, e o rascunho enviado é julgado **antes** de o modelo ser chamado.
- Recusa é resposta, falha é falha: os nomes da ADR (`unknown_version`, `draft-not-configured`, `credit-exhausted`, `service-unavailable`, `draft-unusable`; `timeout`, `failed`, `bad_document`, `not_found`) são os do código, um a um.
- A chamada: uma tentativa, prazo de 30 s, resposta cortada ou fora da forma vira falha; o log não leva mensagem, definição, resposta nem chave; o modelo não vê álbum nem pessoa.
- Os sensores: o vocabulário de `lang: 1` preso em teste (`rankingSource.test.js`), «a fonte é dado» e a CSP sem `unsafe-eval` (`rankingSourceIsData.test.js`), o intérprete carregado tarde.
- A ordem de publicação de um documento novo, escrita em três passos, e a leitura das fontes só quando uma receita na tela usa uma.

## Análise estrutural
| Componente | Camada | Observação / achado |
|---|---|---|
| Linguagem e validador (`shared/content/rankingSource.js`) | regras, puro | achados 2, 7 |
| Leitura dos sinais (`ranking/trackSignals.js`) | adaptador entre o álbum e as regras | depende da classe `BalancedRankingStrategy` · achado 4 |
| Intérprete (`ranking/DeclarativeRankingStrategy.js`) | regras, função pura | achado 5 |
| Serviço de rascunho (`services/rankingSourceDraftService.js`) | caso de uso no servidor, sem provedor | achado 6 |
| Redator e chamada (`claudeSourceDrafter.js`, `claudeMessages.js`) | adaptador de saída, o único com o SDK | achado 3 |
| Leitores de `published/*` (`shared/content/recipes.js`, `crate.js`, `texts.js`, `switches.js`) | regras, puro | achado 1 |

Direção das dependências: nenhuma aponta para fora. A única que pesa é `trackSignals.js` → `BalancedRankingStrategy.js` (achado 4).

## Recomendações
1. Corrigir na ADR antes de ela ir a ele: a regra por documento (1) e o sinal de quem gera (2). O registro está no teto de tamanho: cada frase nova tira outra.
2. Levar a ele com número: o custo de um rascunho e o pior dia (3).
3. Antes da fatia 2: o contrato dos sinais dentro do que `lang` congela, com teste próprio (4).
4. Vigiar: 5, 7, 8. Adiar para a fatia delas: 6, 9.

## Higiene da decisão
- AD-06 Premissas verdadeiras: «The site's switches now say why» e a rota de rascunho estão no ramo `claude/f99-ai-draft-route`, sem merge; na `main` os interruptores ainda não dizem o motivo, e `test/server/adminRankingSourceDraft.test.js` não existe lá. A ADR só marca «on main» a fatia 1 — o redator.
- AD-06 Premissas verdadeiras: «refused alone and counted»: os leitores devolvem a lista das chaves recusadas, não uma contagem — o redator.
- AD-14 Restrições respeitadas: emenda a ADR-0024, ainda em `Proposed`; as duas vão a ele juntas, ou esta depois — o redator.
- AD-13 Arquivos impactados: faltam em Files `server/index.js`, `server/lib/contentCore.js`, `server/routes/handlers/admin.js`, `server/lib/rateLimit.js`, `public/js/ranking/index.js`, `docs/specs/arch.md` e os testes de arquitetura — o redator.
- AD-07 Evidência bem aplicada: a crítica da proposta pedia (achado 8) que o registro dissesse de quem é o sinal; a linha Critique diz «answered in slice 1», o que vale para o código e não para o registro — o redator.
- AD-06 Premissas verdadeiras: modelo padrão `claude-opus-5-5`, limite próprio por hora e limites de tamanho conferem com o código.

## Decisões do humano
- **O modelo e o teto de gasto do rascunho com IA** (achado 3): ganha uma decisão de dinheiro com número; paga escolher entre o modelo maior (padrão no código) e um menor, e dizer se quer teto por dia. Sem recomendação desta crítica até o número existir.
- **O alerta de leituras no Firebase**: a ADR deixa com ele criar o alerta ou olhar a página de uso em 25.000 leituras por dia. Recomendação: criar o alerta (minutos, sem custo).
