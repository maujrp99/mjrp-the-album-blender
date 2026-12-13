/**
 * «Identidade e marca» (F100, REQ-02; the prototype's IDN-01 to IDN-03): the name of the app in English and Portuguese, the
 * places where it shows and the mark. The name is two published texts (`shell.logo.title`, what the image of the name says
 * on the bar of the computer, and `shell.phone.appName`, the bar of the phone): changing them here changes the site at the
 * save, with no code published.
 *
 * «Onde o nome aparece» is read from the texts themselves: the two that ARE the name follow it; every other text that
 * carries the name written out is listed as written by hand, by the screen it is on and in the language of the Painel, with
 * the way to it in «Textos»; the places of the code (the title of the entry page, the descriptions of an exported playlist,
 * the request for access to Apple Music) change only in a delivery. The mark is a file of the site: it is shown, and
 * changes in a delivery too.
 */
import { useMemo, useState } from 'react'
import { textOf, type KitValues } from '../../ui/admin-kit/index'
import { t, tPlural } from '../../i18n/t.js'
import wordmarkUrl from '../../../splash/wordmark.jpg'
import { NamedFields } from './NamedFields'
import { MARK_MAX } from '@shared/content/identity.js'
import { ImagePicker } from './ImagePicker'
import { IdentityMessage, SaveBar, extraOf } from './SaveBar'
import type { Identity } from './useIdentity'
import type { RowDeps } from './TextRow'
import { LOCALES, screenOf, type Locale } from './model'
import type { Panel } from './usePanel'

/** The texts that are the name of the app. */
export const NAME_KEYS = ['shell.logo.title', 'shell.phone.appName'] as const
/** The places of the code that say the name: they change in a delivery, never here. */
export const CODE_PLACES = ['entryPage', 'exports', 'appleMusic'] as const
/** The types of image a mark may be (the rule of the database holds the same list). */
export const MARK_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
/** How many places show before «Ver os outros». */
const SHOWN = 6

export interface NamePlace { key: string; screen: string; text: string }

/** The texts, other than the name itself, that carry the saved name written out, in either language; each in the language asked for. */
export function handWritten(values: KitValues, saved: KitValues, locale: Locale = 'en'): NamePlace[] {
    // the saved name and the one being typed: a place already changed to the new name stays on the list
    const names = [...new Set(NAME_KEYS.flatMap((key) => [textOf(saved, key, 'en'), textOf(saved, key, 'pt'), textOf(values, key, 'en'), textOf(values, key, 'pt')]).filter(Boolean))]
    if (!names.length) return []
    return Object.keys(values).filter((key) => !(NAME_KEYS as readonly string[]).includes(key)).flatMap((key) => {
        const carries = [textOf(values, key, 'en'), textOf(values, key, 'pt')].some((candidate) => names.some((name) => candidate.includes(name)))
        return carries ? [{ key, screen: screenOf(key), text: textOf(values, key, locale) || textOf(values, key, 'en') }] : []
    })
}

/** The name saved and the name on screen, by language (the bar of the computer's: the first of the two texts that are the name). */
const nameOf = (values: KitValues, locale: Locale): string => textOf(values, NAME_KEYS[0], locale)

/** A text with the saved name replaced by the name on screen; the same text when the name did not change or is not in it. */
export function renamed(text: string, from: string, to: string): string {
    return from && to && from !== to ? text.split(from).join(to) : text
}

/** «Trocar pelo nome» (IDN-02): puts the name being typed in a text that carries the saved one written by hand, in the two languages; it is saved with the name. */
function swapName(panel: Panel, key: string): void {
    for (const locale of LOCALES) {
        const text = textOf(panel.values, key, locale)
        const next = renamed(text, nameOf(panel.saved, locale), nameOf(panel.values, locale))
        if (next !== text) panel.edit(key, locale, next)
    }
}
const swappable = (panel: Panel, key: string): boolean => LOCALES.some((locale) => renamed(textOf(panel.values, key, locale), nameOf(panel.saved, locale), nameOf(panel.values, locale)) !== textOf(panel.values, key, locale))

/** Card 2, «Onde o nome aparece»: the places, read from the texts, and how each follows the name. */
export function IdentityPlaces({ panel, locale, onOpen }: { panel: Panel; locale: Locale; onOpen: (screen: string) => void }) {
    const [all, setAll] = useState(false)
    const places = useMemo(() => handWritten(panel.values, panel.saved, locale), [panel.values, panel.saved, locale])
    const shown = all ? places : places.slice(0, SHOWN)
    // two places of one screen share its name: the key tells them apart (UAT-338)
    const same = (screen: string) => places.filter((place) => place.screen === screen).length > 1
    const count = NAME_KEYS.length + places.length + CODE_PLACES.length
    return (
        <div data-block="name-places">
            <p className="ak-hint" data-places-count={count}>{tPlural('admin.identity.places.count', count, { count })} · {t('admin.identity.swap.hint')}</p>
            <ul className="cms-places">
                {NAME_KEYS.map((key) => (
                    <li key={key} data-place={key} data-how="follows"><b>{t(`admin.identity.place.${key}`)}</b><span>{textOf(panel.values, key, locale)}</span><em className="ak-badge accent">{t('admin.identity.how.follows')}</em></li>
                ))}
                {shown.map((place) => (
                    <li key={place.key} data-place={place.key} data-how="hand">
                        <b>{t(`admin.screens.${place.screen}`)}{same(place.screen) ? ` · ${place.key}` : ''}</b><span>{place.text}</span><em className="ak-badge warn">{t('admin.identity.how.hand')}</em>
                        <button type="button" className="ak-btn sm" data-act="swap-name" disabled={!swappable(panel, place.key)} title={t('admin.identity.swap.hint')} onClick={() => swapName(panel, place.key)}>{t('admin.identity.swap')}</button>
                        <button type="button" className="cms-lnk" data-act="open-place" onClick={() => onOpen(place.screen)}>{t('admin.identity.openInTexts')}</button>
                    </li>
                ))}
                {places.length > SHOWN && !all && <li><button type="button" className="cms-lnk" data-act="more-places" onClick={() => setAll(true)}>{t('admin.identity.places.more', { count: places.length - SHOWN })}</button></li>}
                {CODE_PLACES.map((id) => (
                    <li key={id} data-place={id} data-how="code"><b>{t(`admin.identity.code.${id}`)}</b><span>{t('admin.identity.code.note')}</span><em className="ak-badge">{t('admin.identity.how.code')}</em></li>
                ))}
            </ul>
        </div>
    )
}

/** Card 1, «O nome do app»: the two texts that are the name, as fields with a name; the screen's «Descartar · Salvar» goes to the top bar from here. */
export function IdentityName({ panel, identity, deps }: { panel: Panel; identity: Identity; deps: RowDeps }) {
    const names = NAME_KEYS.map((key) => ({ key, label: t(`admin.identity.place.${key}`) }))
    return (
        <div data-block="app-name">
            <SaveBar panel={panel} extra={extraOf(identity)} />
            <IdentityMessage identity={identity} />
            <NamedFields texts={names} panel={panel} deps={deps} />
        </div>
    )
}

/** Card 3, «A marca»: the image of the name, the site's own or the one the owner sent («Enviar outra marca», IDN-03). */
export function IdentityMark({ identity }: { identity: Identity }) {
    return (
        <div data-block="mark">
            <ImagePicker id="mark" className="cms-wordmark" value={identity.value.mark} fallback={wordmarkUrl} types={MARK_TYPES} max={MARK_MAX} width={300} height={50} onPick={(mark) => identity.edit({ mark })} />
        </div>
    )
}
