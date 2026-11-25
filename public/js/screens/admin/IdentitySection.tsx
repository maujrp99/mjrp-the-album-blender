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
import { SaveBar } from './SaveBar'
import type { RowDeps } from './TextRow'
import { screenOf, type Locale } from './model'
import type { Panel } from './usePanel'

/** The texts that are the name of the app. */
export const NAME_KEYS = ['shell.logo.title', 'shell.phone.appName'] as const
/** The places of the code that say the name: they change in a delivery, never here. */
export const CODE_PLACES = ['entryPage', 'exports', 'appleMusic'] as const
/** How many places show before «Ver os outros». */
const SHOWN = 6

export interface NamePlace { key: string; screen: string; text: string }

/** The texts, other than the name itself, that carry the saved name written out, in either language; each in the language asked for. */
export function handWritten(values: KitValues, saved: KitValues, locale: Locale = 'en'): NamePlace[] {
    const names = [...new Set(NAME_KEYS.flatMap((key) => [textOf(saved, key, 'en'), textOf(saved, key, 'pt')]).filter(Boolean))]
    if (!names.length) return []
    return Object.keys(values).filter((key) => !(NAME_KEYS as readonly string[]).includes(key)).flatMap((key) => {
        const carries = [textOf(values, key, 'en'), textOf(values, key, 'pt')].some((candidate) => names.some((name) => candidate.includes(name)))
        return carries ? [{ key, screen: screenOf(key), text: textOf(values, key, locale) || textOf(values, key, 'en') }] : []
    })
}

/** Card 2, «Onde o nome aparece»: the places, read from the texts, and how each follows the name. */
export function IdentityPlaces({ panel, locale, onOpen }: { panel: Panel; locale: Locale; onOpen: (screen: string) => void }) {
    const [all, setAll] = useState(false)
    const places = useMemo(() => handWritten(panel.values, panel.saved, locale), [panel.values, panel.saved, locale])
    const shown = all ? places : places.slice(0, SHOWN)
    const count = NAME_KEYS.length + places.length + CODE_PLACES.length
    return (
        <div data-block="name-places">
            <p className="ak-hint" data-places-count={count}>{tPlural('admin.identity.places.count', count, { count })}</p>
            <ul className="cms-places">
                {NAME_KEYS.map((key) => (
                    <li key={key} data-place={key} data-how="follows"><b>{t(`admin.identity.place.${key}`)}</b><span>{textOf(panel.values, key, locale)}</span><em className="ak-badge accent">{t('admin.identity.how.follows')}</em></li>
                ))}
                {shown.map((place) => (
                    <li key={place.key} data-place={place.key} data-how="hand">
                        <b>{t(`admin.screens.${place.screen}`)}</b><span>{place.text}</span><em className="ak-badge warn">{t('admin.identity.how.hand')}</em>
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
export function IdentityName({ panel, deps }: { panel: Panel; deps: RowDeps }) {
    const names = NAME_KEYS.map((key) => ({ key, label: t(`admin.identity.place.${key}`) }))
    return (
        <div data-block="app-name">
            <SaveBar panel={panel} />
            <NamedFields texts={names} panel={panel} deps={deps} />
        </div>
    )
}

/** Card 3, «A marca»: the image of the name, as the site has it. */
export function IdentityMark() {
    return <div className="cms-mark" data-block="mark"><img className="cms-wordmark" src={wordmarkUrl} alt={t('admin.identity.mark.alt')} width={300} height={50} /><p className="ak-hint">{t('admin.identity.mark.delivery')}</p></div>
}
