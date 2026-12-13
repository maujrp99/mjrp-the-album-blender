/**
 * «Ícone e aba» (F100, REQ-03; the prototype's TAB-01 to TAB-05): the title of the browser's tab in English and Portuguese,
 * with the sample of the tab, dark and light, and the icon of today. The title is one published text (`shell.tab.title`),
 * written on the tab by the shell's top bar through the one place that writes it (react-bridge/useScreenTitle): saving it
 * here changes the tab at once. The titles of the tabs of the entry page and of the Painel, and the icon the owner sends,
 * are in the published identity (shared/content/identity.js): the app and the entry page read them when they open.
 */
import { textOf } from '../../ui/admin-kit/index'
import { t } from '../../i18n/t.js'
import siteIconUrl from '../../../favicon.png'
import { NamedFields } from './NamedFields'
import type { ReactNode } from 'react'
import { ICON_MAX, TITLE_MAX } from '@shared/content/identity.js'
import { ImagePicker } from './ImagePicker'
import { IdentityMessage, SaveBar, extraOf } from './SaveBar'
import type { Identity } from './useIdentity'
import type { RowDeps } from './TextRow'
import { LOCALES, type Locale } from './model'
import type { Panel } from './usePanel'

/** The text that is the title of the app's tab. */
export const TAB_TITLE = 'shell.tab.title'
/** The site's own icon, as the built site has it (imported: a path written by hand is not in the built site, UAT-337). */
const ICON: string = siteIconUrl
/** The one type an icon may be (the rule of the database says the same). */
export const ICON_TYPES = ['image/png'] as const

/** The tab as the browser draws it, dark and light: the icon and the title being typed, cut where a tab cuts it. */
function TabSample({ title, locale, icon }: { title: string; locale: string; icon: string }) {
    return (
        <div className="cms-tabsample" data-tab-sample={locale}>
            <span className="cms-lbl">{t(`admin.lang.${locale}`)}</span>
            <div className="ak-tabs" role="img" aria-label={`${t('admin.kit.tabSample')}: ${title}`}>
                {(['dark', 'light'] as const).map((theme) => (
                    <span key={theme} className={`ak-tab ${theme}`} aria-hidden="true"><img src={icon} alt="" width={16} height={16} /><span>{title}</span></span>
                ))}
            </div>
        </div>
    )
}

/** The title of a tab the identity holds (the entry page's, the Painel's): one line per language, '' = the one named in `blank`. */
function TitlePair({ id, identity, blank }: { id: 'entryTitle' | 'panelTitle'; identity: Identity; blank: string }) {
    const pair = identity.value[id]
    return (
        <div className="cms-editor" data-title={id}>
            {LOCALES.map((locale) => (
                <label key={locale} className="ak-f" data-lang={locale}>
                    <span className="ak-l">{t(`admin.lang.${locale}`)}</span>
                    <input className="ak-input" type="text" maxLength={TITLE_MAX} value={pair[locale]} placeholder={blank} onChange={(event) => identity.edit({ [id]: { ...pair, [locale]: event.target.value } })} />
                </label>
            ))}
        </div>
    )
}

/** One band per tab (TAB-01): what tab it is, its title in the two languages, and the sample. Each is a card of the screen (UAT-338), so the card says the tab. */
function Band({ id, children }: { id: 'app' | 'entry' | 'panel'; children: ReactNode }) {
    return <section className="cms-band" data-band={id} aria-label={t(`admin.tab.band.${id}`)}>{children}</section>
}

/** The title a blank entry title leaves on the tab: the entry page's own (a copy of `meta.title` of public/splash/copy.js, kept equal by test/screens/admin/TabSection.test.tsx: importing the whole dictionary of that page would weigh the site). */
const ENTRY_PAGE_TITLE: Record<Locale, string> = { en: 'The Album Blender — for people who listen to whole albums', pt: 'The Album Blender — para quem ouve álbuns inteiros' }
const entryPageTitle = (locale: Locale): string => ENTRY_PAGE_TITLE[locale]
const BLOCK = { app: 'tab-app', entry: 'tab-entry', panel: 'tab-panel' } as const

/** Cards 1 to 3, one per tab (the app, the entry page, this Painel), each with its title and its sample; the first holds the screen's save keys. */
export function TabCard({ which, panel, identity, deps }: { which: 'app' | 'entry' | 'panel'; panel: Panel; identity: Identity; deps: RowDeps }) {
    const icon = identity.value.icon || ICON
    const app = (locale: Locale) => textOf(panel.values, TAB_TITLE, locale)
    return (
        <div data-block={BLOCK[which]}>
            {which === 'app' && <><SaveBar panel={panel} extra={extraOf(identity)} /><IdentityMessage identity={identity} /></>}
            {which === 'app' && (
                <Band id="app">
                    <NamedFields texts={[{ key: TAB_TITLE, label: t('admin.tab.titleBlock') }]} panel={panel} deps={deps} />
                    {LOCALES.map((locale) => <TabSample key={locale} locale={locale} icon={icon} title={app(locale)} />)}
                </Band>
            )}
            {which === 'entry' && (
                <Band id="entry">
                    <TitlePair id="entryTitle" identity={identity} blank={t('admin.tab.blank.entry')} />
                    {LOCALES.map((locale) => <TabSample key={locale} locale={locale} icon={icon} title={identity.value.entryTitle[locale] || entryPageTitle(locale)} />)}
                </Band>
            )}
            {which === 'panel' && (
                <Band id="panel">
                    <TitlePair id="panelTitle" identity={identity} blank={t('admin.tab.blank.panel')} />
                    {LOCALES.map((locale) => <TabSample key={locale} locale={locale} icon={icon} title={identity.value.panelTitle[locale] || app(locale)} />)}
                </Band>
            )}
        </div>
    )
}

/** Card 2, «O ícone»: the icon of the three tabs, the site's own or the PNG the owner sent («Enviar outro ícone», TAB-02). */
export function TabIcon({ identity }: { identity: Identity }) {
    return (
        <div data-block="tab-icon">
            <ImagePicker id="icon" value={identity.value.icon} fallback={ICON} types={ICON_TYPES} max={ICON_MAX} width={64} height={64} onPick={(icon) => identity.edit({ icon })} />
        </div>
    )
}

/** Card 3, «Quando vale». */
export function TabWhen() {
    return (
        <ul className="cms-when" data-block="tab-when">
            <li data-when="title">{t('admin.tab.when.saved')}</li>
            <li data-when="icon">{t('admin.tab.when.icon')}</li>
            <li data-when="others">{t('admin.tab.when.others')}</li>
        </ul>
    )
}
