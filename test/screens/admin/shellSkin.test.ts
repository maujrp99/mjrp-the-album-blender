/**
 * F100, UAT-330 and UAT-333: what the skin of the Painel says about the shell, read from the stylesheet (a page drawn by the
 * tests has no layout): the bars of the app are not drawn on the Painel, so the drawer of the phone is never under them; the
 * piece that fills a section is not one more card around the cards; the kit's own overview rows give place to the Painel's.
 */
import fs from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync('public/css/admin-skin.css', 'utf8')
const app = fs.readFileSync('public/index.html', 'utf8')
const phone = fs.readFileSync('public/js/shell/PhoneShell.tsx', 'utf8')

describe('the skin of the Painel on the shell of the kit', () => {
    it('on the Painel the bars of the app and the footer of the site are not drawn, on the computer and on the phone (UAT-330)', () => {
        const rule = css.match(/body:has\(\.cms\[data-admin-skin\]\) #header-container[^{]*\{[^}]*\}/)?.[0] ?? ''
        for (const part of ['#header-container', '#footer-container', '#phone-topbar', '#phone-tabbar']) expect(rule, part).toContain(`body:has(.cms[data-admin-skin]) ${part}`)
        expect(rule).toMatch(/display: none !important/)
        // the room the phone keeps for its two bars goes with them
        expect(css).toMatch(/body:has\(\.cms\[data-admin-skin\]\) \{ --phone-topbar-h: 0px; --phone-tabbar-h: 0px; \}/)
        // the elements the rule names are the ones the app draws
        expect(app).toContain('id="header-container"')
        expect(app).toContain('id="footer-container"')
        expect(phone).toContain('id="phone-topbar"')
        expect(phone).toContain('id="phone-tabbar"')
    })

    it('the piece that fills a section is not one more card, and a card of the Painel has padding inside (UAT-333)', () => {
        expect(css).toMatch(/\.cms \.ak-blk:not\(\.cms-card\):not\(:has\(> \.ak-blk-h\)\) \{ padding: 0; border: 0; background: none;/)
        expect(css).toMatch(/\.cms \.cms-card > \.ak-fields \{[^}]*padding: 14px 16px 16px;/)
    })

    it('the keys of the save sit in the top bar, not stuck to the content (UAT-331)', () => {
        expect(css).toMatch(/\.cms \.ak-top > \.cms-bar \{ position: static;/)
    })

    it('«on in production» is green and «off in production» grey (UAT-345); the candidates are a dashed box with a bold title (UAT-346)', () => {
        expect(css).toMatch(/\.cms-feat h3 \[data-switch-tag="on"\] \{[^}]*var\(--ak-ok-soft\)[^}]*var\(--ak-ok\)/)
        expect(css).toMatch(/\.cms-feat h3 \[data-switch-tag="off"\] \{[^}]*var\(--ak-soft\)/)
        expect(css).toMatch(/\.cms-feat-later \{[^}]*border: 1px dashed/)
        expect(css).toMatch(/\.cms-feat-later b \{/)
    })
})

describe('the small differences of form of the new screens (UAT-338)', () => {
    it('«Abrir →» is orange without underline, «Última publicação» is a card, the badges of a place keep the size of their text on the phone, the bar sample is a bar', () => {
        expect(css).toMatch(/\.cms-area \.cms-lnk \{[^}]*color: var\(--ak-accent\); text-decoration: none/)
        expect(css).toMatch(/\.cms-last \{[^}]*border: 1px solid var\(--ak-line\)/)
        expect(css).toMatch(/\.cms-places li > \.ak-badge[^{]*\{ justify-self: start; \}/)
        expect(css).not.toMatch(/\.cms-barsample li \{[^}]*border-radius: 999px/)
        expect(css).toMatch(/\.cms-review \{/)
    })
})
