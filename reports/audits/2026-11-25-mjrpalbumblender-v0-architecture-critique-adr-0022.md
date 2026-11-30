---
type: architecture-audit
subject: "ADR-0022 · o app do celular em React Native com Expo sobre um núcleo JavaScript compartilhado (`shared/`)"
feature: F78
project: MJRP_AlbumsBalancedPlaylists_v0
moment: decision
judged: "2026-11-25 10:48"
who_judged: separate-agent
verdict: can-go
p0: 0
p1: 2
p2: 2
hygiene_notes: 3
human_decisions: 1
status: closed
supersedes: "none"
closed_by: "ADR-0022 aceita pelo MJRP, 2026-11-30 19:41"
---

# Architecture audit — ADR-0022 · o app em React Native com Expo sobre um núcleo compartilhado · 2026-11-25 10:48

> Momento: decisão (ADR em `Proposed`), com os checks de marco para a deriva: o núcleo `shared/` está em produção no site e `app/` já existe
> Objeto: `docs/decisions/0022-app-in-react-native-over-a-shared-core.md`, `shared/`, `app/`, `test/architecture/coreStaysPortable.test.js`, `firestore.rules`, `docs/specs/features/F78-…/tasks.md` · Critérios: as regras técnicas de architecture-review (IDs com nome)
> Quem julgou: agente separado — só a skill, a ADR e o código; não escreveu a ADR nem a proposta
> Não conferido: a proposta (`design/proposals/f78-app-architecture/`) não foi relida, só a ADR; a suíte não rodou (sem `node_modules`); o código das telas do app não foi lido tela a tela; `info-arch.md`, `data-model.md`, `PRINCIPLES.md` não foram lidos
> Auditoria anterior: `reports/audits/2026-11-20-mjrpalbumblender-v0-f78-architecture-critique.md` (sobre a proposta), lida como contexto
> O sensor `adr_header_check.py` passou.

## Veredito
**Pode ir ao aceite (nenhum P0), com dois P1 que o MJRP deve conhecer antes de carimbar.** A parte que já vale em produção, o núcleo `shared/` sem navegador, sem Firebase e sem React, está bem guardada por um teste sem exceções. O que falha é a própria trava da ADR: ela diz que a escolha «fica de pé sobre o spike S1» e que um «não» reabre o registro «antes de qualquer código do app», e o app tem 39 arquivos com os spikes do aparelho ainda abertos. O aceite é do MJRP.

## Vetos
| Veto | Resposta | Evidência (uma linha) |
|---|---|---|
| VT-01 banco compartilhado | passa | site e app gravam os mesmos documentos pelo mesmo código (`shared/data/`), com as regras de convivência (`oldWriterKeepsNewFields.test.js`) |
| VT-02 cadeia síncrona sem timeout | passa | declarado: «toda gravação tem prazo e estado visível» |
| VT-03 mensageria sem DLQ | não se aplica | não há fila |
| VT-04 sem traces | não se aplica | clientes e Firebase; nenhum fluxo entre serviços próprios nasce aqui |
| VT-05 mutação destrutiva de schema | passa | `_schemaVersion` nunca desce (`firestore.rules`, `keepsSchemaVersion`, linhas 12-26), campos desconhecidos mantidos |
| VT-06 SDK de terceiro no domínio | passa | `coreStaysPortable.test.js`: nenhum import sai de `shared/`; `shared/package.json` sem dependência; o Firestore entra por função recebida |

## Achados
| # | Regra | Sev | O achado, em uma linha | Dono |
|---|---|---|---|---|
| 1 | MA-03 Evolução e reversibilidade | P1 | A trava «S1 antes de qualquer código do app» foi passada pela metade: o app existe, e S1 no aparelho, S2 e a decisão depois dos spikes estão abertos | MJRP · decisão do humano |
| 2 | CM-03 Evolução de schemas | P1 | «O servidor diz a versão mínima do app» não existe no código, e uma versão publicada na loja não volta | mjrp-designing-architecture · vigiar |
| 3 | GV-03 Guias são caros, sensores são baratos | P2 | «Escrever só os campos mudados» e «toda gravação com prazo e estado visível» não têm sensor nomeado na ADR para o lado do app | mjrp-designing-architecture · vigiar |
| 4 | AD-01 Invariantes quantificados | P2 | «Aceito para esta iteração» não diz quando a iteração acaba nem o que reabre a decisão | mjrp-recording-decisions · corrigir agora |

### 1 · MA-03 Evolução e reversibilidade · P1
- **Âncora:** ADR § Decision, último item («The stack stands on spike S1… A «no» reopens this record before any app code») e o item do Firebase («Spike S2 confirms it») · `docs/specs/features/F78-album-blender-app-for-iphone-and-android/tasks.md` linhas 23-38 · `app/src/` (39 arquivos), `app/package.json` linhas 20-22.
- **Evidência:** feito: S1 na linha de comando (TASK-05, o motor Hermes fora do aparelho). Abertos: S1 no aparelho (TASK-07), S7 (TASK-08), S2, o Firebase nativo (TASK-10), e «a decisão depois dos spikes» (TASK-13). Mesmo assim `app/` tem telas, autenticação nativa e o pacote nativo do Firebase instalado; a tarefa «`app/` nasce» (TASK-19) segue desmarcada.
- **Custo se ficar:** se o aparelho der resultado diferente do da linha de comando, ou o Firebase nativo falhar na pergunta da gravação sem rede, o código do app já escrito foi feito sobre uma base não provada; a ADR aceita deixaria de dizer a verdade sobre a própria condição.
- **Check de aceite:** Os spikes S1 no aparelho e S2 têm relatório com «sim», ou a ADR diz, com a palavra do MJRP, que o código do app pode existir antes deles? S/N
- **Dono · recomendação:** MJRP · decisão do humano (ver § Decisões do humano). Rodar o S1 no aparelho custa pouco e fecha o achado sem exceção.

