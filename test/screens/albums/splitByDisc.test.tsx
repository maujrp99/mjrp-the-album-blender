/**
 * F122 - «Split by disc» on the albums screen: the cards of the computer show the scissors only for the whole album of two or more
 * discs, with how many discs it has, and pressing it asks the screen for 'split-by-disc'. An album of one disc, and the album of
 * one disc of a split album, show nothing new.
 */
import { describe, it, expect, vi } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { CompactCard, ExpandedCard } from '../../../public/js/screens/albums/AlbumCard'
import { Album } from '../../../public/js/models/Album.js'
import { albums as en } from '../../../public/js/i18n/en/albums.js'
import { albums as pt } from '../../../public/js/i18n/pt/albums.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const album = (metadata: Record<string, unknown>) => new Album({
    id: 'a1', title: 'The Misfits', artist: 'Misfits', year: 1996, coverUrl: 'https://cover/600',
    tracks: [{ id: 't1', title: 'She', discNumber: 1, position: 1, duration: 100 }],
    metadata: { source: 'Apple Music', sourceId: '123', ...metadata }
} as never)

async function drawn(element: React.ReactElement): Promise<HTMLElement> {
    const host = document.body.appendChild(document.createElement('div'))
    await act(async () => { createRoot(host).render(element) })
    return host
}

describe('the scissors of «Split by disc»', () => {
    it('are on the grid and the list card of an album of two or more discs, with how many discs, and ask for the split', async () => {
        for (const make of [(a: Album, act: never) => <CompactCard album={a as never} act={act} />, (a: Album, act: never) => <ExpandedCard album={a as never} index={0} act={act} />]) {
            const press = vi.fn()
            const host = await drawn(make(album({ discCount: 4 }), press as never))
            const button = host.querySelector<HTMLButtonElement>('[data-action="split-by-disc"]')
            expect(button).not.toBeNull()
            expect(button!.title).toBe('Split by disc (4 discs)')
            await act(async () => { button!.click() })
            expect(press).toHaveBeenCalledWith('split-by-disc', expect.objectContaining({ id: 'a1' }))
        }
    })

    it('are not there for an album of one disc, nor for the album of one disc of a split album', async () => {
        const one = await drawn(<CompactCard album={album({}) as never} act={() => {}} />)
        const disc = await drawn(<CompactCard album={album({ discCount: 4, disc: { number: 2, of: 4, title: 'The Misfits' } }) as never} act={() => {}} />)
        expect(one.querySelector('[data-action="split-by-disc"]')).toBeNull()
        expect(disc.querySelector('[data-action="split-by-disc"]')).toBeNull()
    })

    it('say it in both languages', () => {
        for (const key of ['albums.card.split', 'albums.sheet.split', 'albums.split.title', 'albums.split.message', 'albums.split.confirm', 'albums.split.done', 'albums.split.failed']) {
            expect((en as Record<string, string>)[key], key).toBeTruthy()
            expect((pt as Record<string, string>)[key], key).toBeTruthy()
        }
        expect((pt as Record<string, string>)['albums.card.split']).toBe('Dividir por CD ({count} CDs)')
    })
})
