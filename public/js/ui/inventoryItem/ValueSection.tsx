/**
 * «Estimated value» - the section the album window of an inventory item gains (F75; F83 wave 6b: the port of the first half of
 * components/InventoryValueSection.js, with the same HTML and the same classes): the three conditions of the disc and their mean, the edition
 * used with its link, when it was read, «Read again», the field to write a value, and the way back to the Discogs value (REQ-03, REQ-04, REQ-06).
 * Beside every value that came from Discogs it says «Data provided by Discogs.», linked to the page of that edition (a term of use; it stays in
 * English). On the phone (F76, recheck N7) the window shows it folded, one line (`ValueAndBuy`).
 *
 * The section draws what it is told (`host.view()`), asks its host for every action and draws again when the action ends: it holds no value of its
 * own. It is made again whole at each draw (the hand-made one wrote its HTML again), with what the person was typing still in the field, and the
 * cursor in it. Every text from outside is text; every address goes through `safeUrl`. All money goes through models/inventoryValue.js.
 */
import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { t } from '../../i18n/t.js'
import { NoValue, ValueOrigin, dayText, isReadValue, meanOfConditions } from '../../models/inventoryValue.js'
import { noValueText } from '../../i18n/inventoryTexts.js'
import { useFeaturePieces } from '../../react-bridge/useFeaturePieces'
import type { DiscogsPieces } from '../../features/discogs/pieces'
import { Icon } from '../Icon'
import { moneyText } from './money'
import { BOX, Field, HEADING, INPUT_ID, Lead, SMALL, TAG, TextButton, isOn, type BodyProps, type Release, type Shown } from './valueParts'

export type { Shown } from './valueParts'
import { BuyLinks, PhoneBuyLinks } from './BuyLinks'
import type { ItemLike } from './types'

type Item = ItemLike

/** What the section asks of the inventory: every action, answered when it ends. */
export interface ValueHost {
    view: () => Shown
    onWrite: (text: string) => Promise<boolean>
    onForget: () => Promise<unknown>
    onRead: () => Promise<unknown>
}

/** The pieces of the feature «Discogs values» (F93): the bodies of a read value come with them; with the feature off there are none. */
type ReadPieces = Pick<DiscogsPieces, 'valueBodies' | 'foldOrigin' | 'FoldCredit' | 'backToRead'>

function Yours({ shown }: BodyProps) {
    const { value, money } = shown
    const on = isOn(shown)
    const read = useFeaturePieces<ReadPieces>('discogsValues')
    // with the reading feature on, taking the written value away brings the read one back, and the feature says so
    const back = on && read ? read.backToRead() : t('inventory.value.removeMine')
    return (
        <>
            <Lead>{t(on ? 'inventory.value.yoursLeadOn' : 'inventory.value.yoursLead')}</Lead>
            <div className="flex items-center gap-2"><span className="text-2xl font-bold text-white" data-role="amount">{moneyText(value, money)}</span><span className={TAG}>{t('inventory.value.yours')}</span></div>
            <Field label={t('inventory.value.changeIt')} money={money} />
            <p className={SMALL}>{`${value.at ? t('inventory.value.writtenByOn', { day: dayText(value.at) }) : t('inventory.value.writtenBy')} `}<TextButton action="forget-value" label={back} /></p>
        </>
    )
}

function NothingWritten({ shown }: BodyProps) {
    return (
        <>
            <Lead>{t('inventory.value.nothingWrittenLead')}</Lead>
            <Field label={t('inventory.value.writeYourself')} money={shown.money} />
        </>
    )
}

/** What the section shows for each origin of a value, and for each reason of having none. */
const BODIES: Record<string, (props: BodyProps) => ReactNode> = {
    [ValueOrigin.YOURS]: Yours,
    [NoValue.SOURCE_OFF]: NothingWritten,
    [NoValue.NEVER_READ]: NothingWritten
}

/** What the person was typing before the section was drawn again, and whether the cursor was in the field. */
export interface Typed {
    text: string
    inUse: boolean
}

export interface ValueSectionProps {
    host: ValueHost
    /** How many times the section was drawn: a new number makes the body again, whole. */
    draws: number
    /** Draws the section (and what follows it) again. */
    draw: () => void
    /** What was typed before the last `draw`; written back into the new field. */
    typed: { current: Typed | null }
    sectionRef: { current: HTMLDivElement | null }
}

/** The «Estimated value» section of the album window. */
export function ValueSection({ host, draws, draw, typed, sectionRef }: ValueSectionProps) {
    const input = (): HTMLInputElement | null => sectionRef.current?.querySelector<HTMLInputElement>(`#${INPUT_ID}`) ?? null

    // drawn again, with what the person was typing still in the field, and the cursor in it
    useLayoutEffect(() => {
        const kept = typed.current
        typed.current = null
        const field = input()
        if (!kept || !field) return
        field.value = kept.text
        if (kept.inUse) field.focus()
        // eslint-disable-next-line react-hooks/exhaustive-deps -- after each draw of the section, and only then
    }, [draws])

    const actions: Record<string, () => Promise<unknown> | unknown> = {
        'save-value': async () => {
            const saved = await host.onWrite(input()?.value ?? '')
            const field = input()
            if (saved && field) field.value = '' // what was typed is the value now
        },
        'forget-value': () => host.onForget(),
        'read-value': () => {
            const done = host.onRead()
            draw() // the host already says "reading": show it while the answer is on its way
            return done
        }
    }
    const run = async (action: string): Promise<void> => {
        try {
            await actions[action]()
        } finally {
            draw()
        }
    }

    const read = useFeaturePieces<ReadPieces>('discogsValues')
    const shown = host.view()
    const kind = shown.value.basis || shown.value.origin || shown.value.reason || ''
    const Body = BODIES[kind] || read?.valueBodies[kind] || NothingWritten
    return (
        <div
            ref={sectionRef}
            className={`${BOX} mb-6`}
            data-role="estimated-value"
            style={{ padding: '1rem' }}
            onClick={(event) => {
                const action = (event.target as Element).closest<HTMLElement>('[data-action]')?.dataset.action
                if (action && actions[action]) void run(action)
            }}
            onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.target as Element).id === INPUT_ID) void run('save-value')
            }}
        >
            <Fragment key={draws}>
                <h3 className={HEADING}>{t('inventory.value.estimatedValue')}</h3>
                <Body shown={shown} />
            </Fragment>
        </div>
    )
}

