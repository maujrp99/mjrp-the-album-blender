// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
"use client";

/**
 * The on/off switch of a feature (F386, REQ-01; the «Funções» of the Album Blender's Painel, brought to the kit): a card that says what
 * the feature does, where it shows and what is seen with it off; the state it is in now — on, off, or «could not be read», never shown
 * as off; the switch itself, which asks once before it changes; the outcome of the change; and the second lock, when the feature has
 * one the project's server keeps (what that lock answers now, given by the project's port).
 *
 * Props only, no `useKit`: the project reads the state and does the change (`onFlip`); the kit draws and asks.
 */
import { useState, type ReactNode } from 'react';

export type SwitchState = 'on' | 'off' | 'unknown';

export interface SwitchTexts {
    /** The tag by state. */
    tag: Record<SwitchState, string>;
    /** The word on the switch. */
    label: { on: string; off: string };
    /** «Turn on {name}?» and «Turn off {name}?»: the question before the change. */
    askOn: (name: string) => string;
    askOff: (name: string) => string;
    yes: string;
    no: string;
    what: string;
    where: string;
    off: string;
}

export const SWITCH_TEXTS_EN: SwitchTexts = {
    tag: { on: 'On', off: 'Off', unknown: 'Could not be read' },
    label: { on: 'On', off: 'Off' },
    askOn: (name) => `Turn on ${name}?`,
    askOff: (name) => `Turn off ${name}?`,
    yes: 'Yes, change',
    no: 'No',
    what: 'What it does',
    where: 'Where it shows',
    off: 'With it off',
};

export interface SwitchLock {
    /** What the lock is called. */
    title: string;
    /** What it answers now. */
    text: string;
    /** The lock is closed or could not be read: the card says so in the warning tone. */
    warn?: boolean;
}

export type SwitchOutcome = { step: 'saving' | 'saved' | 'failed'; message: string };

export interface SwitchCardProps {
    id: string;
    name: string;
    state: SwitchState;
    what?: ReactNode;
    where?: ReactNode;
    off?: ReactNode;
    note?: ReactNode;
    lock?: SwitchLock;
    outcome?: SwitchOutcome;
    /** The change is under way: the switch waits. */
    busy?: boolean;
    /** The author confirmed: the project does the change to `next`. */
    onFlip: (next: boolean) => void;
    /** Ask before the change (the default); `false` changes at once, for a project whose switch saves at the click. */
    confirm?: boolean;
    texts?: SwitchTexts;
}

function Facts({ what, where, off, texts }: Pick<SwitchCardProps, 'what' | 'where' | 'off'> & { texts: SwitchTexts }) {
    return (
        <dl>
            {what && <><dt>{texts.what}</dt><dd>{what}</dd></>}
            {where && <><dt>{texts.where}</dt><dd>{where}</dd></>}
            {off && <><dt>{texts.off}</dt><dd>{off}</dd></>}
        </dl>
    );
}

function Outcome({ outcome }: { outcome?: SwitchOutcome }) {
    if (!outcome) return null;
    return <div className={outcome.step === 'failed' ? 'ak-notice err' : 'ak-notice'} role={outcome.step === 'failed' ? 'alert' : 'status'} data-switch-save={outcome.step}>{outcome.message}</div>;
}

/** The switch and, once clicked, the question before the change. */
function Control({ name, state, busy, texts, onFlip, confirm }: Pick<SwitchCardProps, 'name' | 'state' | 'busy' | 'onFlip' | 'confirm'> & { texts: SwitchTexts }) {
    const [asking, setAsking] = useState(false);
    const on = state === 'on';
    const readable = state !== 'unknown';
    const question = on ? texts.askOff(name) : texts.askOn(name);
    return (
        <div className="ak-sw-side">
            <button type="button" className="ak-switch" role="switch" aria-checked={on} aria-label={name} data-act="switch-toggle" disabled={!readable || busy} onClick={() => (confirm === false ? onFlip(!on) : setAsking(true))}>
                <i /><b>{readable ? texts.label[on ? 'on' : 'off'] : texts.tag.unknown}</b>
            </button>
            {asking && (
                <div className="ak-sw-ask" role="group" aria-label={question}>
                    <span>{question}</span>
                    <button type="button" className="ak-btn sm pri" data-act="switch-yes" onClick={() => { setAsking(false); onFlip(!on); }}>{texts.yes}</button>
                    <button type="button" className="ak-btn sm" data-act="switch-no" onClick={() => setAsking(false)}>{texts.no}</button>
                </div>
            )}
        </div>
    );
}

function Lock({ lock }: { lock?: SwitchLock }) {
    if (!lock) return null;
    return <div className={lock.warn ? 'ak-sw-lock warn' : 'ak-sw-lock'} data-switch-lock><b>{lock.title}</b> {lock.text}</div>;
}

export function SwitchCard(given: SwitchCardProps) {
    const { id, name, state, what, where, off, note, lock, outcome, busy, onFlip, confirm } = given;
    const texts = given.texts ?? SWITCH_TEXTS_EN;
    return (
        <article className="ak-sw" data-switch={id} data-state={state}>
            <div className="ak-sw-body">
                <h3>{name} <span className={state === 'unknown' ? 'ak-badge warn' : 'ak-badge'} data-switch-tag={state}>{texts.tag[state]}</span></h3>
                <Facts what={what} where={where} off={off} texts={texts} />
                {note && <p className="ak-hint">{note}</p>}
            </div>
            <Control name={name} state={state} busy={busy} texts={texts} onFlip={onFlip} confirm={confirm} />
            <Lock lock={lock} />
            <Outcome outcome={outcome} />
        </article>
    );
}
