// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
"use client";

/**
 * The table of texts (F386, REQ-01; the Painel de textos of the Album Blender, brought to the kit): every key with its text in each
 * language side by side, a search over the keys and the texts, the filter «waiting for approval», the approval (one text, the ones
 * ticked, all of the screen), the mark of the key the code no longer has (the orphan), and, under a text that changed, what it was
 * before. It is paged by screen: only one page of one screen (or of the search) is drawn, so a project with thousands of texts is as
 * light as one with a few.
 *
 * Props only, no `useKit`: the project keeps the content and the saved copy, and hears `onEdit` and `onApprove`; «approving saves»
 * is the project's (the kit asks, the project writes). The editor of a text is the project's too (`renderEditor`: its rich field,
 * its checks); without it, a plain box.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { textOf, type KitText, type KitValues } from '../values';
import { editedKeys, findTexts, isPendingKey, pageOf, previousOf, screensOf, type TextsSource } from '../texts';

/** The table's own words, in English; a project hands its own through `texts`. */
export interface TextsTableTexts {
    search: string;
    searchPlaceholder: string;
    onlyPending: string;
    screens: string;
    approveOne: string;
    approveSelected: (count: number) => string;
    approveScreen: string;
    select: (key: string) => string;
    tags: { orphan: string; pending: string; unsaved: string; live: string };
    before: string;
    edit: string;
    close: string;
    nothing: string;
    language: (code: string) => string;
    page: (page: number, pages: number) => string;
    previous: string;
    next: string;
    waiting: (count: number) => string;
    orphanNote: string;
}

export const TEXTS_TABLE_EN: TextsTableTexts = {
    search: 'Search the texts',
    searchPlaceholder: 'A key, or a word of any language',
    onlyPending: 'Only the ones waiting for approval',
    screens: 'Screens',
    approveOne: 'Approve',
    approveSelected: (count) => `Approve the ${count} ticked`,
    approveScreen: 'Approve all of the screen',
    select: (key) => `Select ${key}`,
    tags: { orphan: 'orphan', pending: 'waiting', unsaved: 'not saved', live: 'live' },
    before: 'Before',
    edit: 'Edit',
    close: 'Close',
    nothing: 'No text found.',
    language: (code) => code.toUpperCase(),
    page: (page, pages) => `Page ${page} of ${pages}`,
    previous: 'Previous',
    next: 'Next',
    waiting: (count) => `${count} waiting`,
    orphanNote: 'The code no longer has this key. Its text stays here until someone removes it.',
};

export interface TextsEditorProps {
    id: string;
    language: string;
    value: string;
    onChange: (text: string) => void;
}

export interface TextsTableProps {
    /** The content now and as last saved: what differs is «not saved», and the saved text is the «Before». */
    values: KitValues;
    saved: KitValues;
    /** The columns, side by side, the first one the main language. */
    languages: readonly string[];
    screenOf: (key: string) => string;
    /** The order of the screens in the list; screens not named come after, as they appear. */
    screenOrder?: readonly string[];
    /** The name of a screen for people (its id when absent). */
    screenName?: (id: string) => string;
    /** The keys the code no longer has. */
    orphans?: ReadonlySet<string>;
    /** The state that waits for approval (`pending`). */
    pendingState?: string;
    /** Texts per page (50). */
    pageSize?: number;
    onEdit: (key: string, language: string, text: string) => void;
    /** Approving: the keys, to be written (and saved) by the project. */
    onApprove: (keys: string[]) => void;
    renderEditor?: (props: TextsEditorProps) => ReactNode;
    texts?: TextsTableTexts;
}

const PAGE = 50;

function Tags({ waiting, unsaved, orphan, texts }: { waiting: boolean; unsaved: boolean; orphan: boolean; texts: TextsTableTexts }) {
    return (
        <div className="ak-tt-tags">
            {orphan && <span className="ak-badge warn" data-tag="orphan">{texts.tags.orphan}</span>}
            {waiting && <span className="ak-badge new" data-tag="pending">{texts.tags.pending}</span>}
            {unsaved && <span className="ak-badge accent" data-tag="unsaved">{texts.tags.unsaved}</span>}
            {!waiting && !unsaved && !orphan && <span className="ak-badge" data-tag="live">{texts.tags.live}</span>}
        </div>
    );
}

