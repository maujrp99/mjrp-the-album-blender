/**
 * F124 - the genres of an album from the English Wikipedia: the «Genre» of its infobox, read only from a page the identity rule
 * accepts. No network: the API is a double that answers saved pages.
 */
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { createWikipediaGenres, albumInfobox, genresOfField } = require('../../server/lib/wikipedia/wikipediaGenres.js')

const noPace = { run: (task) => task() }

/** The first section of «When the Pawn...», as Wikipedia gave it on 2026-12-20 (cut after the infobox). */
const PAWN = `{{Short description|1999 studio album by Fiona Apple}}
{{Infobox album
| name         = When the Pawn...
| type         = studio
| artist       = [[Fiona Apple]]
| cover        = Fiona apple when the pawn.jpg
| released     = November 9, 1999
| studio       = * Andora
* [[NRG Recording Studios|NRG]]
| genre        = <!-- Unsourced and poorly sourced genres will be removed. -->
* [[Alternative pop]]
| length       = 42:39
| label        = * [[Epic Records|Epic]]
| misc = {{Extra album cover
 | header  = Vinyl cover
}}
}}
'''''When the Pawn...''''' is the second studio album by [[Fiona Apple]].`

const MEZZANINE = `{{Infobox album
| name = Mezzanine
| artist = [[Massive Attack]]
| released = {{start date|1998|4|20|df=y}}
| genre = {{hlist|[[Trip hop]]<ref>{{cite web |title=x}}</ref>|[[electronica]]}}
}}`

const PAGES = { 'When the Pawn...': PAWN, 'Mezzanine (album)': MEZZANINE, 'Mezzanine (Vogue album)': MEZZANINE.replace('Massive Attack', 'Vogue') }

function apiThat ({ search = Object.keys(PAGES), fail = null } = {}) {
    return vi.fn(async (url, { params }) => {
        if (fail) throw fail
        if (params.list === 'search') return { data: { query: { search: search.map(title => ({ title })) } } }
        return { data: { parse: { wikitext: PAGES[params.page] ?? 'no infobox here' } } }
    })
}

describe('the infobox of an album', () => {
    it('reads the fields, a list in many lines and the templates inside', () => {
        const box = albumInfobox(PAWN)
        expect(box.name).toBe('When the Pawn...')
        expect(genresOfField(box.genre)).toEqual(['Alternative pop'])
    })

    it('reads an hlist with references, links in lower case made capital', () => {
        expect(genresOfField(albumInfobox(MEZZANINE).genre)).toEqual(['Trip hop', 'Electronica'])
        expect(genresOfField('[[Soul music|Soul]], [[funk]], [[samba]]')).toEqual(['Soul', 'Funk', 'Samba'])
        expect(genresOfField('{{flatlist|\n* [[Punk rock]]\n* [[post-punk]]\n}}')).toEqual(['Punk rock', 'Post-punk'])
    })

    it('a page without an album infobox has none', () => {
        expect(albumInfobox('{{Infobox musical artist | name = Fiona Apple }}')).toBeNull()
    })
})

describe('the genres of one album', () => {
    it('finds the album under the short title Wikipedia gives a very long one («When the Pawn...»)', async () => {
        const get = apiThat()
        const reader = createWikipediaGenres({ get, pace: noPace })
        const long = 'When the Pawn Hits the Conflicts He Thinks Like a King What He Knows Throws the Blows When He Goes to the Fight'
        expect(await reader.askGenres({ artist: 'Fiona Apple', title: long, year: 1999 })).toEqual({ outcome: 'found', genres: ['Alternative pop'], page: 'When the Pawn...' })
        expect(get.mock.calls[0][1].params.srsearch).toBe('When the Pawn Hits the Conflicts He Thinks Fiona Apple album')
        expect(get.mock.calls[0][1].headers['User-Agent']).toMatch(/^AlbumBlender\//)
    })

    it('takes only the page of the artist asked: two «Mezzanine» albums, Massive Attack is the one', async () => {
        const reader = createWikipediaGenres({ get: apiThat({ search: ['Mezzanine (Vogue album)', 'Mezzanine (album)'] }), pace: noPace })
        expect(await reader.askGenres({ artist: 'Massive Attack', title: 'Mezzanine', year: 1998 })).toMatchObject({ outcome: 'found', genres: ['Trip hop', 'Electronica'], page: 'Mezzanine (album)' })
    })

    it('no page of that album: not found, and pages of other titles are not read', async () => {
        const get = apiThat({ search: ['Some Other Record', 'Fiona Apple'] })
        expect(await createWikipediaGenres({ get, pace: noPace }).askGenres({ artist: 'Fiona Apple', title: 'Tidal', year: 1996 })).toEqual({ outcome: 'not_found' })
        expect(get).toHaveBeenCalledTimes(1)
    })

    it('Wikipedia refuses or does not answer: an upstream error, without the address', async () => {
        const busy = Object.assign(new Error('429'), { response: { status: 429 } })
        await expect(createWikipediaGenres({ get: apiThat({ fail: busy }), pace: noPace }).askGenres({ artist: 'A', title: 'B' })).rejects.toMatchObject({ name: 'UpstreamError', code: 'upstream_busy' })
        const text = vi.fn(async () => ({ data: 'You are making too many requests' }))
        await expect(createWikipediaGenres({ get: text, pace: noPace }).askGenres({ artist: 'A', title: 'B' })).rejects.toMatchObject({ code: 'upstream_busy' })
    })
})
