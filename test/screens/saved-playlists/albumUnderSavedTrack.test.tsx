/**
 * F135: each track of a saved playlist (Playlists > Salvas) says, under its title, the album it came from and its year, as the
 * playlists screen does since F107. The year is read from the albums the series has loaded, else from what the series stores of each
 * album (albumQueries); nothing is asked of the network. An edition the track carries («Lovehunter (Bonus Track Version)») finds the
 * album the series stores without it («Lovehunter»).
 */
import { describe, it, expect, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { BatchCard } from '../../../public/js/screens/saved-playlists/BatchCard'
import { seriesAlbumsOf } from '../../../public/js/screens/saved-playlists/seriesAlbums'
import { albumLineOf } from '../../../public/js/screens/playlists/text'
import type { Batch, Handlers } from '../../../public/js/screens/saved-playlists/types'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const host = document.createElement('div')
document.body.appendChild(host)
const root = createRoot(host)
afterEach(async () => { await act(async () => { root.render(null) }) })

const albumQueries = [
    { artist: 'Whitesnake', title: 'Lovehunter', year: 1979, appleMusicId: '1440815611' },
    { artist: 'Wishbone Ash', title: 'Argus', year: '1972' },
    'Cactus - Cactus'
]

describe('the albums a saved series gives to the line', () => {
    it('what the series stores of each album, with its year; a query stored as text gives none', () => {
        expect(seriesAlbumsOf('no-such-series', albumQueries)).toEqual([
            { id: '1440815611', title: 'Lovehunter', year: 1979 },
            { id: undefined, title: 'Argus', year: '1972' }
        ])
        expect(seriesAlbumsOf(undefined)).toEqual([])
    })

    it('an edition the track carries finds the album the series stores without it', () => {
        const albums = seriesAlbumsOf('no-such-series', albumQueries)
        expect(albumLineOf({ album: 'Lovehunter (Bonus Track Version)' }, albums)).toBe('Lovehunter (Bonus Track Version) · 1979')
        expect(albumLineOf({ album: 'Argus (Remastered)' }, albums)).toBe('Argus (Remastered) · 1972')
        expect(albumLineOf({ album: 'Cactus' }, albums)).toBe('Cactus')
    })
})

describe('the tracks of an opened saved playlist (the computer)', () => {
    const none = () => {}
    const handlers = { onNavigate: none, onOpenSeries: none, onDeleteAll: none, onEditBatch: none, onExportBatch: none, onExportPlaylist: none, onDeleteBatch: none, onOpenPlaylist: none, onRetry: none } as Handlers
    const batch: Batch = {
        name: 'Discovery',
        playlists: [{
            id: 'p1', name: 'Álbum Completo By Rank', tracks: [
                { title: 'Walking In the Shadow of the Blues', artist: 'Whitesnake', album: 'Lovehunter (Bonus Track Version)', duration: 264, rank: 1 },
                { title: 'Time Was', artist: 'Wishbone Ash', album: 'Argus (Remastered)', duration: 582 }
            ]
        }]
    }

    it('«album · year» under each title, once the batch and the playlist are opened', async () => {
        await act(async () => { root.render(<BatchCard batch={batch} seriesId="s1" seriesName="S" albumQueries={albumQueries} thumbnails={[]} handlers={handlers} />) })
        expect(host.querySelector('.track-album')).toBeNull() // nothing drawn before the card is opened (F61)
        await act(async () => { host.querySelector<HTMLElement>('.batch-header')!.click() })
        await act(async () => { host.querySelector<HTMLElement>('.playlist-row')!.click() })
        expect([...host.querySelectorAll('.track-album')].map(line => line.textContent)).toEqual([
            'Lovehunter (Bonus Track Version) · 1979',
            'Argus (Remastered) · 1972'
        ])
    })
})
