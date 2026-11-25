/**
 * F94 (TRN-04, ^f94-screen-waiting): the skeleton of a screen that is slow to come: its real title, «Loading…», still blocks in its shape.
 */
import { describe, it, expect } from 'vitest'
import { skeletonHtml, skeletonTitle } from '../../public/js/utils/screenSkeleton.js'

const nameOf = (path) => ({ '/start': 'Create', '/playlists': 'New playlists' }[path] ?? '')
const draw = (path) => { const host = document.createElement('div'); host.innerHTML = skeletonHtml(path, nameOf); return host }

describe('the skeleton of a screen (F94)', () => {
    it('says the real title of the screen, and the name of the menu where the screen has no title of its own', () => {
        expect(skeletonTitle('/albums', nameOf)).toBe('All Albums Series')
        expect(skeletonTitle('/albums/s1', nameOf)).toBe('All Albums Series')
        expect(skeletonTitle('/blend', nameOf)).toBe('The Blending Menu')
        expect(skeletonTitle('/saved-playlists', nameOf)).toBe('Your Playlists Series')
        expect(skeletonTitle('/inventory', nameOf)).toBe('My Collection')
        expect(skeletonTitle('/start', nameOf)).toBe('Create')
    })

    it('a title and «Loading…», the blocks hidden from a screen reader, the whole marked busy', () => {
        const host = draw('/blend')
        expect(host.querySelector('h1').textContent).toBe('The Blending Menu')
        expect(host.querySelector('.screen-skeleton__wait').textContent).toBe('Loading…')
        expect(host.querySelector('.screen-skeleton').getAttribute('aria-busy')).toBe('true')
        expect(host.querySelector('.screen-skeleton__blocks').getAttribute('aria-hidden')).toBe('true')
    })

    it('the blocks take the shape of the screen: covers, the collection, rows', () => {
        expect(draw('/albums').querySelectorAll('.screen-skeleton__cover')).toHaveLength(6)
        expect(draw('/start').querySelector('.screen-skeleton--covers')).not.toBeNull()
        expect(draw('/inventory').querySelector('.screen-skeleton__strip')).not.toBeNull()
        expect(draw('/inventory').querySelectorAll('.screen-skeleton__row')).toHaveLength(8)
        expect(draw('/saved-playlists').querySelectorAll('.screen-skeleton__rows .screen-skeleton__row')).toHaveLength(5)
    })

    it('a name is text, never markup', () => {
        expect(skeletonHtml('/x', () => '<img src=x onerror=alert(1)>')).not.toContain('<img')
    })
})
