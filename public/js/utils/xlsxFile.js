/**
 * xlsxFile - a spreadsheet of one sheet written by hand (F127, S-95), with no library: the few XML files of an Office Open XML workbook
 * in a zip whose entries are stored, not compressed. Enough for a table: a bold first row that stays fixed while the sheet scrolls, a
 * filter on it, numbers as numbers, days as dates (shown dd/mm/yyyy or as the reader's Excel shows a short date) and column widths.
 * It is asked for by `import()` when the person downloads, never in the first download of the app.
 *
 * Cells are those of models/inventoryExport.js: { kind: 'text' | 'number' | 'date', value }.
 */

const encoder = new TextEncoder()

const CRC_TABLE = (() => {
    const table = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
        let c = n
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
        table[n] = c >>> 0
    }
    return table
})()

/** The CRC-32 of the bytes, as zip asks for each entry. */
export function crc32(bytes) {
    let crc = 0xFFFFFFFF
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8)
    return (crc ^ 0xFFFFFFFF) >>> 0
}

/**
 * A zip of the files given, each stored as it is.
 * @param {Array<{ name: string, data: Uint8Array }>} files
 * @returns {Uint8Array}
 */
export function storedZip(files) {
    const parts = []
    const central = []
    let offset = 0
    for (const file of files) {
        const name = encoder.encode(file.name)
        const crc = crc32(file.data)
        const size = file.data.length
        const local = new DataView(new ArrayBuffer(30))
        local.setUint32(0, 0x04034B50, true)
        local.setUint16(4, 20, true)
        local.setUint16(6, 0x0800, true) // names in UTF-8
        local.setUint16(8, 0, true) // stored
        local.setUint16(10, 0, true)
        local.setUint16(12, 0x21, true) // 1980-01-01
        local.setUint32(14, crc, true)
        local.setUint32(18, size, true)
        local.setUint32(22, size, true)
        local.setUint16(26, name.length, true)
        local.setUint16(28, 0, true)
        parts.push(new Uint8Array(local.buffer), name, file.data)
        const entry = new DataView(new ArrayBuffer(46))
        entry.setUint32(0, 0x02014B50, true)
        entry.setUint16(4, 20, true)
        entry.setUint16(6, 20, true)
        entry.setUint16(8, 0x0800, true)
        entry.setUint16(10, 0, true)
        entry.setUint16(12, 0, true)
        entry.setUint16(14, 0x21, true)
        entry.setUint32(16, crc, true)
        entry.setUint32(20, size, true)
        entry.setUint32(24, size, true)
        entry.setUint16(28, name.length, true)
        entry.setUint32(42, offset, true)
        central.push(new Uint8Array(entry.buffer), name)
        offset += 30 + name.length + size
    }
    const centralSize = central.reduce((sum, part) => sum + part.length, 0)
    const end = new DataView(new ArrayBuffer(22))
    end.setUint32(0, 0x06054B50, true)
    end.setUint16(8, files.length, true)
    end.setUint16(10, files.length, true)
    end.setUint32(12, centralSize, true)
    end.setUint32(16, offset, true)
    const all = [...parts, ...central, new Uint8Array(end.buffer)]
    const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0))
    let at = 0
    for (const part of all) { out.set(part, at); at += part.length }
    return out
}

/** Text as XML may hold it: the five marks escaped, and the control characters XML refuses taken out. */
// eslint-disable-next-line no-control-regex
const xml = (value) => String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))

/** The letters of a column: 0 → A, 25 → Z, 26 → AA. */
export function columnName(index) {
    let name = ''
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name
    return name
}

/** A day as Excel counts it: days since 1899-12-30. */
const serialOf = (day) => day.getTime() / 86400000 + 25569

// the styles: 0 plain, 1 the bold title row, 2 a date
const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
    + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
    + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
    + '<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '</styleSheet>'

function sheetXml(titles, rows) {
    const width = (index) => {
        const longest = rows.slice(0, 500).reduce((most, row) => {
            const cell = row[index]
            const size = cell?.kind === 'date' ? 10 : String(cell?.value ?? '').length
            return Math.max(most, size)
        }, titles[index].length)
        return Math.min(60, Math.max(8, longest + 2))
    }
    const cols = titles.map((_, index) => `<col min="${index + 1}" max="${index + 1}" width="${width(index)}" customWidth="1"/>`).join('')
    const head = `<row r="1">${titles.map((title, index) => `<c r="${columnName(index)}1" t="inlineStr" s="1"><is><t>${xml(title)}</t></is></c>`).join('')}</row>`
    const body = rows.map((row, at) => {
        const r = at + 2
        const cells = row.map((cell, index) => {
            const ref = `${columnName(index)}${r}`
            if (cell.kind === 'number') return cell.value === null ? '' : `<c r="${ref}"><v>${cell.value}</v></c>`
            if (cell.kind === 'date') return cell.value ? `<c r="${ref}" s="2"><v>${serialOf(cell.value)}</v></c>` : ''
            return cell.value ? `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(cell.value)}</t></is></c>` : ''
        }).join('')
        return `<row r="${r}">${cells}</row>`
    }).join('')
    const last = `${columnName(titles.length - 1)}${rows.length + 1}`
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
        + `<cols>${cols}</cols><sheetData>${head}${body}</sheetData><autoFilter ref="A1:${last}"/></worksheet>`
}

/**
 * The bytes of an .xlsx file with one sheet.
 * @param {string} sheetName - at most 31 characters, none of : \ / ? * [ ]
 * @param {string[]} titles - the first row
 * @param {Array<Array<{ kind: string, value: unknown }>>} rows
 * @returns {Uint8Array}
 */
export function xlsxFile(sheetName, titles, rows) {
    const plainName = String(sheetName).replace(/[:\\/?*[\]]/g, ' ').slice(0, 31) || 'Sheet1'
    const files = {
        '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
            + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
        '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            + `<sheets><sheet name="${xml(plainName)}" sheetId="1" r:id="rId1"/></sheets>`
            + `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${xml(plainName.replace(/'/g, "''"))}'!$A$1:$${columnName(titles.length - 1)}$${rows.length + 1}</definedName></definedNames></workbook>`,
        'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
        'xl/styles.xml': STYLES,
        'xl/worksheets/sheet1.xml': sheetXml(titles, rows)
    }
    return storedZip(Object.entries(files).map(([fileName, content]) => ({ name: fileName, data: encoder.encode(content) })))
}

export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
