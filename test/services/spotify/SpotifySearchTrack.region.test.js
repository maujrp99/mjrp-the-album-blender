/**
 * F136: a track is looked up on Spotify by its ISRC first (the same recording in every service and region), then by title, artist and
 * the album WITHOUT its edition notes, then by title and artist; every search in the market of the person's account (`from_token`).
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { SpotifyService } from '../../../public/js/services/SpotifyService.js'

/** Spotify answers only the searches named in `hits` (the `q` text -> the items). */
function searching(hits = {}) {
    const asked = []
    vi.spyOn(SpotifyService, '_fetch').mockImplementation(async (path) => {
        const params = new URLSearchParams(path.split('?')[1])
        asked.push({ q: params.get('q'), market: params.get('market') })
        return { tracks: { items: hits[params.get('q')] || [] } }
    })
    return asked
}
const item = (name, uri) => ({ name, uri, artists: [{ name: 'Whitesnake' }] })

describe('a track on Spotify, in the store of the account (F136)', () => {
    afterEach(() => { vi.restoreAllMocks() })

    it('by its ISRC first, in the market of the account', async () => {
        const asked = searching({ 'isrc:GBAYE7900001': [item('Medicine Man', 'spotify:track:isrc')] })
        const found = await SpotifyService.searchTrack('Medicine Man', 'Whitesnake', 'Lovehunter (Bonus Track Version)', 'GBAYE7900001')
        expect(found.uri).toBe('spotify:track:isrc')
        expect(asked).toEqual([{ q: 'isrc:GBAYE7900001', market: 'from_token' }])
    })

    it('then by the album without its edition notes, then without the album', async () => {
        const asked = searching({ 'track:Medicine Man artist:Whitesnake': [item('Medicine Man', 'spotify:track:plain')] })
        const found = await SpotifyService.searchTrack('Medicine Man', 'Whitesnake', 'Lovehunter (Bonus Track Version)', 'GBAYE7900001')
        expect(found.uri).toBe('spotify:track:plain')
        expect(asked.map(one => one.q)).toEqual([
            'isrc:GBAYE7900001',
            'track:Medicine Man artist:Whitesnake album:Lovehunter',
            'track:Medicine Man artist:Whitesnake'
        ])
        expect(asked.every(one => one.market === 'from_token')).toBe(true)
    })

    it('null only when every search was answered with nothing', async () => {
        searching()
        expect(await SpotifyService.searchTrack('Medicine Man', 'Whitesnake', 'Lovehunter')).toBeNull()
    })
})
