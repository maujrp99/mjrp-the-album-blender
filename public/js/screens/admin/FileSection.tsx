/**
 * «Texto em arquivo (.md)» (F100, REQ-04; the prototype's MDF-01 to MDF-08): download every text of the site as one file,
 * and send it back. A file sent is CHECKED before anything counts: what is not the file of texts is refused whole; each
 * text is checked by the site's own rule (the one «Textos» uses); a key the site does not have, or a line that cannot be
 * read, stays out and says why; a text that changed in the file AND on the site since the download asks which one stays.
 *
 * «Pôr no ar N mudanças» saves what the owner accepted in ONE step (nothing is asked after the review), through the Painel's own
 * save: the same check, and the same conflict of versions when another device saved in between. Nothing else reaches the site.
 */
import { useMemo, useState } from 'react'
import { t, tPlural } from '../../i18n/t.js'
import { SaveBar } from './SaveBar'
import type { RowDeps } from './TextRow'
import { FILE_NAME, readTextsFile, reviewFile, writeTextsFile, type FileChange, type FileReview } from './textsFile'
import type { Panel } from './usePanel'

export interface FileDeps extends Pick<RowDeps, 'kindOf' | 'check'> {
    /** Hands the person a file to keep (the browser's download); a test hands its own. */
    saveFile: (name: string, content: string) => void
}

/** The text of a file the person picked (FileReader: every browser of the app has it). */
const contentOf = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('unreadable'))
    reader.readAsText(file)
})

type Sent = { step: 'none' } | { step: 'refused'; name: string } | { step: 'review'; name: string; review: FileReview } | { step: 'sent'; count: number }
type Pick2 = 'site' | 'file'
const idOf = (change: FileChange): string => `${change.key}@${change.locale}`

