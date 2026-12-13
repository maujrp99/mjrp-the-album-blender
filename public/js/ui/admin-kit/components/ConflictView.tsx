// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
"use client";

/**
 * The conflict screen (F386, REQ-01): the save was refused because the store changed since the author read. For each text both sides
 * changed, three columns — the one the author read, the one in the store now, the one the author wrote — and the choice of which stays.
 * What only one side changed goes through by itself. «Apply» hands the project the content to save again, on the version it just read.
 *
 * Props only, no `useKit`: the project reads the store again (its `load` port) when the save answers `conflict`, and draws this with
 * the three versions. The kit decides nothing about saving.
 */
import { useMemo, useState } from 'react';
import { conflictsOf, resolveConflict, type Conflict, type ConflictChoice } from '../conflict';
import type { KitValues } from '../values';

export interface ConflictTexts {
    title: string;
    intro: string;
    base: string;
    theirs: string;
    mine: string;
    keepTheirs: string;
    keepMine: string;
    apply: string;
    cancel: string;
    /** «{count} left to choose». */
    left: (count: number) => string;
    /** The name of a language, for the cell's label. */
    language: (code: string) => string;
}

export const CONFLICT_TEXTS_EN: ConflictTexts = {
    title: 'The content changed while you were editing',
    intro: 'Someone saved this content after you read it. Where you both changed the same text, choose which one stays; what only one of you changed goes through.',
    base: 'As you read it',
    theirs: 'In the store now',
    mine: 'What you wrote',
    keepTheirs: 'Keep the one in the store',
    keepMine: 'Keep mine',
    apply: 'Apply and save again',
    cancel: 'Back',
    left: (count) => `${count} left to choose`,
    language: (code) => code.toUpperCase(),
};

export interface ConflictViewProps {
    /** What the author read, what the store holds now, and what the author wrote. */
    base: KitValues;
    theirs: KitValues;
    mine: KitValues;
    /** The content to save again, on the version just read. */
    onResolve: (values: KitValues) => void;
    onCancel: () => void;
    texts?: ConflictTexts;
}

function Side({ label, text }: { label: string; text: string }) {
    return <div className="ak-cf-side"><small>{label}</small><span>{text || '—'}</span></div>;
}

function Cell({ conflict, choice, texts, onChoose }: { conflict: Conflict; choice?: ConflictChoice; texts: ConflictTexts; onChoose: (choice: ConflictChoice) => void }) {
    const name = ['cf', conflict.key, conflict.language].join('-');
    return (
        <fieldset className="ak-cf-cell" data-conflict={conflict.id} data-key={conflict.key}>
            <legend>{conflict.key}{conflict.language && ` · ${texts.language(conflict.language)}`}</legend>
            <Side label={texts.base} text={conflict.base} />
            <Side label={texts.theirs} text={conflict.theirs} />
            <Side label={texts.mine} text={conflict.mine} />
            <div className="ak-cf-pick">
                {(['theirs', 'mine'] as const).map((side) => (
                    <label key={side}>
                        <input type="radio" name={name} value={side} checked={choice === side} onChange={() => onChoose(side)} /> {side === 'theirs' ? texts.keepTheirs : texts.keepMine}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

export function ConflictView({ base, theirs, mine, onResolve, onCancel, texts = CONFLICT_TEXTS_EN }: ConflictViewProps) {
    const conflicts = useMemo(() => conflictsOf(base, theirs, mine), [base, theirs, mine]);
    const [choices, setChoices] = useState<Record<string, ConflictChoice>>({});
    const left = conflicts.filter((conflict) => choices[conflict.id] === undefined).length;
    return (
        <section className="ak-cf" role="alert" aria-label={texts.title}>
            <h2>{texts.title}</h2>
            <p>{texts.intro}</p>
            {conflicts.map((conflict) => (
                <Cell key={conflict.id} conflict={conflict} choice={choices[conflict.id]} texts={texts} onChoose={(choice) => setChoices({ ...choices, [conflict.id]: choice })} />
            ))}
            <div className="ak-cf-acts">
                {left > 0 && <span className="ak-hint" data-left={left}>{texts.left(left)}</span>}
                <button type="button" className="ak-btn" data-act="cancel" onClick={onCancel}>{texts.cancel}</button>
                <button type="button" className="ak-btn pri" data-act="apply" disabled={left > 0} onClick={() => onResolve(resolveConflict(base, theirs, mine, choices))}>{texts.apply}</button>
            </div>
        </section>
    );
}
