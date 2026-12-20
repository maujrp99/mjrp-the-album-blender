/**
 * genreFamilies - one genre, one family and one subgenre for each inventory item, from the names the catalogues gave it (F119, S-92).
 *
 * The catalogues name genres their own way: Discogs gives about fifteen genres and hundreds of styles; Apple Music gives one fine name
 * («Hard Rock», «Prog-Rock/Art Rock», «Latin Jazz»). Shown as they come, they make too many sections. The map of genres
 * (shared/content/genreMap.js, the MJRP's spreadsheet of 2026-12-20) brings every name to one genre: Rock, Electronic and Hip Hop split
 * in families and subgenres; Brasil in its families (MPB, Samba, Pop, Bossa Nova, Baião, Soul, Rock with five subgenres); the others are
 * one level.
 *
 * The rules, in order:
 *   1. Brasil: the artist is in a family of Brasil, or a name is only Brazilian (MPB, Samba Rock, Bossa Nova, Baião…). The family is the
 *      artist's, else the first name of a family or of a subgenre of Brasil, else by the kind of the other names (rock, soul, pop), else
 *      MPB. A rap name among them is Hip Hop › Rap Brasileiro instead (the spreadsheet keeps Brazilian rap in Hip Hop).
 *   2. the first name that is a subgenre of Rock, Electronic or Hip Hop → that genre, family and subgenre;
 *   3. the first name that is a family (Trance, House, Techno…) → that genre and family, the subgenre by the artist when the spreadsheet
 *      places the artist in that family;
 *   4. the first name that is a genre → that genre: a split one takes the family and subgenre of the artist, else «Others»; another one
 *      takes, as subgenre, the first name that is not the main name of a genre (Hard Bop in Jazz, Salsa in Latin);
 *   5. else the first name as given; no names → no genre.
 * The names are the ones the person wrote when there are any, else the styles read, then the genres read: the most specific first.
 * Names and artists are compared trimmed, in lower case and without accents.
 */
import { GENRE_MAP } from '@shared/content/genreMap.js'

/** The family of an album of a split genre that no family names. */
export const OTHER_FAMILY = 'other'
/** The genre of Brasil. */
export const BRAZIL = 'brasil'

