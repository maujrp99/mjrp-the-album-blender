/**
 * «Genres» - the section the album window of an inventory item gains (F111, S-85, REQ-04): the genres and the styles of the album, where they came
 * from (Discogs, Apple Music or the person), «Read again», the field to write one's own genres (separated by commas) and the way back to the genres
 * read. What the person writes is kept apart and a reading never changes it (models/inventoryGenre.js).
 *
 * The section draws what its host says (`view()`), asks the host for every action and draws again when the action ends: it keeps no genre of its own.
 * Every genre is text from outside: written as text, never as HTML.
 */
import { useState, type FormEvent } from 'react'
import { t } from '../../i18n/t.js'
import { BOX, HEADING, SMALL, TAG } from './valueParts'
import { GENRE_SOURCES } from '../../models/inventoryGenre.js'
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

export function GenreSection({ host }: { host: GenreHost }) {
    const [, setDraws] = useState(0)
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

    return (
        <section className={`${BOX} mt-3`} data-role="genre-section" aria-labelledby="albumWindowGenresTitle">
            <h3 id="albumWindowGenresTitle" className={HEADING}>{t('inventory.genres.window.title')}</h3>
            {view.genres.length > 0
                ? <Names names={view.genres} role="genres" />
                : <p className="text-sm text-gray-400" data-role="no-genre">{t('inventory.genres.window.none')}</p>}
            {view.styles.length > 0
                ? <div className="mt-2"><p className="text-[11px] text-gray-500 mb-1">{t('inventory.genres.window.styles')}</p><Names names={view.styles} role="styles" /></div>
                : null}
            {view.source ? <p className={SMALL} data-role="genre-source">{t(FROM[view.source])}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" className={BUTTON} data-action="read-genres" disabled={reading || view.busy} onClick={() => { void act(host.onRead) }}>
                    {reading ? t('inventory.genres.window.reading') : t('inventory.genres.window.readAgain')}
                </button>
                {view.written ? <button type="button" className="text-accent-primary underline text-xs" data-action="forget-genres" disabled={reading} onClick={forget}>{t('inventory.genres.window.useRead')}</button> : null}
            </div>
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
}