### 2 · CM-03 Evolução de schemas · P1
- **Âncora:** ADR § Decision («a minimum app version») e § Consequences («the server states the minimum app version») · `server/`, `shared/`, `app/src/`.
- **Evidência:** a busca por versão mínima do app em `server/`, `shared/` e `app/src/` não acha nada. O app ainda não foi publicado, então nada quebrou; a ADR mesma diz que «uma versão publicada não se desfaz».
- **Custo se ficar:** a conta chega no primeiro envio à loja: sem a versão mínima, um app antigo segue gravando numa forma que o site já mudou, e não há como desligá-lo.
- **Check de aceite:** O servidor devolve a versão mínima e o app recusa gravar abaixo dela, com um teste, antes do primeiro envio ao TestFlight? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · vigiar, com o gatilho escrito: antes do primeiro envio à loja.

### 3 · GV-03 Guias são caros, sensores são baratos · P2
- **Âncora:** ADR § Decision («A sensor in the suite holds each of these lines», dito só do núcleo) e o item das regras de convivência.
- **Evidência:** as linhas do núcleo têm sensor (`coreStaysPortable`, `oldWriterKeepsNewFields`, `appAndSiteApart`); as do app («só os campos mudados», «prazo e estado visível em toda gravação») apontam para a proposta, sem teste nomeado.
- **Custo se ficar:** uma tela do app que grava o documento inteiro passa sem aviso.
- **Check de aceite:** Cada regra de convivência tem um teste nomeado que roda no app? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · vigiar.

### 4 · AD-01 Invariantes quantificados · P2
- **Âncora:** ADR, linha `Deciders` («for this iteration… revisable in the next iteration»).
- **Evidência:** «iteração» não tem data nem marco; a ADR não diz que sinal a reabre além do «não» do S1.
- **Custo se ficar:** ninguém sabe quando a decisão volta à mesa.
- **Check de aceite:** A ADR diz o marco que encerra «esta iteração»? S/N
- **Dono · recomendação:** `mjrp-recording-decisions` · corrigir agora, com a palavra do MJRP.

Não se aplica: MA-04 FinOps (o custo de hoje é o spike S6, ainda aberto: não julgado); RS-01…03; DD-01 Transacionalidade (a série por transação é a fatia Ref-B, ainda não feita); AD-03 SPOFs mapeados (nenhum processo novo no servidor).

## O que está bom, manter
- O núcleo sem dependência nenhuma, guardado por `coreStaysPortable.test.js` sem lista de exceções, com um caso que quebra cada linha de propósito.
- O que depende do motor num lugar só (`shared/platform/newId.js`, `text.js`); os caminhos e a forma do documento num lugar só (`shared/data/`), com o Firestore recebido de fora.
- As regras de convivência já valem no site: `_schemaVersion` nunca desce, nas regras do banco e no teste.
- As quatro opções perdedoras têm o motivo e a condição que as traz de volta.
- O custo de manutenção está dito como estimativa não medida (6 a 11 horas por mês): compromisso nomeado.

## Análise estrutural
| Componente | Camada (medida) | Observação / achado |
|---|---|---|
| `shared/` (regras) | Entidades e casos de uso | puro; sensor sem exceção |
| `shared/data/` | Adaptadores | recebe o Firestore de fora |
| `shared/platform/` | fronteira com o motor | o único lugar que depende dele |
| `app/src/` | Frameworks & Drivers e telas | existe antes dos spikes (1) |
| servidor (`/api`) | Adaptador | sem a versão mínima do app (2) |

Direção das dependências: nada aponta para fora de `shared/`.

| Tecnologia | Detalhe ou núcleo? | Custo de trocar | Vazou? (achado) |
|---|---|---|---|
| React Native com Expo | detalhe (telas) | as telas do app; o núcleo fica | não |
| Firebase nativo no app | detalhe, atrás de `app/src/data/` | repositórios finos próprios, já previsto | não; S2 aberto (1) |

## Recomendações
1. Vigiar, com gatilho: a versão mínima do app antes do primeiro envio à loja (2); os sensores das regras de convivência no app (3).
2. Corrigir agora: o marco que encerra «esta iteração» (4).

## Higiene da decisão
- AD-12 Nada aplicado antes do aceite: a constituição v2.0.0 já cita a ADR como fonte (artigo II, linha do app), `tech-stack.md` tem as linhas do app e `app/` existe, com a ADR em `Proposed`; o aceite em conversa está no log (2026-11-20 15:16) — quem age: o MJRP, no carimbo.
- AD-10 Premissa mais arriscada: está nomeada (S1) e tem teste barato; o teste não terminou (achado 1) — quem age: o designer.
- AD-13 Arquivos impactados: a ADR não tem a lista; os arquivos estão espalhados pelo texto — quem age: o redator.

## Decisões do humano
- O código do app pode existir antes de os spikes S1 (no aparelho) e S2 darem «sim»? Opções: (a) rodar os dois agora e só então carimbar, sem exceção; (b) aceitar como exceção escrita na ADR, sabendo que um «não» depois custa refazer parte do app.
