---
type: ux-audit
feature: [UAT-359]
subject: "F80/F96 · reconferência visual independente do conserto da UAT-359: no celular a caixa leve em CSS desenhada como a caixa 3D do computador, dentro da cena, longe da borda direita e da pausa; ramo claude/f80-fix-phone-crate-fits (último commit de tela: ab117c3; prévia em 69df962)"
date: "2026-12-01 09:39"
moment: delivery
judged: "a prévia staging do ramo (https://mjrp-playlist-generator--staging-2nu8kutx.web.app, 69df962, com o banco de verdade, só leitura) × produção (https://mjrp-playlist-generator.web.app, a versão antes do conserto); navegador embutido (Chromium) a 360 × 780, 393 × 852 e 1280 × 800, visitante, português; referência: o «o que deveria acontecer» da UAT-359 e reports/evidence/F80/phone-crate-fits/side-by-side.png (a caixa 3D do computador)"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 54
status: closed
---

# Reconferência visual independente · F80/F96 · a caixa do celular cabe na cena (UAT-359)

**Veredito: passa (pass), 0 P0 · 0 P1 · 0 P2.** Na prévia staging, no celular, a caixa é uma caixa aberta de madeira na diagonal (frente, duas laterais, fundo), os discos em pé no mesmo chão, sem escada, a fileira indo até o fundo — como a caixa 3D do computador em `side-by-side.png`. Toda a caixa fica dentro de `#scene`, com folga em cima e à direita, e nada encosta no botão de pausa (`#motion`). A legenda, o título e a altura da página não se mexem; o computador a 1280 × 800 é igual a produção.

**Como medi:** a página aberta do zero em cada largura (com `?v=` novo), 2,5–3 s para assentar; um roteiro lê o retângulo de cada elemento visível de `.crate-css` (28 elementos: discos e paredes) contra `#scene` e `#motion` (com 4 px de margem), e o lugar de `#who`, `#am`, `h1` e a altura do documento; depois a captura de tela, olhada.

## O celular

| Condição | Folga no topo da cena | Folga à direita | Folga à esquerda / embaixo | Elementos sobre a pausa (± 4 px) | Legenda `#who` (topo) | Altura da página |
|---|---|---|---|---|---|---|
| 360 × 780 staging | 47,5 px | 62,1 px | — | 0 | 648 px | 4922 px |
| 393 × 852 staging | 34,8 px | 68,7 px | 23,1 / 17,1 px | 0 | 648 px | 4717 px |
| 393 × 852 produção | — | — | — | — | 648 px | 4717 px |

As folgas batem com as que quem consertou mediu (47,5 e 34,8 px no topo; 62,1 e 68,7 px à direita). A 393, cena (0, 309, 393 × 330), pausa (333, 315, 44 × 44), legenda, botão do Apple Music e título no mesmo lugar e tamanho em staging e produção.

**O olho, nas capturas:** a 360 e a 393 a caixa de madeira tem frente com tábuas, laterais e fundo; o disco da frente («Surrender») é o maior só pela perspectiva e fica atrás da tábua da frente, que o corta na altura certa (a parede cobre a base do disco, como na 3D); nenhuma parede corta um disco de um jeito errado. Os discos do fundo sobem pela perspectiva, não em escada, e o mais alto termina bem abaixo do topo da cena, à esquerda da pausa. Nada cortado por linha reta em cima.

## O computador (1280 × 800)

Staging e produção: `#scene` (567, 72, 713 × 644), `#motion` (1228, 80, 44 × 44), `#who` (567, 725), `#am` (1064, 730), `h1` (16, 218, 500 × 144), o `canvas` da caixa 3D (567, 445, 713 × 270), as mesmas classes no `<html>` (`js moving v4-armed crate-ready`) e altura 4578 px nas duas. As capturas são a mesma página (a caixa 3D com «Surrender» na frente, a legenda, o botão). A comparação pixel a pixel da região da caixa não foi refeita aqui; a do consertador (idêntica, Chromium e WebKit) não é contrariada por nada do que vi.

## O que não foi conferido, e por quê

- 375 e 430 px, o conjunto fixo (só a caixa publicada de verdade, com «Surrender»), cada pose de faixa durante a animação: o teto de tempo; cobertos pelo `proof.mjs` do conserto.
- Safari/WebKit e um iPhone de verdade: o navegador embutido é Chromium; o visual no Safari está em `side-by-side.png` (Simulador do iOS) e o MJRP já viu no iPhone dele e aprovou («ok! publica»).
- Inglês, com conta, «reduzir movimento».
- Nada foi escrito: nenhuma entrada, nenhum clique além da navegação.
