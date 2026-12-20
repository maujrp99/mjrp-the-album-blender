/**
 * F124 REQ-01 and REQ-02: the MJRP's examples win, and the first name leads.
 * Every artist the spreadsheet gives as an example lands in one of the places the spreadsheet gives it, whatever the catalogues say;
 * an album of another artist goes where its first name leads.
 */
import { describe, expect, it } from 'vitest'
import { GENRE_MAP } from '@shared/content/genreMap.js'
import { BRAZIL, classifyGenre } from '../../public/js/models/genreFamilies.js'

/** Every example artist of the map, with the places the map gives it. */
function examples() {
    const places = new Map()
    const add = (written, place) => {
        const artist = String(written).replace(/\s*\*$/, '')
        places.set(artist, [...(places.get(artist) ?? []), place])
    }
    for (const genre of GENRE_MAP.mapped) {
        for (const family of genre.families) {
            for (const sub of family.subgenres) sub.artists.forEach(a => add(a, { genre: genre.id, family: family.id, subgenre: sub.name }))
        }
    }
    for (const family of GENRE_MAP.brazil.families) {
        ;(family.artists ?? []).forEach(a => add(a, { genre: BRAZIL, family: family.id, subgenre: null }))
        for (const sub of family.subgenres) sub.artists.forEach(a => add(a, { genre: BRAZIL, family: family.id, subgenre: sub.name }))
    }
    return places
}

const ALL = [...examples()]
const isOneOf = (places, got) => places.some(p => p.genre === got.genre && p.family === got.family && p.subgenre === got.subgenre)

describe('F124 REQ-01: the artists of the spreadsheet land where the MJRP put them', () => {
    it('reads the examples of the map (more than three hundred artists)', () => {
        expect(ALL.length).toBeGreaterThan(300)
    })

    it.each([
        ['what Discogs says broadly', ['Rock', 'Electronic', 'Hip Hop', 'Latin', 'Jazz']],
        ['a name of another genre', ['Soft Rock', 'Pop Rock']],
        ['no names at all', []]
    ])('every example lands in one of its places, with %s', (_, names) => {
        const wrong = ALL.filter(([artist, places]) => !isOneOf(places, classifyGenre(names, artist)))
        expect(wrong.map(([artist]) => artist)).toEqual([])
    })

    it('every example lands in each of its places when the album names that subgenre', () => {
        const wrong = []
        for (const [artist, places] of ALL) {
            for (const place of places.filter(p => p.subgenre)) {
                const sub = (place.genre === BRAZIL ? GENRE_MAP.brazil.families : GENRE_MAP.mapped.find(g => g.id === place.genre).families)
                    .find(f => f.id === place.family).subgenres.find(s => s.name === place.subgenre)
                const got = classifyGenre([sub.names[0]], artist)
                if (!isOneOf(places, got)) wrong.push(`${artist}: ${sub.names[0]} → ${got.subgenre}`)
            }
        }
        expect(wrong).toEqual([])
    })

    it('the trance artists stay in Trance (the MJRP saw many errors there)', () => {
        // the artists the spreadsheet puts only in Trance (Faithless is also in House: it may land there)
        const onlyTrance = ALL.filter(([, places]) => places.every(p => p.family === 'electronic-trance')).map(([artist]) => artist)
        expect(onlyTrance.length).toBeGreaterThan(20)
        for (const artist of onlyTrance) {
            for (const names of [['Electronic', 'House', 'Techno'], ['Trance', 'house', 'electro', 'dance'], ['Electronic']]) {
                expect(classifyGenre(names, artist).family, `${artist} ${names}`).toBe('electronic-trance')
            }
        }
        expect(classifyGenre(['Trance', 'house', 'electro', 'dance'], 'Ferry Corsten')).toEqual({ genre: 'electronic', family: 'electronic-trance', subgenre: 'Uplifting Trance / Pure Trance' })
        expect(classifyGenre(['Tech Trance'], 'Ferry Corsten').subgenre).toBe('Tech-Trance')
    })

    it('compares artists without accents and punctuation', () => {
        expect(classifyGenre(['Hip Hop'], 'Racionais MCs').subgenre).toBe('Rap Brasileiro (Nacional)')
        expect(classifyGenre([], 'TITAS').subgenre).toBe('Pop Rock')
        expect(classifyGenre(['Latin', 'Jazz'], 'Jorge Ben').subgenre).toBe('Samba Rock')
    })
})

