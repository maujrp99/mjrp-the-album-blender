---
type: ux-audit
feature: F100
subject: "F100 · terceira reconferência visual (curta): o ícone da aba (UAT-337), ramo claude/f100-admin-identity-kit, c8343fe"
date: "2026-11-25 14:15"
moment: delivery
judged: "build local de c8343fe × build local de 485861a (o anterior), pt-BR, escuro, /albums, /home, /admin, /admin/tab"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 600
status: open
---

# Terceira reconferência visual · F100 · o ícone da aba

**Veredito: passa (pass), 0 P0 · 0 P1.** O conserto da UAT-337 segura nos dois navegadores e nas duas larguras.

## Como foi rodado
- Build novo (c8343fe) e o build da segunda reconferência (485861a) servidos lado a lado em 127.0.0.1, banco novo (nada enviado), mesmas regras de bloqueio da segunda reconferência (Apple, Spotify e todo esquema não http abortados, Firebase de produção respondido pelo dublê, nenhum app do Mac). Script: `reports/evidence/F100/recheck-3/run/icon3.mjs`; saída: `reports/evidence/F100/recheck-3/icon/` (`run.log`, `icon3.json`, capturas `<navegador>-<largura>-<old|new>-<tela>.png`).
- O sensor medido continua sem cenário do Painel (como na segunda passada); o julgamento é por sonda e por comparação de pixels velho × novo.

## O que foi conferido
| Conferência | Resultado |
|---|---|
| Ícone 3 s depois de abrir `/albums`, `/home`, `/admin`, `/admin/tab` (Chromium e WebKit, 1280 e 390) | em todas as 16: `/assets/favicon-DVBstM4o.png`, `200 image/png`, imagem carregada (64 px). No build antigo, as mesmas: `/favicon.png`, `200 text/html`, 0 px |
| «Ícone e aba» | as 13 imagens da tela (cartão «O ícone» e as prévias) com 64 px, nenhuma quebrada (`webkit-390-new-tab.png`) |
| O texto `/favicon.png` no build novo | nenhum arquivo do site construído o contém |
| Nada mais se moveu | pixels diferentes velho × novo: 0 em `/albums` e `/home` nas 4 condições e em `/admin` a 390; 37 e 46 em `/admin` a 1280, só o número da porta do servidor escrito na marca; `/admin/tab` difere onde o ícone quebrado virou imagem |
| Rolagem lateral e erros de página | nenhuma rolagem lateral; os únicos erros são os do dublê do Firestore, iguais nos dois builds |

## Issues
UAT-337: o conserto vale; é `prioridade: humano — ver`, só o MJRP fecha. Nenhuma issue nova.