/* ── The phone (F76, recheck N7) ─────────────────────────────────────────────────────────────── */

/** The value in one line: the amount (or what stands for none) and where it comes from, and the edition of Discogs it was read from, for the credit. */
function summaryOf({ value, money }: Shown, read: ReadPieces | null): { amount: string; origin: string; release: Release | null } {
    const amount = value.amount ?? (value.conditions ? meanOfConditions(value.conditions) : null)
    if (!value.origin || amount === null || amount === undefined) return { amount: '—', origin: noValueText(value), release: null }
    const discogs = isReadValue(value) && read !== null
    return {
        amount: `≈ ${moneyText({ amount, currency: value.currency }, money)}`,
        origin: discogs ? read.foldOrigin(value) : t('inventory.value.yours'),
        release: discogs ? value.release || {} : null
    }
}

/**
 * «Estimated value» folded to one line: a button with the value and its origin that opens the whole section below it, and the Discogs credit beside
 * it (a term of use: never folded away).
 */
function ValueFold({ host, draws, section, desk = false }: { host: ValueHost; draws: number; section: ReactNode; desk?: boolean }) {
    const [open, setOpen] = useState(false)
    const read = useFeaturePieces<ReadPieces>('discogsValues')
    const { amount, origin, release } = summaryOf(host.view(), read)
    return (
        <div className={desk ? `value-fold value-fold--desk${open ? ' is-open' : ''}` : 'value-fold'} data-role="value-fold">
            {/* drawn again each time the section is, and a button that was drawn again loses the focus, as the hand-made line did */}
            <div key={draws} className="value-fold__line">
                <button type="button" className="value-fold__toggle" aria-expanded={String(open) as 'true' | 'false'} aria-controls="albumWindowValueDetails" onClick={() => setOpen(current => !current)}>
                    <span className="value-fold__label">{t('inventory.value.estimatedValue')}</span>
                    <span className="value-fold__value"><span className="value-fold__amount" data-role="amount">{amount}</span><span className="value-fold__origin">{origin}</span></span>
                    <Icon name="ChevronDown" className="value-fold__chevron" />
                </button>
                {release && read ? <read.FoldCredit release={release} /> : null}
            </div>
            <div id="albumWindowValueDetails" className="value-fold__panel" hidden={!open}>{section}</div>
        </div>
    )
}

/** The tick that tells the window «draw the value again» (the controller's `redrawValue`): a number that goes up, and who listens. */
export function createTicker() {
    const listeners = new Set<() => void>()
    let count = 0
    return {
        subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
        snapshot: () => count,
        bump: () => { count += 1; listeners.forEach(listener => listener()) }
    }
}
export type Ticker = ReturnType<typeof createTicker>

/**
 * What the album window of an inventory item shows above its tracks (F75): its value, and where to buy it, each folded to one line (the phone since
 * F76, recheck N7; the computer since F133 REQ-06, in one strip with the genres).
 */
export function ValueAndBuy({ item, host, phone, ticker }: { item: Item; host: ValueHost; phone: boolean; ticker: Ticker }) {
    const outside = useSyncExternalStore(ticker.subscribe, ticker.snapshot)
    const [inside, setInside] = useState(0)
    const typed = useRef<Typed | null>(null)
    const sectionRef = useRef<HTMLDivElement | null>(null)
    const draws = outside + inside
    // the controller says the value changed: the section is drawn again, as the hand-made `redrawValue` did
    const seen = useRef(outside)
    if (seen.current !== outside) {
        seen.current = outside
        typed.current = typedOf(sectionRef.current)
    }
    useEffect(() => () => { typed.current = null }, [])

    const draw = (): void => {
        typed.current = typedOf(sectionRef.current)
        setInside(current => current + 1)
    }
    const section = <ValueSection host={host} draws={draws} draw={draw} typed={typed} sectionRef={sectionRef} />
    // F133 REQ-06 (MJRP, 2026-12-20: «quero ver as faixas»): the computer folds the value to one line too, so the tracks come near the top
    if (!phone) return <><ValueFold host={host} draws={draws} section={section} desk /><BuyLinks album={item} /></>
    return <><ValueFold host={host} draws={draws} section={section} /><PhoneBuyLinks album={item} /></>
}

function typedOf(section: HTMLElement | null): Typed | null {
    const field = section?.querySelector<HTMLInputElement>(`#${INPUT_ID}`)
    return field ? { text: field.value, inUse: field.ownerDocument.activeElement === field } : null
}
