---
type: architecture-audit
subject: "ADR-0024 · o conteúdo publicado do CMS no Firestore (`published/*`), lido sem esperar, gravado só pelo administrador"
feature: F82
project: MJRP_AlbumsBalancedPlaylists_v0
moment: decision
judged: "2026-11-25 10:48"
who_judged: separate-agent
verdict: can-go
p0: 0
p1: 2
p2: 3
hygiene_notes: 4
human_decisions: 0
status: closed
supersedes: "none"
closed_by: "ADR-0024 aceita pelo MJRP, 2026-11-30 20:18"
---

# Architecture audit — ADR-0024 · o conteúdo publicado do CMS no Firestore · 2026-11-25 10:48

> Momento: decisão (ADR em `Proposed`), com os checks de marco para a deriva: o Painel e a leitura estão em produção desde 2026-11-23
> Objeto: `docs/decisions/0024-cms-published-content-in-firestore.md`, `firestore.rules`, `shared/content/`, `public/js/services/content/publishedContentReader.js`, `server/lib/valueSources/cmsSwitches.js`, `test/security/`, `vitest.rules.config.js`, `.github/workflows/ci.yml` · Critérios: as regras técnicas de architecture-review (IDs com nome)
> Quem julgou: agente separado — só a skill, a ADR e o código; não escreveu a ADR nem a proposta
> Não conferido: a proposta (`design/proposals/f82-cms/`) não foi relida; o teste das regras no emulador não rodou; a gravação do Painel (`adminContent.js`, `textsSave.js`) e a leitura das receitas e da caixa de álbuns não foram lidas linha a linha; `info-arch.md`, `data-model.md`, `PRINCIPLES.md` não foram lidos
> Auditoria anterior: `reports/audits/2026-11-22-mjrpalbumblender-v0-cms-published-content-architecture-audit.md` (0 P0, 9 P1), lida como contexto
> O sensor `adr_header_check.py` passou.
> A F99 (fonte de ranking própria, como dados numa linguagem fechada) vai emendar esta ADR: ver `reports/audits/2026-11-25-mjrpalbumblender-v0-architecture-critique-f99.md`. Os achados 2, 3 e 5 são os que a emenda precisa responder.

## Veredito
**Pode ir ao aceite (nenhum P0), com dois P1 a fechar ou a aceitar como compromisso.** O coração da decisão está construído como escrito e bem guardado: só o administrador grava, numa lista fechada de documentos; a sequência `rev`; as regras provadas no emulador, num passo próprio; leitura com prazo e cópia que só desliga. O que falha: a leitura dos interruptores no site não diz quando falhou, e a ADR não diz o que um leitor antigo faz com uma forma mais nova, que é exatamente o que a emenda da F99 vai estrear. O aceite é do MJRP (segurança e produto).

## Vetos
| Veto | Resposta | Evidência (uma linha) |
|---|---|---|
| VT-01 banco compartilhado | passa | `published/*` tem um escritor só, o administrador (`firestore.rules` linhas 196-200); site, página de entrada e servidor só leem |
| VT-02 cadeia síncrona sem timeout | passa | site: prazo de 3 s, cópia ou código (`publishedContentReader.js`); servidor: prazo de 1,5 s, última leitura boa, falha no log (`cmsSwitches.js`) |
| VT-03 mensageria sem DLQ | não se aplica | não há fila |
| VT-04 sem traces | não se aplica | um navegador e um servidor que leem o mesmo documento; nenhum fluxo encadeado novo |
| VT-05 mutação destrutiva de schema | passa | `_schemaVersion` nunca desce (`keepsSchemaVersion`); receita nunca é apagada, só escondida (linhas 125-131) |
| VT-06 SDK de terceiro no domínio | passa | `shared/content/` é puro; o leitor recebe repositório, armazenamento e relógio de fora; o servidor lê por REST, sem SDK |

## Achados
| # | Regra | Sev | O achado, em uma linha | Dono |
|---|---|---|---|---|
| 1 | IV-08 Sem falha silenciosa | P1 | No site, a leitura dos interruptores que falha não deixa estado: «falhou» fica igual a «não existe» | mjrp-implementing-tasks · corrigir agora |
| 2 | CM-03 Evolução de schemas | P1 | A ADR não diz o que um leitor com código antigo faz com `_schemaVersion` mais novo; o leitor dos textos não olha a versão | mjrp-designing-architecture · corrigir agora (na emenda da F99) |
| 3 | MA-02 Acoplamento e autonomia de deploy | P2 | Regras (publicadas à mão por ele), servidor e site têm ordem obrigatória de publicação, que a ADR não escreve | mjrp-designing-architecture · vigiar |
| 4 | AD-14 Restrições respeitadas (deriva) | P2 | «O valor anterior no mesmo documento» vale para textos e interruptores; receitas e caixa de álbuns guardam em `cmsWork/`, que só o administrador lê | mjrp-recording-decisions · corrigir agora |
| 5 | MA-04 FinOps e economia unitária | P2 | «Uma leitura pequena» e «a cota acaba perto de 20.000 aberturas por dia» são de quando havia dois documentos; hoje são quatro e a F99 traz o quinto | mjrp-designing-architecture · vigiar |

