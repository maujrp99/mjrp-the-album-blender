/**
 * What the feature «Discogs values» draws on the screens (F93, REQ-03, REQ-09; NFR-03; F75): the pieces a screen puts in the
 * place it keeps for the feature. They come down with the module of the feature (features/discogs/index.js) and are handed
 * to the screens through stores/featureModules.js; with the feature off none of this is downloaded and the place is empty.
 *
 * Moved here as they were drawn (the same elements, classes and texts): the sentence about the Discogs API (the footer and
 * the phone's inventory), the notices of the values, the credit under the totals, the origin of a Discogs value on a card,
 * on a row of the list and on a row of the phone, and Discogs among the stores of «Where to buy».
 */
import type { ReactNode } from 'react'
import { t } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { Tip } from '../../ui/Tip'
import { DISCOGS_CREDIT, SourceState, readOnText } from './readValue.js'
import { discogsHint, lowestPricesNote, readingNotice, waitingNotice } from './runTexts.js'
import { kindWordOf } from '../../models/inventoryCard.js'
import { safeUrl } from '../../utils/safeUrl.js'
import { FoldCredit, SheetValue, SheetValues, backToRead, foldOrigin, valueBodies } from './valueBodies'

/** What the pieces are given, in the words they use of it (the inventory screen's own types hold more). */
interface ItemValue { release?: { url?: string } | null; [more: string]: unknown }
interface ValueView { source: string | null; run: { busy: boolean; count?: unknown }; waiting: number; sellerSettingsMissing: boolean; lowestShown: boolean }
interface InventoryController { handleStopValues: () => void; handleUpdateValues: (options?: { onlyNeverRead?: boolean }) => unknown }

const FEATURE = 'discogsValues'
const SITE = 'https://www.discogs.com/'

/** The sentence the terms of the Discogs API ask for, in the footer of the app. */
function FooterNotice() {
    return <p id="discogsApiNotice" className="text-xs text-muted text-center mt-6" data-feature={FEATURE}>{t('shell.footer.discogsNotice')}</p>
}

/** The same sentence under the list of the phone's inventory. */
function ScreenNotice() {
    return <p className="inv-discogs-notice">{t('shell.footer.discogsNotice')}</p>
}

interface NoticeText {
    strong: string
    rest: string
    action: string
}

function Notice({ id, text, action, onPress }: { id: string; text: NoticeText; action: string; onPress: () => void }) {
    return (
        <div id={id} className="glass-panel p-4 mb-6 flex flex-wrap items-center justify-between gap-3" role="status">
            <span className="text-sm text-white"><strong>{text.strong}</strong>{` ${text.rest}`}</span>
            {' '}
            <button type="button" className="btn btn-secondary whitespace-nowrap" data-notice-action={action} onClick={onPress}>{text.action}</button>
        </div>
    )
}

/** Discogs refuses price suggestions to an account with no seller settings: said once, with what the values are meanwhile and where to fill the settings in. */
function SellerSettings() {
    return (
        <div id="valuesSellerSettingsNotice" className="glass-panel p-4 mb-6" role="status">
            <span className="text-sm text-white">
                <strong>{t('inventory.seller.strong')}</strong>{` ${t('inventory.seller.rest')} `}
                <a className="text-accent-primary underline" href="https://www.discogs.com/settings/seller" target="_blank" rel="noopener">discogs.com/settings/seller</a>
                {t('inventory.seller.after')}
            </span>
        </div>
    )
}

/**
 * The notices of the values, between the totals and the filters: a run of «Update values» under way, with «Stop»; or how many
 * albums wait for a value, with «Read them now»; and that Discogs suggests prices only to accounts with seller settings.
 */
function Notices({ known, controller }: { known: ValueView; controller: InventoryController }) {
    if (known.source !== SourceState.ON) return null
    const reading = known.run.busy ? readingNotice(known.run.count as { done: number; total: number }) : null
    const waiting = !reading && known.waiting > 0 ? waitingNotice(known.waiting) : null
    // F133 REQ-04 (MJRP, 2026-12-20: «o print 2 pode ser simplesmente um icone de warning»): each notice behind its icon, the text in a balloon
    return (
        <>
            {reading ? <Tip label={reading.strong} chip={reading.strong}><Notice id="valuesReadingNotice" text={reading} action="stop-values" onPress={() => controller.handleStopValues()} /></Tip> : null}
            {waiting ? <Tip kind="warn" label={waiting.strong} chip={t('inventory.values.waitingChip', { count: known.waiting })}><Notice id="valuesWaitingNotice" text={waiting} action="read-values" onPress={() => { void controller.handleUpdateValues({ onlyNeverRead: true }) }} /></Tip> : null}
            {known.sellerSettingsMissing ? <Tip kind="warn" label={t('inventory.seller.strong')}><SellerSettings /></Tip> : null}
        </>
    )
}

