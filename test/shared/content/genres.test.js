/**
 * F120 (S-93): the one check of the map of genres the owner publishes from the Painel (`published/genres`), which the repository
 * runs before writing and the site again on reading. The map of the code passes as it is; names are stored as the classifier
 * compares them; a part that does not pass refuses the whole map and says where.
 */
import { describe, expect, it } from 'vitest'
import { GENRE_MAP } from '../../../shared/content/genreMap.js'
import {
    GENRES_ID, GENRES_SCHEMA_VERSION, buildGenresSave, changedParts, readGenresDocument, sameGenreMap, validateGenreMap, withCodeAdditions
} from '../../../shared/content/genres.js'

const copy = () => JSON.parse(JSON.stringify(GENRE_MAP))

describe('the map of genres (F120)', () => {
    it('the map of the code passes and comes back the same', () => {
        const checked = validateGenreMap(GENRE_MAP)
        expect(checked.ok).toBe(true)
        expect(sameGenreMap(checked.value, GENRE_MAP)).toBe(true)
        expect(GENRES_ID).toBe('genres')
    })

    it('names are stored trimmed, in lower case, without accents and once; texts are trimmed; an artist keeps its « *»', () => {
        const map = copy()
        map.mapped[0].families[0].subgenres[0] = { name: '  Blues Rock ', names: [' Blues Rock', 'blues rock', 'Baião'], artists: ['Cream', 'Queen   *'] }
        const sub = validateGenreMap(map).value.mapped[0].families[0].subgenres[0]
        expect(sub).toEqual({ name: 'Blues Rock', names: ['blues rock', 'baiao'], artists: ['Cream', 'Queen *'] })
    })

    it('refuses, and says where: an empty name, a family with no name, the same subgenre twice, the same id twice', () => {
        const empty = copy(); const at = empty.mapped[0].families[1].subgenres[0].names.push('  ') - 1
        expect(validateGenreMap(empty)).toEqual({ ok: false, reason: 'bad_text', where: `mapped[0].families[1].subgenres[0].names[${at}]` })
        const unnamed = copy(); unnamed.mapped[1].families[0].name.pt = ''
        expect(validateGenreMap(unnamed)).toMatchObject({ ok: false, where: 'mapped[1].families[0].name.pt' })
        const twice = copy(); twice.mapped[0].families[0].subgenres.push({ name: 'blues rock', names: [], artists: [] })
        expect(validateGenreMap(twice)).toMatchObject({ ok: false, reason: 'same_subgenre' })
        const sameId = copy(); sameId.others[0].id = 'rock'
        expect(validateGenreMap(sameId)).toMatchObject({ ok: false, reason: 'same_id', where: 'others[0].id' })
        const noFamily = copy(); noFamily.mapped[0].families = []
        expect(validateGenreMap(noFamily)).toMatchObject({ ok: false, reason: 'no_family' })
    })

    it('Brasil keeps its id and the four families the classifier names by id', () => {
        const renamed = copy(); renamed.brazil.id = 'brazil'
        expect(validateGenreMap(renamed)).toMatchObject({ ok: false, where: 'brazil.id' })
        const without = copy(); without.brazil.families = without.brazil.families.filter((family) => family.id !== 'br-rock')
        expect(validateGenreMap(without)).toEqual({ ok: false, reason: 'fixed_family', where: 'brazil.families.br-rock' })
        const lessSamba = copy(); lessSamba.brazil.families = lessSamba.brazil.families.filter((family) => family.id !== 'br-samba')
        expect(validateGenreMap(lessSamba).ok).toBe(true)
    })

    it('reads the stored document only at its schema version, and a save is the next rev with the parts that changed', () => {
        expect(readGenresDocument({ _schemaVersion: 2, rev: 1, map: GENRE_MAP })).toEqual({ ok: false, reason: 'schema_version' })
        expect(readGenresDocument({ _schemaVersion: GENRES_SCHEMA_VERSION, rev: 4, map: GENRE_MAP })).toMatchObject({ ok: true, rev: 4 })
        const map = copy(); map.others.pop()
        const first = buildGenresSave(null, validateGenreMap(map).value, GENRE_MAP)
        expect(first.data).toMatchObject({ _schemaVersion: 1, rev: 1 })
        expect(first.changed).toEqual(['others'])
        const next = buildGenresSave(first.data, validateGenreMap(GENRE_MAP).value, GENRE_MAP)
        expect(next.data.rev).toBe(2)
        expect(changedParts(first.data.map, next.data.map)).toEqual(['others'])
    })

    it('a map published before the code got more artists gets them added, and nothing it has is removed or changed', () => {
        const published = copy()
        const blues = published.mapped[0].families[0].subgenres[0]
        blues.artists = blues.artists.filter((artist) => artist !== 'The Black Keys')
        blues.artists.push('Rory Gallagher')
        published.others.pop()
        const { map, added, count } = withCodeAdditions(published, GENRE_MAP)
        expect(added).toEqual({ genres: 1, families: 0, subgenres: 0, names: 0, artists: 1 })
        expect(count).toBe(2)
        expect(map.mapped[0].families[0].subgenres[0].artists).toContain('The Black Keys')
        expect(map.mapped[0].families[0].subgenres[0].artists).toContain('Rory Gallagher')
        expect(validateGenreMap(map).ok).toBe(true)
        // an artist the owner marked « *» (or not) is the same artist: nothing is added for it
        const starred = copy(); starred.mapped[0].families[0].subgenres[0].artists[0] += ' *'
        expect(withCodeAdditions(starred, GENRE_MAP).count).toBe(0)
        expect(withCodeAdditions(GENRE_MAP, GENRE_MAP).count).toBe(0)
    })
})