### 1 · IV-08 Sem falha silenciosa · P1
- **Âncora:** `public/js/services/content/publishedContentReader.js`, `readSite` (o `if (values === false) return`) e `switches()` · ADR § Decision («read on open without waiting… it can only switch a function OFF»).
- **Evidência:** os textos têm estado com motivo (`timeout`, `failed`, `bad_document`, `not_found`); os interruptores não. Prazo estourado, rede fora ou documento fora de forma deixam `switches.source` em `none` ou `copy`, igual a «o documento não existe». As chaves recusadas pelo validador também se perdem no site (o servidor as escreve no log).
- **Custo se ficar:** uma função ligada no Painel aparece desligada para alguém e nada (estado, contagem de uso, log) diz que foi a leitura que falhou; a F93 (interruptores) e a F99 dependem dessa leitura.
- **Check de aceite:** Depois de uma leitura de `published/site` que falha ou estoura o prazo, `switches()` (ou um estado) diz «falhou», diferente de «não existe», com um teste? S/N
- **Dono · recomendação:** `mjrp-implementing-tasks` · corrigir agora.

### 2 · CM-03 Evolução de schemas · P1
- **Âncora:** ADR § Decision («checks every key with one validator») · `shared/content/texts.js`, `readTextsDocument` (não lê `_schemaVersion`) · crítica da F99, achado 7.
- **Evidência:** as regras do banco guardam a versão na gravação; a ADR e o leitor não dizem o que faz na leitura um navegador com o site antigo (ou com a cópia de até 30 dias) diante de uma forma mais nova. Hoje toda forma é a 1, então nada quebrou.
- **Custo se ficar:** a primeira mudança de forma (a F99 acrescenta um documento com uma linguagem versionada) chega a navegadores antigos sem regra: ou leem errado calados, ou caem no código sem dizer por quê.
- **Check de aceite:** A ADR diz o que cada leitor faz com uma versão maior que a que conhece, e um teste prova? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · corrigir agora, dentro da emenda da F99 (um lugar só para a regra).

### 3 · MA-02 Acoplamento e autonomia de deploy · P2
- **Âncora:** ADR § Consequences («The MJRP himself publishes the rules») · `firestore.rules`, `validPublished(docId)` (lista fechada de documentos) · `MEMORY.md`, `## Now` («NÃO publicar o SERVIDOR antes de o MJRP publicar as regras e criar `published/site`»).
- **Evidência:** cada documento novo em `published/*` pede regra nova, publicada por ele no console, e código novo no site e no servidor, numa ordem certa; a ordem vive na memória da sessão, não na ADR nem num sensor.
- **Custo se ficar:** publicar fora de ordem desliga uma função em produção (aconteceu com o Discogs, por escolha); a F99 repete o passo.
- **Check de aceite:** A ADR (ou a emenda) escreve a ordem de publicação de um documento novo e o que cada lado mostra enquanto o outro não chegou? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · vigiar; entra na emenda da F99.

### 4 · AD-14 Restrições respeitadas (deriva) · P2
- **Âncora:** ADR § Decision («the previous value of each changed key in the same write») · `firestore.rules` linhas 112-119 (`previous` dentro de `published/site` e dos textos) e 125-155 (receitas e caixa: «kept in cmsWork… no visitor downloads it»).
- **Evidência:** dois endereços para o mesmo mecanismo. Nos textos e interruptores o valor anterior é público (qualquer visitante o baixa junto); nas receitas e na caixa, não.
- **Custo se ficar:** quem for construir «voltar» procura num lugar só; um texto tirado do ar por estar errado segue legível por qualquer um até a gravação seguinte.
- **Check de aceite:** A ADR diz onde mora o valor anterior de cada documento e quem o lê? S/N
- **Dono · recomendação:** `mjrp-recording-decisions` · corrigir agora (o texto); se o valor anterior público dos textos incomodar, a escolha é do MJRP.

