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

// UAT-356: under 367 px wide (360 is a common Android width) the crate's caption cut the album's name inside a word, «The Velvet / Undergrou… /
// & Nico»: the name's column, beside the button, was narrower than the word «Underground». On the phone the column is never narrower than the
// longest word of what it says; when the word and the button do not fit side by side, the button goes to a line of its own, under the name.
// Where they fit (375, 390) nothing changes: the column still takes the room the button leaves.
describe('the album\'s name in the crate\'s caption on the phone (UAT-356)', () => {
    // the phone's block that lays the stage and the caption out (the one that lets the name wrap)
    const phone = page.slice(page.lastIndexOf('@media (max-width:899px){', page.indexOf('\n  .caption .who b{white-space:normal}')))
    const block = phone.slice(0, phone.indexOf('\n}\n'))
    const phoneRule = (selector) => (block.match(new RegExp(`\\n {2}${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{([^}]*)\\}`)) || [])[1] || ''

    it('the name still wraps between words on the phone', () => {
        expect(phoneRule('.caption .who b')).toMatch(/white-space:normal/)
        expect(phoneRule('.caption .who b')).not.toMatch(/word-break|overflow-wrap|hyphens/)
    })
    it('the name\'s column is never narrower than its longest word, and never wider than the caption', () => {
        expect(phoneRule('.caption .who')).toMatch(/min-width:min-content/)
        expect(phoneRule('.caption .who')).toMatch(/max-width:100%/)
    })
    it('the column takes the room the button leaves, as before, and the button goes under the name when the two do not fit side by side', () => {
        expect(phoneRule('.caption .who')).toMatch(/flex:1 1 0(px|%)?;/)
        expect(phoneRule('.caption')).toMatch(/flex-wrap:wrap/)
    })
    it('on the computer the caption is as it was: one line for the name, the button beside it', () => {
        expect(page).toMatch(/^\.caption\{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px;padding:8px 0 12px;border-top:1px solid var\(--line\)\}$/m)
        expect(page).toMatch(/^\.caption \.who\{min-width:0;font-size:14px;color:var\(--muted\);line-height:1\.35\}$/m)
        expect(page).toMatch(/^\.caption \.who b\{[^}]*white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}$/m)
    })
})
