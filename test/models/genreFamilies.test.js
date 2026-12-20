import { describe, it, expect, afterEach } from 'vitest'
import { classifyGenre, familiesOf, subgenresOf, familyLabel, genreLabel, useGenreMap, genreMapNow } from '../../public/js/models/genreFamilies.js'
import { GENRE_MAP } from '../../shared/content/genreMap.js'
import { genreOfItem, genreChoices, matchesGenre } from '../../public/js/models/inventoryGenre.js'
import { groupByGenre } from '../../public/js/models/inventoryGroups.js'

const item = (id, artist, genres, styles = [], extra = {}) => ({ id, artist, title: `t${id}`, genreRead: { genres, styles, source: 'first' }, ...extra })
const subs = (genre) => familiesOf(genre).flatMap(subgenresOf)

describe('F119 REQ-01: the map of the MJRP\'s spreadsheet', () => {
    it('keeps Rock in 6 families and 27 subgenres, Electronic in 7 and 32, Hip Hop in 6 and 22, in his order', () => {
        expect([familiesOf('rock').length, subs('rock').length]).toEqual([6, 27])
        expect([familiesOf('electronic').length, subs('electronic').length]).toEqual([7, 32])
        expect([familiesOf('hiphop').length, subs('hiphop').length]).toEqual([6, 22])
        expect(familyLabel('rock-raizes', 'pt')).toBe('Raízes, Blues e Grooves Americanos')
        expect(familyLabel('electronic-trance', 'pt')).toBe('Trance e Suas Vertentes')
        expect(subgenresOf('rock-melodia')).toEqual(['Pop Rock', 'Soft Rock (incl. Yacht Rock)'])
    })

    it('keeps Brasil in MPB, Samba, Pop, Bossa Nova, Baião, Soul and Rock, with Rock in five subgenres', () => {
        expect(familiesOf('brasil').map(family => familyLabel(family, 'pt'))).toEqual(['MPB', 'Samba', 'Pop', 'Bossa Nova', 'Baião', 'Soul', 'Rock'])
        expect(subgenresOf('br-rock')).toEqual(['Pop Rock', 'Samba Rock', 'Metal', 'Mangue-Rock', 'Alternativo/Indie'])
        expect(genreLabel('brasil', 'pt')).toBe('Brasil')
        expect(genreLabel('electronic', 'pt')).toBe('Eletrônica')
    })
})

describe('F119 REQ-01: rock, electronic and hip hop by the names of the catalogues', () => {
    it.each([
        [['Blues Rock', 'Psychedelic Rock', 'Rock'], 'Jimi Hendrix', 'rock', 'rock-raizes', 'Blues Rock'],
        [['Prog Rock', 'Rock'], 'Yes', 'rock', 'rock-experimentacao', 'Progressive Rock (Prog)'],
        [['Prog-Rock/Art Rock'], 'Genesis', 'rock', 'rock-experimentacao', 'Progressive Rock (Prog)'],
        [['Punk', 'Rock'], 'Ramones', 'rock', 'rock-urgencia', 'Punk Rock'],
        [['Grunge', 'Rock'], 'Nirvana', 'rock', 'rock-cena', 'Grunge'],
        [['Synth-pop', 'Electronic'], 'Depeche Mode', 'electronic', 'electronic-pioneiros', 'Synth-Pop / Electropop'],
        [['Trip Hop', 'Electronic'], 'Massive Attack', 'electronic', 'electronic-breakbeat', 'Trip-Hop'],
        [['Goa Trance', 'Electronic'], 'Astral Projection', 'electronic', 'electronic-trance', 'Goa Trance / Psytrance'],
        [['Boom Bap', 'Hip Hop'], 'Nas', 'hiphop', 'hiphop-fundacao', 'Golden Age / Boom Bap'],
        [['G-Funk', 'Hip Hop'], 'Dr. Dre', 'hiphop', 'hiphop-costa', 'G-Funk'],
        [['Trap', 'Hip Hop'], 'Future', 'hiphop', 'hiphop-sul', 'Trap']
    ])('reads %j (%s)', (names, artist, genre, family, subgenre) => {
        expect(classifyGenre(names, artist)).toEqual({ genre, family, subgenre })
    })

    it('takes the family from a family name and the subgenre from the artist of the spreadsheet', () => {
        expect(classifyGenre(['Trance', 'Electronic'], 'Ferry Corsten')).toEqual({ genre: 'electronic', family: 'electronic-trance', subgenre: 'Uplifting Trance / Pure Trance' })
        expect(classifyGenre(['Trance', 'Electronic'], 'Someone')).toEqual({ genre: 'electronic', family: 'electronic-trance', subgenre: null })
    })

    it('places an album with only the broad genre by the artist of the spreadsheet, else in «Others»', () => {
        expect(classifyGenre(['Rock'], 'Led Zeppelin')).toEqual({ genre: 'rock', family: 'rock-peso', subgenre: 'Hard Rock' })
        expect(classifyGenre(['Rock'], 'Queen')).toEqual({ genre: 'rock', family: 'rock-peso', subgenre: 'Hard Rock' })
        expect(classifyGenre(['Rock'], 'U2')).toEqual({ genre: 'rock', family: 'rock-peso', subgenre: 'Arena Rock / Album-Oriented Rock (AOR)' })
        expect(classifyGenre(['Hip-Hop/Rap'], 'Kendrick Lamar').family).toBe('hiphop-costa')
        expect(classifyGenre(['Electronic'], 'Tiësto')).toEqual({ genre: 'electronic', family: 'electronic-trance', subgenre: 'Uplifting Trance / Pure Trance' })
        expect(classifyGenre(['Rock'], 'Someone Unknown')).toEqual({ genre: 'rock', family: 'other', subgenre: null })
    })
})

