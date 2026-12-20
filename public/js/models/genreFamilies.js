/**
 * genreFamilies - one genre, one family and one subgenre for each inventory item, from the names the catalogues gave it (F119, S-92;
 * the rules of F124).
 *
 * The catalogues name genres their own way (Wikipedia «Trip hop, electronica»; Discogs «Electronic / Trip Hop, Downtempo»; Apple Music
 * «Prog-Rock/Art Rock»). The map of genres (shared/content/genreMap.js, the MJRP's spreadsheet of 2026-12-20) brings every name to one
 * genre: Rock, Electronic and Hip Hop split in families and subgenres; Brasil in its families (MPB, Samba, Pop, Bossa Nova, Baião,
 * Soul, Rock with five subgenres); the others are one level.
 *
 * The rules, in order (F124: the MJRP's examples win, and the first name leads):
 *   1. the artist is an example of the spreadsheet → one of the places the spreadsheet gives the artist: the first place whose
 *      subgenre or family a name of the album names, else the artist's first place (a place without a period before one with it).
 *   2. else the first name the map knows LEADS: a subgenre → that subgenre; a family → that family, and a later name may pick a
 *      subgenre of it; a genre → that genre, and a later name may pick a subgenre or a family of it (a split genre with none is
 *      «Others»; a one-level genre takes as subgenre the first name that is not the main name of a genre); a name only of Brasil
 *      (MPB, Samba Rock, Bossa Nova…) → Brasil, its family by the names, else by the kind of the other names (rock, soul, pop), else MPB;
 *      Hip Hop with a name only of Brasil after it is Hip Hop › Rap Brasileiro (the spreadsheet keeps Brazilian rap in Hip Hop).
 *   3. else the first name as given; no names → no genre.
 * A name the map does not know as it is written counts by the longest name of the map it ends with, else inside it, word by word
 * («political hip-hop» is Hip Hop, «baroque pop» is Pop). Names and artists are compared in lower case, without accents, with «-» and «/» as spaces; artists
 * also without punctuation («Racionais MC's» is «Racionais MCs»).
 */
import { GENRE_MAP } from '@shared/content/genreMap.js'

/** The family of an album of a split genre that no family names. */
export const OTHER_FAMILY = 'other'
/** The genre of Brasil. */
export const BRAZIL = 'brasil'

/** A name to compare: lower case, without accents, «-» «/» «_» as spaces, one space between words. */
const key = (name) => String(name ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-/_]+/g, ' ').replace(/\s+/g, ' ').trim()
/** An artist to compare: as a name, and without punctuation. */
const artistKey = (name) => key(String(name ?? '').replace(/[^\p{L}\p{N}\s&-]/gu, ''))
/** An artist of the map, without the « *» of a period. */
const artistOf = (written) => ({ artist: artistKey(String(written).replace(/\s*\*$/, '')), qualified: /\s\*$/.test(String(written)) })

const keep = (byName, name, value) => { const k = key(name); if (k && !byName.has(k)) byName.set(k, value) }

function addPlace(places, written, place) {
    const { artist, qualified } = artistOf(written)
    if (!artist) return
    const list = places.get(artist) ?? []
    if (!list.some(one => one.family === place.family && one.subgenre === place.subgenre)) list.push({ ...place, qualified })
    places.set(artist, list)
}

function indexMapped(map, into) {
    const { subByName, familyByName, genreByName, places, genres } = into
    for (const genre of map.mapped) {
        genres.set(genre.id, genre)
        genre.names.forEach(name => keep(genreByName, name, genre.id))
        for (const family of genre.families) {
            family.names.forEach(name => keep(familyByName, name, { genre: genre.id, family: family.id }))
            for (const sub of family.subgenres) {
                const place = { genre: genre.id, family: family.id, subgenre: sub.name }
                sub.names.forEach(name => keep(subByName, name, place))
                sub.artists.forEach(written => addPlace(places, written, place))
            }
        }
    }
    for (const genre of [...map.mapped, ...map.others]) into.mainNames.add(key(genre.names[0]))
    for (const other of map.others) {
        genres.set(other.id, other)
        other.names.forEach(name => keep(genreByName, name, other.id))
    }
}

function indexBrazil(brazil, into) {
    into.genres.set(brazil.id, brazil)
    const ofBrazil = new Map()
    for (const family of brazil.families) {
        family.names.forEach(name => keep(ofBrazil, name, { genre: BRAZIL, family: family.id, subgenre: null }))
        ;(family.artists ?? []).forEach(written => addPlace(into.places, written, { genre: BRAZIL, family: family.id, subgenre: null }))
        for (const sub of family.subgenres) {
            const place = { genre: BRAZIL, family: family.id, subgenre: sub.name }
            sub.names.forEach(name => keep(ofBrazil, name, place))
            sub.artists.forEach(written => addPlace(into.places, written, place))
        }
    }
    brazil.names.forEach(name => keep(ofBrazil, name, { genre: BRAZIL, family: null, subgenre: null }))
    into.brazilByName = ofBrazil
    // a name of Brasil that another genre also has (rock, pop, soul, metal) is that genre's; the rest lead to Brasil
    const elsewhere = (name) => into.subByName.has(name) || into.familyByName.has(name) || into.genreByName.has(name)
    into.brazilOnly = new Map([...ofBrazil].filter(([name]) => !elsewhere(name)))
}

