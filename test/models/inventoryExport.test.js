/** F127 (S-95) - the inventory as a table to download: the rows, the CSV and the spreadsheet file. */
import { describe, it, expect } from 'vitest'
import { EXPORT_COLUMNS, exportTable, toCsv, exportFileName, dayOf } from '../../public/js/models/inventoryExport.js'
import { xlsxFile, storedZip, crc32, columnName } from '../../public/js/utils/xlsxFile.js'

const words = (kind, code) => `${kind}:${code}`
const col = (name) => EXPORT_COLUMNS.indexOf(name)
const items = [
    { id: 'b', artist: 'Pink Floyd', title: 'Wish You Were Here', year: 1975, owned: true, format: 'vinyl', genreRead: { genres: ['Rock'], styles: ['Prog Rock', 'Psychedelic Rock'], source: 'first', catalog: 'found', readAt: 'x' }, averages: { rating: 4.567 }, spotifyId: 'abc', addedToInventory: { seconds: Date.UTC(2025, 10, 3, 15) / 1000 } },
    { id: 'a', artist: 'pink floyd', title: 'The Dark Side of the Moon', year: 1973, owned: false, format: null, genresWritten: ['Rock', 'Art Rock'], notes: 'Edição "japonesa"; com obi', purchaseDate: '2024-02-29' },
    { id: 'c', artist: 'AC/DC', title: 'Back in Black', albumData: { year: 1980 }, owned: null }
]
const values = new Map([
    ['b', { origin: 'discogs', basis: 'lowest_for_sale', amount: 40, currency: 'USD', readAt: '2026-12-19T10:00:00Z', release: { url: 'https://www.discogs.com/release/1' } }],
    ['a', { origin: 'yours', amount: 100, currency: 'BRL' }]
])
const table = exportTable(items, { valueOf: (item) => values.get(item.id) ?? null, money: { currency: 'BRL', rates: { BRL: 5.5 } }, words, classify: (genres, artist) => (artist === 'Pink Floyd' ? { family: 'Experimentation', subgenre: 'Progressive Rock' } : null) })

describe('the rows of the table', () => {
    it('every album, sorted by artist (case aside), then year', () => {
        expect(table.columns).toEqual(EXPORT_COLUMNS)
        expect(table.rows.map(row => row[col('album')].value)).toEqual(['Back in Black', 'The Dark Side of the Moon', 'Wish You Were Here'])
    })
    it('the year comes from the item or from its album; the status and format are said by the caller', () => {
        const [acdc, dark, wish] = table.rows
        expect(acdc[col('year')]).toEqual({ kind: 'number', value: 1980 })
        expect(acdc[col('status')].value).toBe('status:not-owned')
        expect(wish[col('status')].value).toBe('status:owned')
        expect(wish[col('format')].value).toBe('format:vinyl')
        expect(dark[col('format')].value).toBe('')
    })
    it('the genres shown (the written ones win), the styles, the source, and the family and subgenre of the map', () => {
        const [acdc, dark, wish] = table.rows
        expect(dark[col('genre')].value).toBe('Rock, Art Rock')
        expect(dark[col('genreSource')].value).toBe('genreSource:you')
        expect(wish[col('styles')].value).toBe('Prog Rock, Psychedelic Rock')
        expect(wish[col('family')].value).toBe('Experimentation')
        expect(wish[col('subgenre')].value).toBe('Progressive Rock')
        expect(acdc[col('genre')].value).toBe('')
        expect(acdc[col('genreSource')].value).toBe('')
    })
    it('the value in the chosen currency, with where it came from and when Discogs read it', () => {
        const [acdc, dark, wish] = table.rows
        expect(wish[col('value')]).toEqual({ kind: 'number', value: 220 })
        expect(wish[col('currency')].value).toBe('BRL')
        expect(wish[col('valueOrigin')].value).toBe('valueOrigin:lowest_for_sale')
        expect(wish[col('valueReadAt')].value.toISOString()).toBe('2026-12-19T00:00:00.000Z')
        expect(wish[col('catalogUrl')].value).toBe('https://www.discogs.com/release/1')
        expect(dark[col('value')].value).toBe(100)
        expect(dark[col('valueOrigin')].value).toBe('valueOrigin:yours')
        expect(dark[col('valueReadAt')].value).toBeNull()
        expect(acdc[col('value')].value).toBeNull()
    })
    it('a value with no rate today stays in its own currency', () => {
        const [row] = exportTable([items[0]], { valueOf: () => values.get('b'), money: { currency: 'EUR', rates: null }, words }).rows
        expect(row[col('value')].value).toBe(40)
        expect(row[col('currency')].value).toBe('USD')
    })
    it('the rating, the dates and the Spotify link', () => {
        const [, dark, wish] = table.rows
        expect(wish[col('rating')].value).toBe(4.57)
        expect(wish[col('addedAt')].value.toISOString()).toBe('2025-11-03T00:00:00.000Z')
        expect(wish[col('spotifyUrl')].value).toBe('https://open.spotify.com/album/abc')
        expect(dark[col('purchaseDate')].value.toISOString()).toBe('2024-02-29T00:00:00.000Z')
    })
    it('a day is read from every shape a moment comes in, and nothing from nonsense', () => {
        expect(dayOf({ toMillis: () => Date.UTC(2020, 0, 2, 23) })?.toISOString()).toBe('2020-01-02T00:00:00.000Z')
        expect(dayOf('not a date')).toBeNull()
        expect(dayOf(null)).toBeNull()
    })
})

