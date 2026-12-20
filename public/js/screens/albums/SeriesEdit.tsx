/**
 * The window to edit a series (F83 wave 5b; it was components/series/SeriesEditModal.js): the name, the albums of the series, and the one
 * album picker (F57) to add more. The state and the rules are in seriesEditSession.ts; this draws them in the shell of the window of the app.
 *
 * The list is made again at each change, as the hand-made one was (`session.draws` is in the keys of the rows), so a button that was pressed
 * is gone and the focus goes back to the page. The window has no Escape, no click on the backdrop and no focus trap, as before.
 *
 * F109 (REQ-01): each album moves up and down in the list, as the recipes of the Painel do (screens/admin/RecipesPanel.tsx): by its two
 * arrows, on the computer, the phone and the keyboard, and on the computer by a drag too (the row has a grip and its place in the list).
 * After an arrow the keyboard stays on the album that moved (its button of the same direction, or the other at an end), and a screen reader
 * hears its new place. The order is the series' only after «Save Changes» (the same write as ever); «Cancel» leaves it as it was.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type DragEvent } from 'react'
import { t } from '../../i18n/t.js'
import { parseAlbumQuery } from '../../models/albumQuery.js'
import { titleOfQuery } from '../../models/albumDiscs.js'
import { SaveStatus } from '../../models/seriesDraft.js'
import { albumSearchService } from '../../services/album-search/AlbumSearchService.js'
import { AlbumPickerPanel } from '../../ui/albumPicker/AlbumPickerPanel'
import { Icon } from '../../ui/Icon'
import { ResizeHandle, useResizableHeight } from '../../ui/ResizeHandle'
import { ModalShell } from '../../ui/ModalShell'
import toast from '../../stores/toasts.js'
import { PROBLEM_TEXT, type AlbumQuery, type SeriesEditSession } from './seriesEditSession'

const WINDOW_ID = 'edit-series-modal'

/** The drag to reorder, on the computer (F109): which row is held and which one it is over. The arrows do the same without dragging. */
interface Drag {
    over: number | null
    start: (event: DragEvent, index: number) => void
    overOn: (event: DragEvent, index: number) => void
    drop: (event: DragEvent, index: number) => void
    end: () => void
}

function useDrag(session: SeriesEditSession): Drag {
    const [held, setHeld] = useState<number | null>(null)
    const [over, setOver] = useState<number | null>(null)
    const end = () => { setHeld(null); setOver(null) }
    return {
        over,
        start: (event, index) => { setHeld(index); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(index)) },
        overOn: (event, index) => { if (held === null) return; event.preventDefault(); setOver(index === held ? null : index) },
        drop: (event, index) => {
            if (held === null) return
            event.preventDefault()
            end()
            session.moveAlbumTo(held, index)
        },
        end,
    }
}

function Row({ session, query, index, drag }: { session: SeriesEditSession; query: AlbumQuery; index: number; drag: Drag }) {
    const read = parseAlbumQuery(query) as { artist: string; title: string }
    const artist = read.artist
    const title = titleOfQuery(read.title, query) as string
    const last = session.albumQueries.length - 1
    const moved = session.moved?.index === index ? 'true' : undefined
    const name = <span className="text-sm truncate flex-1">{artist ? `${artist} - ${title}` : title}</span>
    const buttons = (
        <>
            <MoveButtons session={session} index={index} title={title} last={last} />
            <button type="button" className="btn btn-ghost btn-sm text-red-400 hover:text-red-300" title={t('albums.edit.remove')} aria-label={t('albums.edit.removeNamed', { title })} data-action="remove-album" onClick={() => session.removeAlbumAt(index)}>x</button>
        </>
    )
    // the phone: the arrows and no drag (F76); its row is the one it always had
    if (session.phone) return <div className="flex items-center justify-between p-2 bg-white/5 rounded-lg mb-1" data-album-row="true" data-moved={moved}>{name}{buttons}</div>
    return (
        <div className="flex items-center justify-between p-2 bg-white/5 rounded-lg mb-1" data-album-row="true" data-moved={moved} data-over={drag.over === index ? 'true' : undefined}
            draggable onDragStart={(event) => drag.start(event, index)} onDragOver={(event) => drag.overOn(event, index)} onDrop={(event) => drag.drop(event, index)} onDragEnd={drag.end}>
            <i className="series-grip" title={t('albums.edit.grip')} aria-hidden="true"><Icon name="GripVertical" className="w-4 h-4" /></i>
            <i className="series-pos" aria-hidden="true">{index + 1}</i>
            {name}{buttons}
        </div>
    )
}