/** What the classifier reads of a map, built once for each map. */
function indexOf(map) {
    const into = {
        subByName: new Map(), familyByName: new Map(), genreByName: new Map(), places: new Map(), genres: new Map(), mainNames: new Set(),
        brazilByName: new Map(), brazilOnly: new Map()
    }
    indexMapped(map, into)
    indexBrazil(map.brazil, into)
    into.known = [...new Set([...into.subByName.keys(), ...into.familyByName.keys(), ...into.genreByName.keys(), ...into.brazilOnly.keys()])]
        .sort((a, b) => b.length - a.length)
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

const isKnown = (name) => index.subByName.has(name) || index.familyByName.has(name) || index.genreByName.has(name) || index.brazilOnly.has(name)

/**
 * A name as the map knows it: as written; else the longest name of the map it ends with («baroque pop» is Pop, «political hip hop» is
 * Hip Hop: the last words say what kind it is); else the longest name of the map inside it, word by word; null when none.
 */
function known(name) {
    if (isKnown(name)) return name
    const padded = ` ${name} `
    return index.known.find(one => padded.endsWith(` ${one} `)) ?? index.known.find(one => padded.includes(` ${one} `)) ?? null
}

/** What one name says: { level: 'sub' | 'family' | 'genre', genre, family, subgenre }, or null. */
function readName(name) {
    const brazil = index.brazilOnly.get(name)
    if (brazil) return { level: brazil.subgenre ? 'sub' : brazil.family ? 'family' : 'genre', ...brazil }
    const sub = index.subByName.get(name)
    if (sub) return { level: 'sub', ...sub }
    const family = index.familyByName.get(name)
    if (family) return { level: 'family', ...family, subgenre: null }
    const genre = index.genreByName.get(name)
    return genre ? { level: 'genre', genre, family: null, subgenre: null } : null
}

/** Whether a name names a place: its subgenre, or its family. */
function names(place, name) {
    const found = known(name) ?? name
    const read = place.genre === BRAZIL ? index.brazilByName.get(name) ?? index.brazilByName.get(found) : readName(found)
    if (!read || read.genre !== place.genre) return false
    return read.subgenre ? read.subgenre === place.subgenre : read.family === place.family && Boolean(read.family)
}

/** Rule 1: the artist's place the album's names point to, else the artist's first place. */
function byArtist(places, keys) {
    const ordered = [...places.filter(one => !one.qualified), ...places.filter(one => one.qualified)]
    for (const name of keys) {
        const place = ordered.find(one => names(one, name))
        if (place) return place
    }
    return ordered[0]
}

/** The family of Brasil by the names, else by the kind of the other names: rock, soul, pop, else MPB. */
function brazilPlace(keys) {
    for (const name of keys) {
        const read = index.brazilByName.get(name)
        if (read?.family) return read
    }
    const kinds = keys.map(name => readName(name)?.genre)
    const family = kinds.includes('rock') ? 'br-rock' : kinds.includes('soul') ? 'br-soul' : kinds.includes('pop') ? 'br-pop' : 'br-mpb'
    return { genre: BRAZIL, family, subgenre: null }
}

/** A later name that refines the lead: a subgenre of its family, or of its genre, or a family of its genre. */
function refine(lead, reads) {
    const inFamily = reads.find(read => read.level === 'sub' && read.family === lead.family)
    if (lead.level === 'family') return inFamily ?? lead
    return reads.find(read => read.level === 'sub' && read.genre === lead.genre) ?? reads.find(read => read.level === 'family' && read.genre === lead.genre)
}

/** Rule 2 for a lead that is a genre or a family. */
function fromLead(lead, reads, list, keys) {
    if (lead.genre === BRAZIL) return brazilPlace(keys)
    if (lead.genre === 'hiphop' && reads.some(read => read.genre === BRAZIL)) return index.subByName.get('rap brasileiro') ?? lead
    const better = refine(lead, reads)
    if (better) return better
    if (index.genres.get(lead.genre)?.families) return { genre: lead.genre, family: OTHER_FAMILY, subgenre: null }
    const other = list.find((name, i) => !index.mainNames.has(keys[i]))
    return { genre: lead.genre, family: null, subgenre: other ? other.trim() : null }
}

const placeOf = ({ genre, family, subgenre }) => ({ genre, family, subgenre })

/**
 * The genre, the family and the subgenre of an item, from its names.
 * @param {string[]} names - the person's names, else the names read; the order of the catalogue
 * @param {string} [artist] - the item's artist
 * @returns {{ genre: string, family: string|null, subgenre: string|null } | null} `genre` is the id of the map's genre (rock, brasil,
 *   jazz…) or, for a name the map does not know, the name as given; null with no names and no artist of the map
 */
export function classifyGenre(names, artist) {
    const list = (Array.isArray(names) ? names : []).filter(name => typeof name === 'string' && name.trim())
    const keys = list.map(key)
    const places = index.places.get(artistKey(artist))
    if (places) return placeOf(byArtist(places, keys))
    if (list.length === 0) return null
    const reads = keys.map(name => { const found = known(name); return found ? readName(found) : null }).filter(Boolean)
    const lead = reads[0]
    if (!lead) return { genre: list[0].trim(), family: null, subgenre: null }
    if (lead.level === 'sub') return placeOf(lead)
    return placeOf(fromLead(lead, reads.slice(1), list, keys))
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
