/**
 * The Painel's save bar (F82, REQ-09; F105): the changes not saved with «Salvar» and «Descartar»; «Salvar» puts them live
 * at once. Then: saving, «saved and live» with what changed, refused by the check, failed with the reason, and the conflict
 * between two devices (as it was, the other, yours).
 */
import { useContext, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { t, tPlural } from '../../i18n/t.js'
import type { Locale } from './model'
import { TopBarContext, TopKeys } from './TopKeys'
import type { Identity } from './useIdentity'
import type { Panel, SaveState } from './usePanel'

type Conflict = Extract<SaveState, { step: 'conflict' }>

const SHOWN = 4

/** «Saved and live», with what went: the keys (the first ones) and when everybody sees it. */
function Saved({ state }: { state: Extract<SaveState, { step: 'saved' }> }) {
    const keys = state.keys
    return (
        <div className="cms-msg ok sum" role="status" data-state="saved">
            <b>✓ {tPlural(state.approved ? 'admin.save.approved' : 'admin.save.saved', state.count, { count: state.count })}</b>
            {keys.length > 0 && <span className="cms-keys">{keys.slice(0, SHOWN).join(' · ')}{keys.length > SHOWN ? ` ${t('admin.confirm.more', { count: keys.length - SHOWN })}` : ''}</span>}
            <span>{t('admin.confirm.note')}</span>
        </div>
    )
}

function ConflictNotice({ state, panel }: { state: Conflict; panel: Panel }) {
    const shown = (text: string | null) => text ?? t('admin.conflict.codeText')
    return (
        <div className="cms-msg conf" role="alert" data-state="conflict">
            <b>{t('admin.conflict.title')}</b>
            {state.conflict.conflicts.map((entry) => (
                <div key={entry.key} className="cms-conflict">
                    <span className="cms-soft">{entry.key} · {t(`admin.lang.${state.locale satisfies Locale}`)}</span>
                    <div className="cms-conflict-grid">
                        <div><small>{t('admin.conflict.loaded')}</small>{shown(entry.loaded)}</div>
                        <div><small>{t('admin.conflict.other')}</small>{shown(entry.other)}</div>
                        <div><small>{t('admin.conflict.yours')}</small>{shown(entry.yours)}</div>
                    </div>
                </div>
            ))}
            <div className="cms-acts">
                <button type="button" className="ak-btn" data-act="conflict-mine" onClick={() => panel.resolve('mine')}>{t('admin.conflict.mine')}</button>
                <button type="button" className="ak-btn" data-act="conflict-theirs" onClick={() => panel.resolve('theirs')}>{t('admin.conflict.theirs')}</button>
            </div>
        </div>
    )
}

/** «Saving…», with the equalizer: the same words for the texts and for the crate. */
export function SavingMessage() {
    return <div className="cms-msg" role="status" data-state="saving"><span className="cms-eq" aria-hidden="true"><i /><i /><i /><i /><i /></span>{t('admin.save.saving')}</div>
}

/** A save that failed, with its reason in plain words and «Try again». */
export function FailedMessage({ reason, detail, onRetry }: { reason: string; detail: string; onRetry: () => void }) {
    return (
        <div className="cms-msg fail" role="alert" data-state="failed">
            <span>{t('admin.save.failed', { reason: t(`admin.save.reason.${reason}`, { detail }) })}</span>
            <button type="button" className="ak-btn sm" data-act="save-retry" onClick={onRetry}>{t('admin.save.retry')}</button>
        </div>
    )
}

/**
 * What a save said (F105, UAT-349, UAT-350): «Salvar» is in the top bar, which follows the page, so the message is fixed by the top
 * bar too (drawn in it, under it, over the content) and the page does not move: the person keeps the text being edited in sight.
 * `mark` is what the save answered; each answer is a new message (the same refusal said twice is shown again, not left as it was).
 * Without a shell the message stays where it is written.
 */
export function Said({ step, mark, children }: { step: string; mark?: unknown; children: ReactNode }) {
    const bar = useContext(TopBarContext)
    const said = useRef({ mark, count: 0 })
    if (said.current.mark !== mark) said.current = { mark, count: said.current.count + 1 }
    if (step === 'idle') return null
    const box = <div className="cms-said" key={said.current.count}>{children}</div>
    return bar ? createPortal(box, bar) : box
}

function Message({ panel }: { panel: Panel }) {
    return <Said step={panel.save.step} mark={panel.save}><Told panel={panel} /></Said>
}

function Told({ panel }: { panel: Panel }) {
    const state = panel.save
    switch (state.step) {
        case 'saving': return <SavingMessage />
        case 'saved': return <Saved state={state} />
        case 'invalid': return <div className="cms-msg fail" role="alert" data-state="invalid">{tPlural('admin.save.invalid', state.count, { count: state.count })}</div>
        case 'failed': return <FailedMessage reason={state.reason} detail={state.detail} onRetry={panel.saveNow} />
        case 'conflict': return <ConflictNotice state={state} panel={panel} />
        default: return null
    }
}

/** What a screen saves besides its texts (the identity: the order of the menu, a title of a tab, an image), behind the same two keys. */
export interface ExtraSave { count: number; busy: boolean; discard: () => void; save: () => void }

/** The identity as the extra of a save bar: one change per field changed; «Salvar» puts it live at once (what is on screen is what goes). */
export const extraOf = (identity: Identity): ExtraSave => ({
    count: identity.changed.length, busy: identity.save.step === 'saving', discard: identity.discard, save: () => { void identity.publish() },
})

/** What the save of the identity is doing or how it ended, at the top of the content. */
export function IdentityMessage({ identity }: { identity: Identity }) {
    return <Said step={identity.save.step} mark={identity.save}><IdentityTold identity={identity} /></Said>
}

function IdentityTold({ identity }: { identity: Identity }) {
    const state = identity.save
    switch (state.step) {
        case 'saving': return <SavingMessage />
        case 'saved': return <div className="cms-msg ok" role="status" data-identity-state="saved">✓ {t('admin.identity.saved', { what: state.fields.map((field) => t(`admin.identity.field.${field}`)).join(' · ') })}</div>
        case 'conflict': return <div className="cms-msg conf" role="alert" data-identity-state="conflict">{t('admin.identity.conflict')}</div>
        case 'failed': return <FailedMessage reason={state.reason} detail={state.detail} onRetry={() => { void identity.publish() }} />
        default: return null
    }
}

/** What the two keys count and do: the texts not saved plus the screen's extra, behind one «Descartar» and one «Salvar». */
function keysOf(panel: Panel, extra: ExtraSave | undefined) {
    const texts = panel.unsaved.length
    const more = extra?.count ?? 0
    const busy = panel.save.step === 'saving' || Boolean(extra?.busy)
    return {
        count: texts + more,
        busy,
        held: busy || panel.save.step === 'conflict',
        discard: () => { if (texts) panel.discard(); if (more) extra?.discard() },
        // both go live at once (F105): the identity by its own save, the texts by the Painel's
        save: () => { if (more) extra?.save(); if (texts) panel.saveNow() },
    }
}

export function SaveBar({ panel, extra }: { panel: Panel; extra?: ExtraSave }) {
    const { count, busy, held, discard, save } = keysOf(panel, extra)
    return (
        <>
            <TopKeys>
                <div className={count ? 'cms-bar has' : 'cms-bar'} data-unsaved={count}>
                    <div className="cms-bar-info" aria-live="polite">
                        <b>{count ? tPlural('admin.bar.unsaved', count, { count }) : t('admin.bar.saved')}</b>
                        <span>{count ? t('admin.bar.unsavedHint') : t('admin.bar.savedHint')}</span>
                    </div>
                    <div className="cms-acts">
                        <button type="button" className="ak-btn" data-act="discard" disabled={!count || busy} onClick={discard}>{t('admin.bar.discard')}</button>
                        <button type="button" className="ak-btn pri" data-act="save" disabled={!count || held} onClick={save}>{t('admin.bar.save')}</button>
                    </div>
                </div>
            </TopKeys>
            <Message panel={panel} />
        </>
    )
}
