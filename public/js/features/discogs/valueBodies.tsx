/**
 * What the feature «Discogs values» draws of ONE album (F93, NFR-03; F75): the bodies of the «Estimated value» section of the
 * album window for a value read from Discogs and for each reason a read gave none, the line of the value folded on the phone,
 * and what the sheets of the phone's inventory say of a read value. Moved here as they were drawn; they come down with the
 * module of the feature, and with the feature off the section knows only the value the person wrote.
 */
import type { ComponentType, ReactNode } from 'react'
import { t } from '../../i18n/t.js'
import { DISCOGS_CREDIT, NoValue, ValueBasis, ValueOrigin, meanOfConditions, momentText, readOnText } from './readValue.js'
import { discogsKindNote, failureText, lowestPricesNote } from './runTexts.js'
import { safeUrl } from '../../utils/safeUrl.js'
import { moneyText, type Money } from '../../ui/inventoryItem/money'
import { BOX, Field, Lead, ReadButton, SMALL, type BodyProps, type Release, type Value } from '../../ui/inventoryItem/valueParts'

const SITE = 'https://www.discogs.com/'

/** A link to a page of Discogs, or the plain text when the address is not a web address. */
function pageLink(url: string | undefined, label: string): ReactNode {
    const address = safeUrl(url)
    if (!address) return label
    return <a className="text-accent-primary underline" href={address} target="_blank" rel="noopener">{label}</a>
}

/** «Data provided by Discogs.», linked to the page of the edition the data is of. */
const Credit = ({ release }: { release?: Release | null }) => <p className="text-xs text-gray-400 mt-1" data-role="discogs-credit">{pageLink(release?.url, DISCOGS_CREDIT)}</p>

function Cell({ label, amount, value, money, strong = false }: { label: string; amount: number | null; value: Value; money: Money; strong?: boolean }) {
    return (
        <div className={BOX} style={strong ? { borderColor: '#f97316' } : undefined}>
            <div className="text-xs text-gray-400">{label}</div>
            <div className="text-lg font-bold text-white">{moneyText({ amount, currency: value.currency }, money)}</div>
        </div>
    )
}

/** "Edition: Harvest 1984, Europe (CD), the most common CD edition on Discogs." */
function EditionLine({ release, link = true }: { release?: Release | null; link?: boolean }) {
    const line = release?.title ? t('inventory.value.editionNamed', { title: release.title }) : t('inventory.value.editionUnnamed')
    return <>{link ? `${line} ` : line}{link ? pageLink(release?.url, t('inventory.value.seeIt')) : null}</>
}

/** «Read on …» with the currency the reading was in, when it is not the one shown. */
const readOnLine = (value: Value, money: Money): string => (value.currency === money.currency
    ? t('inventory.value.readOn', { moment: momentText(value.readAt) })
    : t('inventory.value.readOnConverted', { moment: momentText(value.readAt), currency: value.currency ?? '' }))

function FromDiscogs({ shown }: BodyProps) {
    const { value, money } = shown
    const { mint, nearMint, veryGoodPlus } = value.conditions as NonNullable<Value['conditions']>
    return (
        <>
            <Lead>{t('inventory.value.discogsLead')}</Lead>
            <div className="flex flex-wrap gap-3" data-role="conditions">
                <Cell label={t('inventory.value.mint')} amount={mint} value={value} money={money} />
                <Cell label={t('inventory.value.nearMint')} amount={nearMint} value={value} money={money} />
                <Cell label={t('inventory.value.veryGoodPlus')} amount={veryGoodPlus} value={value} money={money} />
                <Cell label={t('inventory.value.mean')} amount={meanOfConditions(value.conditions)} value={value} money={money} strong />
            </div>
            <p className={SMALL}><EditionLine release={value.release} /><br />{` ${readOnLine(value, money)} `}<ReadButton label={t('inventory.value.readAgain')} busy={shown.busy} /></p>
            <Credit release={value.release} />
            <Field label={t('inventory.value.writeYours')} money={money} />
        </>
    )
}

/** The weaker Discogs value: the lowest price the edition is for sale at. Never called a suggestion or a mean. */
function LowestForSale({ shown }: BodyProps) {
    const { value, money } = shown
    return (
        <>
            <Lead>{t('inventory.value.lowestLead')}</Lead>
            <div className="flex flex-wrap items-center gap-2" data-role="lowest">
                <span className="text-sm text-gray-400">{t('inventory.value.lowestLabel')}</span>{' '}
                <span className="text-2xl font-bold text-white" data-role="amount">{moneyText(value, money)}</span>{' '}
                {Number.isInteger(value.forSale) && (value.forSale ?? 0) > 0 ? <span className="text-xs text-gray-400">{`(${t('inventory.value.forSale', { count: value.forSale ?? 0 })})`}</span> : null}
            </div>
            <p className={SMALL}><EditionLine release={value.release} /><br />{` ${readOnLine(value, money)} `}<ReadButton label={t('inventory.value.readAgain')} busy={shown.busy} /></p>
            <Credit release={value.release} />
            <p className="text-xs text-gray-400 mt-1">{t('inventory.value.needsSettings')}</p>
            <Field label={t('inventory.value.writeYours')} money={money} />
        </>
    )
}

const LookedFor = ({ value, busy }: { value: Value; busy: boolean }) => (
    <p className={SMALL}>{`${t('inventory.value.lookedFor', { moment: momentText(value.readAt) })} `}<ReadButton label={t('inventory.value.lookAgain')} busy={busy} /></p>
)

