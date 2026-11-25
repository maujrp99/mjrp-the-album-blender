---
type: architecture-audit
subject: "ADR-0021 · Tailwind compilado junto com o site (PostCSS no Vite, versão fixada, sem script de outro host)"
feature: F59
project: MJRP_AlbumsBalancedPlaylists_v0
moment: decision
judged: "2026-11-25 10:48"
who_judged: separate-agent
verdict: can-go
p0: 0
p1: 0
p2: 3
hygiene_notes: 3
human_decisions: 0
status: closed
supersedes: "none"
---

# Architecture audit — ADR-0021 · Tailwind compilado junto com o site · 2026-11-25 10:48

> Momento: decisão (ADR em `Proposed`), com os checks de marco para a deriva, porque a decisão está em produção desde a F59
> Objeto: `docs/decisions/0021-tailwind-built-with-the-site.md` e os arquivos que ela nomeia (`tailwind.config.js`, `vite.config.js`, `public/css/tailwind.css`, `public/js/app.js`, `public/index.html`, `test/architecture/tailwindBuiltWithSite.test.js`, `package.json`) · Critérios: as regras técnicas de architecture-review (IDs com nome)
> Quem julgou: agente separado — só a skill, a ADR e o código; não escreveu a ADR
> Não conferido: a suíte e o build não foram rodados (a cópia não tem `node_modules`), então o tamanho do CSS (76,7 kB) não foi medido de novo; `info-arch.md`, `data-model.md` e `PRINCIPLES.md` não foram lidos
> Auditoria anterior: nenhuma sobre este objeto
> O sensor `adr_header_check.py` passou.

## Veredito
**Pode ir ao aceite (nenhum P0, nenhum P1).** A decisão está certa e o código a cumpre: versão fixada, um só build dos estilos, nenhum script de outro host, e um teste que segura a regra. Sobram três acabamentos (P2), nenhum segura o aceite. A linha de aceite da ADR diz MJRP, e é dele: a constituição só aceitava Tailwind «se pedido», e este registro é o pedido por escrito.

## Vetos
| Veto | Resposta | Evidência (uma linha) |
|---|---|---|
| VT-01 banco compartilhado | não se aplica | a decisão não toca dado |
| VT-02 cadeia síncrona sem timeout | não se aplica | a decisão tira do caminho de abrir a página o único host de fora que fazia os estilos |
| VT-03 mensageria sem DLQ | não se aplica | não há fila |
| VT-04 sem traces | não se aplica | é um passo do build |
| VT-05 mutação destrutiva de schema | não se aplica | nenhum schema muda |
| VT-06 SDK de terceiro no domínio | não se aplica | Tailwind é dependência de desenvolvimento, fora das regras do produto |

## Achados
| # | Regra | Sev | O achado, em uma linha | Dono |
|---|---|---|---|---|
| 1 | GV-03 Guias são caros, sensores são baratos | P2 | A ADR e o cabeçalho do `tailwind.config.js` mandam escrever a classe montada em tempo de execução numa `safelist` que o arquivo não tem | mjrp-auditing-docs · corrigir agora |
| 2 | MA-03 Evolução e reversibilidade | P2 | O Tailwind 4 ficou «para outra decisão», sem o gatilho que diz quando decidir | mjrp-designing-architecture · vigiar |
| 3 | IV-07 Sem janela quebrada | P2 | `'unsafe-inline'` fica na política da página como «outro trabalho», sem dono nem custo | mjrp-designing-architecture · adiar |

### 1 · GV-03 Guias são caros, sensores são baratos · P2
- **Âncora:** ADR § Decision («written in full in the `safelist` there») · `tailwind.config.js` linhas 11-13 (comentário) e 23-50 (a configuração).
- **Evidência:** a configuração exportada não tem a chave `safelist`; o comentário do topo e a ADR dizem que tem. A lista das classes montadas em tempo de execução mora no teste (`tailwindBuiltWithSite.test.js`, linhas 44-56, «This list can only shrink»).
- **Custo se ficar:** quem montar uma classe nova segue a instrução, procura a `safelist` e não acha; o teste acusa, mas a correção ensinada é a errada.
- **Check de aceite:** O lugar onde se escreve uma classe montada em tempo de execução é o mesmo na ADR, no cabeçalho da configuração e no teste? S/N
- **Dono · recomendação:** `mjrp-auditing-docs` · corrigir agora (o texto; a regra e o sensor estão certos).

