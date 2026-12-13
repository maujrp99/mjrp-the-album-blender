/**
 * «Topo e menu» (F100, REQ-05; the prototype's TOP-02 to TOP-04): the ORDER of the five stops of the app's menu, their names
 * in English and Portuguese, and how the bars read with what is on screen now. The bar of the computer and the bar at the
 * foot of the phone are one list of stops (shell/phoneTabs.ts): ONE order for both, the entry page's too; but each bar has its own
 * name for a stop (UAT-339: «Português · computador», «Português · celular»), both starting as the same word.
 *
 * The names are published texts (`shell.nav.*` for the computer, `shell.phone.tab*` for the phone); the order is the `order` of the published identity
 * (shared/content/identity.js; `published/identity`), which the bars read. One «Descartar · Salvar», in the top bar, for both.
 */
import { useState } from 'react'
import { textOf } from '../../ui/admin-kit/index'
import { t } from '../../i18n/t.js'
import { NamedFields } from './NamedFields'
import { IdentityMessage, SaveBar, extraOf } from './SaveBar'
import type { RowDeps } from './TextRow'
import { LOCALES } from './model'
import type { Identity } from './useIdentity'
import type { Panel } from './usePanel'

/** The text that names each stop (shell/phoneTabs.ts), by the stop's id. */
export const STOP_KEY: Record<string, string> = {
    home: 'shell.phone.tabStart', albums: 'shell.phone.tabAlbums', blend: 'shell.phone.tabBlend', playlists: 'shell.phone.tabPlaylists', inventory: 'shell.phone.tabInventory',
}
/** The text that names each stop on the computer's top bar (shell/BarMenu.tsx writes the same keys), by the stop's id. */
export const DESK_KEY: Record<string, string> = {
    home: 'shell.nav.start', albums: 'shell.nav.albums', blend: 'shell.nav.blend', playlists: 'shell.nav.playlists', inventory: 'shell.nav.inventory',
}
/** The names of the stops on the phone, in the order of the code. */
export const STOP_KEYS = Object.values(STOP_KEY)
/** The names of the stops on the computer, in the order of the code. */
export const DESK_KEYS = Object.values(DESK_KEY)

/** The order with one stop moved one place up or down; the same order when it is at the end. */
export function moved(order: readonly string[], stop: string, by: -1 | 1): string[] {
    const from = order.indexOf(stop)
    const to = from + by
    if (from < 0 || to < 0 || to >= order.length) return [...order]
    const next = [...order]
    next[from] = order[to]
    next[to] = stop
    return next
}

/** The order with a stop taken to the place of another (the drag, UAT-339); the same order when it is dropped on itself. */
export function takenTo(order: readonly string[], stop: string, target: string): string[] {
    const from = order.indexOf(stop)
    const to = order.indexOf(target)
    if (from < 0 || to < 0 || from === to) return [...order]
    const next = order.filter((one) => one !== stop)
    next.splice(to, 0, stop)
    return next
}

function Order({ panel, identity }: { panel: Panel; identity: Identity }) {
    const { order } = identity.value
    const [dragged, setDragged] = useState<string | null>(null)
    const name = (stop: string, locale: 'en' | 'pt') => textOf(panel.values, STOP_KEY[stop], locale)
    const out = order.filter((stop, place) => identity.saved.order[place] !== stop)
    return (
        <>
            <ol className="cms-order" data-order={order.join(' ')}>
                {order.map((stop, place) => (
                    <li key={stop} className={identity.saved.order[place] === stop ? 'cms-order-row' : 'cms-order-row moved'} data-stop={stop} data-moved={identity.saved.order[place] === stop ? undefined : ''}
                        draggable onDragStart={(event) => { setDragged(stop); if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', stop) } }}
                        onDragOver={(event) => { if (dragged) event.preventDefault() }}
                        onDrop={(event) => { event.preventDefault(); if (dragged) identity.edit({ order: takenTo(order, dragged, stop) }); setDragged(null) }}
                        onDragEnd={() => setDragged(null)}>
                        <span className="cms-order-grip" data-act="stop-grip" aria-hidden="true" />
                        <span className="cms-order-n">{place + 1}</span>
                        <span className="cms-order-name"><b>{name(stop, 'pt')}</b><small>{name(stop, 'en')}</small></span>
                        <span className="cms-acts">
                            <button type="button" className="ak-btn sm" data-act="stop-up" disabled={place === 0} aria-label={t('admin.menu.order.up', { name: name(stop, 'pt') })} onClick={() => identity.edit({ order: moved(order, stop, -1) })}>↑</button>
                            <button type="button" className="ak-btn sm" data-act="stop-down" disabled={place === order.length - 1} aria-label={t('admin.menu.order.down', { name: name(stop, 'pt') })} onClick={() => identity.edit({ order: moved(order, stop, 1) })}>↓</button>
                        </span>
                    </li>
                ))}
            </ol>
            <p className="ak-hint" aria-live="polite" data-order-said={out.length}>{out.length ? t('admin.menu.order.changed', { names: out.map((stop) => name(stop, 'pt')).join(', ') }) : t('admin.menu.order.same')}</p>
        </>
    )
}

/** Card 1, «A ordem do menu»; the screen's one «Descartar · Salvar» (the order and the names) goes to the top bar from here. */
export function MenuOrder({ panel, identity }: { panel: Panel; identity: Identity }) {
    return (
        <div data-block="menu-order">
            <SaveBar panel={panel} extra={extraOf(identity)} />
            <IdentityMessage identity={identity} />
            <Order panel={panel} identity={identity} />
        </div>
    )
}

/** Card 2, «Os nomes»: a stop has a name on the computer's bar and one on the phone's, each in English and Portuguese. */
export function MenuNames({ panel, identity, deps }: { panel: Panel; identity: Identity; deps: RowDeps }) {
    const code = panel.stored?.sources.code
    const called = (key: string, stop: string) => code?.pt?.[key] ?? code?.en[key] ?? stop
    const stops = identity.value.order.flatMap((stop) => [
        { key: DESK_KEY[stop], label: t('admin.menu.names.desk', { name: called(STOP_KEY[stop], stop) }) },
        { key: STOP_KEY[stop], label: t('admin.menu.names.phone', { name: called(STOP_KEY[stop], stop) }) },
    ])
    return <div data-block="menu-names"><NamedFields texts={stops} panel={panel} deps={deps} /></div>
}

/** Card 3, «Como fica»: the two bars, the computer's and the phone's, in each language, with the order and the names on screen now. */
export function MenuPreview({ panel, identity }: { panel: Panel; identity: Identity }) {
    return (
        <div className="cms-barsample" data-block="menu-preview">
            {(['desk', 'phone'] as const).flatMap((kind) => LOCALES.map((locale) => (
                <ol key={`${kind}-${locale}`} data-bar-lang={locale} data-bar-kind={kind} aria-label={`${t(`admin.lang.${locale}`)} · ${t(`admin.menu.preview.${kind}`)}`}>
                    {identity.value.order.map((stop) => <li key={stop}>{textOf(panel.values, (kind === 'desk' ? DESK_KEY : STOP_KEY)[stop], locale)}</li>)}
                </ol>
            )))}
        </div>
    )
}