describe('F119 REQ-02: Brasil', () => {
    it('puts Jorge Ben in Brasil, whatever Latin or Jazz the catalogues add', () => {
        expect(classifyGenre(['Latin Jazz', 'Samba Rock', 'Latin', 'Jazz'], 'Jorge Ben')).toEqual({ genre: 'brasil', family: 'br-rock', subgenre: 'Samba Rock' })
        expect(classifyGenre(['Latin Jazz', 'Latin'], 'Jorge Ben')).toEqual({ genre: 'brasil', family: 'br-rock', subgenre: 'Samba Rock' })
    })

    it('places a Brazilian album in its family by the names', () => {
        expect(classifyGenre(['MPB', 'Latin'], 'Someone')).toEqual({ genre: 'brasil', family: 'br-mpb', subgenre: null })
        expect(classifyGenre(['Tropicália', 'Rock'], 'Os Mutantes')).toEqual({ genre: 'brasil', family: 'br-mpb', subgenre: null })
        expect(classifyGenre(['Bossa Nova', 'Jazz', 'Latin'], 'Someone')).toEqual({ genre: 'brasil', family: 'br-bossa', subgenre: null })
        expect(classifyGenre(['Baião', 'Forró'], 'Someone').family).toBe('br-baiao')
        expect(classifyGenre(['Mangue Beat', 'Rock'], 'Someone')).toEqual({ genre: 'brasil', family: 'br-rock', subgenre: 'Mangue-Rock' })
    })

    it('places a Brazilian artist of the map even when the names say only rock or soul', () => {
        expect(classifyGenre(['Pop Rock', 'Rock'], 'Titãs')).toEqual({ genre: 'brasil', family: 'br-rock', subgenre: 'Pop Rock' })
        expect(classifyGenre(['Thrash', 'Heavy Metal'], 'Sepultura')).toEqual({ genre: 'brasil', family: 'br-rock', subgenre: 'Metal' })
        expect(classifyGenre(['Soul', 'Funk / Soul'], 'Tim Maia')).toEqual({ genre: 'brasil', family: 'br-soul', subgenre: null })
    })

    it('keeps Brazilian rap in Hip Hop, as the spreadsheet does', () => {
        expect(classifyGenre(['Rap Brasileiro', 'Hip Hop'], 'Racionais MC\'s')).toEqual({ genre: 'hiphop', family: 'hiphop-cenas', subgenre: 'Rap Brasileiro (Nacional)' })
        expect(classifyGenre(['Hip-Hop/Rap', 'MPB'], 'Someone').subgenre).toBe('Rap Brasileiro (Nacional)')
    })

    it('leaves Latin as Latin when nothing is Brazilian', () => {
        expect(classifyGenre(['Salsa', 'Latin'], 'Celia Cruz')).toEqual({ genre: 'latin', family: null, subgenre: 'Salsa' })
    })
})