### 2 · MA-03 Evolução e reversibilidade · P2
- **Âncora:** ADR § Options, «Build with the site, Tailwind 4».
- **Evidência:** «Not chosen now; it is a separate decision», sem sinal que a reabra (fim da manutenção da linha 3, uma falha de segurança sem correção na 3.x, uma função que só a 4 tem).
- **Custo se ficar:** a versão fica fixada até alguém lembrar; a troca tardia pede a conferência visual de todas as telas de uma vez.
- **Check de aceite:** A ADR diz qual sinal reabre a escolha da linha 3? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · vigiar.

### 3 · IV-07 Sem janela quebrada · P2
- **Âncora:** ADR § Consequences («Removing it is other work») · `public/index.html` linha 18 (`script-src 'self' 'unsafe-inline'`, `style-src 'self' 'unsafe-inline'`).
- **Evidência:** a sobra está nomeada, sem dono, sem custo e sem item no board citado. As telas hoje são React (ADR-0023), o que muda quanto do `'unsafe-inline'` ainda é preciso; a ADR não foi relida depois disso.
- **Custo se ficar:** a política da página segue deixando rodar script escrito na própria página, que é o que ela existe para barrar.
- **Check de aceite:** A sobra tem um item no board com dono, ou a ADR diz por que fica? S/N
- **Dono · recomendação:** `mjrp-designing-architecture` · adiar (é fora desta decisão; pede só o registro).

Não se aplica: MA-04 FinOps; DD-01…03; CM-01…03; RS-01…03; AD-03 SPOFs mapeados; AD-04 Ciclo de vida do dado (a decisão não grava dado).

## O que está bom, manter
- A versão fixada (`tailwindcss` 3.4.19 no `package.json` e no lock) e um só build, igual no servidor de desenvolvimento e na publicação (`vite.config.js`, linhas 47-48).
- O sensor: `tailwindBuiltWithSite.test.js` prova que nenhuma página nomeia o host, que toda classe achada está no CSS e, desde a F83, que uma classe escrita só num `.tsx` chega ao CSS.
- O limite do sensor está dito e custado na própria ADR («it reads shapes, not meaning»): é um compromisso nomeado, não um achado.
- As quatro opções são reais, cada uma com o seu contra.
- O host saiu da política da página: `cdn.tailwindcss.com` não aparece em nenhum `.html` de `public/`.

## Análise estrutural
| Componente | Camada (medida) | Observação / achado |
|---|---|---|
| `tailwind.config.js`, `vite.config.js` | Frameworks & Drivers (build) | detalhe; trocar custa reescrever as classes das telas |
| `public/css/tailwind.css` | Frameworks & Drivers | entrada única, importada depois do `index.css` |
| o teste de arquitetura | sensor | segura a regra (1 é só o texto) |

Direção das dependências: nada aponta para fora; as regras do produto não conhecem o Tailwind.

| Tecnologia | Detalhe ou núcleo? | Custo de trocar | Vazou? (achado) |
|---|---|---|---|
| Tailwind 3.4 | detalhe das telas | alto nas telas (classes em 118 `.tsx`), zero nas regras | não |

## Recomendações
1. Corrigir agora: o texto da `safelist` (1).
2. Vigiar: o gatilho do Tailwind 4 (2).
3. Adiar: o registro do `'unsafe-inline'` (3).

## Higiene da decisão
- AD-06 Premissas verdadeiras: três fatos do texto envelheceram — o `content` hoje lê `.js`, `.ts` e `.tsx` (a ADR diz só `.js`); as quatro páginas fora do site que «ainda carregam o script» não existem mais; «758 classes» é a contagem de novembro, antes do React — quem age: o redator, antes do carimbo.
- AD-12 Nada aplicado antes do aceite: a decisão está em produção e a constituição já a cita (artigo II, «ADR-0021 (Proposed)») — quem age: o MJRP, no aceite.
- AD-06 Premissas verdadeiras: a versão que o host servia «não foi confirmada», e a ADR diz isso; fica como está.

## Decisões do humano
- Nenhuma pergunta nova. O aceite é do MJRP, pela linha da própria ADR.