describe('the CSV', () => {
    const titles = EXPORT_COLUMNS.map(code => code.toUpperCase())
    const csv = toCsv(titles, table.rows)
    const lines = csv.split('\r\n')
    it('starts with the byte order mark and the titles, «;» between fields', () => {
        expect(csv.startsWith('\uFEFFARTIST;ALBUM;YEAR')).toBe(true)
        expect(lines).toHaveLength(items.length + 2)
    })
    it('comma for the cents, ISO days, quotes around a text with «;» or quotes', () => {
        const wish = lines[3].split(';')
        expect(wish[col('value')]).toBe('220')
        expect(wish[col('rating')]).toBe('4,57')
        expect(wish[col('addedAt')]).toBe('2025-11-03')
        expect(lines[2]).toContain('"Edição ""japonesa""; com obi"')
    })
    it('the English way when asked', () => {
        expect(toCsv(['V'], [[{ kind: 'number', value: 1.5 }]], { separator: ',', decimal: '.' })).toBe('\uFEFFV\r\n1.5\r\n')
    })
    it('the name of the file carries the day', () => {
        expect(exportFileName('acervo', 'csv', new Date(2026, 11, 20, 9))).toBe('acervo-2026-12-20.csv')
    })
})

/** The entries of a stored zip, read back by hand: name, bytes and whether the CRC matches. */
function readZip(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const out = {}
    let at = 0
    while (view.getUint32(at, true) === 0x04034B50) {
        const crc = view.getUint32(at + 14, true)
        const size = view.getUint32(at + 18, true)
        const nameLength = view.getUint16(at + 26, true)
        const name = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + nameLength))
        const data = bytes.subarray(at + 30 + nameLength, at + 30 + nameLength + size)
        out[name] = { text: new TextDecoder().decode(data), crcOk: crc32(data) === crc }
        at += 30 + nameLength + size
    }
    return out
}

describe('the spreadsheet file', () => {
    it('the CRC-32 is the standard one, and columns are lettered like Excel', () => {
        expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xCBF43926)
        expect([0, 25, 26, 51, 52, 701, 702].map(columnName)).toEqual(['A', 'Z', 'AA', 'AZ', 'BA', 'ZZ', 'AAA'])
    })
    it('a zip with the parts of a workbook, each with a matching CRC, and the end record', () => {
        const file = xlsxFile('Acervo', EXPORT_COLUMNS, table.rows)
        const entries = readZip(file)
        expect(Object.keys(entries)).toEqual(['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml'])
        expect(Object.values(entries).every(entry => entry.crcOk)).toBe(true)
        const tail = new DataView(file.buffer, file.byteLength - 22)
        expect(tail.getUint32(0, true)).toBe(0x06054B50)
        expect(tail.getUint16(10, true)).toBe(6)
    })
    it('the sheet: a fixed bold title row with a filter, numbers as numbers, days as dates, text escaped', () => {
        const sheet = readZip(xlsxFile('Acervo', EXPORT_COLUMNS, table.rows))['xl/worksheets/sheet1.xml'].text
        expect(sheet).toContain('state="frozen"')
        expect(sheet).toContain('<c r="A1" t="inlineStr" s="1"><is><t>artist</t></is></c>')
        expect(sheet).toContain(`<autoFilter ref="A1:${columnName(EXPORT_COLUMNS.length - 1)}4"/>`)
        expect(sheet).toContain('<c r="C2"><v>1980</v></c>')
        expect(sheet).toContain(`<c r="${columnName(col('addedAt'))}4" s="2"><v>45964</v></c>`)
        expect(sheet).toContain('Edição &quot;japonesa&quot;; com obi')
    })
    it('a zip of nothing is just the end record', () => {
        expect(storedZip([]).byteLength).toBe(22)
    })
})
