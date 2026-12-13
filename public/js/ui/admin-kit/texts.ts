// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
/**
 * The questions the table of texts asks of the content (F386, REQ-01): which screen a key is on, what a search finds, what waits for
 * approval, what changed and what it was before. The texts are `{ <language>: text, state? }` under their key, as everywhere in
 * the kit (`KitValues`); the project says which screen a key belongs to and which state means «waits for approval».
 *
 * Pure: no React, no project import.
 */
import { changedKeys, stateOf, textOf, type KitText, type KitValues } from './values';

/** The state the kit reads as «a text an agent proposed and the owner has not approved yet», unless the project says another. */
export const PENDING_STATE = 'pending';

/** What the table needs to know about the project's keys. */
export interface TextsSource {
    values: KitValues;
    /** The screen a key is on; the table groups and pages by it. */
    screenOf: (key: string) => string;
    /** The state that waits for approval (`pending` by default). */
    pendingState?: string;
}

/** The value of the changed keys before the change (`undefined` for a key that is new): what the table shows under a changed text. */
export function previousOf(before: KitValues, after: KitValues): Record<string, KitText | undefined> {
    const out: Record<string, KitText | undefined> = {};
    for (const key of changedKeys(before, after)) {
        const was = before[key];
        out[key] = typeof was === 'object' && was !== null && !Array.isArray(was) ? (was as KitText) : undefined;
    }
    return out;
}

/** The keys whose text in any language differs from the saved one (the state alone, as an approval, is not a change of text). */
export function editedKeys(saved: KitValues, values: KitValues, languages: readonly string[]): string[] {
    return changedKeys(saved, values).filter((key) => languages.some((language) => textOf(values, key, language) !== textOf(saved, key, language)));
}

export const isPendingKey = (source: Pick<TextsSource, 'values' | 'pendingState'>, key: string): boolean => stateOf(source.values, key) === (source.pendingState ?? PENDING_STATE);

/** A text without its accents, lower case: the search does not care for either. */
const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export interface TextsFilter {
    query: string;
    onlyPending: boolean;
}

/**
 * The keys a search finds (in the key and in the text of every language), or the ones that wait for approval, in the order of the
 * content. The search wins over the filter, as in the Painel the table comes from.
 */
export function findTexts(source: TextsSource, languages: readonly string[], filter: TextsFilter): string[] {
    const query = plain(filter.query.trim());
    const keys = Object.keys(source.values);
    if (query) return keys.filter((key) => plain(key).includes(query) || languages.some((language) => plain(textOf(source.values, key, language)).includes(query)));
    return filter.onlyPending ? keys.filter((key) => isPendingKey(source, key)) : keys;
}

export interface TextsScreen {
    id: string;
    keys: string[];
    waiting: number;
}

/** The screens, in the order they first appear in the content (or in `order`), each with its keys and how many wait for approval. */
export function screensOf(source: TextsSource, order: readonly string[] = []): TextsScreen[] {
    const byScreen = new Map<string, string[]>();
    for (const key of Object.keys(source.values)) {
        const id = source.screenOf(key);
        const keys = byScreen.get(id);
        if (keys) keys.push(key);
        else byScreen.set(id, [key]);
    }
    const ids = [...order.filter((id) => byScreen.has(id)), ...[...byScreen.keys()].filter((id) => !order.includes(id))];
    return ids.map((id) => ({ id, keys: byScreen.get(id)!, waiting: byScreen.get(id)!.filter((key) => isPendingKey(source, key)).length }));
}

/** One page of a list: the slice, and how many pages there are (at least one). */
export function pageOf<T>(list: readonly T[], page: number, size: number): { items: T[]; pages: number; page: number } {
    const pages = Math.max(1, Math.ceil(list.length / size));
    const at = Math.min(Math.max(0, page), pages - 1);
    return { items: list.slice(at * size, (at + 1) * size), pages, page: at };
}

/**
 * The texts approved: each key that waits loses the waiting state, or takes `approvedState` when the project keeps one. Only a key
 * that waits is touched; the text itself is never changed by an approval.
 */
export function withApproved(source: TextsSource, keys: readonly string[], approvedState?: string): KitValues {
    const next: KitValues = { ...source.values };
    for (const key of keys) {
        if (!isPendingKey(source, key)) continue;
        const { state: _waiting, ...pair } = source.values[key] as KitText;
        next[key] = approvedState === undefined ? pair : { ...pair, state: approvedState };
    }
    return next;
}
