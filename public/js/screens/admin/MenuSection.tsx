/**
 * «Topo e menu» (F100, REQ-05; the prototype's TOP-02 to TOP-04): the ORDER of the five stops of the app's menu, their names
 * in English and Portuguese, and how the bar reads with what is on screen now. The bar of the computer and the bar at the
 * foot of the phone are one list (shell/phoneTabs.ts): one order and one name per stop, for both.
 *
 * The names are published texts (`shell.phone.tab*`); the order is the `order` of the published identity
 * (shared/content/identity.js; `published/identity`), which the bars read. One «Descartar · Salvar», in the top bar, for both.
 */
import { textOf } from '../../ui/admin-kit/index'
import { t } from '../../i18n/t.js'
import { Card, NamedFields } from './NamedFields'
import { IdentityMessage, SaveBar, extraOf } from './SaveBar'
import type { RowDeps } from './TextRow'
import { LOCALES } from './model'
import type { Identity } from './useIdentity'
import type { Panel } from './usePanel'

/** The text that names each stop (shell/phoneTabs.ts), by the stop's id. */
export const STOP_KEY: Record<string, string> = {
    home: 'shell.phone.tabStart', albums: 'shell.phone.tabAlbums', blend: 'shell.phone.tabBlend', playlists: 'shell.phone.tabPlaylists', inventory: 'shell.phone.tabInventory',
}
/** The names of the stops, in the order of the code. */
export const STOP_KEYS = Object.values(STOP_KEY)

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

function Order({ panel, identity }: { panel: Panel; identity: Identity }) {
    const { order } = identity.value
    const name = (stop: string, locale: 'en' | 'pt') => textOf(panel.values, STOP_KEY[stop], locale)
    const out = order.filter((stop, place) => identity.saved.order[place] !== stop)
    return (
        <>
            <ol className="cms-order" data-order={order.join(' ')}>
                {order.map((stop, place) => (
                    <li key={stop} className={identity.saved.order[place] === stop ? 'cms-order-row' : 'cms-order-row moved'} data-stop={stop} data-moved={identity.saved.order[place] === stop ? undefined : ''}>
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

export function MenuSection({ panel, identity, deps }: { panel: Panel; identity: Identity; deps: RowDeps }) {
    // a stop is named by the name the code gave it: «Create», «Albums»…
    const stops = identity.value.order.map((stop) => ({ key: STOP_KEY[stop], label: t('admin.menu.stop', { name: panel.stored?.sources.code.en[STOP_KEY[stop]] ?? stop }) }))
    return (
        <>
            <SaveBar panel={panel} extra={extraOf(identity)} />
            <IdentityMessage identity={identity} />
            <Card id="menu-order" n={1} title={t('admin.menu.order.title')} hint={t('admin.menu.order.hint')}>
                <Order panel={panel} identity={identity} />
            </Card>
            <Card id="menu-names" n={2} title={t('admin.menu.names.title')} hint={t('admin.menu.names.hint')}>
                <NamedFields texts={stops} panel={panel} deps={deps} />
            </Card>
            <Card id="menu-preview" n={3} title={t('admin.menu.preview.title')} hint={t('admin.menu.preview.hint')}>
                <div className="cms-barsample">
                    {LOCALES.map((locale) => (
                        <ol key={locale} data-bar-lang={locale} aria-label={t(`admin.lang.${locale}`)}>
                            {identity.value.order.map((stop) => <li key={stop}>{textOf(panel.values, STOP_KEY[stop], locale)}</li>)}
                        </ol>
                    ))}
                </div>
            </Card>
        </>
    )
}
