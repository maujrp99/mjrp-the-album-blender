/**
 * F100 TASK-04 (REQ-04): «Texto em arquivo (.md)»: every text downloaded as one file and sent back, checked before it
 * counts. The file's own rules (textsFile.ts) and the screen: the download, the file that is not the file of texts, what
 * changes, what is refused and why, the text changed on both sides, and the save that puts it live.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { toKitValues } from '../../../public/js/screens/admin/model'
import { FILE_MARK, FILE_NAME, printOf, readTextsFile, reviewFile, writeTextsFile } from '../../../public/js/screens/admin/textsFile'
import { withText } from '../../../public/js/ui/admin-kit/index'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { CODE, check, panelProps, stored, type, type PropsOptions } from './support'

const values = () => toKitValues(stored().sources)
const deps = { english: (key: string) => CODE.en[key], check: (_key: string, text: string, english: string) => { const verdict = check(text, english); return verdict.ok ? { ok: true as const } : { ok: false as const, reason: verdict.reason } } }
const parsed = (content: string) => { const file = readTextsFile(content); if (!file.ok) throw new Error('not the file of texts'); return file }
/** The downloaded file with one line rewritten, as a person edits it. */
const edited = (key: string, locale: 'en' | 'pt', from: string, to: string, base = values()) => {
    const line = `- ${locale}: ${JSON.stringify(from)}`
    const file = writeTextsFile(base)
    const at = file.indexOf(line, file.indexOf(`### ${key}`))
    return file.slice(0, at) + `- ${locale}: ${JSON.stringify(to)}` + file.slice(at + line.length)
}

describe('the file of texts (F100, REQ-04)', () => {
    it('is written by screen, one heading per key and one line per language, and reads back to the same texts', () => {
        const file = writeTextsFile(values())
        expect(file).toContain(FILE_MARK)
        expect(file).toContain('## albums\n\n### albums.title\n- en: "Albums"\n- pt: "Álbuns"\n')
        const back = parsed(file)
        expect(back.unread).toEqual([])
        expect(back.entries.map((entry) => `${entry.key}@${entry.locale}=${entry.text}`)).toContain('start.lead@pt=**Texto** corrido')
        expect(back.base['albums.title']).toEqual([printOf('Albums'), printOf('Álbuns')])
        expect(reviewFile(back, values(), deps)).toEqual({ changes: [], refused: [] })
    })

    it('a text with a line break and a quote survives the trip', () => {
        const odd = withText(values(), 'start.lead', 'pt', 'Linha um\n«dois» "três"')
        expect(parsed(writeTextsFile(odd)).entries.find((entry) => entry.key === 'start.lead' && entry.locale === 'pt')?.text).toBe('Linha um\n«dois» "três"')
    })

    it('a file without the mark is not the file of texts', () => {
        expect(readTextsFile('# Meeting notes\n- en: "Albums"')).toEqual({ ok: false, reason: 'not_texts' })
    })

    it('says what changes, with the text of the site and the text of the file', () => {
        const review = reviewFile(parsed(edited('albums.title', 'pt', 'Álbuns', 'Os álbuns')), values(), deps)
        expect(review).toEqual({ changes: [{ key: 'albums.title', locale: 'pt', site: 'Álbuns', file: 'Os álbuns', both: false }], refused: [] })
    })

    it('refuses, with the reason, a key the site does not have, a text that breaks the rule and a line it cannot read', () => {
        const file = edited('albums.count', 'pt', '{count} álbuns', 'muitos álbuns') + '\n### ghost.key\n- en: "Boo"\n### albums.title\n- pt: Álbuns sem aspas\n'
        const review = reviewFile(parsed(file), values(), deps)
        expect(review.changes).toEqual([])
        expect(review.refused.map((entry) => entry.reason).sort()).toEqual(['placeholders', 'unknown_key', 'unreadable'])
    })

    it('an old file never puts an old text back: a text the file left alone changes nothing, even when the site moved on', () => {
        const old = writeTextsFile(values())
        const moved = withText(values(), 'albums.title', 'pt', 'Álbuns novos')
        expect(reviewFile(parsed(old), moved, deps)).toEqual({ changes: [], refused: [] })
    })

    it('a text changed in the file AND on the site since the download is «changed on both sides»', () => {
        const moved = withText(values(), 'albums.title', 'pt', 'Álbuns novos')
        const review = reviewFile(parsed(edited('albums.title', 'pt', 'Álbuns', 'Os álbuns')), moved, deps)
        expect(review.changes).toEqual([{ key: 'albums.title', locale: 'pt', site: 'Álbuns novos', file: 'Os álbuns', both: true }])
    })
})

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

