/**
 * genreMap - the map of genres of the inventory (F119, S-92): the default the app classifies every album by, and the shape the
 * Painel's genre section edits and publishes (the published map goes over this one).
 *
 *   mapped   the genres split in families and subgenres: Rock (6 families, 27 subgenres), Electronic (7, 36) and Hip Hop (6, 22),
 *            from the MJRP's spreadsheet of 2026-12-20 (TAB Genres Subgenres Maps 1.xlsx, the updated version): each family with its names in English and
 *            Portuguese, each subgenre with the catalogues' names that mean it (lower case, no accent; written by the agent) and the
 *            reference artists of the spreadsheet (an artist ending in « *»: the spreadsheet gave it with a period or a phase, «U2 (The
 *            Joshua Tree)», so the artist leads there only when no place without « *» exists)
 *   brazil   Brasil, with the families of his message of 2026-12-20 01:25 (MPB, Samba, Pop, Bossa Nova, Baião, Soul and Rock; Rock with
 *            Pop Rock, Samba Rock, Metal, Mangue-Rock and Alternativo/Indie); its artists are a first list of the agent, revisable
 *   others   the other genres, one level, with the catalogues' names that mean them
 * Pure data: no code, no browser (test/architecture/coreStaysPortable.test.js).
 */
export const GENRE_MAP = {
    "version": 1,
    "source": "MJRP, 2026-12-20: TAB Genres Subgenres Maps 1.xlsx, the updated version (Rock, Electronic, Hip Hop) and the Brasil families of his message of 01:25",
    "mapped": [
        { "id": "rock", "name": {"en": "Rock", "pt": "Rock"}, "names": ["rock", "rock & roll", "rock 'n' roll", "rock and roll", "classic rock"], "families": [
            { "id": "rock-raizes", "name": {"en": "Roots, Blues and American Grooves", "pt": "Raízes, Blues e Grooves Americanos"}, "names": [], "subgenres": [
                {"name": "Blues Rock", "names": ["blues rock", "blues-rock"], "artists": ["Cream", "Jimi Hendrix", "Free", "Humble Pie", "Grand Funk Railroad", "The Black Keys", "The Black Crowes"]},
                {"name": "Folk Rock / Roots Rock (incl. Swamp Rock)", "names": ["folk rock", "folk-rock", "roots rock", "swamp rock", "americana"], "artists": ["Bob Dylan", "The Band", "Neil Young", "Creedence Clearwater Revival", "Dire Straits", "The Black Crowes *", "Grateful Dead"]},
                {"name": "Country Rock", "names": ["country rock"], "artists": ["The Byrds", "The Flying Burrito Brothers", "Eagles", "Grateful Dead"]},
                {"name": "Southern Rock", "names": ["southern rock"], "artists": ["The Allman Brothers Band", "Lynyrd Skynyrd", "ZZ Top", "The Marshall Tucker Band", "The Black Crowes"]},
                {"name": "Heartland Rock", "names": ["heartland rock", "american trad rock"], "artists": ["Bruce Springsteen", "Tom Petty", "Bob Seger"]},
                {"name": "Funk Rock", "names": ["funk rock"], "artists": ["Funkadelic", "Sly & the Family Stone", "War", "Red Hot Chili Peppers"]}
            ] },
            { "id": "rock-peso", "name": {"en": "Weight, Riffs and Stadiums", "pt": "Peso, Riffs e Estádios"}, "names": [], "subgenres": [
                {"name": "Hard Rock", "names": ["hard rock"], "artists": ["Led Zeppelin", "Deep Purple", "AC/DC", "Thin Lizzy", "UFO", "Queen *", "Uriah Heep"]},
                {"name": "Heavy Metal", "names": ["heavy metal", "metal", "thrash", "speed metal", "doom metal", "nwobhm", "power metal", "black metal", "death metal"], "artists": ["Black Sabbath", "Iron Maiden", "Judas Priest", "Metallica"]},
                {"name": "Stoner Rock", "names": ["stoner rock", "stoner metal", "desert rock"], "artists": ["Kyuss", "Queens of the Stone Age", "Sleep"]},
                {"name": "Arena Rock / Album-Oriented Rock (AOR)", "names": ["arena rock", "aor", "album rock"], "artists": ["Boston", "Journey", "Foreigner", "U2 *"]},
                {"name": "Alternative Metal / Rap Metal", "names": ["alternative metal", "nu metal", "rap metal", "funk metal", "rap rock"], "artists": ["Rage Against the Machine", "Faith No More", "Tool"]}
            ] },
            { "id": "rock-experimentacao", "name": {"en": "Experimentation, Concept and Technique", "pt": "Experimentação, Conceito e Técnica"}, "names": [], "subgenres": [
                {"name": "Psychedelic Rock", "names": ["psychedelic rock", "psychedelic", "acid rock"], "artists": ["The Doors", "Jefferson Airplane", "The Beatles *", "Pink Floyd *", "Grateful Dead"]},
                {"name": "Progressive Rock (Prog)", "names": ["prog rock", "progressive rock", "prog-rock/art rock", "prog-rock", "symphonic rock", "canterbury scene"], "artists": ["Pink Floyd", "Yes", "King Crimson", "Genesis", "Camel", "Uriah Heep *"]},
                {"name": "Art Rock", "names": ["art rock"], "artists": ["The Velvet Underground", "David Bowie", "Roxy Music", "Talking Heads", "Peter Gabriel", "Queen *"]},
                {"name": "Glam Rock", "names": ["glam", "glam rock"], "artists": ["David Bowie", "T. Rex", "Roxy Music", "Slade"]},
                {"name": "Jazz-Rock / Fusion", "names": ["jazz-rock", "jazz rock", "fusion"], "artists": ["Steely Dan", "Chicago", "Traffic", "Santana *"]}
            ] },
            { "id": "rock-melodia", "name": {"en": "Melody, Radio and Studio Polish", "pt": "Melodia, Rádio e Polimento de Estúdio"}, "names": [], "subgenres": [
                {"name": "Pop Rock", "names": ["pop rock", "pop/rock", "power pop", "beat", "merseybeat"], "artists": ["The Beatles", "Elton John", "Fleetwood Mac", "The Police", "Dire Straits"]},
                {"name": "Soft Rock (incl. Yacht Rock)", "names": ["soft rock", "yacht rock"], "artists": ["Fleetwood Mac", "Eagles", "Carole King", "Steely Dan", "Toto"]}
            ] },
            { "id": "rock-urgencia", "name": {"en": "Urgency, Rupture and Synths", "pt": "Urgência, Ruptura e Sintetizadores"}, "names": [], "subgenres": [
                {"name": "Garage Rock / Proto-Punk", "names": ["garage rock", "garage", "proto-punk", "proto punk"], "artists": ["The Sonics", "The Stooges", "MC5", "The Velvet Underground", "The Black Keys"]},
                {"name": "Punk Rock", "names": ["punk", "punk rock", "pop punk"], "artists": ["Ramones", "The Clash", "Sex Pistols"]},
                {"name": "Post-Punk", "names": ["post-punk", "post punk", "goth rock", "gothic rock"], "artists": ["Joy Division", "The Cure", "Talking Heads", "U2 *", "New Order"]},
                {"name": "New Wave", "names": ["new wave"], "artists": ["The Police", "Blondie", "The Cars", "Devo", "New Order", "Depeche Mode"]}
            ] },
            { "id": "rock-cena", "name": {"en": "Alternative Scene, Indie and Atmospheres", "pt": "Cena Alternativa, Indie e Atmosferas"}, "names": [], "subgenres": [
                {"name": "Alternative Rock", "names": ["alternative rock", "alternative", "college rock", "adult alternative"], "artists": ["R.E.M.", "Radiohead", "Jane's Addiction", "Pixies", "U2 *"]},
                {"name": "Grunge", "names": ["grunge"], "artists": ["Nirvana", "Pearl Jam", "Soundgarden", "Alice in Chains"]},
                {"name": "Indie Rock (incl. Noise Rock e Madchester)", "names": ["indie rock", "noise rock", "noise", "madchester", "lo-fi"], "artists": ["The Smiths", "Sonic Youth", "The Stone Roses", "The Strokes", "Arctic Monkeys", "The Black Keys *"]},
                {"name": "Britpop", "names": ["britpop", "brit pop"], "artists": ["Oasis", "Blur", "Pulp"]},
                {"name": "Shoegaze / Dream Pop", "names": ["shoegaze", "dream pop"], "artists": ["My Bloody Valentine", "Slowdive", "Cocteau Twins"]}
            ] }
        ] },
        { "id": "electronic", "name": {"en": "Electronic", "pt": "Eletrônica"}, "names": ["electronic", "electronica", "dance", "electronic dance music"], "families": [
            { "id": "electronic-pioneiros", "name": {"en": "Pioneers, Synthesizers and Atmospheres", "pt": "Pioneiros, Sintetizadores e Atmosferas"}, "names": [], "subgenres": [
                {"name": "Synth-Pop / Electropop", "names": ["synth-pop", "synthpop", "synth pop", "electropop", "electro-pop"], "artists": ["Kraftwerk", "Depeche Mode", "New Order", "Pet Shop Boys", "Yellow Magic Orchestra"]},
                {"name": "Ambient / Electronic Ambient", "names": ["ambient", "dark ambient", "electronic ambient"], "artists": ["Brian Eno", "Aphex Twin *", "Tangerine Dream", "Boards of Canada"]},
                {"name": "Berlin School / Kosmische Musik", "names": ["berlin-school", "berlin school", "kosmische", "krautrock"], "artists": ["Tangerine Dream", "Klaus Schulze", "Jean-Michel Jarre", "Vangelis"]},
                {"name": "Downtempo / Chillout", "names": ["downtempo", "chillout", "chill out", "lounge"], "artists": ["Air", "Zero 7", "Bonobo", "Thievery Corporation", "Moby", "Groove Armada", "Trentemøller"]}
            ] },
            { "id": "electronic-house", "name": {"en": "House and Club Culture", "pt": "House e Cultura de Pista"}, "names": ["house"], "subgenres": [
                {"name": "Chicago House / Classic House", "names": ["chicago house", "classic house", "garage house"], "artists": ["Frankie Knuckles", "Larry Heard", "Marshall Jefferson", "Inner City", "Pete Tong", "Basement Jaxx"]},
                {"name": "Deep House", "names": ["deep house"], "artists": ["Larry Heard", "Kerri Chandler", "Moodymann", "Solomun", "Disclosure"]},
                {"name": "Tech House", "names": ["tech house"], "artists": ["Booka Shade", "D-Nox & Beckers", "Carl Cox", "Solomun", "Green Velvet", "Claude VonStroke"]},
                {"name": "French House / Nu-Disco", "names": ["french house", "nu-disco", "nu disco", "disco house", "filter house"], "artists": ["Daft Punk", "Justice", "Cassius", "Stardust", "The Avalanches"]},
                {"name": "Progressive House", "names": ["progressive house"], "artists": ["Sasha", "John Digweed", "D-Nox & Beckers", "Faithless", "Pete Tong", "Eric Prydz", "Deadmau5"]}
            ] },
            { "id": "electronic-techno", "name": {"en": "Techno and Industrial Strands", "pt": "Techno e Vertentes Industriais"}, "names": ["techno"], "subgenres": [
                {"name": "Detroit Techno", "names": ["detroit techno"], "artists": ["Juan Atkins", "Derrick May", "Kevin Saunderson", "Carl Craig", "Underground Resistance"]},
                {"name": "Minimal Techno / Dub Techno", "names": ["minimal", "minimal techno", "dub techno"], "artists": ["Richie Hawtin", "Basic Channel", "Ricardo Villalobos", "Trentemøller", "Booka Shade", "Nina Kraviz"]},
                {"name": "Melodic Techno / Melodic House", "names": ["melodic techno", "melodic house", "melodic house & techno"], "artists": ["Gui Boratto", "Solomun", "Stephan Bodzin", "Tale Of Us", "Boris Brejcha"]},
                {"name": "Electroclash / Electro-Techno", "names": ["electroclash", "electro-techno", "electro techno"], "artists": ["Vitalic", "Miss Kittin", "The Hacker", "Fischerspooner", "Tiga", "Boys Noize"]},
                {"name": "Industrial / Electronic Body Music (EBM)", "names": ["industrial", "ebm", "electronic body music"], "artists": ["Nine Inch Nails", "Front 242", "Nitzer Ebb", "Cabaret Voltaire"]},
                {"name": "Acid House / Acid Techno", "names": ["acid house", "acid techno", "acid"], "artists": ["Phuture", "808 State", "Orbital", "Hardfloor", "Carl Cox", "Nina Kraviz"]}
            ] },
            { "id": "electronic-breakbeat", "name": {"en": "Breakbeat, Bass and the British School", "pt": "Breakbeat, Bass e Escola Britânica"}, "names": ["breakbeat", "breaks"], "subgenres": [
                {"name": "Trip-Hop", "names": ["trip hop", "trip-hop"], "artists": ["Massive Attack", "Portishead", "Tricky", "DJ Shadow"]},
                {"name": "Big Beat", "names": ["big beat"], "artists": ["The Chemical Brothers", "The Prodigy", "Fatboy Slim", "Groove Armada", "Basement Jaxx"]},
                {"name": "Drum and Bass / Jungle", "names": ["drum n bass", "drum and bass", "drum & bass", "drum'n'bass", "jungle", "jungle/drum'n'bass", "liquid funk"], "artists": ["Goldie", "Roni Size", "LTJ Bukem", "Pendulum", "Chase & Status"]},
                {"name": "UK Garage / 2-Step", "names": ["uk garage", "2-step", "2 step", "speed garage"], "artists": ["Burial", "MJ Cole", "Artful Dodger", "Disclosure"]},
                {"name": "Dubstep", "names": ["dubstep", "brostep"], "artists": ["Burial", "Skream", "Benga", "James Blake", "Skrillex"]}
            ] },
            { "id": "electronic-trance", "name": {"en": "Trance and Its Strands", "pt": "Trance e Suas Vertentes"}, "names": ["trance"], "subgenres": [
                {"name": "Classic Trance (Balearic & Frankfurt)", "names": ["classic trance", "dream trance"], "artists": ["Jam & Spoon", "Sven Väth", "Paul Oakenfold", "Robert Miles", "Chicane", "Faithless", "Solarstone *"]},
                {"name": "Uplifting Trance / Pure Trance", "names": ["uplifting trance", "pure trance", "epic trance"], "artists": ["Ferry Corsten", "Solarstone", "Paul van Dyk", "Armin van Buuren", "Aly & Fila", "Tiësto *"]},
                {"name": "Progressive Trance", "names": ["progressive trance"], "artists": ["Above & Beyond", "Sasha", "Markus Schulz", "BT", "Gabriel & Dresden", "Andrew Bayer"]},
                {"name": "Vocal Trance", "names": ["vocal trance"], "artists": ["Above & Beyond", "OceanLab", "Armin van Buuren", "ATB", "Gareth Emery", "Dash Berlin"]},
                {"name": "Tech-Trance", "names": ["tech trance", "tech-trance"], "artists": ["Ferry Corsten", "John O'Callaghan", "Bryan Kearney", "Simon Patterson", "Marco V", "Sander van Doorn"]},
                {"name": "Hard Trance / Acid Trance", "names": ["hard trance", "acid trance"], "artists": ["Kai Tracid", "Scot Project", "Cosmic Gate *", "Mauro Picotto", "Union Jack"]},
                {"name": "Goa Trance / Psytrance", "names": ["goa trance", "psy-trance", "psytrance", "psychedelic trance", "full on"], "artists": ["Astral Projection", "Infected Mushroom", "Hallucinogen", "Astrix", "Vini Vici"]},
                {"name": "Progressive Psytrance", "names": ["progressive psytrance", "progressive psy", "progressive psy-trance"], "artists": ["Ticon", "Atmos", "Ace Ventura", "Liquid Soul", "Captain Hook"]},
                {"name": "Balearic / Chillout Trance", "names": ["balearic", "chillout trance"], "artists": ["Chicane", "Solarstone", "Blank & Jones", "Sunlounger", "ATB *"]}
            ] },
            { "id": "electronic-rave", "name": {"en": "Rave, Electro and Festivals", "pt": "Rave, Electro e Festivais"}, "names": [], "subgenres": [
                {"name": "Rave / Old School Hardcore", "names": ["rave", "breakbeat hardcore", "happy hardcore"], "artists": ["Orbital", "Underworld", "The Prodigy *", "Moby *", "SL2", "Altern-8"]},
                {"name": "Electro / Electro-Funk", "names": ["electro", "electro-funk", "electro funk"], "artists": ["Afrika Bambaataa", "Cybotron", "Drexciya", "Kraftwerk"]},
                {"name": "Electronic Dance Music (EDM) / Electro House", "names": ["edm", "electro house", "big room", "dance-pop"], "artists": ["Calvin Harris", "Avicii", "Swedish House Mafia", "David Guetta"]}
            ] },
            { "id": "electronic-experimental", "name": {"en": "Experimental, IDM and Contemporary", "pt": "Experimental, IDM e Contemporânea"}, "names": [], "subgenres": [
                {"name": "Intelligent Dance Music (IDM) / Glitch", "names": ["idm", "glitch", "idm/experimental", "braindance"], "artists": ["Aphex Twin", "Autechre", "Squarepusher", "Boards of Canada", "Four Tet"]},
                {"name": "Indietronica / Folktronica", "names": ["indietronica", "folktronica", "dance-punk"], "artists": ["LCD Soundsystem", "Hot Chip", "Caribou", "The Postal Service", "Jamie xx", "Trentemøller"]},
                {"name": "Synthwave / Vaporwave", "names": ["synthwave", "vaporwave", "retrowave", "outrun"], "artists": ["Kavinsky", "M83", "Perturbator", "Oneohtrix Point Never"]},
                {"name": "Hyperpop / Deconstructed Club", "names": ["hyperpop", "deconstructed club"], "artists": ["SOPHIE", "Arca", "Charli XCX", "100 gecs"]}
            ] }
        ] },
        { "id": "hiphop", "name": {"en": "Hip Hop", "pt": "Hip Hop"}, "names": ["hip hop", "hip-hop", "hip-hop/rap", "rap"], "families": [
            { "id": "hiphop-fundacao", "name": {"en": "Foundation and Golden Age", "pt": "Fundação e Era de Ouro"}, "names": [], "subgenres": [
                {"name": "Old School Hip Hop", "names": ["old school", "old school rap", "old school hip hop"], "artists": ["Grandmaster Flash & the Furious Five", "Run-D.M.C.", "Kurtis Blow", "Sugarhill Gang"]},
                {"name": "Golden Age / Boom Bap", "names": ["boom bap", "east coast rap", "golden age"], "artists": ["Nas", "A Tribe Called Quest", "Wu-Tang Clan", "Mobb Deep", "Gang Starr", "The Notorious B.I.G."]},
                {"name": "Hardcore Hip Hop", "names": ["hardcore hip-hop", "hardcore hip hop", "hardcore rap", "horrorcore"], "artists": ["Public Enemy", "Run-D.M.C.", "KRS-One", "DMX", "Onyx"]}
            ] },
            { "id": "hiphop-costa", "name": {"en": "West Coast, G-Funk and Gangsta", "pt": "Costa Oeste, G-Funk e Gangsta"}, "names": [], "subgenres": [
                {"name": "Gangsta Rap", "names": ["gangsta", "gangsta rap", "thug rap"], "artists": ["N.W.A", "Ice Cube", "2Pac", "The Notorious B.I.G.", "50 Cent"]},
                {"name": "G-Funk", "names": ["g-funk", "g funk", "west coast rap"], "artists": ["Dr. Dre", "Snoop Dogg", "Warren G", "Nate Dogg"]},
                {"name": "Hyphy / West Coast Modern", "names": ["hyphy"], "artists": ["E-40", "Mac Dre", "YG", "Vince Staples", "Kendrick Lamar"]}
            ] },
            { "id": "hiphop-sul", "name": {"en": "US South, Trap and Heavy Bass", "pt": "Sul dos EUA, Trap e Graves Pesados"}, "names": [], "subgenres": [
                {"name": "Dirty South / Southern Hip Hop", "names": ["dirty south", "southern hip hop", "southern rap"], "artists": ["OutKast", "UGK", "Scarface", "Goodie Mob", "T.I."]},
                {"name": "Miami Bass / Bounce", "names": ["miami bass", "bounce"], "artists": ["2 Live Crew", "Juvenile", "Lil Wayne *", "Big Freedia"]},
                {"name": "Crunk", "names": ["crunk"], "artists": ["Lil Jon & the East Side Boyz", "Three 6 Mafia", "Ying Yang Twins"]},
                {"name": "Trap", "names": ["trap"], "artists": ["T.I.", "Gucci Mane", "Future", "Travis Scott", "Young Thug", "21 Savage"]},
                {"name": "Memphis Rap / Phonk", "names": ["memphis rap", "phonk"], "artists": ["Three 6 Mafia", "Tommy Wright III", "Project Pat", "Denzel Curry"]}
            ] },
            { "id": "hiphop-lirica", "name": {"en": "Lyrics, Consciousness and Alternative", "pt": "Lírica, Consciência e Alternativo"}, "names": [], "subgenres": [
                {"name": "Conscious / Political Hip Hop", "names": ["conscious", "conscious hip hop", "political hip hop"], "artists": ["Public Enemy", "Common", "Mos Def", "Talib Kweli", "Kendrick Lamar", "Lauryn Hill"]},
                {"name": "Jazz Rap", "names": ["jazzy hip-hop", "jazz rap", "jazz-rap"], "artists": ["A Tribe Called Quest", "De La Soul", "Digable Planets", "Gang Starr", "Nujabes"]},
                {"name": "Alternative / Abstract Hip Hop", "names": ["alternative rap", "alternative hip hop", "abstract hip hop", "experimental hip hop"], "artists": ["OutKast", "MF DOOM", "Madlib", "J Dilla", "Tyler", "the Creator", "Run the Jewels"]},
                {"name": "Neo-Soul / Hip Hop Soul", "names": ["neo soul", "neo-soul", "hip hop soul"], "artists": ["Lauryn Hill", "The Roots", "Erykah Badu", "D'Angelo", "Anderson .Paak"]},
                {"name": "Lo-Fi / Instrumental Hip Hop", "names": ["instrumental hip hop", "lo-fi hip hop", "instrumental"], "artists": ["J Dilla", "Nujabes", "DJ Shadow", "Flying Lotus"]}
            ] },
            { "id": "hiphop-pop", "name": {"en": "Pop, Melody and the Streaming Era", "pt": "Pop, Melodia e Era do Streaming"}, "names": [], "subgenres": [
                {"name": "Pop Rap", "names": ["pop rap"], "artists": ["Kanye West", "Drake", "Missy Elliott", "Nicki Minaj", "Post Malone"]},
                {"name": "Cloud Rap / Emo Rap", "names": ["cloud rap", "emo rap"], "artists": ["A$AP Rocky", "Clams Casino", "Kid Cudi", "Juice WRLD", "Lil Peep"]},
                {"name": "Rage / Experimental Trap", "names": ["rage"], "artists": ["Playboi Carti", "Yeat", "Travis Scott", "Lil Uzi Vert"]}
            ] },
            { "id": "hiphop-cenas", "name": {"en": "Global Scenes and Urban Strands", "pt": "Cenas Globais e Vertentes Urbanas"}, "names": [], "subgenres": [
                {"name": "Drill (Chicago, UK e NY)", "names": ["drill", "uk drill"], "artists": ["Chief Keef", "Pop Smoke", "Headie One", "Central Cee"]},
                {"name": "Grime", "names": ["grime"], "artists": ["Wiley", "Dizzee Rascal", "Skepta", "Stormzy"]},
                {"name": "Rap Brasileiro (Nacional)", "names": ["rap brasileiro", "rap nacional", "hip hop brasileiro"], "artists": ["Racionais MC's", "Sabotage", "Marcelo D2", "Emicida", "Criolo", "Djonga", "BK'"]}
            ] }
        ] }
    ],
    "brazil": { "id": "brasil", "name": {"en": "Brazil", "pt": "Brasil"}, "names": ["brazilian", "brazilian music", "musica brasileira", "musica popular brasileira", "rock brasileiro", "pop brasileiro", "brazilian rock", "brazilian pop"], "agentDefaults": "os artistas de cada família do Brasil são uma primeira lista do agente, revisável", "families": [
        { "id": "br-mpb", "name": {"en": "MPB", "pt": "MPB"}, "names": ["mpb", "tropicalia", "musica popular brasileira"], "artists": ["Caetano Veloso", "Gilberto Gil", "Chico Buarque", "Milton Nascimento", "Elis Regina", "Gal Costa", "Djavan", "Maria Bethânia", "Marisa Monte", "Ivan Lins", "Novos Baianos"], "subgenres": [
        ] },
        { "id": "br-samba", "name": {"en": "Samba", "pt": "Samba"}, "names": ["samba", "pagode", "choro", "samba-cancao", "partido alto", "samba enredo"], "artists": ["Cartola", "Paulinho da Viola", "Zeca Pagodinho", "Martinho da Vila", "Beth Carvalho", "Clara Nunes", "Noel Rosa", "Adoniran Barbosa"], "subgenres": [
        ] },
        { "id": "br-pop", "name": {"en": "Pop", "pt": "Pop"}, "names": ["pop brasileiro", "axe", "brazilian pop"], "artists": ["Anitta", "Ivete Sangalo", "Lulu Santos", "Marina Lima"], "subgenres": [
        ] },
        { "id": "br-bossa", "name": {"en": "Bossa Nova", "pt": "Bossa Nova"}, "names": ["bossa nova", "bossanova", "sambalanco"], "artists": ["João Gilberto", "Antônio Carlos Jobim", "Tom Jobim", "Nara Leão", "Astrud Gilberto", "Carlos Lyra", "Roberto Menescal", "Sergio Mendes"], "subgenres": [
        ] },
        { "id": "br-baiao", "name": {"en": "Baião", "pt": "Baião"}, "names": ["baiao", "forro", "xote", "xaxado", "frevo"], "artists": ["Luiz Gonzaga", "Dominguinhos", "Jackson do Pandeiro", "Elba Ramalho", "Alceu Valença"], "subgenres": [
        ] },
        { "id": "br-soul", "name": {"en": "Soul", "pt": "Soul"}, "names": ["soul brasileiro", "black music brasileira"], "artists": ["Tim Maia", "Cassiano", "Hyldon", "Sandra de Sá", "Banda Black Rio"], "subgenres": [
        ] },
        { "id": "br-rock", "name": {"en": "Rock", "pt": "Rock"}, "names": ["rock brasileiro", "brazilian rock"], "artists": [], "subgenres": [
            {"name": "Pop Rock", "names": ["pop rock", "pop/rock", "new wave"], "artists": ["Titãs", "Os Paralamas do Sucesso", "Paralamas do Sucesso", "Legião Urbana", "Barão Vermelho", "Kid Abelha", "Capital Inicial", "Ultraje a Rigor", "Engenheiros do Hawaii", "Skank"]},
            {"name": "Samba Rock", "names": ["samba rock", "samba-rock", "samba soul"], "artists": ["Jorge Ben", "Jorge Ben Jor", "Bebeto", "Trio Mocotó", "Seu Jorge"]},
            {"name": "Metal", "names": ["heavy metal", "metal", "thrash", "death metal", "black metal", "power metal", "speed metal"], "artists": ["Sepultura", "Angra", "Krisiun", "Viper", "Korzus"]},
            {"name": "Mangue-Rock", "names": ["mangue beat", "manguebeat", "mangue bit", "mangue-rock"], "artists": ["Chico Science & Nação Zumbi", "Chico Science", "Nação Zumbi", "Mundo Livre S/A"]},
            {"name": "Alternativo/Indie", "names": ["alternative rock", "alternative", "indie rock", "indie", "lo-fi"], "artists": ["Los Hermanos", "Pato Fu", "Raimundos", "Mombojó", "O Terno"]}
        ] }
    ] },
    "others": [
        {"id": "jazz", "name": {"en": "Jazz", "pt": "Jazz"}, "names": ["jazz", "vocal jazz", "bebop", "cool jazz", "hard bop", "smooth jazz", "contemporary jazz", "modal", "free jazz", "soul-jazz", "latin jazz"]},
        {"id": "soul", "name": {"en": "Soul / Funk", "pt": "Soul / Funk"}, "names": ["funk / soul", "funk/soul", "soul", "r&b/soul", "r&b", "funk", "disco", "motown", "rhythm & blues"]},
        {"id": "blues", "name": {"en": "Blues", "pt": "Blues"}, "names": ["blues", "chicago blues", "delta blues", "electric blues"]},
        {"id": "pop", "name": {"en": "Pop", "pt": "Pop"}, "names": ["pop", "vocal", "adult contemporary", "singer/songwriter", "easy listening", "ballad"]},
        {"id": "classical", "name": {"en": "Classical", "pt": "Clássica"}, "names": ["classical", "opera", "orchestral", "baroque", "romantic", "modern classical"]},
        {"id": "latin", "name": {"en": "Latin", "pt": "Latina"}, "names": ["latin", "salsa", "latino", "pop latino", "bolero", "cumbia", "son", "tango"]},
        {"id": "reggae", "name": {"en": "Reggae", "pt": "Reggae"}, "names": ["reggae", "ska", "dub", "roots reggae", "dancehall", "rocksteady"]},
        {"id": "folk", "name": {"en": "Folk / Country", "pt": "Folk / Country"}, "names": ["folk", "folk, world, & country", "country", "world", "bluegrass"]},
        {"id": "soundtrack", "name": {"en": "Soundtrack", "pt": "Trilha sonora"}, "names": ["stage & screen", "soundtrack", "original score", "score"]}
    ]
}