/** Each album moves up and down by its two arrows: a tap on the phone (F76), a click or the keyboard on the computer (F109). */
function MoveButtons({ session, index, title, last }: { session: SeriesEditSession; index: number; title: string; last: number }) {
    return (
        <>
            <button type="button" className="series-move-btn" aria-label={t('albums.edit.moveUp', { title })} data-action="move-up" disabled={index === 0} onClick={() => session.moveAlbumAt(index, -1)}>
                <Icon name="ArrowUp" className="w-5 h-5 pointer-events-none" />
            </button>
            <button type="button" className="series-move-btn series-move-btn--down" aria-label={t('albums.edit.moveDown', { title })} data-action="move-down" disabled={index === last} onClick={() => session.moveAlbumAt(index, 1)}>
                <Icon name="ArrowUp" className="w-5 h-5 pointer-events-none" />
            </button>
        </>
    )
}

function Albums({ session }: { session: SeriesEditSession }) {
    const drag = useDrag(session)
    const box = useRef<HTMLDivElement>(null)
    // F129: the person makes the list taller by the bar under it (on the phone the list flows in the sheet, with no box and no bar)
    const size = useResizableHeight('seriesEdit.albums', 120)
    // after an arrow the rows are made again: the keyboard goes to the album that moved, on its button of the same direction, or the other at an end
    useEffect(() => {
        const moved = session.moved
        if (!moved?.action || moved.draw !== session.draws) return
        const row = box.current?.querySelectorAll('[data-album-row]')[moved.index]
        const wanted = row?.querySelector<HTMLButtonElement>(`[data-action="${moved.action}"]:not(:disabled)`) ?? row?.querySelector<HTMLButtonElement>('[data-action="move-up"]:not(:disabled), [data-action="move-down"]:not(:disabled)')
        wanted?.focus()
    }, [session, session.draws])
    return (
        <>
            <div className="space-y-1 max-h-[200px] overflow-y-auto custom-scrollbar mb-4 bg-black/20 rounded-lg p-3" data-series-albums="true" ref={box} style={session.phone ? undefined : size.style}>
                {session.albumQueries.length === 0
                    ? <p key={'empty' + String(session.draws)} className="text-gray-500 text-sm italic">{t('albums.edit.none')}</p>
                    : session.albumQueries.map((query, index) => <Row key={`${session.draws}-${index}`} session={session} query={query} index={index} drag={drag} />)}
            </div>
            {session.phone ? null : <ResizeHandle box={box} size={size} label={t('albums.edit.resizeAlbums')} name="series-albums" />}
            <p className="sr-only" aria-live="polite" data-series-said="true">{session.said}</p>
        </>
    )
}

export function SeriesEditWindow({ session }: { session: SeriesEditSession }) {
    useSyncExternalStore(session.subscribe, session.getVersion)
    const busy = session.save.status === SaveStatus.SAVING
    const message = session.save.status === SaveStatus.FAILED ? t(PROBLEM_TEXT[session.save.problem ?? ''] ?? PROBLEM_TEXT['write-failed']) : ''
    const footer = (
        <>
            <button type="button" className="btn btn-ghost" data-action="close-modal" onClick={() => session.close()}>{t('albums.edit.cancel')}</button>
            <button type="button" className="btn btn-primary" data-action="save-series" disabled={busy} aria-busy={busy ? 'true' : undefined} onClick={() => { void session.saveChanges() }}>
                {busy ? t('albums.edit.saving') : t('albums.edit.save')}
            </button>
        </>
    )
    return (
        <ModalShell id={WINDOW_ID} title={t('albums.edit.title')} size="lg" onClose={() => session.close()} footer={footer}>
            <div>
                <label className="block text-sm font-medium mb-2">{t('albums.edit.nameLabel')}</label>
                <input type="text" className="form-control w-full mb-6" defaultValue={session.name} placeholder={t('albums.edit.namePlaceholder')} onInput={(event) => { session.name = event.currentTarget.value }} />
                <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-medium">{t('albums.edit.albumsLabel')}</label>
                    <span className="badge badge-neutral text-xs" data-series-count="true">{t('albums.edit.count', { count: session.albumQueries.length })}</span>
                </div>
                <Albums session={session} />
                <AlbumPickerPanel service={albumSearchService} resizeKey="seriesEdit.picker" onPick={(album) => session.addAlbum(album)} warn={(text) => toast.warning(text)} />
                <p className={`text-sm text-red-400 mt-3${message ? '' : ' hidden'}`} role="alert">{message}</p>
            </div>
        </ModalShell>
    )
}
