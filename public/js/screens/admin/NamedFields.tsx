/**
 * A few texts of the site edited as FIELDS WITH A NAME (F100, UAT-332; the prototype's IDN-01, TAB-03, TOP-03): the name
 * of the app, the title of the tab, the name of each stop of the menu. Each one says what it is in the owner's words, never
 * its key, with English and Portuguese side by side in the kit's own fields (the check of the site and «translate» as in
 * «Textos»). They are the same published texts on the same state as «Textos», so the top bar's «Descartar · Salvar», the
 * confirmation and the conflict of versions are the same; approving a Portuguese text stays in «Textos».
 */
import type { ReactNode } from 'react'
import { textOf } from '../../ui/admin-kit/index'
import { t } from '../../i18n/t.js'
import { Field, type RowDeps } from './TextRow'
import { LOCALES } from './model'
import type { Panel } from './usePanel'

export interface NamedText { key: string; label: string; hint?: string }

/** The texts of the list the stored content knows (a key the code lost is left out: «Textos» shows it as an orphan). */
export const knownKeys = (panel: Panel, keys: readonly string[]): string[] => keys.filter((key) => panel.stored?.sources.code.en[key] !== undefined)

const changed = (panel: Panel, key: string): boolean => LOCALES.some((locale) => textOf(panel.values, key, locale) !== textOf(panel.saved, key, locale))

export function NamedFields({ texts, panel, deps }: { texts: readonly NamedText[]; panel: Panel; deps: RowDeps }) {
    const known = knownKeys(panel, texts.map((text) => text.key))
    return (
        <div className="cms-named-list">
            {texts.filter((text) => known.includes(text.key)).map((text) => (
                <div key={text.key} className="cms-named" data-field={text.key} role="group" aria-label={text.label}>
                    <div className="cms-named-h">
                        <b>{text.label}</b>
                        {changed(panel, text.key) && <span className="ak-badge accent" data-tag="unsaved">{t('admin.tag.unsaved')}</span>}
                        {text.hint && <span className="ak-hint">{text.hint}</span>}
                    </div>
                    <div className="cms-editor">
                        {LOCALES.map((locale) => <Field key={locale} id={text.key} locale={locale} panel={panel} deps={deps} english={panel.stored?.sources.code.en[text.key] ?? ''} />)}
                    </div>
                </div>
            ))}
        </div>
    )
}

/** A numbered card of a screen of the Painel, as the kit draws its blocks: the number, the title, the line under it, the content inside. */
export function Card({ id, n, title, hint, children }: { id: string; n: number; title: string; hint?: string; children: ReactNode }) {
    return (
        <section className="ak-blk cms-card" data-block={id} aria-label={title}>
            <header className="ak-blk-h"><span className="ak-num">{n}</span><span><b>{title}</b>{hint && <p>{hint}</p>}</span></header>
            <div className="ak-fields">{children}</div>
        </section>
    )
}