function NoneForSale({ shown }: BodyProps) {
    const { value, money } = shown
    return (
        <>
            <Lead>{t('inventory.value.noneForSaleLead')}</Lead>
            <p className="text-sm text-white">{t('inventory.value.noneForSale')}</p>
            <p className="text-xs text-gray-400 mt-1"><EditionLine release={value.release} /></p>
            <Credit release={value.release} />
            <Field label={t('inventory.value.writeYourself')} money={money} />
            <LookedFor value={value} busy={shown.busy} />
        </>
    )
}

function NoEdition({ shown }: BodyProps) {
    const { value, money } = shown
    return (
        <>
            <Lead>{t('inventory.value.noEditionLead')}</Lead>
            <p className="text-sm text-white">{t('inventory.value.noEdition')}</p>
            <Field label={t('inventory.value.writeYourself')} money={money} />
            <LookedFor value={value} busy={shown.busy} />
        </>
    )
}

function NoSuggestion({ shown }: BodyProps) {
    const { value, money } = shown
    return (
        <>
            <Lead>{t('inventory.value.noSuggestionLead')}</Lead>
            <p className="text-sm text-white">{t('inventory.value.noSuggestion')}</p>
            <p className="text-xs text-gray-400 mt-1"><EditionLine release={value.release} /></p>
            <Credit release={value.release} />
            <Field label={t('inventory.value.writeYourself')} money={money} />
            <LookedFor value={value} busy={shown.busy} />
        </>
    )
}

function NotReadYet({ shown }: BodyProps) {
    return (
        <>
            <Lead>{t('inventory.value.notReadLead')}</Lead>
            <ReadButton label={t('inventory.value.readNow')} busy={shown.busy} primary />
            <Field label={t('inventory.value.orWriteYourself')} money={shown.money} />
        </>
    )
}

function Reading({ shown }: BodyProps) {
    return (
        <>
            <Lead>{t('inventory.value.readingLead')}</Lead>
            <button type="button" className="btn btn-primary" disabled aria-busy="true">{t('inventory.value.reading')}</button>
            <Field label={t('inventory.value.orWriteYourself')} money={shown.money} />
        </>
    )
}

function Failed({ shown }: BodyProps) {
    return (
        <>
            <Lead>{t('inventory.value.notRead', { reason: failureText(shown.value.failure) })}</Lead>
            <ReadButton label={t('inventory.value.tryAgain')} busy={shown.busy} primary />
            <Field label={t('inventory.value.orWriteYourself')} money={shown.money} />
        </>
    )
}

/** The bodies of the section for a value read from Discogs, and for each reason a read gave none. */
export const valueBodies: Record<string, (props: BodyProps) => ReactNode> = {
    [ValueOrigin.DISCOGS]: FromDiscogs,
    [NoValue.NO_CD_EDITION]: NoEdition,
    [NoValue.NO_SUGGESTION]: NoSuggestion,
    [NoValue.NONE_FOR_SALE]: NoneForSale,
    [ValueBasis.LOWEST_FOR_SALE]: LowestForSale,
    [NoValue.WAITING]: NotReadYet,
    [NoValue.READING]: Reading,
    [NoValue.FAILED]: Failed
}

/** The folded line of the phone: where a read value comes from, in a few words. */
/** «Use the Discogs value instead»: the way back from a written value to the read one. */
export const backToRead = (): string => t('inventory.value.useDiscogs')

export const foldOrigin = (value: Value): string => ['Discogs', readOnText(value)].filter(Boolean).join(' · ')

/** The credit beside the folded line (a term of use: never folded away). */
export const FoldCredit = ({ release }: { release: Release }) => (
    <a className="value-fold__credit" href={safeUrl(release.url) || SITE} target="_blank" rel="noopener" data-role="discogs-credit">{DISCOGS_CREDIT}</a>
)

type NoteOf = ComponentType<{ children: ReactNode }>
const SheetCredit = () => <a className="inv-sheet__credit" href={SITE} target="_blank" rel="noopener">{DISCOGS_CREDIT}</a>

/** The sheet of an album on the phone: what kind of value it is, when it was read, its edition and the credit. */
export function SheetValue({ value, Note }: { value: Value; Note: NoteOf }) {
    const url = safeUrl(value.release?.url)
    const readOn = momentText(value.readAt)
    return (
        <>
            <Note>{`${discogsKindNote(value)}.`}</Note>
            {readOn ? <Note>{t('inventory.sheet.item.readOn', { when: readOn })}</Note> : null}
            {url ? <a className="inv-link" href={url as string} target="_blank" rel="noopener">{t('inventory.sheet.item.edition')}</a> : null}
            <SheetCredit />
        </>
    )
}

/** The sheet of the values on the phone: the seller settings, that each value links to its edition, and the credit. */
export function SheetValues({ known, Note }: { known: { readShown: boolean; lowestShown: boolean; sellerSettingsMissing: boolean }; Note: NoteOf }) {
    return (
        <>
            {known.sellerSettingsMissing ? (
                <p className="inv-values-sheet__seller" id="valuesSellerSettingsSheetText">
                    <strong>{t('inventory.seller.strong')}</strong>{` ${t('inventory.seller.rest')} `}
                    <a className="inv-values-sheet__link" href="https://www.discogs.com/settings/seller" target="_blank" rel="noopener">discogs.com/settings/seller</a>{t('inventory.seller.after')}
                </p>
            ) : null}
            {known.readShown ? <Note>{[t('inventory.totals.discogsEach'), known.lowestShown ? lowestPricesNote() : null].filter(Boolean).join(' ')}</Note> : null}
            {known.readShown ? <SheetCredit /> : null}
        </>
    )
}