describe('F119 REQ-03: one genre per item', () => {
    it('brings the other names to one genre, its subgenre the first name that is not the main name of a genre', () => {
        expect(classifyGenre(['Hard Bop', 'Jazz'], 'Art Blakey')).toEqual({ genre: 'jazz', family: null, subgenre: 'Hard Bop' })
        expect(classifyGenre(['Soul', 'Funk / Soul'], 'Marvin Gaye').genre).toBe('soul')
        expect(classifyGenre(['Children\'s'], 'x')).toEqual({ genre: 'Children\'s', family: null, subgenre: null })
        expect(classifyGenre([], 'x')).toBeNull()
    })

    it('reads the person\'s genres first, then the styles, then the genres read', () => {
        expect(genreOfItem(item(1, 'Queen', ['Rock'], ['Art Rock'])).subgenre).toBe('Art Rock')
        expect(genreOfItem(item(1, 'Queen', ['Rock'], ['Art Rock'], { genresWritten: ['Hard Rock'] })).subgenre).toBe('Hard Rock')
        expect(genreOfItem({ id: 2, artist: 'x' })).toBeNull()
    })

    it('filters and counts by the one genre', () => {
        const items = [item(1, 'Jorge Ben', ['Latin', 'Jazz'], ['Latin Jazz', 'MPB']), item(2, 'Yes', ['Rock'], ['Prog Rock']), { id: 3, artist: 'x' }]
        expect(genreChoices(items)).toEqual([{ genre: 'brasil', count: 1 }, { genre: 'rock', count: 1 }, { genre: 'none', count: 1 }])
        expect(matchesGenre(items[0], 'jazz')).toBe(false)
        expect(matchesGenre(items[0], 'brasil')).toBe(true)
    })
})

describe('F119 REQ-04: the split genres show families and subgenres', () => {
    it('groups in the map\'s family order, each family by subgenre, «Others» last, a family without subgenres together', () => {
        const items = [
            item(1, 'Ramones', ['Rock'], ['Punk']),
            item(2, 'Cream', ['Rock'], ['Blues Rock']),
            item(3, 'Yes', ['Rock'], ['Prog Rock']),
            item(4, 'Pink Floyd', ['Rock'], ['Psychedelic Rock']),
            item(5, 'Caetano Veloso', ['Latin'], ['MPB']),
            item(6, 'Unknown', ['Rock'], [])
        ]
        const groups = groupByGenre(items, () => 10)
        expect(groups.map(group => [group.genre, group.count])).toEqual([['rock', 5], ['brasil', 1]])
        const rock = groups[0]
        expect(rock.families.map(one => one.family)).toEqual(['rock-raizes', 'rock-experimentacao', 'rock-urgencia', 'other'])
        expect(rock.families[1].subgenres.map(one => [one.subgenre, one.items.length])).toEqual([['Psychedelic Rock', 1], ['Progressive Rock (Prog)', 1]])
        expect(rock.families[1].usd).toBe(20)
        expect(rock.families[3]).toEqual(expect.objectContaining({ family: 'other', items: [items[5]], subgenres: [] }))
        expect(groups[1].families).toEqual([expect.objectContaining({ family: 'br-mpb', count: 1, subgenres: [] })])
    })
})

describe('F119: a published map goes over the default', () => {
    afterEach(() => useGenreMap(GENRE_MAP))

    it('takes a valid map and refuses an invalid one', () => {
        expect(useGenreMap({ nope: true })).toBe(false)
        expect(genreMapNow()).toBe(GENRE_MAP)
        const edited = { ...GENRE_MAP, others: [...GENRE_MAP.others, { id: 'kids', name: { en: 'Kids', pt: 'Infantil' }, names: ["children's"] }] }
        expect(useGenreMap(edited)).toBe(true)
        expect(classifyGenre(['Children\'s'], 'x').genre).toBe('kids')
    })
})