### 5 · MA-04 FinOps e economia unitária · P2
- **Âncora:** ADR § Options A («one small read») e § Consequences («runs out near 20,000 openings a day») · `publishedContentReader.js`, `start()` (textos do idioma e `published/site` a cada abertura), `repositories/publishedRecipes.js`, `public/splash/publishedCrate.js`.
- **Evidência:** a conta de 20.000 supõe umas 2,5 leituras por abertura. Receitas e caixa de álbuns somaram leituras; a F99 propõe mais um documento lido a cada abertura. Não há medida nem alerta da cota.
- **Custo se ficar:** baixo hoje (o tráfego está longe disso); o número da ADR deixa de servir de gatilho.
- **Check de aceite:** A ADR (ou a emenda) refaz a conta com os documentos de hoje e diz qual sinal avisa antes de a cota acabar? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · vigiar; refazer a conta na emenda da F99.

Não se aplica: CM-01 Semântica de entrega (sem fila); RS-01 Contrapressão; DD-01 Transacionalidade entre limites (a gravação com o valor anterior não foi lida: não julgada); DD-03 Volume e particionamento (o teto de 6.000 textos está nas regras e no leitor).

## O que está bom, manter
- Quem grava: `isCmsAdmin()` (conta não anônima, registro `cmsAdmins/{uid}` criado por ele no console, erro recusa); nenhum identificador dele no repositório; `cmsAdmins` sem regra de escrita.
- `rev` em sequência nas regras (`revStartsAtOne`, `revFollows`): dois salvamentos ao mesmo tempo não se atropelam.
- As regras provadas rodando, no emulador, em passo próprio do CI e antes de publicar (`vitest.rules.config.js`, `ci.yml` linhas 50-59), com um sensor que segura o passo (`rulesTestHasItsOwnStep.test.js`).
- O leitor do site como a ADR diz: não espera, cópia de 30 dias, «não existe» apaga a cópia, resposta atrasada guardada para a próxima abertura, da cópia um interruptor só desliga.
- O servidor: prazo, última leitura boa, falha escrita no log, chaves recusadas nomeadas.
- Um validador só (`shared/content/`), usado pelo Painel, pelo site e pelo servidor; a escrita dos visitantes em `spotify_enrichment/` fechada, como prometido.
- O gatilho do App Check está escrito.

## Análise estrutural
| Componente | Camada (medida) | Observação / achado |
|---|---|---|
| `shared/content/` | Entidades (validador) | puro; sem regra para versão mais nova (2) |
| `publishedContentReader.js` | Caso de uso | recebe tudo de fora; interruptores sem estado de falha (1) |
| `shared/data/Published*Repository.js`, `repositories/` | Adaptadores | o Firestore só aqui |
| `server/lib/valueSources/cmsSwitches.js` | Adaptador | REST com prazo e reserva |
| `firestore.rules` | Frameworks & Drivers | lista fechada; publicação manual com ordem (3) |

Direção das dependências: nada aponta para fora.

| Tecnologia | Detalhe ou núcleo? | Custo de trocar | Vazou? (achado) |
|---|---|---|---|
| Firestore para `published/*` | detalhe, atrás dos repositórios | repositórios, regras e a leitura por REST do servidor | não |
| Emulador de regras | ferramenta de teste | baixo | não |

## Recomendações
1. Corrigir agora: o estado de falha dos interruptores no site (1); a regra do leitor diante de uma versão mais nova, na emenda da F99 (2); o texto sobre onde mora o valor anterior (4).
2. Vigiar, na emenda da F99: a ordem de publicação de um documento novo (3); a conta da cota (5).

## Higiene da decisão
- AD-12 Nada aplicado antes do aceite: tudo está em produção com a ADR em `Proposed`; ele aceitou em conversa (log, 2026-11-23 00:32) e o carimbo é dele — quem age: o MJRP.
- AD-06 Premissas verdadeiras: «o teste das regras de hoje lê o arquivo como texto» já não é verdade (o emulador roda); a lista do que é publicado cresceu (a caixa de álbuns, as receitas) — quem age: o redator.
- AD-13 Arquivos impactados: faltam `public/js/services/content/`, `shared/data/Published*Repository.js`, `scripts/rules-emulator.mjs`, `vitest.rules.config.js` e a área `cmsWork/` — quem age: o redator.
- A ADR é `Proposed`, então a emenda da F99 pode entrar no próprio texto antes do carimbo, em vez de um registro novo sobre um ainda não aceito — quem age: o designer e o redator.

## Decisões do humano
- Nenhuma pergunta nova. O aceite é do MJRP (quem pode mudar o que o site mostra, salvar publica sem desfazer). Se os P1 1 e 2 não forem corrigidos antes, viram compromisso que só ele aceita.
