import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// UAT-231: on the phone, with the real covers, an album's name must wrap inside its column; a line that cannot wrap made the page wider
// than the screen. Since F96 the albums are no longer under a record in each story: they are the cards of the row «Na caixa do The Album
// Blender». The same guard, on the card: the name wraps, the card has a fixed width, and the row is the only thing that scrolls sideways.
// UAT-355: cut after two lines, the first album of the row read «The Velvet Underground &…». The name takes up to three lines (every name of
// the fixed set fits); the cards of a row are all as high as the highest, so each button goes to the foot of its card and they stay in one line.
const page = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
const rule = (selector) => (page.match(new RegExp(`\\n {2}${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{([^}]*)\\}`)) || [])[1] || ''

describe('an album\'s name on the phone (UAT-231, on the F96 row of albums)', () => {
    it('has a rule of its own', () => {
        expect(rule('.al b')).not.toBe('')
    })
    it('may wrap, and is cut after three lines instead of pushing the card wider; two lines are kept for it even when it takes one (UAT-355)', () => {
        expect(rule('.al b')).not.toMatch(/white-space:\s*nowrap/)
        expect(rule('.al b')).toMatch(/-webkit-line-clamp:3;overflow:hidden/)
        expect(rule('.al b')).toMatch(/min-height:35px/)
    })
    it('the button stays at the foot of its card, so the buttons of the row are in one line whatever the names take (UAT-355)', () => {
        expect(rule('.al')).toMatch(/display:flex;flex-direction:column/)
        expect(rule('.al .am')).toMatch(/margin-top:auto/)
    })
    it('the card has a fixed width and may shrink its content; the row scrolls inside the screen, never the page', () => {
        expect(rule('.shelf')).toMatch(/grid-auto-columns:150px/)
        expect(rule('.al')).toMatch(/min-width:0/)
        // the hidden part of the button's name is absolutely placed: the card holds it, so the row clips it (it made the page 2388 px wide)
        expect(rule('.al')).toMatch(/^position:relative/)
        expect(rule('.sw')).toMatch(/overflow-x:auto/)
    })
})
