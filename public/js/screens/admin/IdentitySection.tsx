/**
 * «Identidade e marca» (F100, REQ-02; the prototype's IDN-01 to IDN-03): the name of the app in English and Portuguese, the
 * places where it shows and the mark. The name is two published texts (`shell.logo.title`, the bar of the computer, and
 * `shell.phone.appName`, the bar of the phone): changing them here changes the site at the save, with no code published.
 *
 * «Onde o nome aparece» is read from the texts themselves: the two that ARE the name follow it; every other text that
 * carries the name written out is listed as written by hand, with the way to it in «Textos»; the places of the code (the
 * title of the entry page, the descriptions of an exported playlist, the request for access to Apple Music) change only
 * in a delivery. The mark is a file of the site: it is shown, and changes in a delivery too.
 */
import { useMemo, useState } from 'react'
import { textOf, type KitValues } from '../../ui/admin-kit/index'
import { t, tPlural } from '../../i18n/t.js'
import { KeyRows } from './KeyRows'
import type { RowDeps } from './TextRow'
import { screenOf } from './model'
import type { Panel } from './usePanel'

/** The texts that are the name of the app. */
export const NAME_KEYS = ['shell.logo.title', 'shell.phone.appName'] as const
/** The places of the code that say the name: they change in a delivery, never here. */
export const CODE_PLACES = ['entryPage', 'exports', 'appleMusic'] as const
/** How many places show before «Ver os outros». */
const SHOWN = 6

export interface NamePlace { key: string; screen: string; text: string }

/** The texts, other than the name itself, that carry the saved name written out, in either language. */
export function handWritten(values: KitValues, saved: KitValues): NamePlace[] {
    const names = [...new Set(NAME_KEYS.flatMap((key) => [textOf(saved, key, 'en'), textOf(saved, key, 'pt')]).filter(Boolean))]
    if (!names.length) return []
    return Object.keys(values).filter((key) => !(NAME_KEYS as readonly string[]).includes(key)).flatMap((key) => {
        const text = [textOf(values, key, 'en'), textOf(values, key, 'pt')].find((candidate) => names.some((name) => candidate.includes(name)))
        return text ? [{ key, screen: screenOf(key), text }] : []
    })
}

function Places({ panel, onOpen }: { panel: Panel; onOpen: (screen: string) => void }) {
    const [all, setAll] = useState(false)
    const places = useMemo(() => handWritten(panel.values, panel.saved), [panel.values, panel.saved])
    const shown = all ? places : places.slice(0, SHOWN)
    const count = NAME_KEYS.length + places.length + CODE_PLACES.length
    return (
        <section className="ak-blk" data-block="name-places" aria-label={t('admin.identity.places.title')}>
            <header className="ak-blk-h"><span className="ak-num">2</span><span><b>{t('admin.identity.places.title')}</b><p>{tPlural('admin.identity.places.count', count, { count })}</p></span></header>
            <ul className="cms-places">
                {NAME_KEYS.map((key) => (
                    <li key={key} data-place={key} data-how="follows"><b>{t(`admin.identity.place.${key}`)}</b><span>{textOf(panel.values, key, 'en')}</span><em className="ak-badge accent">{t('admin.identity.how.follows')}</em></li>
                ))}
                {shown.map((place) => (
                    <li key={place.key} data-place={place.key} data-how="hand">
                        <b>{place.key}</b><span>{place.text}</span><em className="ak-badge warn">{t('admin.identity.how.hand')}</em>
                        <button type="button" className="cms-lnk" data-act="open-place" onClick={() => onOpen(place.screen)}>{t('admin.identity.openInTexts')}</button>
                    </li>
                ))}
                {places.length > SHOWN && !all && <li><button type="button" className="cms-lnk" data-act="more-places" onClick={() => setAll(true)}>{t('admin.identity.places.more', { count: places.length - SHOWN })}</button></li>}
                {CODE_PLACES.map((id) => (
                    <li key={id} data-place={id} data-how="code"><b>{t(`admin.identity.code.${id}`)}</b><span>{t('admin.identity.code.note')}</span><em className="ak-badge">{t('admin.identity.how.code')}</em></li>
                ))}
            </ul>
        </section>
    )
}

export function IdentitySection({ panel, deps, onOpenTexts }: { panel: Panel; deps: RowDeps; onOpenTexts: (screen: string) => void }) {
    return (
        <>
            <header className="cms-head"><p>{t('admin.identity.lead')}</p></header>
            <section className="ak-blk" data-block="app-name" aria-label={t('admin.identity.name.title')}>
                <header className="ak-blk-h"><span className="ak-num">1</span><span><b>{t('admin.identity.name.title')}</b><p>{t('admin.identity.name.hint')}</p></span></header>
                <KeyRows keys={NAME_KEYS} panel={panel} deps={deps} />
            </section>
            <Places panel={panel} onOpen={onOpenTexts} />
            <section className="ak-blk" data-block="mark" aria-label={t('admin.identity.mark.title')}>
                <header className="ak-blk-h"><span className="ak-num">3</span><span><b>{t('admin.identity.mark.title')}</b><p>{t('admin.identity.mark.hint')}</p></span></header>
                <div className="cms-mark"><img src="/assets/images/app-icon-180.png" alt={t('admin.identity.mark.alt')} width={72} height={72} /><p className="ak-hint">{t('admin.identity.mark.delivery')}</p></div>
            </section>
        </>
    )
}
