# Paridade visual — Album Blender · Home (F79) e página de entrada (F80) × produto (2026-11-24)

Gerado por `mjrp-scripts/visual_parity/run.mjs`. Linhas: (cenário, checagem) que divergem; "projetos" são as condições (navegador-viewport-paleta) onde diverge. Dado diferente não conta.

**Totais (linhas):** P0 29 · P1 16 · P2 50

## Por checagem

| Sev | Checagem | Cenários | Condições |
|---|---|---|---|
| P0 | shell-order | 20 | 4 |
| P0 | capture | 7 | 4 |
| P0 | font: cardTitle | 2 | 2 |
| P1 | font-size: h1 | 4 | 2 |
| P1 | card-padding | 2 | 4 |
| P1 | cards-count | 2 | 4 |
| P1 | font-size: cardTitle | 2 | 4 |
| P1 | font-weight: cardTitle | 2 | 2 |
| P1 | horizontal-scroll | 2 | 1 |
| P1 | text-overflow | 2 | 4 |
| P2 | header-height | 20 | 4 |
| P2 | token-names | 20 | 4 |
| P2 | text-case-spacing: h1 | 4 | 2 |
| P2 | card-border | 2 | 2 |
| P2 | card-gap | 2 | 4 |
| P2 | text-case-spacing: cardTitle | 2 | 4 |

## Por cenário

