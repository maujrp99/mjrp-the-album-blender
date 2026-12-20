/**
 * genreFamilies - one genre and one subgenre for each inventory item, from the names the catalogues gave it (F119, S-92).
 *
 * The catalogues name genres their own way: Discogs gives about fifteen genres and hundreds of styles; Apple Music gives one fine name
 * («Hard Rock», «Prog-Rock/Art Rock», «Latin Jazz»). Shown as they come, they make too many sections. This table brings every name to
 * one genre; rock, most of the MJRP's collection, splits in his six families and 27 subgenres (his map of 2026-12-20 01:02); a Brazilian
 * name wins over Latin and Jazz (his message of 00:51: «Jorge Ben é MPB»).
 *
 * The rules:
 *   1. a Brazilian name among the names → genre MPB, its subgenre that name;
 *   2. else the first name that is one of the 27 rock subgenres → genre Rock, its family and subgenre;
 *   3. else the first name that is one of the known genres → that genre (its subgenre: the first name that is not a broad one, as given);
 *      a rock genre with no subgenre takes the subgenre of the artist, when the MJRP named the artist in his map; else «Other rock»;
 *   4. else the first name as given; no names → no genre.
 * The names are the ones the person wrote when there are any, else the styles read, then the genres read: the most specific first.
 */

/** The genre of the Brazilian names (rule 1). */
export const BRAZIL_GENRE = 'MPB'
/** The genre split in families (rule 2). */
export const ROCK_GENRE = 'Rock'
/** The family of a rock album none of the 27 subgenres names. */
export const OTHER_ROCK = 'other'

/** The six families of rock, in the MJRP's order, then the one of the rest. */
export const ROCK_FAMILIES = Object.freeze(['roots', 'heavy', 'experimental', 'melodic', 'urgent', 'alternative', OTHER_ROCK])

/**
 * The 27 subgenres: [the name shown, its family, the catalogues' names that mean it (lower case), the artists the MJRP placed there].
 * An artist he placed in more than one goes where he placed them first without a period (Queen: Hard Rock; U2: Arena Rock).
 */