function Review({ sent, picks, onPick, onApply, onCancel }: {
    sent: Extract<Sent, { step: 'review' }>; picks: Record<string, Pick2>; onPick: (id: string, pick: Pick2) => void; onApply: () => void; onCancel: () => void
}) {
    const { changes, refused } = sent.review
    const waiting = changes.filter((change) => change.both && !picks[idOf(change)]).length
    const going = changes.filter((change) => !change.both || picks[idOf(change)] === 'file').length
    return (
        <div className="cms-review" data-block="file-review">
            <header><h3>{t('admin.file.review.title')}</h3><p>{`${tPlural('admin.file.review.count', changes.length, { count: changes.length })} · ${sent.name}`}</p></header>
            {!changes.length && <div className="ak-notice" data-review="nothing">{t('admin.file.review.nothing')}</div>}
            <div className="cms-rows">
                {changes.map((change) => (
                    <div key={idOf(change)} className="cms-filechange" data-change={idOf(change)} data-both={change.both || undefined}>
                        <div className="cms-key">{change.key} · {t(`admin.lang.${change.locale}`)}</div>
                        <div><span className="cms-lbl">{t('admin.file.review.site')}</span><del>{change.site}</del></div>
                        <div><span className="cms-lbl">{t('admin.file.review.file')}</span><ins>{change.file}</ins></div>
                        {change.both && (
                            <fieldset className="cms-pick">
                                <legend><span className="ak-badge warn">{t('admin.file.review.both')}</span> {t('admin.file.review.which')}</legend>
                                {(['site', 'file'] as const).map((pick) => (
                                    <label key={pick}><input type="radio" name={idOf(change)} value={pick} checked={picks[idOf(change)] === pick} onChange={() => onPick(idOf(change), pick)} /> {t(`admin.file.review.keep.${pick}`)}</label>
                                ))}
                            </fieldset>
                        )}
                    </div>
                ))}
            </div>
            {refused.length > 0 && (
                <div className="cms-refused" data-refused={refused.length}>
                    <b>{t('admin.file.refused.title')}</b>
                    <ul>
                        {refused.map((entry) => (
                            <li key={`${entry.line}`} data-refused-reason={entry.reason}>
                                <span className="cms-key">{t('admin.file.refused.line', { line: entry.line })} · {entry.key}{entry.locale ? ` · ${t(`admin.lang.${entry.locale}`)}` : ''}</span>
                                <span className="ak-err-t">{t(['unknown_key', 'unreadable'].includes(entry.reason) ? `admin.file.refused.${entry.reason}` : `admin.invalid.${entry.reason}`)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <div className="cms-acts">
                <button type="button" className="ak-btn pri" data-act="file-apply" disabled={!going || waiting > 0} onClick={onApply}>{tPlural('admin.file.review.apply', going, { count: going })}</button>
                <button type="button" className="ak-btn" data-act="file-cancel" onClick={onCancel}>{t('admin.file.review.cancel')}</button>
                {waiting > 0 && <span className="ak-hint" data-waiting-picks={waiting}>{tPlural('admin.file.review.pickFirst', waiting, { count: waiting })}</span>}
            </div>
        </div>
    )
}

/** Card 1, «Baixar»: every text saved, as one file. */
export function FileDownload({ panel, deps }: { panel: Panel; deps: FileDeps }) {
    const count = useMemo(() => Object.keys(panel.values).length, [panel.values])
    const screens = useMemo(() => new Set(Object.keys(panel.values).map((key) => key.split('.')[0])).size, [panel.values])
    return (
        <div data-block="file-download">
            <SaveBar panel={panel} />
            <p data-file-count={count}>{t('admin.file.download.count', { count, screens })}</p>
            <p className="ak-hint">{t('admin.file.download.hint')}</p>
            <button type="button" className="ak-btn pri" data-act="file-download" onClick={() => deps.saveFile(FILE_NAME, writeTextsFile(panel.saved))}>{t('admin.file.download.go')}</button>
        </div>
    )
}

/** Card 2, «Enviar»: the file sent, checked, and what it changes, before anything counts. */
export function FileUpload({ panel, deps }: { panel: Panel; deps: FileDeps }) {
    const [sent, setSent] = useState<Sent>({ step: 'none' })
    const [picks, setPicks] = useState<Record<string, Pick2>>({})
    const unsaved = panel.unsaved.length
    const english = (key: string) => panel.stored?.sources.code.en[key]

    const read = async (file: File) => {
        const parsed = readTextsFile(await contentOf(file))
        setPicks({})
        if (!parsed.ok) { setSent({ step: 'refused', name: file.name }); return }
        const review = reviewFile(parsed, panel.values, {
            english,
            check: (key, text, source) => { const verdict = deps.check(text, source, deps.kindOf(key)); return verdict.ok ? { ok: true } : { ok: false, reason: verdict.reason } },
        })
        setSent({ step: 'review', name: file.name, review })
    }
    const apply = () => {
        if (sent.step !== 'review') return
        const going = sent.review.changes.filter((change) => !change.both || picks[idOf(change)] === 'file')
        // one step, as approved (MDF-03): nothing is asked after the review above; the save is the Painel's own (the check, the conflict of versions)
        panel.publish(going.map((change) => ({ key: change.key, locale: change.locale, text: change.file })))
        setSent({ step: 'sent', count: going.length })
    }

    return (
        <div data-block="file-upload">
            {unsaved > 0 && sent.step !== 'sent' && <div className="ak-notice warn" role="status" data-file="save-first">{tPlural('admin.file.saveFirst', unsaved, { count: unsaved })}</div>}
            <label className="ak-btn pri" data-act="file-upload" aria-disabled={unsaved > 0 || undefined}>
                {t('admin.file.upload.go')}
                <input type="file" className="ak-vh" accept=".md,text/markdown,text/plain" disabled={unsaved > 0}
                    onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void read(file) }} />
            </label>
            {sent.step === 'refused' && <div className="ak-notice err" role="alert" data-file="refused"><b>{t('admin.file.notSent.title')}</b> {t('admin.file.notSent.body', { name: sent.name })}</div>}
            {sent.step === 'sent' && panel.save.step === 'saved' && <div className="ak-notice" role="status" data-file="done">{tPlural('admin.file.done', sent.count, { count: sent.count })}</div>}
            {sent.step === 'review' && <Review sent={sent} picks={picks} onPick={(id, pick) => setPicks((now) => ({ ...now, [id]: pick }))} onApply={apply} onCancel={() => setSent({ step: 'none' })} />}
        </div>
    )
}
