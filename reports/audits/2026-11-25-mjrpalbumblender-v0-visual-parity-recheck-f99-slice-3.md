---
type: ux-audit
feature: F99
subject: "F99 slice 3 · reconferência visual independente: o ramo não muda nenhuma tela (claude/f99-ai-draft-route até a0484f8 × base 7e1d7b5)"
date: "2026-11-25 11:38"
moment: delivery
judged: "build local do ramo (a0484f8) × build local da base do ramo (7e1d7b5, a main de quando ele nasceu), pt-BR, Chromium, 1280 × 800 e 390 × 844, telas /start, /albums, /blend, /playlists, /inventory, mesmo mundo de álbuns; mais a leitura das chaves do site (leitor) com sucesso e com falha"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 1300
status: closed
---

# Reconferência visual independente · F99 slice 3 · nenhuma tela muda

**Veredito: passa (pass), 0 P0 · 0 P1 · 0 P2.** A rota nova é só do servidor (admin). O único arquivo do site é o leitor do conteúdo publicado, e ninguém no site lê o que ele passou a acrescentar.

## O que foi conferido
| Prova | Resultado |
|---|---|
| Telas `/start` (início), `/albums`, `/blend` (mistura), `/playlists`, `/inventory` a 1280 e 390, animações paradas | PNG idêntico em 9 de 10; `playlists-1280` difere só pelo relógio «Última atualização». O HTML das 10 é idêntico depois de tirar a hora e o sufixo de hash dos arquivos. Nenhum erro de página. `base/`, `branch/`, `shots.mjs` |
| Site construído (`vite build`) | os nomes dos arquivos mudam (o hash do leitor se espalha pelos pacotes); o conteúdo é o do leitor. `dist-diff.txt` |
| Quem usa as chaves do site: `publishedSwitches()` só é definida em `contentWiring.js` e **não é chamada por nenhuma tela** | nada pode aparecer ou sumir por causa do `reason` e do `rejected` novos |
| Leitor velho × novo, 4 respostas (publicado com chaves, não existe, leitura falha, documento torto) × com e sem cópia guardada: valores, `source`, estado dos textos e o antes-do-start | **idênticos nos 8 casos**; só o novo traz `reason` (`read`, `not_found`, `failed`, `bad_document`) e `rejected`. `reader-compare.tmp.test.js`, `reader-compare.out`. Testes do leitor: 19 verdes |
| Falha na página | Firebase abortado no Playwright = leitura que falha nos dois lados, telas idênticas |

## Limites
- Base é a 7e1d7b5, não a main de hoje (c194ce9): a main já tem outras mudanças de tela de outros ramos, que sujariam a comparação. O ramo só toca um arquivo do site, comparado contra a base.
- Sucesso de leitura com dados publicados reais não foi percorrido pela tela (Firebase fica bloqueado); foi provado no leitor, no nó. O sensor `sensors.visual` não foi rodado: as telas são idênticas.
- Bloqueios: tudo que não é http para 127.0.0.1 foi abortado; sem conta, chave ou app do Mac aberto.

## Divergências reais
Nenhuma; nada aberto em `uat.md`. Nada com o MJRP.

## Como rodar de novo
`node reports/evidence/F99/slice-3-recheck/shots.mjs <nome> <dist> <pasta>` nos dois builds; o leitor com o teste `reader-compare.tmp.test.js` (vitest, trocando `/ROOT` e colocando o leitor velho em `oldReader.tmp.js`).
