/**
 * F100 (UAT-335; IDN-03): the bars of the app draw the mark the owner sent from the Painel (the published identity), and the
 * site's own file while there is none.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { publishedIdentity } from '../../public/js/services/content/publishedIdentity.js'
import { WORDMARK_URL, useWordmark } from '../../public/js/shell/wordmark'
import { codeIdentity } from '../../shared/content/identity.js'

const PNG = 'data:image/png;base64,iVBORw=='
function Mark() { return <img data-mark="" src={useWordmark()} alt="" /> }

let root: Root | null = null
afterEach(async () => { await act(async () => { root?.unmount() }); root = null; publishedIdentity.set(codeIdentity()); document.body.innerHTML = '' })

describe('the mark on the bars of the app', () => {
    it('is the site\'s file, becomes the one the owner sent when the identity says so, and goes back when he takes it away', async () => {
        const host = document.body.appendChild(document.createElement('div'))
        root = createRoot(host)
        await act(async () => { root!.render(<Mark />) })
        const src = () => host.querySelector('[data-mark]')?.getAttribute('src')
        expect(src()).toBe(WORDMARK_URL)
        await act(async () => { publishedIdentity.set({ ...codeIdentity(), mark: PNG }) })
        expect(src()).toBe(PNG)
        await act(async () => { publishedIdentity.set(codeIdentity()) })
        expect(src()).toBe(WORDMARK_URL)
    })
})
