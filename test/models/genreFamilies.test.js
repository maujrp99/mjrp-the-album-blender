import { describe, it, expect } from 'vitest'
import { classifyGenre, subgenresOf, ROCK_FAMILIES } from '../../public/js/models/genreFamilies.js'
import { genreOfItem, genreChoices, matchesGenre } from '../../public/js/models/inventoryGenre.js'
import { groupByGenre } from '../../public/js/models/inventoryGroups.js'

const item = (id, artist, genres, styles = [], extra = {}) => ({ id, artist, title: `t${id}`, genreRead: { genres, styles, source: 'first' }, ...extra })

describe('F119 REQ-01: the 27 rock subgenres in the six families of the MJRP', () => {
    it('keeps his six families, in his order, with 27 subgenres', () => {
        expect(ROCK_FAMILIES.slice(0, 6)).toEqual(['roots', 'heavy', 'experimental', 'melodic', 'urgent', 'alternative'])
        expect(ROCK_FAMILIES.slice(0, 6).flatMap(subgenresOf)).toHaveLength(27)
        expect(subgenresOf('melodic')).toEqual(['Pop Rock', 'Soft Rock'])
    })

    it.each([
        [['Blues Rock', 'Psychedelic Rock', 'Rock'], 'Jimi Hendrix', 'roots', 'Blues Rock'],
        [['Prog Rock', 'Rock'], 'Yes', 'experimental', 'Progressive Rock'],
        [['Prog-Rock/Art Rock'], 'Genesis', 'experimental', 'Progressive Rock'],
        [['Punk', 'Rock'], 'Ramones', 'urgent', 'Punk Rock'],
        [['Heavy Metal', 'Rock'], 'Iron Maiden', 'heavy', 'Heavy Metal'],
        [['Grunge', 'Rock'], 'Nirvana', 'alternative', 'Grunge'],
        [['Shoegaze', 'Rock'], 'Slowdive', 'alternative', 'Shoegaze / Dream Pop'],
        [['Soft Rock'], 'Toto', 'melodic', 'Soft Rock']
    ])('reads %j (%s) as %s / %s', (names, artist, family, subgenre) => {
        expect(classifyGenre(names, artist)).toEqual({ genre: 'Rock', family, subgenre })
    })

    it('places a rock album with no subgenre by the artist of his map, else in «Other rock»', () => {
        expect(classifyGenre(['Rock'], 'Led Zeppelin')).toEqual({ genre: 'Rock', family: 'heavy', subgenre: 'Hard Rock' })
        expect(classifyGenre(['Classic Rock'], 'Creedence Clearwater Revival')).toEqual({ genre: 'Rock', family: 'roots', subgenre: 'Folk Rock / Roots Rock' })
        expect(classifyGenre(['Rock'], 'Someone Unknown')).toEqual({ genre: 'Rock', family: 'other', subgenre: null })
    })
})

describe('F119 REQ-02: a Brazilian name wins over Latin and Jazz', () => {
    it('puts Jorge Ben in MPB, whatever Latin or Jazz the catalogues add', () => {
        expect(classifyGenre(['Latin Jazz', 'Samba Rock', 'Latin', 'Jazz'], 'Jorge Ben')).toEqual({ genre: 'MPB', family: null, subgenre: 'Samba Rock' })
        expect(classifyGenre(['MPB', 'Bossa Nova', 'Latin', 'Funk / Soul'], 'Jorge Ben').genre).toBe('MPB')
        expect(classifyGenre(['Tropicália', 'Rock'], 'Os Mutantes').genre).toBe('MPB')
    })

    it('leaves Latin as Latin when no Brazilian name comes', () => {
        expect(classifyGenre(['Salsa', 'Latin'], 'Celia Cruz')).toEqual({ genre: 'Latin', family: null, subgenre: 'Salsa' })
    })
})

describe('F119 REQ-03: one genre per item, for the other genres too', () => {
    it('brings the catalogues\' names to one genre, its subgenre the first other name', () => {
        expect(classifyGenre(['Hard Bop', 'Jazz'], 'Art Blakey')).toEqual({ genre: 'Jazz', family: null, subgenre: 'Hard Bop' })
        expect(classifyGenre(['Soul', 'Funk / Soul'], 'Marvin Gaye').genre).toBe('Soul / Funk')
        expect(classifyGenre(['Hip-Hop/Rap'], 'Nas')).toEqual({ genre: 'Hip Hop', family: null, subgenre: null })
        expect(classifyGenre([], 'x')).toBeNull()
    })

    it('reads the person\'s genres first, then the styles, then the genres read', () => {
        expect(genreOfItem(item(1, 'Queen', ['Rock'], ['Art Rock'])).subgenre).toBe('Art Rock')
        expect(genreOfItem(item(1, 'Queen', ['Rock'], ['Art Rock'], { genresWritten: ['Hard Rock'] })).subgenre).toBe('Hard Rock')
        expect(genreOfItem({ id: 2, artist: 'x' })).toBeNull()
    })

    it('filters and counts by the one genre', () => {
        const items = [item(1, 'Jorge Ben', ['Latin', 'Jazz'], ['Latin Jazz', 'MPB']), item(2, 'Yes', ['Rock'], ['Prog Rock']), { id: 3, artist: 'x' }]
        expect(genreChoices(items)).toEqual([{ genre: 'MPB', count: 1 }, { genre: 'Rock', count: 1 }, { genre: 'none', count: 1 }])
        expect(matchesGenre(items[0], 'Jazz')).toBe(false)
        expect(matchesGenre(items[0], 'MPB')).toBe(true)
    })
})

describe('F119 REQ-04: the Rock section splits in families and subgenres', () => {
    it('groups rock in his family order, each family by subgenre, and every album in one section', () => {
        const items = [
            item(1, 'Ramones', ['Rock'], ['Punk']),
            item(2, 'Cream', ['Rock'], ['Blues Rock']),
            item(3, 'Yes', ['Rock'], ['Prog Rock']),
            item(4, 'Pink Floyd', ['Rock'], ['Psychedelic Rock']),
            item(5, 'Jorge Ben', ['Latin'], ['Samba']),
            item(6, 'Unknown', ['Rock'], [])
        ]
        const groups = groupByGenre(items, () => 10)
        expect(groups.map(group => [group.genre, group.count])).toEqual([['Rock', 5], ['MPB', 1]])
        const rock = groups[0]
        expect(rock.families.map(one => one.family)).toEqual(['roots', 'experimental', 'urgent', 'other'])
        expect(rock.families[1].subgenres.map(one => [one.subgenre, one.items.length])).toEqual([['Psychedelic Rock', 1], ['Progressive Rock', 1]])
        expect(rock.families[1].usd).toBe(20)
        expect(rock.families[3].subgenres).toEqual([{ subgenre: null, items: [items[5]] }])
    })
})
