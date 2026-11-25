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
import { KeyRows, knownKeys } from './KeyRows'
import type { RowDeps } from './TextRow'
import { LOCALES } from './model'
import type { Panel } from './usePanel'

/** The names of the stops, in the order of the code (shell/phoneTabs.ts). */
export const STOP_KEYS = ['shell.phone.tabStart', 'shell.phone.tabAlbums', 'shell.phone.tabBlend', 'shell.phone.tabPlaylists', 'shell.phone.tabInventory'] as const

export function MenuSection({ panel, deps }: { panel: Panel; deps: RowDeps }) {
    return (
        <>
            <header className="cms-head"><p>{t('admin.menu.lead')}</p></header>
            <section className="ak-blk" data-block="menu-names" aria-label={t('admin.menu.names.title')}>
                <header className="ak-blk-h"><span className="ak-num">1</span><span><b>{t('admin.menu.names.title')}</b><p>{t('admin.menu.names.hint')}</p></span></header>
                <KeyRows keys={STOP_KEYS} panel={panel} deps={deps} />
            </section>
            <section className="ak-blk" data-block="menu-preview" aria-label={t('admin.menu.preview.title')}>
                <header className="ak-blk-h"><span className="ak-num">2</span><span><b>{t('admin.menu.preview.title')}</b><p>{t('admin.menu.preview.hint')}</p></span></header>
                <div className="cms-barsample">
                    {LOCALES.map((locale) => (
                        <ol key={locale} data-bar-lang={locale} aria-label={t(`admin.lang.${locale}`)}>
                            {knownKeys(panel, STOP_KEYS).map((key) => <li key={key}>{textOf(panel.values, key, locale)}</li>)}
                        </ol>
                    ))}
                </div>
                <p className="ak-hint" data-order="code">{t('admin.menu.order.later')}</p>
            </section>
        </>
    )
}
