/**
 * «Topo e menu» (F100, REQ-05; the prototype's TOP-03 and TOP-04): the names of the five stops of the app's menu, in English
 * and Portuguese, and how the bar reads with the names being typed. The bar of the computer and the bar at the foot of the
 * phone are one list (shell/phoneTabs.ts) and read the same published texts (`shell.phone.tab*`): one name per stop, for
 * both. No new storage, no new rule.
 *
 * The ORDER of the stops (TOP-02) is not here yet: it needs a published place of its own, the rule that guards it and the
 * shell reading it; until then the bars keep the order of the code, and this screen says so.
 */
import { textOf } from '../../ui/admin-kit/index'
import { t } from '../../i18n/t.js'
import { Card, NamedFields, knownKeys } from './NamedFields'
import { SaveBar } from './SaveBar'
import type { RowDeps } from './TextRow'
import { LOCALES } from './model'
import type { Panel } from './usePanel'

/** The names of the stops, in the order of the code (shell/phoneTabs.ts). */
export const STOP_KEYS = ['shell.phone.tabStart', 'shell.phone.tabAlbums', 'shell.phone.tabBlend', 'shell.phone.tabPlaylists', 'shell.phone.tabInventory'] as const

export function MenuSection({ panel, deps }: { panel: Panel; deps: RowDeps }) {
    // a stop is named by its place on the bar and the name the code gave it: «Parada 5 · Inventory»
    const stops = STOP_KEYS.map((key, index) => ({ key, label: t('admin.menu.stop', { n: index + 1, name: panel.stored?.sources.code.en[key] ?? '' }) }))
    return (
        <>
            <SaveBar panel={panel} />
            <Card id="menu-names" n={1} title={t('admin.menu.names.title')} hint={t('admin.menu.names.hint')}>
                <NamedFields texts={stops} panel={panel} deps={deps} />
            </Card>
            <Card id="menu-preview" n={2} title={t('admin.menu.preview.title')} hint={t('admin.menu.preview.hint')}>
                <div className="cms-barsample">
                    {LOCALES.map((locale) => (
                        <ol key={locale} data-bar-lang={locale} aria-label={t(`admin.lang.${locale}`)}>
                            {knownKeys(panel, STOP_KEYS).map((key) => <li key={key}>{textOf(panel.values, key, locale)}</li>)}
                        </ol>
                    ))}
                </div>
                <p className="ak-hint" data-order="code">{t('admin.menu.order.later')}</p>
            </Card>
        </>
    )
}