| Sev | Checagem | Cenário | Condições | Protótipo | Produto |
|---|---|---|---|---|---|
| P0 | capture | f79-removed | chromium-w393-dark, webkit-w393-dark | ok | Error: page.evaluate: TypeError: Cannot read properties of null (reading 'click')     at eval (eval at <anonymous> (eval at evaluate (:311:30)), <anonymous>:1:219)     at async <anonymous>:337:30 |
| P0 | capture | f79-reorder | chromium-w393-dark, webkit-w393-dark | ok | Error: page.evaluate: TypeError: Cannot read properties of null (reading 'click')     at eval (eval at <anonymous> (eval at evaluate (:311:30)), <anonymous>:1:219)     at async <anonymous>:337:30 |
| P0 | capture | f80-a2 | todas (4) | ok | Error: page.evaluate: TypeError: Cannot read properties of null (reading 'scrollIntoView')     at eval (eval at <anonymous> (eval at evaluate (:311:30)), <anonymous>:1:30)     at eval (<anonymous>)     at eval (eval at e |
| P0 | capture | f80-a3 | todas (4) | ok | Error: page.evaluate: TypeError: Cannot read properties of null (reading 'scrollIntoView')     at eval (eval at <anonymous> (eval at evaluate (:311:30)), <anonymous>:1:30)     at eval (<anonymous>)     at eval (eval at e |
| P0 | capture | f80-a5 | todas (4) | ok | Error: page.evaluate: TypeError: Cannot read properties of null (reading 'scrollIntoView')     at eval (eval at <anonymous> (eval at evaluate (:311:30)), <anonymous>:1:30)     at eval (<anonymous>)     at eval (eval at e |
| P0 | capture | f80-b1 | todas (4) | ok | Error: page.evaluate: TypeError: Cannot read properties of null (reading 'scrollIntoView')     at eval (eval at <anonymous> (eval at evaluate (:311:30)), <anonymous>:1:30)     at eval (<anonymous>)     at eval (eval at e |
| P0 | capture | f80-b2 | todas (4) | ok | Error: page.evaluate: TypeError: Cannot read properties of null (reading 'scrollIntoView')     at eval (eval at <anonymous> (eval at evaluate (:311:30)), <anonymous>:1:30)     at eval (<anonymous>)     at eval (eval at e |
| P0 | font: cardTitle | f80-flip | chromium-w1280-dark, webkit-w1280-dark | Syne (Syne, sans-serif) | -apple-system (-apple-system, "system-ui", "Segoe UI", Inter, system-ui, sans-serif) |
| P0 | font: cardTitle | f80-hero | chromium-w1280-dark, webkit-w1280-dark | Syne (Syne, sans-serif) | -apple-system (-apple-system, "system-ui", "Segoe UI", Inter, system-ui, sans-serif) |
| P0 | shell-order | f79-chosen | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-chosen1 | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-created | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-createfail | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-creating | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-empty | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-error | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-guest | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-many | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-noname | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-notfound | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-paste | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-pastereport | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-removed | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-reorder | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-results | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-scanning | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f79-typing | chromium-w1280-dark, webkit-w1280-dark | header › main | main › footer |
| P0 | shell-order | f80-flip | chromium-w393-dark, webkit-w393-dark | main |  |
| P0 | shell-order | f80-hero | chromium-w393-dark, webkit-w393-dark | main |  |
| P1 | card-padding | f80-flip | todas (4) | 56px 0px 56px 0px | 0px 16px 0px 16px |
| P1 | card-padding | f80-hero | todas (4) | 56px 0px 56px 0px | 0px 16px 0px 16px |
| P1 | cards-count | f80-flip | todas (4) | 7: Gather the albums that belong together. · Rank every track, not just the singles. · Blend the series into one playlist. · Keep count of the records you own. · Flip the record. · Side B · 1 — Why whole albums · Drop th | 3: Como funciona · ⟲ Vire o lado · Coloque sua primeira série para tocar. |
| P1 | cards-count | f80-hero | todas (4) | 7: Gather the albums that belong together. · Rank every track, not just the singles. · Blend the series into one playlist. · Keep count of the records you own. · Flip the record. · Side B · 1 — Why whole albums · Drop th | 3: Como funciona · ⟲ Vire o lado · Coloque sua primeira série para tocar. |
| P1 | font-size: cardTitle | f80-flip | todas (4) | 42.24px | 25.5px |
| P1 | font-size: cardTitle | f80-hero | todas (4) | 42.24px | 25.5px |
| P1 | font-size: h1 | f79-empty | chromium-w393-dark, webkit-w393-dark | 30px | 26px |
| P1 | font-size: h1 | f79-guest | chromium-w393-dark, webkit-w393-dark | 30px | 26px |
| P1 | font-size: h1 | f79-notfound | chromium-w393-dark, webkit-w393-dark | 30px | 26px |
| P1 | font-size: h1 | f79-typing | chromium-w393-dark, webkit-w393-dark | 30px | 26px |
| P1 | font-weight: cardTitle | f80-flip | chromium-w1280-dark, webkit-w1280-dark | 800 | 700 |
| P1 | font-weight: cardTitle | f80-hero | chromium-w1280-dark, webkit-w1280-dark | 800 | 700 |
| P1 | horizontal-scroll | f80-flip | webkit-w1280-dark | não | sim |
| P1 | horizontal-scroll | f80-hero | webkit-w1280-dark | não | sim |
| P1 | text-overflow | f80-flip | todas (4) | sem transbordo no componente | 2: [Como funciona] "Como funciona" +179px ‖ [Como funciona] "Pink Floyd" +77px |
| P1 | text-overflow | f80-hero | todas (4) | sem transbordo no componente | 2: [Como funciona] "Como funciona" +179px ‖ [Como funciona] "Pink Floyd" +77px |
| P2 | card-border | f80-flip | chromium-w393-dark, webkit-w393-dark | 1px solid rgba(255, 255, 255, 0.12) | 0px none rgb(255, 255, 255) |
| P2 | card-border | f80-hero | chromium-w393-dark, webkit-w393-dark | 1px solid rgba(255, 255, 255, 0.12) | 0px none rgb(255, 255, 255) |
| P2 | card-gap | f80-flip | todas (4) | 0px | -1931px |
| P2 | card-gap | f80-hero | todas (4) | 0px | -1931px |
| P2 | header-height | f79-chosen | chromium-w1280-dark, webkit-w1280-dark | 100px | 72px |
| P2 | header-height | f79-chosen1 | chromium-w1280-dark, webkit-w1280-dark | 100px | 72px |
| P2 | header-height | f79-created | chromium-w1280-dark, webkit-w1280-dark | 44px | 72px |
| P2 | header-height | f79-createfail | chromium-w1280-dark, webkit-w1280-dark | 100px | 72px |
| P2 | header-height | f79-creating | chromium-w1280-dark, webkit-w1280-dark | 100px | 72px |
| P2 | header-height | f79-empty | todas (4) | 611px | 72px |
| P2 | header-height | f79-error | todas (4) | 611px | 72px |
| P2 | header-height | f79-guest | todas (4) | 611px | 72px |
| P2 | header-height | f79-many | todas (4) | 100px | 72px |
| P2 | header-height | f79-noname | chromium-w1280-dark, webkit-w1280-dark | 100px | 72px |
| P2 | header-height | f79-notfound | todas (4) | 611px | 72px |
| P2 | header-height | f79-paste | todas (4) | 611px | 72px |
| P2 | header-height | f79-pastereport | todas (4) | 611px | 72px |
| P2 | header-height | f79-removed | chromium-w1280-dark, webkit-w1280-dark | 100px | 72px |
| P2 | header-height | f79-reorder | chromium-w1280-dark, webkit-w1280-dark | 100px | 72px |
| P2 | header-height | f79-results | chromium-w1280-dark, webkit-w1280-dark | 100px | 72px |
| P2 | header-height | f79-scanning | todas (4) | 611px | 72px |
| P2 | header-height | f79-typing | todas (4) | 611px | 72px |
| P2 | header-height | f80-flip | chromium-w1280-dark, webkit-w1280-dark | 64px | 72px |
| P2 | header-height | f80-hero | chromium-w1280-dark, webkit-w1280-dark | 64px | 72px |
| P2 | text-case-spacing: cardTitle | f80-flip | todas (4) | none -0.6336px | none normal |
| P2 | text-case-spacing: cardTitle | f80-hero | todas (4) | none -0.6336px | none normal |
| P2 | text-case-spacing: h1 | f79-empty | chromium-w393-dark, webkit-w393-dark | none -0.3px | none -0.26px |
| P2 | text-case-spacing: h1 | f79-guest | chromium-w393-dark, webkit-w393-dark | none -0.3px | none -0.26px |
| P2 | text-case-spacing: h1 | f79-notfound | chromium-w393-dark, webkit-w393-dark | none -0.3px | none -0.26px |
| P2 | text-case-spacing: h1 | f79-typing | chromium-w393-dark, webkit-w393-dark | none -0.3px | none -0.26px |
| P2 | token-names | f79-chosen | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-chosen1 | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-created | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-createfail | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-creating | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-empty | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-error | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-guest | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-many | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-noname | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-notfound | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-paste | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-pastereport | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-removed | chromium-w1280-dark, webkit-w1280-dark | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-reorder | chromium-w1280-dark, webkit-w1280-dark | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-results | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-scanning | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f79-typing | todas (4) | só no protótipo: --eq-grad --flame --flame-a --flame-b --flame-text --t-dock-h --t-line --t-muted --t-panel --t-soft | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --pbar-h --phone-cover-columns --phone-c |
| P2 | token-names | f80-flip | todas (4) | só no protótipo: — | só no produto: --bar-w --pbar-h |
| P2 | token-names | f80-hero | todas (4) | só no protótipo: — | só no produto: --bar-w --pbar-h |