/** A name to compare: trimmed, lower case, without accents. */
const key = (name) => String(name ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** An artist of the map, without the « *» of a period. */
const artistOf = (written) => ({ artist: key(String(written).replace(/\s*\*$/, '')), qualified: /\s\*$/.test(String(written)) })

function indexMapped(map, into) {
    const { subByName, familyByName, genreByName, artists, genres } = into
    for (const genre of map.mapped) {
        genres.set(genre.id, genre)
        genre.names.forEach(name => { if (!genreByName.has(name)) genreByName.set(name, genre.id) })
        for (const family of genre.families) {
            family.names.forEach(name => { if (!familyByName.has(name)) familyByName.set(name, { genre: genre.id, family: family.id }) })
            family.subgenres.forEach(sub => sub.names.forEach(name => {
                if (!subByName.has(name)) subByName.set(name, { genre: genre.id, family: family.id, subgenre: sub.name })
            }))
        }
    }
    // an artist the spreadsheet placed without a period leads there; one only with a period, in the first place it has
    for (const pass of [false, true]) {
        for (const genre of map.mapped) {
            for (const family of genre.families) {
                for (const sub of family.subgenres) {
                    sub.artists.map(artistOf).forEach(({ artist, qualified }) => {
                        if (qualified === pass && !artists.has(artist)) artists.set(artist, { genre: genre.id, family: family.id, subgenre: sub.name })
                    })
                }
            }
        }
    }
    for (const genre of [...map.mapped, ...map.others]) into.mainNames.add(genre.names[0])
    for (const other of map.others) {
        genres.set(other.id, other)
        other.names.forEach(name => { if (!genreByName.has(name)) genreByName.set(name, other.id) })
    }
}

function indexBrazil(brazil, into) {
    into.genres.set(brazil.id, brazil)
    for (const family of brazil.families) {
        family.names.forEach(name => into.brazilFamilyByName.set(name, family.id))
        ;(family.artists ?? []).map(artistOf).forEach(({ artist }) => into.brazilArtists.set(artist, { family: family.id, subgenre: null }))
        family.subgenres.forEach(sub => {
            sub.names.forEach(name => { if (!into.brazilSubByName.has(name)) into.brazilSubByName.set(name, { family: family.id, subgenre: sub.name }) })
            sub.artists.map(artistOf).forEach(({ artist }) => into.brazilArtists.set(artist, { family: family.id, subgenre: sub.name }))
        })
    }
    const elsewhere = (name) => into.subByName.has(name) || into.familyByName.has(name) || into.genreByName.has(name)
    into.brazilMarkers = new Set([...brazil.names, ...into.brazilFamilyByName.keys(), ...[...into.brazilSubByName.keys()].filter(name => !elsewhere(name))])
}

/** What the classifier reads of a map, built once for each map. */
function indexOf(map) {
    const into = {
        subByName: new Map(), familyByName: new Map(), genreByName: new Map(), artists: new Map(), genres: new Map(), mainNames: new Set(),
        brazilFamilyByName: new Map(), brazilSubByName: new Map(), brazilArtists: new Map(), brazilMarkers: new Set()
    }
    indexMapped(map, into)
    indexBrazil(map.brazil, into)
    return into
}

let current = GENRE_MAP
let index = indexOf(current)

/** The map the app classifies by: the default, or the one the owner published. */
export const genreMapNow = () => current

/**
 * Uses another map (the one the owner published in the Painel); an invalid one keeps the current.
 * @returns {boolean} whether the map was taken
 */
export function useGenreMap(map) {
    if (!map || !Array.isArray(map.mapped) || !Array.isArray(map.others) || !map.brazil || !Array.isArray(map.brazil.families)) return false
    current = map
    index = indexOf(map)
    return true
}

/** The first family or subgenre of Brasil the names give (for an artist of the map, only a subgenre of the artist's family). */
function brazilByNames(keys, byArtist) {
    for (const name of keys) {
        const sub = index.brazilSubByName.get(name)
        if (sub && (!byArtist || byArtist.family === sub.family)) return sub
        const family = byArtist ? null : index.brazilFamilyByName.get(name)
        if (family) return { family, subgenre: null }
    }
    return null
}

/** The family of Brasil by the kind of the other names: rock, soul, pop, else MPB. */
function brazilByKind(keys) {
    const kinds = keys.map(name => index.subByName.get(name)?.genre ?? index.familyByName.get(name)?.genre ?? index.genreByName.get(name))
    const family = kinds.includes('rock') ? 'br-rock' : kinds.includes('soul') ? 'br-soul' : kinds.includes('pop') ? 'br-pop' : 'br-mpb'
    return { family, subgenre: null }
}

/** The family of Brasil for an album of Brasil (rule 1): the artist's subgenre, else the names, else the artist's family, else the kind. */
function brazilPlace(keys, byArtist) {
    if (byArtist?.subgenre) return byArtist
    return brazilByNames(keys, byArtist) ?? byArtist ?? brazilByKind(keys)
}

const isRap = (name) => index.subByName.get(name)?.genre === 'hiphop' || index.genreByName.get(name) === 'hiphop'

/** Rules 3 to 5, for an album that is not of Brasil and whose names name no subgenre. */
function byFamilyOrGenre(list, keys, byArtist) {
    const family = keys.map(name => index.familyByName.get(name)).find(Boolean)
    if (family) return { ...family, subgenre: byArtist && byArtist.family === family.family ? byArtist.subgenre : null }
    const at = keys.findIndex(name => index.genreByName.has(name))
    if (at < 0) return { genre: list[0].trim(), family: null, subgenre: null }
    const genre = index.genreByName.get(keys[at])
    if (index.genres.get(genre)?.families) return byArtist && byArtist.genre === genre ? { ...byArtist } : { genre, family: OTHER_FAMILY, subgenre: null }
    const other = list.find((name, i) => !index.mainNames.has(keys[i]))
    return { genre, family: null, subgenre: other ? other.trim() : null }
}

/**
 * The genre, the family and the subgenre of an item, from its names.
 * @param {string[]} names - the person's names, else the styles then the genres read; most specific first
 * @param {string} [artist] - the item's artist
 * @returns {{ genre: string, family: string|null, subgenre: string|null } | null} `genre` is the id of the map's genre (rock, brasil,
 *   jazz…) or, for a name the map does not know, the name as given; null with no names
 */
export function classifyGenre(names, artist) {
    const list = (Array.isArray(names) ? names : []).filter(name => typeof name === 'string' && name.trim())
    if (list.length === 0) return null
    const keys = list.map(key)
    const who = key(artist)
    const byBrazilArtist = index.brazilArtists.get(who)
    if (byBrazilArtist || keys.some(name => index.brazilMarkers.has(name))) {
        const rap = keys.some(isRap) ? index.subByName.get('rap brasileiro') : null
        return rap ? { ...rap } : { genre: BRAZIL, ...brazilPlace(keys, byBrazilArtist) }
    }
    const sub = keys.map(name => index.subByName.get(name)).find(Boolean)
    return sub ? { ...sub } : byFamilyOrGenre(list, keys, index.artists.get(who))
}

/** The name of a genre in a language: the map's, else the id as given (a name the map does not know). */
export function genreLabel(genre, locale = 'en') {
    const known = index.genres.get(genre)
    return known ? (known.name[locale] ?? known.name.en) : genre
}

/** The families of a split genre (Rock, Electronic, Hip Hop, Brasil), in the map's order; none for the others. */
export function familiesOf(genre) {
    return (index.genres.get(genre)?.families ?? []).map(family => family.id)
}

function familyFound(family) {
    for (const genre of index.genres.values()) {
        const found = (genre.families ?? []).find(one => one.id === family)
        if (found) return found
    }
    return null
}

/** The name of a family in a language; null for «Others» and for a family the map does not know. */
export function familyLabel(family, locale = 'en') {
    const found = familyFound(family)
    return found ? (found.name[locale] ?? found.name.en) : null
}

/** The subgenres of a family, in the map's order. */
export const subgenresOf = (family) => (familyFound(family)?.subgenres ?? []).map(sub => sub.name)
