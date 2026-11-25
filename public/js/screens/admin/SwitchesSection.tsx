/**
 * The «Funções» section of the Painel (F93, REQ-01, REQ-02; the approved prototype design/proposals/f82-cms/prototype.html,
 * «Funções (liga e desliga)»): one card per feature with a switch. Each says what the feature does, where it shows, what the
 * person sees with it off, and what it is in production now: on, off, or «could not be read» (never shown as off). Turning a
 * switch on or off asks first; the answer is live at once, with no code published.
 *
 * The Discogs values have a second lock, the server's (the variable of the service and its own read of this switch): the
 * card shows what the server answers now. «For whom» is the server's too (DISCOGS_VALUES_FOR): said here, changed there.
 */
import { t } from '../../i18n/t.js'
import { SWITCH_LIST, type SwitchId } from './switchesStore'
import type { Switches } from './useSwitches'

/** A switch the Painel shows and does not turn yet: Portuguese is open to everybody since F81, by the owner's own decision. */
const NOT_WIRED: readonly SwitchId[] = ['portugueseForAll']

function Question({ id, on, switches }: { id: SwitchId; on: boolean; switches: Switches }) {
    const way = on ? 'off' : 'on'
    return (
        <div className="cms-feat-ask" role="alert" data-switch-ask={way}>
            <span>{t(`admin.switches.ask.${way}`, { name: t(`admin.switches.${id}.name`) })}</span>
            <button type="button" className={on ? 'ak-btn confirm' : 'ak-btn pri'} data-act="switch-confirm" onClick={() => { void switches.confirm() }}>{t(`admin.switches.confirm.${way}`)}</button>
            <button type="button" className="ak-btn" data-act="switch-cancel" onClick={switches.cancel}>{t('admin.switches.cancel')}</button>
        </div>
    )
}

function Outcome({ id, switches }: { id: SwitchId; switches: Switches }) {
    const save = switches.save
    if (save.step === 'idle' || save.id !== id) return null
    if (save.step === 'saving') return <div className="ak-notice" role="status" data-switch-save="saving">{t('admin.switches.saving')}</div>
    if (save.step === 'saved') return <div className="ak-notice" role="status" data-switch-save="saved">{t(`admin.switches.saved.${save.on ? 'on' : 'off'}`)}</div>
    return <div className="ak-notice err" role="alert" data-switch-save={save.step}>{t(`admin.switches.${save.step}`)}</div>
}

/** The second lock, as the server answers it now. */
function Lock({ switches }: { switches: Switches }) {
    const said = switches.lock ?? 'asking'
    return (
        <div className={said === 'on' || said === 'asking' ? 'cms-feat-lock' : 'cms-feat-lock warn'} data-switch-lock={said}>
            <b>{t('admin.switches.lock.title')}</b> {t(`admin.switches.lock.${said}`)}
        </div>
    )
}

function Card({ id, switches }: { id: SwitchId; switches: Switches }) {
    const state = switches.states[id]
    const on = state === 'on'
    const wired = !NOT_WIRED.includes(id)
    const busy = switches.save.step === 'saving'
    return (
        <article className="cms-feat" data-switch={id} data-state={state}>
            <div className="cms-feat-body">
                <h3>{t(`admin.switches.${id}.name`)} <span className={state === 'unknown' ? 'ak-badge warn' : 'ak-badge'} data-switch-tag={state}>{t(`admin.switches.tag.${state}`)}</span></h3>
                <dl>
                    <dt>{t('admin.switches.dt.what')}</dt><dd>{t(`admin.switches.${id}.what`)}</dd>
                    <dt>{t('admin.switches.dt.where')}</dt><dd>{t(`admin.switches.${id}.where`)}</dd>
                    <dt>{t('admin.switches.dt.off')}</dt><dd>{t(`admin.switches.${id}.off`)}</dd>
                    {id === 'discogsValues' && <><dt>{t('admin.switches.dt.who')}</dt><dd>{t('admin.switches.discogsValues.who')}</dd></>}
                </dl>
                <p className="cms-soft">{t(`admin.switches.${id}.note`)}</p>
            </div>
            <div className="cms-feat-side">
                <button type="button" className="ak-switch" role="switch" aria-checked={on} aria-label={t(`admin.switches.${id}.name`)} data-act="switch-toggle"
                    disabled={!wired || busy} onClick={() => switches.ask(id)}>
                    <i /><b>{t(`admin.switches.label.${on ? 'on' : 'off'}`)}</b>
                </button>
                <span className="cms-soft">{t('admin.switches.live')}</span>
            </div>
            {id === 'discogsValues' && <Lock switches={switches} />}
            {switches.asking === id && <Question id={id} on={on} switches={switches} />}
            <Outcome id={id} switches={switches} />
        </article>
    )
}

export function SwitchesSection({ switches }: { switches: Switches }) {
    return (
        <div className="cms-feats">
            {SWITCH_LIST.map((id) => <Card key={id} id={id} switches={switches} />)}
            <p className="cms-feat-later">{t('admin.switches.candidates')}</p>
        </div>
    )
}

/** How many switches are on, for the overview. */
export const switchesOn = (switches: Switches): number => SWITCH_LIST.filter((id) => switches.states[id] === 'on').length
