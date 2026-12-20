/**
 * «Genres» - the section the album window of an inventory item gains (F111, S-85, REQ-04): the genres and the styles of the album, where they came
 * from (Discogs, Apple Music or the person), «Read again», the field to write one's own genres (separated by commas) and the way back to the genres
 * read. What the person writes is kept apart and a reading never changes it (models/inventoryGenre.js).
 *
 * The section draws what its host says (`view()`), asks the host for every action and draws again when the action ends: it keeps no genre of its own.
 * Every genre is text from outside: written as text, never as HTML.
 */
import { useState, type FormEvent, type ReactNode } from 'react'
import { t } from '../../i18n/t.js'
import { BOX, HEADING, SMALL, TAG } from './valueParts'
import { GENRE_SOURCES } from '../../models/inventoryGenre.js'
import { Icon } from '../Icon'
import '../../i18n/genreTexts.js'

/** What the window shows of the genres of the item (controllers/InventoryController.js `genresViewOf`). */
export interface GenreView {
    genres: string[]
    styles: string[]
    source: string | null
    written: string[] | null
    reading: boolean
    busy: boolean
}

/** What the section asks of the inventory: every action, answered when it ends. */
export interface GenreHost {
    view: () => GenreView
    onRead: () => Promise<unknown>
    onWrite: (text: string) => Promise<boolean>
    onForget: () => Promise<unknown>
}

const FROM: Record<string, string> = {
    [GENRE_SOURCES.REFERENCE]: 'inventory.genres.window.from.reference',
    [GENRE_SOURCES.FIRST]: 'inventory.genres.window.from.first',
    [GENRE_SOURCES.SECOND]: 'inventory.genres.window.from.second',
    [GENRE_SOURCES.YOU]: 'inventory.genres.window.from.you'
}

const BUTTON = 'px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/10 bg-white/5 text-white hover:bg-white/10 disabled:opacity-50'

function Names({ names, role }: { names: string[]; role: string }) {
    return (
        <ul className="flex flex-wrap gap-1.5" data-role={role}>
            {names.map(name => <li key={name} className={TAG}>{name}</li>)}
        </ul>
    )
}

/** «Read again», and the way back to the read genres when the person wrote their own. */
function ReadRow({ reading, busy, written, onRead, onForget }: { reading: boolean; busy: boolean; written: boolean; onRead: () => void; onForget: () => void }) {
    return (
        <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className={BUTTON} data-action="read-genres" disabled={reading || busy} onClick={onRead}>
                {reading ? t('inventory.genres.window.reading') : t('inventory.genres.window.readAgain')}
            </button>
            {written ? <button type="button" className="text-accent-primary underline text-xs" data-action="forget-genres" disabled={reading} onClick={onForget}>{t('inventory.genres.window.useRead')}</button> : null}
        </div>
    )
}

export function GenreSection({ host, folded = false }: { host: GenreHost; folded?: boolean }) {
    const [, setDraws] = useState(0)
    const [open, setOpen] = useState(false)
    const [pending, setPending] = useState(false)
    const view = host.view()
    const [text, setText] = useState((view.written ?? []).join(', '))
    const reading = pending || view.reading

    const act = async (action: () => Promise<unknown>): Promise<void> => {
        setPending(true)
        try {
            await action()
        } finally {
            setPending(false)
            setDraws(count => count + 1)
        }
    }
    const save = (event: FormEvent): void => {
        event.preventDefault()
        void act(() => host.onWrite(text))
    }
    const forget = (): void => {
        setText('')
        void act(host.onForget)
    }

    const section = (
        <section className={`${BOX} mt-3`} data-role="genre-section" aria-labelledby="albumWindowGenresTitle">
            <h3 id="albumWindowGenresTitle" className={HEADING}>{t('inventory.genres.window.title')}</h3>
            {view.genres.length > 0
                ? <Names names={view.genres} role="genres" />
                : <p className="text-sm text-gray-400" data-role="no-genre">{t('inventory.genres.window.none')}</p>}
            {view.styles.length > 0
                ? <div className="mt-2"><p className="text-[11px] text-gray-500 mb-1">{t('inventory.genres.window.styles')}</p><Names names={view.styles} role="styles" /></div>
                : null}
            {view.source ? <p className={SMALL} data-role="genre-source">{t(FROM[view.source])}</p> : null}
            <ReadRow reading={reading} busy={view.busy} written={Boolean(view.written)} onRead={() => { void act(host.onRead) }} onForget={forget} />
            <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={save}>
                <label className="flex-1 min-w-[12rem] text-xs text-gray-400">
                    {t('inventory.genres.window.write')}
                    <input
                        id="inventoryGenresInput"
                        type="text"
                        className="mt-1 w-full rounded-lg bg-black/30 border border-white/10 px-2 py-1.5 text-sm text-white"
                        value={text}
                        maxLength={600}
                        onChange={event => setText(event.target.value)}
                    />
                </label>
                <button type="submit" className={BUTTON} data-action="write-genres" disabled={reading}>{t('inventory.genres.window.save')}</button>
            </form>
        </section>
    )
    if (!folded) return section
    return <GenreFold view={view} open={open} toggle={() => setOpen(current => !current)}>{section}</GenreFold>
}

/**
 * «Genres» folded to one line on the computer (F133 REQ-06, MJRP 2026-12-20: «quero ver as faixas»): the genres of the album, and a press opens the
 * whole section (where they came from, «Read again», one's own genres) below the line.
 */
function GenreFold({ view, open, toggle, children }: { view: GenreView; open: boolean; toggle: () => void; children: ReactNode }) {
    const names = view.genres.length > 0 ? view.genres.join(' · ') : t('inventory.genres.window.none')
    return (
        <div className={`value-fold value-fold--genre${open ? ' is-open' : ''}`} data-role="genre-fold">
            <div className="value-fold__line">
                <button type="button" className="value-fold__toggle" aria-expanded={String(open) as 'true' | 'false'} aria-controls="albumWindowGenreDetails" onClick={toggle}>
                    <span className="value-fold__label">{t('inventory.genres.window.title')}</span>
                    <span className="value-fold__value"><span className="value-fold__genres" data-role="genre-names">{names}</span></span>
                    <Icon name="ChevronDown" className="value-fold__chevron" />
                </button>
            </div>
            <div id="albumWindowGenreDetails" className="value-fold__panel" hidden={!open}>{children}</div>
        </div>
    )
}