async function show(options: PropsOptions = {}) {
    const kept: Array<{ name: string; content: string }> = []
    const props = { ...panelProps({ section: 'file', ...options }), saveFile: (name: string, content: string) => { kept.push({ name, content }) } }
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    /** Picks a file in the field, as the person does. */
    const send = (name: string, content: string) => act(async () => {
        const input = app.querySelector('[data-act="file-upload"] input[type="file"]') as HTMLInputElement
        Object.defineProperty(input, 'files', { configurable: true, value: [new File([content], name, { type: 'text/markdown' })] })
        input.dispatchEvent(new Event('change', { bubbles: true }))
        await new Promise((resolve) => setTimeout(resolve, 30))
    })
    return { props, app, act, click, send, kept }
}

describe('«Texto em arquivo (.md)» in the Painel (F100, REQ-04)', () => {
    it('is the first section of the side menu and downloads every text saved as one file', async () => {
        const { app, click, kept } = await show()
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Texts as a file (.md)')
        expect(app.querySelector('[data-file-count]')?.textContent).toBe('4 texts, on 3 screens, in English and in Portuguese.')
        // UAT-333: «Baixar» and «Enviar» are the orange keys, inside cards with the kit's padding
        expect(['file-download', 'file-upload'].map((act) => app.querySelector(`[data-act="${act}"]`)?.className)).toEqual(['ak-btn pri', 'ak-btn pri'])
        expect([...app.querySelectorAll('.ak-blk > .ak-blk-h')].map((head) => head.textContent)).toEqual(['1Download', '2SendThe file changes only texts that already exist. The markers between braces must stay in the text.'])
        await click('[data-act="file-download"]')
        expect(kept).toEqual([{ name: FILE_NAME, content: writeTextsFile(values()) }])
    })

    it('a file that is not the file of texts is not sent, and nothing changes', async () => {
        const { app, send } = await show()
        await send('meeting-notes.md', '# Notes')
        expect(app.querySelector('[data-file="refused"]')?.textContent).toContain('«meeting-notes.md» is not the file of texts')
        expect(app.querySelector('[data-block="file-review"]')).toBeNull()
        expect(app.querySelector('.cms-bar')?.getAttribute('data-unsaved')).toBe('0')
    })

    it('shows what changes and what is refused; «Put N changes live» saves them in one step, and nothing is saved before it (UAT-335; MDF-03, MDF-08)', async () => {
        const { app, click, send, props } = await show()
        await send('album-blender-texts.md', edited('albums.title', 'pt', 'Álbuns', 'Os álbuns') + '\n### ghost.key\n- en: "Boo"\n')
        expect(app.querySelector('[data-block="file-review"] header p')?.textContent).toContain('1 text changes')
        // UAT-338: the review is inside «Enviar», not a card inside the card
        expect(app.querySelector('[data-block="file-upload"] [data-block="file-review"]')).not.toBeNull()
        expect(app.querySelector('.ak-blk .ak-blk')).toBeNull()
        expect(app.querySelector('[data-change="albums.title@pt"] del')?.textContent).toBe('Álbuns')
        expect(app.querySelector('[data-change="albums.title@pt"] ins')?.textContent).toBe('Os álbuns')
        expect([...app.querySelectorAll('[data-refused-reason]')].map((entry) => entry.getAttribute('data-refused-reason'))).toEqual(['unknown_key'])
        expect(props.store.saves).toEqual([])
        expect(app.querySelector('[data-act="file-apply"]')?.textContent).toBe('Put 1 change live')
        await click('[data-act="file-apply"]')
        expect(props.store.saves).toEqual([{ locale: 'pt', loadedRev: 5, edits: { 'albums.title': 'Os álbuns' } }])
        expect(app.querySelector('[data-state="confirm"]')).toBeNull() // nothing is asked after the review
        expect(app.querySelector('[data-state="saved"] b')?.textContent).toBe('✓ Saved and live: 1 text.') // F105: the same «saved and live», with what went
        expect(app.querySelector('[data-state="saved"] .cms-keys')?.textContent).toBe('albums.title')
        expect(app.querySelector('[data-file="done"]')?.textContent).toContain('1 text live. The file you downloaded before is old now')
        expect(app.querySelector('.cms-bar')?.getAttribute('data-unsaved')).toBe('0')
        expect(app.querySelector('[data-block="file-review"]')).toBeNull()
    })

    it('a text of the file that breaks the rule of the site never reaches the save, and a save another device beat comes back as the conflict of always', async () => {
        const conflict = async () => ({ status: 'conflict' as const, rev: 6, texts: { 'albums.title': 'Álbuns de outro' }, conflicts: [{ key: 'albums.title', loaded: null, other: 'Álbuns de outro', yours: 'Os álbuns' }] })
        const { app, click, send, props } = await show({ answer: conflict })
        await send('album-blender-texts.md', edited('albums.title', 'pt', 'Álbuns', 'Os álbuns'))
        await click('[data-act="file-apply"]')
        expect(props.store.saves).toHaveLength(1)
        expect(app.querySelector('[data-state="conflict"]')).not.toBeNull()
        expect(app.querySelector('[data-file="done"]')).toBeNull()
    })

    it('a text changed on both sides asks which one stays, and nothing is brought in before the choice', async () => {
        const moved = stored({ sources: { code: CODE, published: { en: {}, pt: { 'albums.title': 'Álbuns novos' } }, approved: ['blend.title', 'start.lead'] } })
        const { app, click, send } = await show({ start: moved })
        await send('album-blender-texts.md', edited('albums.title', 'pt', 'Álbuns', 'Os álbuns'))
        expect(app.querySelector('[data-change="albums.title@pt"]')?.getAttribute('data-both')).toBe('true')
        expect((app.querySelector('[data-act="file-apply"]') as HTMLButtonElement).disabled).toBe(true)
        expect(app.querySelector('[data-waiting-picks]')?.getAttribute('data-waiting-picks')).toBe('1')
        await click('[data-change="albums.title@pt"] input[value="file"]')
        expect((app.querySelector('[data-act="file-apply"]') as HTMLButtonElement).disabled).toBe(false)
        await click('[data-change="albums.title@pt"] input[value="site"]')
        expect((app.querySelector('[data-act="file-apply"]') as HTMLButtonElement).disabled).toBe(true) // keeping the site's leaves nothing to bring
    })

    it('with a change not saved in the Painel the file cannot be sent: save or discard first', async () => {
        const { app, act, click } = await show()
        await click('.ak-nav a[href="/admin/texts"]')
        await click('.tx-list [data-screen="albums"]') // «Textos» opens on the first screen of the list, «Create» (F101)
        await click('[data-key="albums.title"] [data-act="edit"]')
        await act(() => type(app.querySelector('[data-key="albums.title"] [data-lang="en"] input.ak-input') as HTMLInputElement, 'Records'))
        await click('.ak-nav a[href="/admin/file"]')
        expect(app.querySelector('[data-file="save-first"]')?.textContent).toContain('1 change not saved')
        expect((app.querySelector('[data-act="file-upload"] input') as HTMLInputElement).disabled).toBe(true)
    })
})