const SUBGENRES = [
    ['Blues Rock', 'roots', ['blues rock', 'blues-rock', 'electric blues rock'], ['cream', 'jimi hendrix', 'the jimi hendrix experience', 'free', 'humble pie', 'grand funk railroad']],
    ['Folk Rock / Roots Rock', 'roots', ['folk rock', 'folk-rock', 'roots rock', 'swamp rock', 'americana'], ['bob dylan', 'the band', 'neil young', 'neil young & crazy horse', 'creedence clearwater revival']],
    ['Country Rock', 'roots', ['country rock'], ['the byrds', 'the flying burrito brothers', 'eagles']],
    ['Southern Rock', 'roots', ['southern rock'], ['the allman brothers band', 'lynyrd skynyrd', 'zz top', 'the marshall tucker band']],
    ['Heartland Rock', 'roots', ['heartland rock', 'american trad rock'], ['bruce springsteen', 'tom petty', 'tom petty and the heartbreakers', 'tom petty & the heartbreakers', 'bob seger', 'bob seger & the silver bullet band']],
    ['Funk Rock', 'roots', ['funk rock'], ['funkadelic', 'sly & the family stone', 'sly and the family stone', 'war', 'red hot chili peppers']],
    ['Hard Rock', 'heavy', ['hard rock'], ['led zeppelin', 'deep purple', 'ac/dc', 'thin lizzy', 'ufo', 'queen']],
    ['Heavy Metal', 'heavy', ['heavy metal', 'metal', 'thrash', 'speed metal', 'doom metal', 'nwobhm', 'power metal'], ['black sabbath', 'iron maiden', 'judas priest', 'metallica']],
    ['Stoner Rock', 'heavy', ['stoner rock', 'stoner metal', 'desert rock'], ['kyuss', 'queens of the stone age', 'sleep']],
    ['Arena Rock / AOR', 'heavy', ['arena rock', 'aor', 'album rock'], ['boston', 'journey', 'foreigner', 'u2']],
    ['Alternative Metal / Rap Metal', 'heavy', ['alternative metal', 'nu metal', 'rap metal', 'funk metal', 'rap rock'], ['rage against the machine', 'faith no more', 'tool']],
    ['Psychedelic Rock', 'experimental', ['psychedelic rock', 'psychedelic', 'acid rock'], ['the doors', 'jefferson airplane']],
    ['Progressive Rock', 'experimental', ['prog rock', 'progressive rock', 'prog-rock/art rock', 'prog-rock', 'symphonic rock', 'canterbury scene'], ['pink floyd', 'yes', 'king crimson', 'genesis', 'camel']],
    ['Art Rock', 'experimental', ['art rock'], ['the velvet underground', 'david bowie', 'roxy music', 'talking heads', 'peter gabriel']],
    ['Glam Rock', 'experimental', ['glam', 'glam rock'], ['t. rex', 't.rex', 'slade']],
    ['Jazz-Rock / Fusion', 'experimental', ['jazz-rock', 'jazz rock', 'fusion'], ['steely dan', 'chicago', 'traffic', 'santana']],
    ['Pop Rock', 'melodic', ['pop rock', 'pop/rock', 'power pop', 'beat', 'merseybeat'], ['the beatles', 'elton john', 'fleetwood mac', 'the police']],
    ['Soft Rock', 'melodic', ['soft rock', 'yacht rock'], ['carole king', 'toto']],
    ['Garage Rock / Proto-Punk', 'urgent', ['garage rock', 'garage', 'proto-punk', 'proto punk'], ['the sonics', 'the stooges', 'iggy and the stooges', 'mc5']],
    ['Punk Rock', 'urgent', ['punk', 'punk rock', 'pop punk'], ['ramones', 'the clash', 'sex pistols']],
    ['Post-Punk', 'urgent', ['post-punk', 'post punk', 'goth rock', 'gothic rock'], ['joy division', 'the cure']],
    ['New Wave', 'urgent', ['new wave'], ['blondie', 'the cars', 'devo']],
    ['Alternative Rock', 'alternative', ['alternative rock', 'alternative', 'college rock', 'adult alternative'], ['r.e.m.', 'radiohead', "jane's addiction", 'pixies']],
    ['Grunge', 'alternative', ['grunge'], ['nirvana', 'pearl jam', 'soundgarden', 'alice in chains']],
    ['Indie Rock', 'alternative', ['indie rock', 'noise rock', 'noise', 'madchester', 'lo-fi'], ['the smiths', 'sonic youth', 'the stone roses', 'the strokes', 'arctic monkeys']],
    ['Britpop', 'alternative', ['britpop', 'brit pop'], ['oasis', 'blur', 'pulp']],
    ['Shoegaze / Dream Pop', 'alternative', ['shoegaze', 'dream pop'], ['my bloody valentine', 'slowdive', 'cocteau twins']]
]

const SUBGENRE_BY_NAME = new Map()
const SUBGENRE_BY_ARTIST = new Map()
for (const [subgenre, family, names, artists] of SUBGENRES) {
    names.forEach(name => SUBGENRE_BY_NAME.set(name, { subgenre, family }))
    artists.forEach(artist => { if (!SUBGENRE_BY_ARTIST.has(artist)) SUBGENRE_BY_ARTIST.set(artist, { subgenre, family }) })
}

/** The 27 subgenres of a family, in the MJRP's order. */
export const subgenresOf = (family) => SUBGENRES.filter(row => row[1] === family).map(row => row[0])

/** The Brazilian names (rule 1), without accents (the names are compared without them): Discogs files Brazilian music under Latin, and says it in the styles. */
const BRAZIL_NAMES = new Set([
    'mpb', 'brazilian', 'brazilian music', 'musica brasileira', 'musica popular brasileira', 'bossa nova', 'bossanova', 'samba', 'samba rock', 'samba-rock',
    'samba-cancao', 'sambalanco', 'pagode', 'tropicalia', 'baiao', 'forro', 'choro', 'axe', 'frevo', 'sertanejo'
])

