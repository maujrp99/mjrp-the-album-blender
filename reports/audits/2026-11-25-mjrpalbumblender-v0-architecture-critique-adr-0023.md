---
type: architecture-audit
subject: "ADR-0023 · as telas do site em React e TypeScript, tela a tela, com os textos num dicionário por idioma"
feature: F83
project: MJRP_AlbumsBalancedPlaylists_v0
moment: decision
judged: "2026-11-25 10:48"
who_judged: separate-agent
verdict: can-go
p0: 0
p1: 1
p2: 2
hygiene_notes: 4
human_decisions: 1
status: closed
supersedes: "none"
closed_by: "ADR-0023 aceita pelo MJRP, 2026-11-30 19:43"
---

# Architecture audit — ADR-0023 · as telas do site em React e TypeScript · 2026-11-25 10:48

> Momento: decisão (ADR em `Proposed`), com os checks de marco para a deriva: a migração inteira está em produção desde 2026-11-23
> Objeto: `docs/decisions/0023-site-screens-in-react-screen-by-screen.md`, `public/js/screens`, `ui`, `shell`, `react-bridge`, `i18n`, `public/js/router.js`, `package.json`, `test/architecture/` (os sensores do React), `docs/specs/constitution.md` · Critérios: as regras técnicas de architecture-review (IDs com nome)
> Quem julgou: agente separado — só a skill, a ADR e o código; não escreveu a ADR nem a proposta
> Não conferido: a proposta (`design/proposals/f83-react-screens/`) não foi relida; a suíte e o orçamento de download não rodaram (sem `node_modules`); a ponte das stores e o arrastar não foram lidos no código; `info-arch.md`, `data-model.md`, `PRINCIPLES.md` não foram lidos
> Auditoria anterior: `reports/audits/2026-11-21-mjrpalbumblender-v0-f83-architecture-critique.md` (sobre a proposta, 0 P0, 10 P1), lida como contexto
> O sensor `adr_header_check.py` passou.

## Veredito
**Pode ir ao aceite (nenhum P0, um P1, que é do próprio MJRP).** A fronteira que a ADR desenhou existe e tem sensor: o React não desce abaixo da tela, há um React só para o site e o app, os dois dicionários concordam, nenhuma tela feita à mão volta. O que falha é a ordem: a constituição em vigor ainda proíbe o que está em produção (210 arquivos `.ts` e `.tsx` no site), porque a emenda e o aceite esperam o carimbo dele. O aceite é do MJRP.

## Vetos
| Veto | Resposta | Evidência (uma linha) |
|---|---|---|
| VT-01 banco compartilhado | não se aplica | a decisão não cria armazenamento |
| VT-02 cadeia síncrona sem timeout | passa | o arquivo de uma tela tem prazo e estado próprio de «sem rede» (`utils/staleBuild.js`, `ScreenOffline`; `router.js` linhas 307-314) |
| VT-03 mensageria sem DLQ | não se aplica | não há fila |
| VT-04 sem traces | não se aplica | um processo (o navegador) |
| VT-05 mutação destrutiva de schema | não se aplica | nenhum schema muda; a preferência de idioma só acrescenta |
| VT-06 SDK de terceiro no domínio | passa | `reactStaysAtTheEdge.test.js`: um arquivo de `services/` que importa React é acusado; `dictionariesAgree.test.js`: as regras não importam o dicionário |

## Achados
| # | Regra | Sev | O achado, em uma linha | Dono |
|---|---|---|---|---|
| 1 | AD-14 Restrições respeitadas (deriva) | P1 | A constituição em vigor diz que o site é JavaScript e que nenhum `.ts` entra em `public/` sem ADR que o permita; há 210 em produção e a ADR segue `Proposed` | MJRP · decisão do humano |
| 2 | MA-03 Evolução e reversibilidade | P2 | O gatilho «o roteador é revisto quando a última tela feita à mão sair» disparou e não há registro da revisão | mjrp-designing-architecture · corrigir agora |
| 3 | MA-02 Acoplamento e autonomia de deploy | P2 | Um React só para o site e o app: a ADR nomeia que «uma atualização move os dois», sem dizer o que acontece quando o app publicado não puder subir | mjrp-designing-architecture · vigiar |

### 1 · AD-14 Restrições respeitadas (deriva) · P1
- **Âncora:** `docs/specs/constitution.md` linha 11 (*Tipagem*: «o site (`public/`)… JavaScript em ES Modules com JSDoc hoje»; «nenhum `.ts` em `shared/`, `public/` ou `server/` sem o ADR que o permite») e linha 16 (*Proibições*: «framework de interface no site sem ADR») · ADR § Files («nothing is created before acceptance», «updated after acceptance») · `public/js/` (118 `.tsx`, 92 `.ts`; `views/` e `components/` não existem mais).
- **Evidência:** o MJRP escolheu React em conversa e mandou publicar («1.publica», 2026-11-23); o registro e a emenda não acompanharam. A regra escrita e o código se contradizem, e a ADR ainda descreve como futuro o que já aconteceu.
- **Custo se ficar:** a opção «não» deixou de existir sem que o registro diga isso (voltar é o Rollback do Hosting para uma versão de 2026-11-22, cada dia mais distante); um agente que leia a constituição conclui que o site está fora da regra; a linha «Confere» da constituição acusa o site inteiro.
- **Check de aceite:** A constituição e a ADR dizem a mesma coisa que o código em produção (React e TypeScript nas pastas das telas)? S/N
- **Dono · recomendação:** MJRP · decisão do humano: é a emenda e o carimbo dele. Antes do carimbo, o redator atualiza o texto da ADR para o que é verdade hoje (ver higiene).

