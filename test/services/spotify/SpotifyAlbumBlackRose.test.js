/**
 * «Black Rose: A Rock Legend», Thin Lizzy (reported by the MJRP on 2026-11-30: the album card had
 * no Spotify badge). Spotify lists the album three times, and two of the three under the SHORT
 * title: «Black Rose» and «Black Rose (Deluxe Edition)». The rule refuses a short album for a
 * long title asked for (it is how «The Wall: Live in Berlin» is not «The Wall»), so when the
 * search listed only the short ones the album was "not found". The fixture was written by hand
 * from Spotify's public catalogue (test/fixtures/spotify/thin-lizzy-black-rose.json).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

vi.mock('../../../public/js/services/SpotifyAuthService.js', () => ({ SpotifyAuthService: { getAccessToken: vi.fn(async () => 'token') } }))

import { SpotifyService } from '../../../public/js/services/SpotifyService.js'

const catalogue = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'test/fixtures/spotify/thin-lizzy-black-rose.json'), 'utf8'))
const [LONG, DELUXE, SHORT] = catalogue.theAlbum
const NEIGHBOURS = catalogue.neighbours
const THIN_LIZZY = 'Thin Lizzy'
const ASKED = 'Black Rose: A Rock Legend'

const found = (...items) => ({ albums: { items } })
const queryOf = (endpoint) => new URLSearchParams(endpoint.split('?')[1]).get('q')
/** Spotify, as a stand-in: `answer(q)` gives the albums listed for a search text. */
const spotifyLists = (fetchSpy, answer) => fetchSpy.mockImplementation(async (endpoint) => found(...answer(queryOf(endpoint))))

describe('SpotifyService.searchAlbum: Thin Lizzy «Black Rose: A Rock Legend»', () => {
    let fetchSpy

    beforeEach(() => {
        fetchSpy = vi.spyOn(SpotifyService, '_fetch')
        vi.spyOn(console, 'log').mockImplementation(() => {})
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })
    afterEach(() => vi.restoreAllMocks())

    it('the search lists the three listings: the one with the title asked for is taken', async () => {
        spotifyLists(fetchSpy, () => [DELUXE, SHORT, LONG, ...NEIGHBOURS])

        expect((await SpotifyService.searchAlbum(THIN_LIZZY, ASKED)).id).toBe(LONG.id)
    })

    it('THE DEFECT: the search lists only «Black Rose» and its deluxe edition: it is the album, the plain one first', async () => {
        spotifyLists(fetchSpy, () => [DELUXE, SHORT, ...NEIGHBOURS])

        expect((await SpotifyService.searchAlbum(THIN_LIZZY, ASKED)).id).toBe(SHORT.id)
    })

    it('only the deluxe edition is listed, and the edition was asked for: it is the album', async () => {
        spotifyLists(fetchSpy, () => [NEIGHBOURS[0], DELUXE])

        expect((await SpotifyService.searchAlbum(THIN_LIZZY, 'Black Rose: A Rock Legend (Deluxe Edition)')).id).toBe(DELUXE.id)
    })

    it('the long title lists nothing: Spotify is asked for «Black Rose» too, before the albums of the artist', async () => {
        spotifyLists(fetchSpy, (q) => (q === 'artist:Thin Lizzy album:Black Rose' ? [DELUXE, SHORT] : []))

        expect((await SpotifyService.searchAlbum(THIN_LIZZY, ASKED)).id).toBe(SHORT.id)
        expect(fetchSpy.mock.calls.map(([endpoint]) => queryOf(endpoint))).toEqual([
            'artist:Thin Lizzy album:Black Rose A Rock Legend',
            'artist:Thin Lizzy album:Black Rose'
        ])
    })

    it('a ":" of the title is not sent inside the search text, where ":" separates a field from its value', async () => {
        spotifyLists(fetchSpy, () => [])

        await SpotifyService.searchAlbum(THIN_LIZZY, ASKED)

        const sent = fetchSpy.mock.calls.map(([endpoint]) => queryOf(endpoint))
        expect(sent.length).toBeGreaterThan(1)
        sent.forEach(q => expect(q.replace(/\b(artist|album):/g, '')).not.toContain(':'))
    })

    describe('what is still refused', () => {
        it('other albums of the artist, a live album, a single: no album', async () => {
            spotifyLists(fetchSpy, () => NEIGHBOURS)

            expect(await SpotifyService.searchAlbum(THIN_LIZZY, ASKED)).toBeNull()
        })

        it('a single «Black Rose» by another artist, and a tribute album with the words in its title: no album', async () => {
            spotifyLists(fetchSpy, () => NEIGHBOURS.filter(one => one.artists[0].name !== THIN_LIZZY))

            expect(await SpotifyService.searchAlbum(THIN_LIZZY, ASKED)).toBeNull()
            expect(await SpotifyService.searchAlbum(THIN_LIZZY, 'Black Rose')).toBeNull()
        })

        it('it is a fact about this album: another long title asked for is still not the short album', async () => {
            spotifyLists(fetchSpy, () => [{ id: 's-wall', name: 'The Wall', release_date: '1979-11-30', artists: [{ name: 'Pink Floyd' }] }])
            expect(await SpotifyService.searchAlbum('Pink Floyd', 'The Wall: Live in Berlin')).toBeNull()

            spotifyLists(fetchSpy, () => [{ ...SHORT, artists: [{ name: 'Another Band' }] }])
            expect(await SpotifyService.searchAlbum('Another Band', ASKED)).toBeNull()
        })
    })
})
