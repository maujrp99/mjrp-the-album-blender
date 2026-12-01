/**
 * F101, UAT-347 and UAT-348: what the skin of the Painel says about «Texts», read from the stylesheet (a page drawn by the
 * tests has no layout), against the approved prototype A2 (design/proposals/f101-texts/option-a2-side-list-b-index.html):
 * the boxes to tick are the Painel's (18 px, the orange of the Painel), not the browser's; in the sheet of the phone the list
 * keeps its 10 px of room on each side.
 */
import fs from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync('public/css/admin-skin.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** The declarations of every rule whose selector list holds exactly `selector`, in the order of the sheet. */
function rulesFor(selector: string): string[] {
    const out: string[] = []
    for (const match of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
        const selectors = match[1].split(',').map((part) => part.trim())
        if (selectors.includes(selector)) out.push(match[2])
    }
    return out
}

describe('the skin of «Texts» on the Painel (F101)', () => {
    it('the box of «Only the ones waiting for you» and the box of each waiting text are 18 px and orange when ticked (UAT-347)', () => {
        for (const selector of ['.cms-only input', '.cms-chk input']) {
            const body = rulesFor(selector).join(';')
            expect(body, selector).toMatch(/width: 18px/)
            expect(body, selector).toMatch(/height: 18px/)
            expect(body, selector).toMatch(/accent-color: var\(--ak-accent\)/)
        }
        // the accent of the Painel is the orange of the prototype
        expect(css).toMatch(/--ak-accent: #f97316;/)
    })

    it('in the sheet «Choose the screen» the list keeps the 10 px on each side of the list beside the texts (UAT-348)', () => {
        expect(rulesFor('.tx-list').join(';')).toMatch(/padding: 10px 10px 12px/)
        // the sheet takes off the frame and the stickiness of the list, never its room inside
        const sheet = rulesFor('.tx-sheet .tx-list')
        expect(sheet.length).toBeGreaterThan(0)
        for (const body of sheet) expect(body).not.toMatch(/(^|;)\s*padding(-left|-right)?\s*:/)
    })
})
