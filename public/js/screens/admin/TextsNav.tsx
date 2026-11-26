/**
 * The way to a screen of «Textos» (F101, REQ-01; the approved prototype A2, design/proposals/f101-texts/): the screens in
 * four areas, drawn as the kit's index (a dot per screen on a thin line, the name on the left, what waits and how many texts
 * on the right). Beside the texts on the computer; on the phone, behind the button «Tela · <área>», in a sheet.
 *
 * In a list across the screens (the search, «só os que aguardam você») the number is how many texts the list found on each
 * screen, a screen with none stays in its place, dimmed, and a touch goes to its group instead of opening it.
 */
import { useEffect, useRef, type RefObject } from 'react'
import { t } from '../../i18n/t.js'
import type { AreaEntry, ScreenEntry } from './model'
import { screenNameKey } from './textsMap'

/** The name of a screen, as the owner reads it. */
export const screenName = (id: string): string => t(screenNameKey(id))
export const areaName = (id: string): string => t(`admin.texts.area.${id}`)

export interface ListProps {
    areas: readonly AreaEntry[]
    /** The screen on view. */
    current: string
    /** In a list across the screens: how many texts it found, by screen; null on a screen. */
    hits: Record<string, number> | null
    /** What the owner folded or opened by hand, by area (true is folded). */
    folded: Record<string, boolean>
    /** Every area open (the sheet of the phone). */
    whole?: boolean
    onFold: (area: string, folded: boolean) => void
    onGo: (screen: string) => void
    onJump: (screen: string) => void
    listRef?: RefObject<HTMLElement | null>
}

/** An area is open when it holds the screen on view, something that waits, or a hit; the others fold to one line. */
function isOpen(area: AreaEntry, { current, hits, folded, whole }: ListProps): boolean {
    if (whole) return true
    if (folded[area.id] !== undefined) return !folded[area.id]
    if (hits) return area.screens.some((screen) => hits[screen.id])
    return area.waiting > 0 || area.screens.some((screen) => screen.id === current)
}

function ScreenLine({ screen, list }: { screen: ScreenEntry; list: ListProps }) {
    const { hits, current } = list
    const found = hits ? hits[screen.id] ?? 0 : 0
    return (
        <li>
            <button type="button" data-screen={screen.id} className={hits && !found ? 'dim' : undefined} aria-current={!hits && screen.id === current ? 'true' : undefined}
                onClick={() => (hits ? list.onJump(screen.id) : list.onGo(screen.id))}>
                <span>{screenName(screen.id)}</span>
                {hits
                    ? <span className="tx-c">{found}</span>
                    : <>{screen.waiting > 0 && <span className="cms-n" title={t('admin.tag.pending')}>{screen.waiting}</span>}<span className="tx-c">{screen.keys.length}</span></>}
            </button>
        </li>
    )
}

export function ScreenList(list: ListProps) {
    const { areas, hits } = list
    return (
        <nav ref={list.listRef} className="tx-list ix" aria-label={t('admin.texts.screens')}>
            <p className="tx-legend">
                {hits ? t('admin.texts.legend.found') : <>{t('admin.texts.legend.count')} · <span className="cms-n" aria-hidden="true">2</span> {t('admin.texts.legend.waiting')}</>}
            </p>
            {areas.filter((area) => area.screens.length > 0).map((area) => {
                const open = isOpen(area, list)
                return (
                    <div key={area.id} className="tx-blk" data-area={area.id}>
                        <button type="button" className="tx-fold" data-fold={area.id} aria-expanded={open} onClick={() => list.onFold(area.id, open)}>
                            <span>{areaName(area.id)}{area.id === 'panel' && <> <span className="ak-badge accent">{t('admin.texts.area.new')}</span></>}</span>
                            {!open && !hits && <>{area.waiting > 0 && <span className="cms-n" title={t('admin.tag.pending')}>{area.waiting}</span>}<span className="tx-c">{area.count}</span></>}
                            <i aria-hidden="true">{open ? '▾' : '▸'}</i>
                        </button>
                        {open && <ol className="tx-ix">{area.screens.map((screen) => <ScreenLine key={screen.id} screen={screen} list={list} />)}</ol>}
                    </div>
                )
            })}
        </nav>
    )
}

/** On the phone: the screen on view with its area and its counts; a touch opens the list in a sheet. */
export function ScreenPick({ screen, onOpen, pickRef }: { screen: ScreenEntry; onOpen: () => void; pickRef?: RefObject<HTMLButtonElement | null> }) {
    return (
        <button ref={pickRef} type="button" className="tx-pick" data-act="pick-screen" aria-haspopup="dialog" onClick={onOpen}>
            <span><small>{t('admin.texts.pick', { area: areaName(screen.area) })}</small><b>{screenName(screen.id)}</b></span>
            {screen.waiting > 0 && <span className="cms-n" title={t('admin.tag.pending')}>{screen.waiting}</span>}
            <span className="tx-c">{screen.keys.length}</span>
            <span aria-hidden="true">▾</span>
        </button>
    )
}

/** The list in a sheet, every area open: «Escolha a tela». Escape and a touch outside close it. */
export function ScreenSheet({ list, onClose }: { list: ListProps; onClose: () => void }) {
    const close = useRef<HTMLButtonElement | null>(null)
    useEffect(() => {
        close.current?.focus()
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [onClose])
    return (
        <div className="tx-sheet" data-sheet="screens" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
            <div className="tx-sheet-in" role="dialog" aria-modal="true" aria-label={t('admin.texts.sheet')}>
                <div className="tx-sheet-h">{t('admin.texts.sheet')}<button ref={close} type="button" className="ak-btn" data-act="sheet-close" onClick={onClose}>{t('admin.texts.close')}</button></div>
                <ScreenList {...list} whole listRef={undefined} />
            </div>
        </div>
    )
}
