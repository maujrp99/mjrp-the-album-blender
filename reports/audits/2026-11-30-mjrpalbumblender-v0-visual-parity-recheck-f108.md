---
type: visual-parity-recheck
feature: F108
subject: "Reconferência visual da F108 (o Spotify acha Black Rose do Thin Lizzy): nenhuma tela mudou, ramo contra a main"
project: mjrpalbumblender-v0
date: 2026-11-30
judged: true
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 1
status: closed
---

# Reconferência visual da F108

**Veredito: passa.** Nenhuma tela mudou: sem P0, sem P1, 1 P2 (limite da prova).

## Como foi feito
- **Quem julgou:** agente que não implementou a F108.
- **O objeto:** o ramo `claude/f108-spotify-black-rose` (b056cfd) contra a `main` (10d0f03), cada um servido pelo Vite local em 127.0.0.1, um servidor por vez, Chromium do Playwright, 1280 e 390 de largura.
- **Conferência de escopo:** o diff do ramo toca `SpotifyService.js`, `askedAlbum.js`, `shared/albumIdentity.js` e testes; nenhum componente, CSS ou texto de tela.
- **Isolamento:** o Playwright aborta toda requisição fora de 127.0.0.1 (Apple, Spotify, Firebase de produção, fontes); nenhum aplicativo foi aberto; sem conta entrada, sem dado real.
- **O kit** (`mjrp-scripts/visual_parity/`) não foi usado: a referência aprovada é um protótipo, e aqui o que se pede é ramo contra main, na mesma tela; capturei os dois lados e comparei os pixels.

## Resultado
| Tela | Largura | Pixels que diferem (ramo × main) | Onde |
|---|---|---|---|
| Álbuns (`/albums`) | 1280 | 121 de 1.152.000 | caixa 553,43 a 576,56: as barras animadas do equalizador do menu |
| Álbuns (`/albums`) | 390 | 148 de 351.000 | caixa 132,835 a 155,848: elemento animado do rodapé da tela |

As diferenças são só animação (quadro diferente no instante da captura); estrutura, texto, cor e espaçamento são idênticos. Evidência: `reports/evidence/F108/recheck/{main,branch}-{1280,390}-albums.png`.

## P2
- **P2-1 (limite da prova):** sem conta entrada e sem o Firebase (abortado), a biblioteca está vazia, então o cartão de álbum não aparece e não foi capturado. O cartão não é tocado pelo ramo (nenhum componente mudou); o risco é nulo, mas o cartão não foi visto. Quem aprova a F108 vê o cartão na tela real, que é onde o conserto aparece (o selo do Spotify).

## Nota de processo
O primeiro lote de capturas saiu em branco nos dois lados quando os dois servidores subiram juntos (disputa do cache do Vite, que usa o mesmo `node_modules`); repetido um servidor por vez, ramo e main renderizam. Passou do teto de 5 minutos por causa da fila da máquina (esperou outros trabalhos), não por trabalho.
