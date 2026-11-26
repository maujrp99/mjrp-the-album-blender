/**
 * The texts of the site as one file (F100, REQ-04): written for download, read back from an upload, and compared with what
 * the Painel holds, before anything is saved. Pure: no React, no storage.
 *
 * The file is Markdown a person can read and edit: one `##` per screen, one `###` per key, and under it one line per
 * language, the text between quotes as JSON writes it (so a line break or a quote inside a text survives the trip):
 *
 *     # The Album Blender · texts
 *     <!-- album-blender-texts v1 -->
 *     ## albums
 *     ### albums.title
 *     - en: "Albums"
 *     - pt: "Álbuns"
 *     <!-- base {"albums.title":["1k2j3","9x8y7"]} -->
 *
 * The last line carries a short print of each text as it was at the download. With it the comparison tells a text the FILE
 * changed from a text the SITE changed after the download: an old file never puts an old text back over a newer one without
 * asking («changed on both sides»).
 */
import { textOf, type KitValues } from '../../ui/admin-kit/index'
import { LOCALES, dictionaryAreaOf, type Locale } from './model'

export const FILE_MARK = '<!-- album-blender-texts v1 -->'
export const FILE_NAME = 'album-blender-texts.md'
const TITLE = '# The Album Blender · texts'

/** A short print of a text (djb2, base 36): enough to tell «the same as at the download» from «changed». */
export function printOf(text: string): string {
    let hash = 5381
    for (let index = 0; index < text.length; index++) hash = ((hash * 33) ^ text.charCodeAt(index)) >>> 0
    return hash.toString(36)
}

/** The file of every text the Painel holds, by screen, in the order the Painel lists them. */
export function writeTextsFile(values: KitValues): string {
    const lines = [TITLE, FILE_MARK, '']
    const base: Record<string, [string, string]> = {}
    let screen = ''
    for (const key of Object.keys(values)) {
        if (dictionaryAreaOf(key) !== screen) {
            screen = dictionaryAreaOf(key)
            lines.push(`## ${screen}`, '')
        }
        lines.push(`### ${key}`, ...LOCALES.map((locale) => `- ${locale}: ${JSON.stringify(textOf(values, key, locale))}`), '')
        base[key] = [printOf(textOf(values, key, 'en')), printOf(textOf(values, key, 'pt'))]
    }
    lines.push(`<!-- base ${JSON.stringify(base)} -->`, '')
    return lines.join('\n')
}

export interface FileEntry { key: string; locale: Locale; text: string; line: number }
export type ParsedFile =
    | { ok: false; reason: 'not_texts' }
    | { ok: true; entries: FileEntry[]; base: Record<string, [string, string]>; unread: Array<{ line: number; text: string }> }

const LINE = /^- (en|pt): (".*")\s*$/

/** Reads an uploaded file. A file without the mark is not the file of texts; a line that cannot be read is listed, never guessed. */
export function readTextsFile(content: string): ParsedFile {
    if (!content.includes(FILE_MARK)) return { ok: false, reason: 'not_texts' }
    const entries: FileEntry[] = []
    const unread: Array<{ line: number; text: string }> = []
    let base: Record<string, [string, string]> = {}
    let key = ''
    content.split(/\r?\n/).forEach((raw, index) => {
        const line = raw.trimEnd()
        if (line.startsWith('### ')) { key = line.slice(4).trim(); return }
        if (line.startsWith('<!-- base ')) {
            try { base = JSON.parse(line.slice('<!-- base '.length, line.lastIndexOf(' -->'))) as Record<string, [string, string]> } catch { base = {} }
            return
        }
        if (!line.startsWith('- ')) return
        const found = LINE.exec(line)
        let text: unknown
        try { text = found ? JSON.parse(found[2]) : undefined } catch { text = undefined }
        if (!found || !key || typeof text !== 'string') { unread.push({ line: index + 1, text: line }); return }
        entries.push({ key, locale: found[1] as Locale, text, line: index + 1 })
    })
    return { ok: true, entries, base, unread }
}

export interface FileChange { key: string; locale: Locale; site: string; file: string; both: boolean }
export interface FileRefusal { key: string; locale: Locale | null; reason: string; line: number }
export interface FileReview { changes: FileChange[]; refused: FileRefusal[] }

export interface ReviewDeps {
    /** The English of the code for a key; `undefined` when the site has no such key. */
    english: (key: string) => string | undefined
    /** The site's own check of a text (the one a save in «Textos» passes). */
    check: (key: string, text: string, english: string) => { ok: true } | { ok: false; reason: string }
}

/**
 * What the file would change. A text the file left as it was at the download changes nothing, even when the site moved on.
 * A text the file changed AND the site changed since the download is «both»: the owner picks which one stays.
 */
export function reviewFile(parsed: Extract<ParsedFile, { ok: true }>, values: KitValues, deps: ReviewDeps): FileReview {
    const changes: FileChange[] = []
    const refused: FileRefusal[] = parsed.unread.map((entry) => ({ key: entry.text, locale: null, reason: 'unreadable', line: entry.line }))
    for (const entry of parsed.entries) {
        const english = deps.english(entry.key)
        if (english === undefined) { refused.push({ key: entry.key, locale: entry.locale, reason: 'unknown_key', line: entry.line }); continue }
        const site = textOf(values, entry.key, entry.locale)
        if (entry.text === site) continue
        const print = parsed.base[entry.key]?.[entry.locale === 'en' ? 0 : 1]
        if (print !== undefined && printOf(entry.text) === print) continue
        const verdict = deps.check(entry.key, entry.text, english)
        if (!verdict.ok) { refused.push({ key: entry.key, locale: entry.locale, reason: verdict.reason, line: entry.line }); continue }
        changes.push({ key: entry.key, locale: entry.locale, site, file: entry.text, both: print !== undefined && printOf(site) !== print })
    }
    return { changes, refused }
}