describe('F124 REQ-02: for another artist, the first name leads', () => {
    it('a later name only refines the first: Trance, house, electro is Trance', () => {
        expect(classifyGenre(['Trance', 'house', 'electro'], 'Someone')).toEqual({ genre: 'electronic', family: 'electronic-trance', subgenre: null })
        expect(classifyGenre(['Trance', 'Progressive Trance'], 'Someone').subgenre).toBe('Progressive Trance')
    })

    it('Fiona Apple, When the Pawn…: what Wikipedia says (Alternative pop) makes it Pop, not the Soft Rock of Discogs', () => {
        expect(classifyGenre(['Alternative pop'], 'Fiona Apple')).toEqual({ genre: 'pop', family: null, subgenre: 'Alternative pop' })
        expect(classifyGenre(['Alternative rock', 'art pop', 'baroque pop'], 'Fiona Apple')).toEqual({ genre: 'rock', family: 'rock-cena', subgenre: 'Alternative Rock' })
    })

    it('a genre first takes a subgenre or a family named after it', () => {
        expect(classifyGenre(['Rock', 'Grunge'], 'Someone').subgenre).toBe('Grunge')
        expect(classifyGenre(['Rock'], 'Someone')).toEqual({ genre: 'rock', family: 'other', subgenre: null })
    })

    it('a name written another way counts by the name of the map inside it', () => {
        expect(classifyGenre(['Political hip-hop', 'Christian hip-hop'], 'Someone').genre).toBe('hiphop')
        expect(classifyGenre(['Thrash metal'], 'Someone').subgenre).toBe('Heavy Metal')
        expect(classifyGenre(['Modal jazz'], 'Someone')).toEqual({ genre: 'jazz', family: null, subgenre: 'Modal jazz' })
        expect(classifyGenre(['Trip hop', 'electronica'], 'Someone').subgenre).toBe('Trip-Hop')
        expect(classifyGenre(['Baroque pop'], 'Someone').genre).toBe('pop')
    })

    it('a name only of Brasil leads to Brasil', () => {
        expect(classifyGenre(['Bossa nova', 'pop'], 'Someone').genre).toBe(BRAZIL)
        expect(classifyGenre(['Manguebeat'], 'Someone').subgenre).toBe('Mangue-Rock')
    })
})

describe('F129: artists the MJRP added to the map of Rock (2026-12-20)', () => {
    const sub = (names, artist) => { const got = classifyGenre(names, artist); return `${got.genre} / ${got.subgenre}` }
    it('Dire Straits: Roots Rock first, Pop Rock when the album says pop rock; no longer Heartland or Arena', () => {
        expect(sub(['Rock'], 'Dire Straits')).toBe('rock / Folk Rock / Roots Rock (incl. Swamp Rock)')
        expect(sub(['Pop rock', 'Rock'], 'Dire Straits')).toBe('rock / Pop Rock')
        expect(sub(['Heartland rock'], 'Dire Straits')).toBe('rock / Folk Rock / Roots Rock (incl. Swamp Rock)')
    })
    it('New Order and Depeche Mode: Synth-Pop when the album says synth-pop first; Post-Punk or New Wave when it says so', () => {
        expect(sub(['Synth-pop', 'new wave'], 'New Order')).toBe('electronic / Synth-Pop / Electropop')
        expect(sub(['Post-punk'], 'New Order')).toBe('rock / Post-Punk')
        expect(sub(['New wave', 'synth-pop'], 'New Order')).toBe('rock / New Wave')
        expect(sub(['Synth-pop', 'alternative rock'], 'Depeche Mode')).toBe('electronic / Synth-Pop / Electropop')
        expect(sub(['New wave'], 'Depeche Mode')).toBe('rock / New Wave')
    })
    it('The Black Keys, The Black Crowes, Grateful Dead and Uriah Heep in the places of the print', () => {
        expect(sub(['Garage rock', 'blues rock'], 'The Black Keys')).toBe('rock / Garage Rock / Proto-Punk')
        expect(sub(['Indie rock'], 'The Black Keys')).toBe('rock / Indie Rock (incl. Noise Rock e Madchester)')
        expect(sub(['Rock'], 'The Black Keys')).toBe('rock / Blues Rock')
        expect(sub(['Southern rock'], 'The Black Crowes')).toBe('rock / Southern Rock')
        expect(sub(['Rock'], 'The Black Crowes')).toBe('rock / Blues Rock')
        expect(sub(['Psychedelic rock'], 'Grateful Dead')).toBe('rock / Psychedelic Rock')
        expect(sub(['Country rock', 'folk rock'], 'Grateful Dead')).toBe('rock / Country Rock')
        expect(sub(['Hard rock', 'progressive rock'], 'Uriah Heep')).toBe('rock / Hard Rock')
        expect(sub(['Progressive rock'], 'Uriah Heep')).toBe('rock / Progressive Rock (Prog)')
        expect(sub(['Rock'], 'Uriah Heep')).toBe('rock / Hard Rock')
    })
})