interface RowProps {
    id: string;
    languages: readonly string[];
    values: KitValues;
    before: KitText | undefined;
    changed: boolean;
    orphan: boolean;
    waiting: boolean;
    open: boolean;
    selected: boolean;
    texts: TextsTableTexts;
    onOpen: (key: string | null) => void;
    onSelect: (key: string, on: boolean) => void;
    onApprove: (keys: string[]) => void;
    onEdit: TextsTableProps['onEdit'];
    renderEditor: NonNullable<TextsTableProps['renderEditor']>;
}

/** What a changed text was, under the new one: only for a key that exists in the saved copy. */
function Before({ before, language, texts }: { before: KitText | undefined; language: string; texts: TextsTableTexts }) {
    const was = before?.[language];
    return was === undefined ? null : <span className="ak-tt-was" data-was={language}><small>{texts.before}</small> {was || '—'}</span>;
}

function Row({ id, languages, values, before, changed, orphan, waiting, open, selected, texts, onOpen, onSelect, onApprove, onEdit, renderEditor }: RowProps) {
    return (
        <div className={['ak-tt-row', open && 'is-edit'].filter(Boolean).join(' ')} data-key={id} role="row">
            <div className="ak-tt-chk">
                {waiting && <input type="checkbox" checked={selected} aria-label={texts.select(id)} onChange={(event) => onSelect(id, event.target.checked)} />}
            </div>
            <div className="ak-tt-key">{id}</div>
            {languages.map((language) => {
                const now = textOf(values, id, language);
                const moved = before !== undefined ? now !== (before[language] ?? '') : changed && now !== '';
                return (
                    <div key={language} className={moved ? 'ak-tt-cell ch' : 'ak-tt-cell'} data-cell={language}>
                        <span className="ak-tt-lbl">{texts.language(language)}</span>
                        <span className="ak-tt-text">{now}</span>
                        {moved && <Before before={before} language={language} texts={texts} />}
                    </div>
                );
            })}
            <div className="ak-tt-tagcell"><Tags waiting={waiting} unsaved={changed} orphan={orphan} texts={texts} /></div>
            <div className="ak-tt-acts">
                {waiting && <button type="button" className="ak-btn sm" data-act="approve" onClick={() => onApprove([id])}>{texts.approveOne}</button>}
                {!orphan && <button type="button" className="ak-btn sm" data-act="edit" aria-expanded={open} onClick={() => onOpen(open ? null : id)}>{open ? texts.close : texts.edit}</button>}
            </div>
            {orphan && <p className="ak-hint ak-tt-wide">{texts.orphanNote}</p>}
            {open && !orphan && (
                <div className="ak-tt-editor">
                    {languages.map((language) => (
                        <div key={language} data-lang={language}>
                            {renderEditor({ id: ['tt', id, language].join('-'), language, value: textOf(values, id, language), onChange: (text) => onEdit(id, language, text) })}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

const plainEditor = ({ id, value, onChange, language }: TextsEditorProps): ReactNode => (
    // campo-proprio: the table's own plain box, used when the project gives no editor of its own
    <textarea id={id} className="ak-input" rows={3} lang={language} value={value} onChange={(event) => onChange(event.target.value)} />
);

function Pager({ page, pages, texts, go }: { page: number; pages: number; texts: TextsTableTexts; go: (page: number) => void }) {
    if (pages <= 1) return null;
    return (
        <nav className="ak-tt-pager" aria-label={texts.page(page + 1, pages)}>
            <button type="button" className="ak-btn sm" disabled={page === 0} onClick={() => go(page - 1)}>{texts.previous}</button>
            <span>{texts.page(page + 1, pages)}</span>
            <button type="button" className="ak-btn sm" disabled={page >= pages - 1} onClick={() => go(page + 1)}>{texts.next}</button>
        </nav>
    );
}

const DEFAULTS = { screenName: (id: string) => id, orphans: new Set<string>() as ReadonlySet<string>, pageSize: PAGE, renderEditor: plainEditor, texts: TEXTS_TABLE_EN };

/** What the table asks of the content and of the author's choices: the screens, the rows of the page, the ticked, the edited and what they were. */
function useTextsView(props: TextsTableProps & typeof DEFAULTS) {
    const { values, saved, languages, screenOf, screenOrder, pendingState, pageSize } = props;
    const [query, setQuery] = useState('');
    const [onlyPending, setOnlyPending] = useState(false);
    const [screen, setScreen] = useState<string | null>(null);
    const [page, setPage] = useState(0);
    const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
    const source: TextsSource = useMemo(() => ({ values, screenOf, pendingState }), [values, screenOf, pendingState]);
    const screens = useMemo(() => screensOf(source, screenOrder), [source, screenOrder]);
    const current = screens.find((entry) => entry.id === screen) ?? screens[0];
    const filtering = query.trim() !== '' || onlyPending;
    const rows = useMemo(() => (filtering ? findTexts(source, languages, { query, onlyPending }) : current?.keys ?? []), [filtering, source, languages, query, onlyPending, current]);
    const edited = useMemo(() => new Set(editedKeys(saved, values, languages)), [saved, values, languages]);
    const was = useMemo(() => previousOf(saved, values), [saved, values]);
    const waitingHere = (current?.keys ?? []).filter((key) => isPendingKey(source, key));
    const tickedNow = [...ticked].filter((key) => isPendingKey(source, key));
    const select = (key: string, on: boolean) => setTicked((before) => { const next = new Set(before); if (on) next.add(key); else next.delete(key); return next; });
    const search = (next: string) => { setQuery(next); setPage(0); };
    const only = (next: boolean) => { setOnlyPending(next); setPage(0); };
    const pick = (id: string) => { setScreen(id); setQuery(''); setOnlyPending(false); setPage(0); };
    return { source, screens, current, filtering, query, onlyPending, shown: pageOf(rows, page, pageSize), setPage, ticked, tickedNow, waitingHere, edited, was, select, search, only, pick, clearTicks: () => setTicked(new Set()) };
}

type View = ReturnType<typeof useTextsView>;

/** The search, the filter and the approvals of many. */
function Controls({ view, texts, approve }: { view: View; texts: TextsTableTexts; approve: (keys: string[]) => void }) {
    return (
        <div className="ak-tt-bar">
            <input type="search" className="ak-input" aria-label={texts.search} placeholder={texts.searchPlaceholder} value={view.query} onChange={(event) => view.search(event.target.value)} />
            <label className="ak-tt-only"><input type="checkbox" checked={view.onlyPending} onChange={(event) => view.only(event.target.checked)} /> {texts.onlyPending}</label>
            {view.tickedNow.length > 0 && <button type="button" className="ak-btn sm pri" data-act="approve-selected" onClick={() => approve(view.tickedNow)}>{texts.approveSelected(view.tickedNow.length)}</button>}
            {!view.filtering && view.waitingHere.length > 0 && <button type="button" className="ak-btn sm" data-act="approve-screen" onClick={() => approve(view.waitingHere)}>{texts.approveScreen}</button>}
        </div>
    );
}

/** The list of screens, each with how many texts it has and how many wait. */
function ScreenList({ view, texts, name }: { view: View; texts: TextsTableTexts; name: (id: string) => string }) {
    return (
        <nav className="ak-tt-screens" aria-label={texts.screens}>
            {view.screens.map((entry) => (
                <button key={entry.id} type="button" data-screen={entry.id} aria-current={!view.filtering && entry.id === view.current?.id ? 'true' : undefined} onClick={() => view.pick(entry.id)}>
                    {name(entry.id)}<small>{entry.keys.length}{entry.waiting > 0 && ` · ${texts.waiting(entry.waiting)}`}</small>
                </button>
            ))}
        </nav>
    );
}

export function TextsTable(given: TextsTableProps) {
    const props = { ...DEFAULTS, ...given };
    const { values, languages, texts, orphans, onEdit, onApprove, renderEditor } = props;
    const view = useTextsView(props);
    const [open, setOpen] = useState<string | null>(null);
    const approve = (keys: string[]) => { view.clearTicks(); onApprove(keys); };
    return (
        <section className="ak-tt" aria-label={texts.search}>
            <Controls view={view} texts={texts} approve={approve} />
            <div className="ak-tt-body">
                <ScreenList view={view} texts={texts} name={props.screenName} />
                <div className="ak-tt-rows" role="table">
                    {view.shown.items.length === 0 && <p className="ak-hint">{texts.nothing}</p>}
                    {view.shown.items.map((key) => (
                        <Row key={key} id={key} languages={languages} values={values} before={view.edited.has(key) ? view.was[key] : undefined} changed={view.edited.has(key)} orphan={orphans.has(key)} waiting={isPendingKey(view.source, key)}
                            open={open === key} selected={view.ticked.has(key)} texts={texts} onOpen={setOpen} onSelect={view.select} onApprove={approve} onEdit={onEdit} renderEditor={renderEditor} />
                    ))}
                    <Pager page={view.shown.page} pages={view.shown.pages} texts={texts} go={view.setPage} />
                </div>
            </div>
        </section>
    );
}