/** One notice of the phone: one line and its button (the seller settings are in the sheet). */
function PhoneNotices({ known, controller }: { known: ValueView; controller: InventoryController }) {
    if (known.source !== SourceState.ON) return null
    // the reading informs (info icon); the values that wait ask for attention (warning icon): the MJRP's rule, F128
    const row = (id: string, text: NoticeText, action: string, onPress: () => void, warn = false) => (
        <div id={id} className={`inv-notice inv-notice--${warn ? 'warn' : 'info'}`} role="status"><Icon name={warn ? 'AlertTriangle' : 'Info'} className="inv-notice__icon" /><span className="inv-notice__text">{text.strong}</span><button type="button" className="inv-notice__action" data-notice-action={action} onClick={onPress}>{text.action}</button></div>
    )
    if (known.run.busy) return row('valuesReadingNotice', readingNotice(known.run.count as { done: number; total: number }), 'stop-values', () => controller.handleStopValues())
    return known.waiting > 0 ? row('valuesWaitingNotice', waitingNotice(known.waiting), 'read-values', () => { void controller.handleUpdateValues({ onlyNeverRead: true }) }, true) : null
}

/** Under the totals of the computer: where the data comes from, and that each value links to its edition. */
function TotalsCredit({ known, className }: { known: ValueView; className: string }) {
    return (
        <div className={className} data-role="discogs-credit">
            <a className="underline hover:text-white" href={SITE} target="_blank" rel="noopener">{DISCOGS_CREDIT}</a>
            {` ${t('inventory.totals.discogsEach')}${known.lowestShown ? ` ${lowestPricesNote()}` : ''}`}
        </div>
    )
}

/** The credit at the foot of the totals of the phone. */
function PhoneTotalsCredit() {
    return <a className="inv-values__credit" data-role="discogs-credit" href={SITE} target="_blank" rel="noopener"><Icon name="Info" className="inv-note__icon" />{DISCOGS_CREDIT}</a>
}

/** "Discogs", linked to the page of the edition the value is of. */
function SourceName({ value }: { value: ItemValue }) {
    const url = safeUrl(value.release?.url)
    if (!url) return <>Discogs</>
    return <a href={url} target="_blank" rel="noopener" className="underline hover:text-white" title={`${DISCOGS_CREDIT} ${t('inventory.card.edition')}`}>Discogs</a>
}

/**
 * "Discogs" and the text after it. Without a link it is one text node, as the old HTML wrote it (React would write two, and Chromium draws a line of
 * two text nodes 1/64 px wider); with a link, the link and then the text.
 */
function SourceLead({ value, before = '', rest }: { value: ItemValue; before?: string; rest: string }) {
    if (!safeUrl(value.release?.url)) return <>{`${before}Discogs${rest}`}</>
    return <>{before}<SourceName value={value} />{rest}</>
}

/** Line 2 of a card, left: the Discogs value on two short lines that never shrink. */
function CardOrigin({ value }: { value: ItemValue }) {
    const tail = readOnText(value)
    return (
        <span className="min-w-0 flex flex-col text-[11px] leading-[13px] text-gray-400 whitespace-nowrap" title={discogsHint(value)}>
            <span data-role="origin-source"><SourceLead value={value} rest={tail ? ` · ${tail}` : ''} /></span>
            {'\n'}
            <span data-role="origin-kind">{`CD · ${t(`inventory.card.kind.${kindWordOf(value)}`)}`}</span>
        </span>
    )
}

/** A Discogs value in one short line of the list view: what is said before the amount, and its hint. */
function rowLine(value: ItemValue): { line: ReactNode; hint: string } {
    const tail = readOnText(value)
    return {
        line: <SourceLead value={value} before="CD · " rest={` · ${t(`inventory.card.kind.${kindWordOf(value)}`)}${tail ? ` · ${tail}` : ''} `} />,
        hint: discogsHint(value)
    }
}

/** What a row of the phone says of where a Discogs value comes from. */
const phoneOrigin = (date?: string): string => ['Discogs', date].filter(Boolean).join(' · ')

/** Discogs among the stores of «Where to buy»: a search for the artist, the title and "CD" (models/buyLinks.js makes the address). */
const buyStore = Object.freeze({
    id: 'discogs',
    name: 'Discogs',
    address: (artist: string, title: string) => ['https://www.discogs.com/search/', { q: `${artist} ${title}`, format_exact: 'CD', type: 'release' }]
})

export const pieces = Object.freeze({
    FooterNotice, ScreenNotice, Notices, PhoneNotices, SellerSettings, TotalsCredit, PhoneTotalsCredit, CardOrigin, rowLine, phoneOrigin, buyStore,
    valueBodies, foldOrigin, backToRead, FoldCredit, SheetValue, SheetValues
})

export type DiscogsPieces = typeof pieces
