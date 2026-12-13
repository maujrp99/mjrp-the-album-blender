// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
/**
 * The conflict of a save refused by the version (F386, REQ-01): three versions of the content — what the author read (`base`), what
 * the store holds now (`theirs`) and what the author wrote (`mine`) — and what is left to choose. A text is a pair
 * `{ <language>: text, state? }`; the conflict is per key and language, so two people who changed the two languages of one key do not
 * collide. A value that is not a text pair is one cell, the whole key. A key changed on one side only is not a conflict: it goes
 * through, whoever changed it.
 *
 * Pure: no React, no project import.
 */
import { forStore, type KitValues } from './values';

export type ConflictChoice = 'theirs' | 'mine';

/** A cell the two sides changed in different ways. `language` is empty for a value that is not a text pair. */
export interface Conflict {
    id: string;
    key: string;
    language: string;
    base: string;
    theirs: string;
    mine: string;
}

type Cell = Pick<Conflict, 'base' | 'theirs' | 'mine'>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const sameValue = (a: unknown, b: unknown): boolean => JSON.stringify(forStore({ v: a })) === JSON.stringify(forStore({ v: b }));

export const conflictId = (key: string, language: string): string => `${key}\u0000${language}`;

/** The cells of one value: the text of each language of a pair, or the whole value written out. */
function cellsOf(value: unknown): Map<string, string> {
    if (isRecord(value) && Object.values(value).every((part) => typeof part === 'string')) {
        return new Map(Object.entries(value).filter(([name]) => name !== 'state') as Array<[string, string]>);
    }
    return new Map([['', value === undefined ? '' : JSON.stringify(value)]]);
}

/** One cell of a key in each of the three versions, by language (empty when the version has none). */
function cellsOfKey(key: string, base: KitValues, theirs: KitValues, mine: KitValues): Array<[string, Cell]> {
    const [was, now, own] = [cellsOf(base[key]), cellsOf(theirs[key]), cellsOf(mine[key])];
    return [...new Set([...was.keys(), ...now.keys(), ...own.keys()])].map((language) => [language, { base: was.get(language) ?? '', theirs: now.get(language) ?? '', mine: own.get(language) ?? '' }]);
}

/** Whether the two sides changed the cell, and changed it differently. */
const collides = (cell: Cell): boolean => cell.mine !== cell.base && cell.theirs !== cell.base && cell.mine !== cell.theirs;

/** Every cell the author and the store changed in different ways since the author read. */
export function conflictsOf(base: KitValues, theirs: KitValues, mine: KitValues): Conflict[] {
    const keys = [...new Set([...Object.keys(base), ...Object.keys(theirs), ...Object.keys(mine)])];
    return keys.flatMap((key) => cellsOfKey(key, base, theirs, mine)
        .filter(([, cell]) => collides(cell))
        .map(([language, cell]) => ({ id: conflictId(key, language), key, language, ...cell })));
}

/** The key's value with the text of a language changed (the state stays as it is); a value that is not a pair is taken whole. */
function withCell(value: unknown, language: string, text: string, whole: unknown): unknown {
    return language === '' || !isRecord(value) ? whole : { ...value, [language]: text };
}

/** Whether the author's text wins in one cell: the store did not touch it, or both did and the author chose his. */
function takesMine(cell: Cell, choice?: ConflictChoice): boolean {
    if (cell.mine === cell.base) return false;
    return cell.theirs === cell.base || (cell.theirs !== cell.mine && choice === 'mine');
}

/** The value of one key after the choices: the store's, with each cell the author wins in put over it. */
function resolveKey(key: string, base: KitValues, theirs: KitValues, mine: KitValues, choices: Record<string, ConflictChoice>): unknown {
    let value = theirs[key];
    for (const [language, cell] of cellsOfKey(key, base, theirs, mine)) {
        if (takesMine(cell, choices[conflictId(key, language)])) value = withCell(value, language, cell.mine, mine[key]);
    }
    return value;
}

/**
 * What the author sends after choosing: the store's content, with the author's changes where the store did not change the same
 * thing, and for each conflict the side chosen (the store's when no choice was made).
 */
export function resolveConflict(base: KitValues, theirs: KitValues, mine: KitValues, choices: Record<string, ConflictChoice>): KitValues {
    const out: KitValues = { ...theirs };
    for (const key of new Set([...Object.keys(base), ...Object.keys(mine)])) {
        if (sameValue(mine[key], base[key])) continue;
        const value = sameValue(theirs[key], base[key]) ? mine[key] : resolveKey(key, base, theirs, mine, choices);
        if (value === undefined) delete out[key];
        else out[key] = value;
    }
    return out;
}