/** The known genres (rule 3): the catalogues' names, lower case, to the one genre shown. */
const GENRE_BY_NAME = new Map([
    ...['rock', 'rock & roll', "rock 'n' roll", 'rock and roll', 'classic rock', 'hard rock', 'metal', 'punk', 'alternative', 'indie rock', 'grunge'].map(name => [name, ROCK_GENRE]),
    ...['funk / soul', 'funk/soul', 'soul', 'r&b/soul', 'r&b', 'funk', 'disco', 'motown', 'neo-soul'].map(name => [name, 'Soul / Funk']),
    ...['jazz', 'vocal jazz', 'bebop', 'cool jazz', 'hard bop', 'smooth jazz', 'contemporary jazz'].map(name => [name, 'Jazz']),
    ...['blues', 'chicago blues', 'delta blues', 'electric blues'].map(name => [name, 'Blues']),
    ...['pop', 'vocal', 'adult contemporary', 'singer/songwriter', 'easy listening'].map(name => [name, 'Pop']),
    ...['electronic', 'dance', 'electronica', 'house', 'techno', 'ambient', 'synth-pop'].map(name => [name, 'Electronic']),
    ...['hip hop', 'hip-hop', 'hip-hop/rap', 'rap'].map(name => [name, 'Hip Hop']),
    ...['classical', 'opera', 'orchestral'].map(name => [name, 'Classical']),
    ...['latin', 'latin jazz', 'salsa', 'latino', 'pop latino', 'bolero'].map(name => [name, 'Latin']),
    ...['reggae', 'ska', 'dub'].map(name => [name, 'Reggae']),
    ...['folk', 'folk, world, & country', 'country', 'world', 'bluegrass'].map(name => [name, 'Folk / Country']),
    ...['stage & screen', 'soundtrack', 'original score'].map(name => [name, 'Soundtrack'])
])

/** The broad names: they say the genre, never a subgenre. */
const BROAD_NAMES = new Set(['rock', 'rock & roll', "rock 'n' roll", 'rock and roll', 'classic rock', 'funk / soul', 'funk/soul', 'r&b/soul', 'hip hop', 'hip-hop',
    'hip-hop/rap', 'folk, world, & country', 'stage & screen', 'electronic', 'classical', 'latin', 'pop', 'jazz', 'blues', 'reggae', 'soundtrack'])

/** A name to compare: trimmed, lower case, without accents. */
const key = (name) => String(name).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const artistKey = (artist) => key(artist ?? '').replace(/^the\s+/, 'the ')

/**
 * The genre, the family (rock only) and the subgenre of an item, from its names.
 * @param {string[]} names - the person's names, else the styles then the genres read; most specific first
 * @param {string} [artist] - the item's artist, for a rock album with no subgenre
 * @returns {{ genre: string, family: string|null, subgenre: string|null } | null} null with no names
 */
export function classifyGenre(names, artist) {
    const list = (Array.isArray(names) ? names : []).filter(name => typeof name === 'string' && name.trim())
    if (list.length === 0) return null
    const brazilian = list.find(name => BRAZIL_NAMES.has(key(name)))
    if (brazilian) return { genre: BRAZIL_GENRE, family: null, subgenre: brazilian.trim() }
    const rockName = list.find(name => SUBGENRE_BY_NAME.has(key(name)))
    if (rockName) {
        const { subgenre, family } = SUBGENRE_BY_NAME.get(key(rockName))
        return { genre: ROCK_GENRE, family, subgenre }
    }
    const known = list.find(name => GENRE_BY_NAME.has(key(name)))
    const genre = known ? GENRE_BY_NAME.get(key(known)) : list[0].trim()
    if (genre === ROCK_GENRE) {
        const byArtist = SUBGENRE_BY_ARTIST.get(artistKey(artist))
        return byArtist ? { genre, family: byArtist.family, subgenre: byArtist.subgenre } : { genre, family: OTHER_ROCK, subgenre: null }
    }
    const other = list.find(name => key(name) !== key(genre) && !BROAD_NAMES.has(key(name)))
    return { genre, family: null, subgenre: other ? other.trim() : null }
}
