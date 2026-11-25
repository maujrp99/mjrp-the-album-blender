/**
 * «Ícone e aba» (F100, REQ-03; the prototype's TAB-01 to TAB-05): the title of the browser's tab in English and Portuguese,
 * with the sample of the tab, dark and light, and the icon of today. The title is one published text (`shell.tab.title`),
 * written on the tab by the shell's top bar through the one place that writes it (react-bridge/useScreenTitle): saving it
 * here changes the tab at once. The icon is a file of the site, like the tabs of the entry page: they change in a delivery.
 */
import { textOf } from '../../ui/admin-kit/index'
import { t } from '../../i18n/t.js'
import { Card, NamedFields } from './NamedFields'
import { SaveBar } from './SaveBar'
import type { RowDeps } from './TextRow'
import { LOCALES } from './model'
import type { Panel } from './usePanel'

/** The text that is the title of the app's tab. */
export const TAB_TITLE = 'shell.tab.title'
const ICON = '/favicon.png'

/** The tab as the browser draws it, dark and light: the icon and the title being typed, cut where a tab cuts it. */
function TabSample({ title, locale }: { title: string; locale: string }) {
    return (
        <div className="cms-tabsample" data-tab-sample={locale}>
            <span className="cms-lbl">{t(`admin.lang.${locale}`)}</span>
            <div className="ak-tabs" role="img" aria-label={`${t('admin.kit.tabSample')}: ${title}`}>
                {(['dark', 'light'] as const).map((theme) => (
                    <span key={theme} className={`ak-tab ${theme}`} aria-hidden="true"><img src={ICON} alt="" width={16} height={16} /><span>{title}</span></span>
                ))}
            </div>
        </div>
    )
}

export function TabSection({ panel, deps }: { panel: Panel; deps: RowDeps }) {
    return (
        <>
            <SaveBar panel={panel} />
            <Card id="tab-title" n={1} title={t('admin.tab.titleBlock')} hint={t('admin.tab.titleHint')}>
                <NamedFields texts={[{ key: TAB_TITLE, label: t('admin.tab.titleBlock') }]} panel={panel} deps={deps} />
                {LOCALES.map((locale) => <TabSample key={locale} locale={locale} title={textOf(panel.values, TAB_TITLE, locale)} />)}
            </Card>
            <Card id="tab-icon" n={2} title={t('admin.tab.icon.title')} hint={t('admin.tab.icon.hint')}>
                <div className="cms-mark"><img src={ICON} alt={t('admin.tab.icon.alt')} width={64} height={64} /><p className="ak-hint">{t('admin.tab.icon.delivery')}</p></div>
            </Card>
            <Card id="tab-when" n={3} title={t('admin.tab.when.title')}>
                <ul className="cms-when">
                    <li data-when="title">{t('admin.tab.when.saved')}</li>
                    <li data-when="icon">{t('admin.tab.when.icon')}</li>
                    <li data-when="others">{t('admin.tab.when.others')}</li>
                </ul>
            </Card>
        </>
    )
}