### 2 · MA-03 Evolução e reversibilidade · P2
- **Âncora:** ADR § Options, último item («the router is reviewed when the last hand-made screen leaves») · `test/architecture/noHandMadeScreens.test.js` («`views/`, `components/`… do not exist») · `public/js/router.js` linhas 307-314.
- **Evidência:** a última tela feita à mão saiu; não achei tarefa nem registro da revisão do roteador em `tasks.md` da F83. O roteador da casa segue desenhando os próprios painéis com texto HTML, numa lista de exceções.
- **Custo se ficar:** a decisão adiada fica adiada para sempre; o roteador vira o último pedaço feito à mão, sem dono.
- **Check de aceite:** Existe o registro da revisão do roteador (fica como está, ou troca), com o motivo? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · corrigir agora (é uma nota curta, não uma troca).

### 3 · MA-02 Acoplamento e autonomia de deploy · P2
- **Âncora:** ADR § Consequences («One React for the site and the app (the root `overrides`, 19.3.0): an update moves both») · `package.json` linhas 64-66, `app/package.json` linha 31 · `test/architecture/oneReact.test.js`.
- **Evidência:** o compromisso está nomeado e tem sensor; o custo está pela metade: o React Native aceita só a versão de React que ele fixa, então uma correção de segurança do React no site espera o app, e o app publicado na loja não sobe na hora.
- **Custo se ficar:** no dia de uma correção urgente do React, o site espera o React Native ou o sensor é desligado às pressas.
- **Check de aceite:** A ADR diz o que se faz quando o site precisa de um React que o app ainda não aceita? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · vigiar.

Não se aplica: MA-04 FinOps; DD-01…03; CM-01…02; RS-01…02; AD-03 SPOFs mapeados; AD-04 Ciclo de vida do dado (a preferência de idioma é da F81, julgada lá).

## O que está bom, manter
- A borda com sensor: `reactStaysAtTheEdge.test.js` (React não entra em `services/`; uma peça de `ui/` não importa store, serviço nem controlador; só `app.js` importa telas).
- A regra final com sensor: `noHandMadeScreens.test.js`, com exceções que só encolhem e pedem motivo.
- Os dicionários: `dictionariesAgree.test.js` (mesmas chaves e marcadores nos dois idiomas, nenhum HTML) e as regras que «não falam».
- O peso do download tem teto e trava de publicação (`scripts/bundle-budget.mjs`, usado por `scripts/deploy-site.sh`); o número real (68.922 B) está dito ao lado da estimativa errada (45 KB).
- «Sem rede» é um estado separado de «versão nova», como a ADR prometeu.
- O roteador e as stores da casa ficaram: nenhuma biblioteca de rota ou de estado entrou.

## Análise estrutural
| Componente | Camada (medida) | Observação / achado |
|---|---|---|
| `screens/`, `ui/`, `shell/` | Frameworks & Drivers (telas) | React e TypeScript; a constituição ainda não permite (1) |
| `react-bridge/` | Adaptador | o único lugar das conversões de tipo forçadas, em lista que só encolhe |
| `i18n/` | Adaptador de texto | JavaScript puro, chamado pelas telas |
| `router.js` | Adaptador | revisão prometida, sem registro (2) |
| controladores, stores, serviços, `shared/` | Casos de uso e entidades | intocados pela decisão |

Direção das dependências: nada aponta para fora; as telas dependem do que está abaixo, nunca o contrário.

| Tecnologia | Detalhe ou núcleo? | Custo de trocar | Vazou? (achado) |
|---|---|---|---|
| React 19 | detalhe das telas | reescrever as telas; nada abaixo delas | não |
| TypeScript | detalhe das telas e da ponte | baixo | não |

## Recomendações
1. Corrigir agora: o registro da revisão do roteador (2).
2. Vigiar: o que fazer quando site e app pedirem versões diferentes do React (3).

## Higiene da decisão
- AD-12 Nada aplicado antes do aceite: tudo foi aplicado e publicado com a ADR em `Proposed`, por ordem dele em conversa — quem age: o MJRP, no carimbo (achado 1).
- AD-06 Premissas verdadeiras: o texto descreve o antes — «duas maneiras de fazer tela convivem», «nada é criado antes do aceite», «o spike de medição ainda não foi entregue», os itens «abertos» (arrastar sob React, a ponte das stores, quando o português abre: `OPEN_LOCALES` já tem `pt`) — quem age: o redator, antes do carimbo.
- AD-13 Arquivos impactados: a lista não tem `scripts/bundle-budget.mjs` nem `public/js/utils/prefetchScreens.js` — quem age: o redator.
- A linha `Critique` da ADR aponta a crítica da proposta (2026-11-21); esta é a primeira passada sobre a ADR — quem age: o redator, ao atualizar a linha.

## Decisões do humano
- A emenda da constituição (TypeScript e React nas pastas das telas; «o código fala inglês, todo texto visível vem do dicionário») e o aceite da ADR-0023: a regra escrita só volta a bater com o site em produção quando ele carimbar. Opções: (a) carimbar os dois juntos, depois de o redator atualizar o texto; (b) recusar, e então o site em produção fica fora da regra até outra decisão.
