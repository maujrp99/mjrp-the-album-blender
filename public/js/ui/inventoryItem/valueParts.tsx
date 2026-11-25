/**
 * The parts the «Estimated value» section of the album window is made of (F75; F83 wave 6a), kept apart so the section
 * (ValueSection.tsx) and the bodies a feature adds to it (F93: the Discogs values, features/discogs/valueBodies.tsx) draw with
 * the same ones: the classes, the lead, the field where the person writes a value, the button that reads the value now.
 */
import type { ReactNode } from 'react'
import { t } from '../../i18n/t.js'
import { SourceState, formatMoney } from '../../models/inventoryValue.js'
import type { Money } from './money'

/** The edition a value was read from. */
export interface Release {
    title?: string
    url?: string
}

/** The value of an item as models/inventoryValue.js gives it (valueOfItem): what it is made of depends on where it comes from, or why it has none. */
export interface Value {
    origin?: string | null
    reason?: string
    basis?: string
    failure?: string
    amount?: number | null
    currency?: string
    at?: string | null
    readAt?: string
    forSale?: number | null
    release?: Release | null
    conditions?: { mint: number; nearMint: number; veryGoodPlus: number }
}

/** What the section draws: the value of the item, the money of the screen, whether the switch is on and whether «Update values» runs. */
export interface Shown {
    value: Value
    money: Money
    source: string | null
    busy: boolean
}

export type BodyProps = { shown: Shown }

export const BOX = 'bg-black/20 rounded-xl border border-white/10 p-3'
export const TAG = 'text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-gray-400 border border-white/5'
export const HEADING = 'text-xs font-bold text-gray-400 uppercase tracking-widest mb-1'
export const LEAD = 'text-sm text-gray-400 mb-3'
export const SMALL = 'text-xs text-gray-400 mt-3'
export const INPUT_ID = 'inventoryValueInput'

export const Lead = ({ children }: { children: ReactNode }) => <p className={LEAD}>{children}</p>
export const TextButton = ({ action, label }: { action: string; label: string }) => <button type="button" className="text-accent-primary underline" data-action={action}>{label}</button>

/** The field where the person writes a value, in the currency the screen shows. */
export function Field({ label, money }: { label: string; money: Money }) {
    const symbol = formatMoney(0, money.currency).replace(/[\d.,]+$/, '').trim()
    return (
        <>
            <div className="flex flex-wrap items-center gap-3 mt-3">
                <label className="text-sm text-gray-400" htmlFor={INPUT_ID}>{label}</label>
                <input id={INPUT_ID} className="form-control" style={{ width: '140px' }} inputMode="decimal" autoComplete="off" placeholder={`${symbol} 0.00`} />
                <button type="button" className="btn btn-secondary" data-action="save-value">{t('inventory.value.save')}</button>
            </div>
            {money.currency === 'USD' ? null : <p className="text-xs text-gray-400 mt-1">{t('inventory.value.writtenIn', { currency: money.currency })}</p>}
        </>
    )
}

/** The button that reads the value of this album now; it waits while «Update values» runs. */
export function ReadButton({ label, busy, primary = false }: { label: string; busy: boolean; primary?: boolean }) {
    const waits = busy ? { disabled: true, title: t('inventory.value.runWaits') } : {}
    return primary
        ? <button type="button" className="btn btn-primary" data-action="read-value" {...waits}>{label}</button>
        : <button type="button" className="text-accent-primary underline" data-action="read-value" {...waits}>{label}</button>
}

export const isOn = (shown: Shown): boolean => shown.source === SourceState.ON
