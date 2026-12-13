/**
 * The «own source» screen of the Painel (F99, REQ-01, REQ-02, REQ-03, REQ-04; the approved prototype,
 * design/proposals/f99-ai-source/prototype-v1.html): a clean screen with the chat on the whole left and the preview on the whole right;
 * on the phone, two tabs («Conversa» · «Prévia»). The owner says in words how to order the tracks of each album; the AI proposes a rule
 * AS DATA; the rule is said in plain words built from the rule itself, shown on a fixed sample series, and saved only when he saves.
 *
 * Everything the AI wrote (its explanation, what it says is missing) is drawn as plain text: React writes it as text, never as markup.
 * A refusal (out of the language, not of the language, a later version) and a failure of the request (each with its name) are different
 * things on the screen, and neither changes the preview.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { RANKING_SIGNAL_NAMES, RANKING_SOURCE_LANG } from '@shared/content/rankingSource.js'
import { t } from '../../i18n/t.js'
import { useLocale } from '../../react-bridge/useLocale'
import { Icon } from '../../ui/Icon'
import { MAX_MESSAGE, type Fault } from './sourceDraft'
import { previewOf, readsOwnRank, signalsOf, stepsOf, whyWords, type AlbumPreview, type PreviewRow, type SignalName, type SourcePreview } from './sourceModel'
import { SAMPLE_ALBUMS } from './sourceSample'
import type { ChatItem, OwnSources } from './useSources'

const SIGNAL_ICON: Record<SignalName, string> = { albumPosition: 'List', duration: 'Clock', ownRank: 'User', spotifyPopularity: 'TrendingUp', acclaimRank: 'Award', acclaimRating: 'Award', acclaimScore: 'Award' }
const EXAMPLES = ['longest', 'balanced', 'mine', 'apple'] as const
const TAKES = [2, 3, 4] as const
const COVERS: Record<string, [string, string]> = { bends: ['#b4472f', '#2b3a67'], okc: ['#9fb4c7', '#2e4057'], kida: ['#d8d2c8', '#8a1f1f'] }
const FAULTS = ['not_in_language', 'out_of_limits', 'repeated', 'unknown_field', 'unknown_version']
/** How many tracks of an album show before «see the others»: the ones taken and two more. */
const shownOf = (take: number): number => take + 2

type Tab = 'chat' | 'preview'

const Ai = ({ children, busy }: { children: ReactNode; busy?: boolean }) => <li className="msg ai" aria-busy={busy || undefined}><span className="who">{t('admin.source.chat.ai')}</span>{children}</li>

/** What the AI can read: the closed list of the language, each with what it is. */
function Welcome({ empty, onSay }: { empty: boolean; onSay: (text: string) => void }) {
    return (
        <>
            <Ai>
                <p>{t('admin.source.chat.welcome')}</p>
                <p><b>{t('admin.source.chat.signals')}</b></p>
                <ul className="sigs" data-signals>
                    {(RANKING_SIGNAL_NAMES as SignalName[]).map((name) => (
                        <li key={name}><Icon name={SIGNAL_ICON[name]} className="src-i" /><span><b>{t(`admin.source.signal.${name}.name`)}</b> <small>· {t(`admin.source.signal.${name}.what`)}</small></span></li>
                    ))}
                </ul>
            </Ai>
            {empty && (
                <li className="qr" role="group" aria-label={t('admin.source.chat.examplesLabel')} data-examples>
                    <span className="ak-hint" style={{ flexBasis: '100%' }}>{t('admin.source.chat.examples')}</span>
                    {EXAMPLES.map((id) => <button key={id} type="button" className="chip" data-example={id} onClick={() => onSay(t(`admin.source.example.${id}`))}>{t(`admin.source.example.${id}`)}</button>)}
                </li>
            )}
        </>
    )
}

/** A rule the check passed: its steps in plain words, built from the rule; the data it uses; the rule as data, closed by default. */
function Rule({ item, latest, onPreview }: { item: Extract<ChatItem, { k: 'rule' }>; latest: boolean; onPreview: () => void }) {
    const steps = stepsOf(item.definition, t)
    return (
        <>
            {item.explanation && <Ai><p data-ai-explanation>{item.explanation}</p></Ai>}
            <li className="rule" aria-label={t('admin.source.rule.label', { v: item.v })} data-rule={item.v}>
                <div className="rule-h"><span className="k">{t('admin.source.rule.kicker', { v: item.v })}</span><b>{item.name || t('admin.source.rule.title', { v: item.v })}</b><span className="ak-badge ok"><Icon name="Check" className="src-i" />{t('admin.source.rule.checked')}</span></div>
                <p className="lead">{t('admin.source.rule.lead')}</p>
                <ol className="steps" data-steps>{steps.map((step, index) => <li key={index}><span className="ak-num">{index + 1}</span><span>{step}</span></li>)}</ol>
                <p className="line"><b>{t('admin.source.rule.tieLabel')}</b> {t('admin.source.rule.tie')}</p>
                <div className="uses"><span>{t('admin.source.rule.uses')}</span>{signalsOf(item.definition).map((name) => <span key={name} className="ak-badge">{t(`admin.source.signal.${name}.name`)}</span>)}</div>
                <details className="json" data-as-data>
                    <summary>{t('admin.source.rule.asData')}</summary>
                    <p className="ak-hint">{t('admin.source.rule.asDataHint')}</p>
                    <pre>{JSON.stringify(item.definition, null, 2)}</pre>
                </details>
                <div className="foot">
                    <span className="ak-hint">{t('admin.source.rule.passed', { count: steps.length })}</span>
                    {latest && <button type="button" className="ak-btn src-to-preview" data-act="to-preview" onClick={onPreview}>{t('admin.source.rule.toPreview')}<Icon name="ChevronRight" className="src-i" /></button>}
                </div>
            </li>
        </>
    )
}

const faultWords = (fault: Fault): string => t(`admin.source.fault.${FAULTS.includes(fault.reason) ? fault.reason : 'other'}`, { field: fault.field })

/** A refusal: what kind it is, why, and that the preview did not change. No definition comes with it. */
function Refused({ item, version }: { item: Extract<ChatItem, { k: 'refused' }>; version: number | null }) {
    const unchanged = version === null ? t('admin.source.refused.unchangedNone') : t('admin.source.refused.unchanged', { v: version })
    if (item.why === 'out_of_language') {
        return (
            <>
                <Ai><p><b>{t('admin.source.refused.out_of_language.title')}</b> {t('admin.source.refused.out_of_language.text')}</p>{item.explanation && <p data-ai-explanation>{item.explanation}</p>}</Ai>
                <li className="rule gap" data-refused="out_of_language">
                    <div className="rule-h"><span className="k">{t('admin.source.refused.out_of_language.kicker')}</span><span className="ak-badge warn">{t('admin.source.refused.out_of_language.badge')}</span></div>
                    {item.unmet.length > 0 && <ul className="tl" data-unmet>{item.unmet.map((thing, index) => <li key={index} className="done">{thing}</li>)}</ul>}
                    <p className="line">{t('admin.source.refused.out_of_language.none')}</p>
                </li>
            </>
        )
    }
    if (item.why === 'unknown_version') {
        return (
            <li className="rule bad" role="alert" data-refused="unknown_version">
                <div className="rule-h"><span className="k">{t('admin.source.refused.unknown_version.kicker')}</span><b>{t('admin.source.refused.unknown_version.title')}</b><span className="ak-badge err"><Icon name="X" className="src-i" />{t('admin.source.refused.badge')}</span></div>
                <p className="lead">{t('admin.source.refused.unknown_version.text', { lang: RANKING_SOURCE_LANG })}</p>
                <p className="line">{unchanged}</p>
                <div><button type="button" className="ak-btn pri" data-act="reload" onClick={() => window.location.reload()}>{t('admin.source.refused.unknown_version.reload')}</button></div>
            </li>
        )
    }
    return (
        <li className="rule bad" role="alert" data-refused="not_in_language" data-refused-from={item.from}>
            <div className="rule-h"><span className="k">{t('admin.source.refused.kicker')}</span><b>{t('admin.source.refused.not_in_language.title')}</b><span className="ak-badge err"><Icon name="X" className="src-i" />{t('admin.source.refused.badge')}</span></div>
            <p className="lead">{t(item.from === 'draft' ? 'admin.source.refused.not_in_language.draft' : 'admin.source.refused.not_in_language.text')}</p>
            <ul className="tl" data-faults>{item.errors.map((fault, index) => <li key={index} className="done">{faultWords(fault)}</li>)}</ul>
            <p className="line">{unchanged}</p>
        </li>
    )
}

/** «The AI could not be asked»: a failure with its name, the message kept, the way to send it again. Never a rule. */
function Failed({ item, last, busy, onRetry }: { item: Extract<ChatItem, { k: 'failed' }>; last: boolean; busy: boolean; onRetry: () => void }) {
    return (
        <li className="rule bad" role="alert" data-failed={item.reason}>
            <div className="rule-h"><span className="k">{t('admin.source.failed.kicker')}</span><b>{t(`admin.source.failed.${item.reason}.title`)}</b></div>
            <p className="line">{t(`admin.source.failed.${item.reason}.text`)} {t('admin.source.failed.kept')}</p>
            {last && <div><button type="button" className="ak-btn pri" data-act="retry" disabled={busy} onClick={onRetry}><Icon name="RefreshCw" className="src-i" />{t('admin.source.failed.retry')}</button></div>}
        </li>
    )
}

function whenOf(at: number, locale: string): string {
    return new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : 'en-US', { hour: '2-digit', minute: '2-digit' }).format(at)
}

function Thinking() {
    return (
        <Ai busy>
            <div className="think" data-thinking><span className="dots" aria-hidden="true"><i /><i /><i /></span><span>{t('admin.source.thinking')}</span></div>
            <ul className="tl"><li className="done">{t('admin.source.thinking.sent')}</li><li>{t('admin.source.thinking.writing')}</li><li>{t('admin.source.thinking.checking')}</li></ul>
        </Ai>
    )
}

/** A rule that a later one replaced: one line, and the way to bring it back. */
function OldRule({ v, own }: { v: number; own: OwnSources }) {
    return (
        <li className="rule old" data-old-rule={v}>
            <span>{t('admin.source.rule.old', { v })}</span>
            <button type="button" className="ak-btn" data-act="reuse" disabled={own.chat.busy} onClick={() => own.reuse(v)}>{t('admin.source.rule.reuse')}</button>
        </li>
    )
}

/** One line of the conversation, by what it is. */
function Line({ entry, last, own, locale, onPreview }: { entry: ChatItem; last: boolean; own: OwnSources; locale: string; onPreview: () => void }) {
    const latest = own.chat.current?.v ?? null
    if (entry.k === 'me') return <li className="msg me"><span className="who">{t('admin.source.chat.you')}</span><p>{entry.text}</p></li>
    if (entry.k === 'rule') return entry.v === latest ? <Rule item={entry} latest onPreview={onPreview} /> : <OldRule v={entry.v} own={own} />
    if (entry.k === 'refused') return <Refused item={entry} version={latest} />
    if (entry.k === 'failed') return <Failed item={entry} last={last} busy={own.chat.busy} onRetry={own.retry} />
    return <li className="sysline" role="status" data-saved-line><Icon name="Check" className="src-i" /><span>{t('admin.source.saved.line', { name: entry.name, v: entry.v, when: whenOf(entry.at, locale) })}</span></li>
}

/** The field where the owner writes, «Enviar», and what the AI sees. Enter sends; Shift+Enter breaks the line. */
function Composer({ own }: { own: OwnSources }) {
    const [draft, setDraft] = useState('')
    const tooLong = draft.length > MAX_MESSAGE
    const ready = !tooLong && Boolean(draft.trim()) && !own.chat.busy
    const submit = (event: FormEvent) => {
        event.preventDefault()
        if (!ready) return
        own.send(draft)
        setDraft('')
    }
    return (
        <form className="pane-f" onSubmit={submit} data-composer>
            <div className="composer">
                <label className="sr" htmlFor="src-say">{t('admin.source.chat.field')}</label>
                <textarea className="ak-input" id="src-say" rows={2} placeholder={t('admin.source.chat.placeholder')} value={draft} aria-invalid={tooLong || undefined}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event) }} />
                <button type="submit" className="ak-btn pri sendb" aria-label={t('admin.source.chat.send')} disabled={!ready}><Icon name="ArrowUp" className="src-i" /></button>
            </div>
            {tooLong && <p className="ak-err-t" role="alert" data-too-long>{t('admin.source.chat.tooLong', { max: MAX_MESSAGE })}</p>}
            <p className="ak-hint">{t('admin.source.chat.note')}</p>
        </form>
    )
}

function ChatPane({ own, locale, onPreview }: { own: OwnSources; locale: string; onPreview: () => void }) {
    const { chat } = own
    const end = useRef<HTMLLIElement | null>(null)
    useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [chat.items.length, chat.busy])
    return (
        <section className="pane chp" aria-label={t('admin.source.chat.title')} data-pane="chat">
            <div className="pane-h">
                <h2>{t('admin.source.chat.title')}</h2>
                {chat.items.length > 0 && !chat.askingRestart && <button type="button" className="ak-btn" data-act="restart" onClick={() => own.askRestart(true)}>{t('admin.source.chat.restart')}</button>}
            </div>
            {chat.askingRestart && (
                <div className="cms-msg" role="alert" data-restart-ask>
                    <span style={{ flex: '1 1 200px' }}>{t('admin.source.chat.restartAsk')}</span>
                    <button type="button" className="ak-btn" data-act="restart-yes" onClick={own.restart}>{t('admin.source.chat.restartYes')}</button>
                    <button type="button" className="ak-btn" data-act="restart-no" onClick={() => own.askRestart(false)}>{t('admin.source.chat.restartNo')}</button>
                </div>
            )}
            <div className="pane-b">
                <ol className="log" role="log" aria-live="polite" aria-label={t('admin.source.chat.log')} data-log>
                    <Welcome empty={chat.items.length === 0} onSay={own.send} />
                    {chat.items.map((entry, index) => <Line key={index} entry={entry} last={index === chat.items.length - 1} own={own} locale={locale} onPreview={onPreview} />)}
                    {chat.busy && <Thinking />}
                    <li ref={end} aria-hidden="true" />
                </ol>
            </div>
            <Composer own={own} />
        </section>
    )
}

const Cover = ({ id, title, size }: { id: string; title: string; size?: number }) => (
    <span className="cov" aria-hidden="true" style={{ background: `linear-gradient(135deg, ${COVERS[id]?.[0] ?? '#555'}, ${COVERS[id]?.[1] ?? '#222'})`, ...(size ? { width: size, height: size } : {}) }}>
        {size ? '' : title.split(' ').map((word) => word[0]).join('').slice(0, 2)}
    </span>
)

function Moved({ moved }: { moved: number | null }) {
    if (moved === null) return <span className="mv" />
    if (moved > 0) return <span className="mv up"><span aria-hidden="true">▲{moved}</span><span className="sr">{t('admin.source.moved.up', { n: moved })}</span></span>
    if (moved < 0) return <span className="mv"><span aria-hidden="true">▼{-moved}</span><span className="sr">{t('admin.source.moved.down', { n: -moved })}</span></span>
    return <span className="mv"><span aria-hidden="true">=</span><span className="sr">{t('admin.source.moved.same')}</span></span>
}

const FATE_CLASS: Record<PreviewRow['fate'], string> = { in: 'in', out: 'out2', nodata: 'nodata' }
const FATE_BADGE: Record<PreviewRow['fate'], string> = { in: 'ak-badge accent', out: 'ak-badge', nodata: 'ak-badge warn' }

function AlbumBlock({ album, take, ownRead }: { album: AlbumPreview; take: number; ownRead: boolean }) {
    const [open, setOpen] = useState(false)
    const few = shownOf(take)
    const rows = open ? album.rows : album.rows.slice(0, few)
    return (
        <section className="alb" aria-label={album.title} data-preview-album={album.id} data-taken={album.taken}>
            <div className="alb-h"><Cover id={album.id} title={album.title} /><div className="t"><b>{album.title}</b><small>{t('admin.source.preview.album', { year: album.year, tracks: album.tracks, taken: album.taken })}</small></div></div>
            {ownRead && !album.ownRanked && <p className="alb-note" data-not-ranked>{t('admin.source.preview.notRanked')}</p>}
            <ol className="pvlist" style={{ display: 'grid', gap: 2, margin: 0, padding: 0, listStyle: 'none' }}>
                {rows.map((row) => (
                    <li key={row.id} className={`prow ${FATE_CLASS[row.fate]}`} data-fate={row.fate} data-track={row.id}>
                        <span className="n">{row.place ?? '–'}</span>
                        <Moved moved={row.moved} />
                        <span className="t" title={row.title}>{row.title}<small>{row.length}</small></span>
                        <span className="w">{whyWords(row, t)}</span>
                        <span className="v"><span className={FATE_BADGE[row.fate]}>{t(`admin.source.fate.${row.fate}`)}</span></span>
                    </li>
                ))}
            </ol>
            {album.rows.length > few && <button type="button" className="more" data-act="more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? t('admin.source.preview.less') : t('admin.source.preview.more', { count: album.rows.length - few })}</button>}
        </section>
    )
}

function SampleLine() {
    return (
        <p className="ser-l" data-sample>
            <span className="casc" aria-hidden="true">{SAMPLE_ALBUMS.map((album) => <i key={album.id} style={{ background: COVERS[album.id]?.[0] }} />)}</span>
            <span>{t('admin.source.sample.label')} <b>{t('admin.source.sample.name')}</b> · {t('admin.source.sample.count', { count: SAMPLE_ALBUMS.length })}</span>
        </p>
    )
}

function PreviewBody({ own, preview }: { own: OwnSources; preview: SourcePreview | null }) {
    const { chat } = own
    if (!preview || !chat.current) {
        return (
            <>
                <SampleLine />
                <div className="empty" data-preview-empty>
                    <b>{t('admin.source.preview.empty.title')}</b><span>{t('admin.source.preview.empty.text')}</span>
                    <ul>{SAMPLE_ALBUMS.map((album) => <li key={album.id}><Cover id={album.id} title={album.title} size={32} />{t('admin.source.preview.albumLine', { title: album.title, year: album.year, tracks: album.tracks.length })}</li>)}</ul>
                </div>
            </>
        )
    }
    const ownRead = readsOwnRank(chat.current.definition)
    return (
        <>
            <SampleLine />
            <p className="ak-hint" data-how-to-read><b>{t('admin.source.preview.howToRead')}</b> {t('admin.source.preview.guide')}{chat.before ? t('admin.source.preview.guideMoved') : ''}{t('admin.source.preview.guideInvented')}{ownRead ? t('admin.source.preview.guideOwn') : ''}</p>
            <div className="pvout" data-playlist-tracks={preview.playlist.tracks} data-playlist-seconds={preview.playlist.seconds}>
                <span><span className="lab">{t('admin.source.preview.playlist')}</span><br /><span className="big">{t('admin.source.preview.total', { count: preview.playlist.tracks, minutes: Math.round(preview.playlist.seconds / 60) })}</span></span>
                <span className="takew">
                    <span className="lab" id="src-take">{t('admin.source.preview.take')}</span>
                    <span className="akseg" role="group" aria-labelledby="src-take">{TAKES.map((take) => <button key={take} type="button" data-take={take} aria-pressed={chat.take === take} onClick={() => own.setTake(take)}>{t('admin.source.preview.top', { n: take })}</button>)}</span>
                </span>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>{preview.albums.map((album) => <AlbumBlock key={`${album.id}-${chat.current!.v}`} album={album} take={chat.take} ownRead={ownRead} />)}</div>
        </>
    )
}

/** The foot of the preview: nothing to save yet, the names and «Salvar fonte», or «Salva.» with the way back to the builder. */
function SaveFoot({ own, onBack, onKeep }: { own: OwnSources; onBack: () => void; onKeep: () => void }) {
    const { chat } = own
    if (!chat.current) return <div className="pane-f"><p className="ak-hint" data-save-hint>{t('admin.source.save.hintNone')}</p></div>
    if (chat.saved && chat.saved.v === chat.current.v) return <SavedFoot source={chat.saved.source} onBack={onBack} onKeep={onKeep} />
    return <SaveForm own={own} version={chat.current.v} onBack={onBack} />
}

/** «Salva.»: the source is in the builder; back to it, or keep chatting. */
function SavedFoot({ source, onBack, onKeep }: { source: { id: string; name: { pt: string; en: string } }; onBack: () => void; onKeep: () => void }) {
    return (
        <div className="pane-f" data-saved={source.id}>
            <div className="cms-msg ok" role="status"><span><b>{t('admin.source.saved.title')}</b> {t('admin.source.saved.text', { name: source.name.pt || source.name.en })}</span></div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="ak-btn pri" data-act="saved-to-builder" onClick={onBack}><Icon name="ArrowLeft" className="src-i" />{t('admin.source.saved.toBuilder')}</button>
                <button type="button" className="ak-btn" data-act="saved-keep" onClick={onKeep}>{t('admin.source.saved.keep')}</button>
            </div>
        </div>
    )
}

/** The names of the source, in the two languages, and «Salvar fonte»: on only with a name; a save that fails says why. */
function SaveForm({ own, version, onBack }: { own: OwnSources; version: number; onBack: () => void }) {
    const { chat } = own
    // on the phone the names are closed until «Salvar fonte…» is asked (the stylesheet decides which of the two is drawn)
    const [naming, setNaming] = useState(false)
    const named = Boolean(chat.name.pt.trim() || chat.name.en.trim())
    const saving = chat.save === 'saving'
    return (
        <form className="pane-f" data-save-form data-naming={naming} onSubmit={(event) => { event.preventDefault(); own.saveSource() }}>
            <div className="save-open">
                <span className="ak-hint">{t('admin.source.save.phoneHint', { v: version })}</span>
                <button type="button" className="ak-btn pri" data-act="name-source" disabled={chat.busy} onClick={() => setNaming(true)}>{t('admin.source.save.open')}</button>
            </div>
            <div className="savef">
                <div className="names">
                    <div className="fld"><label className="ak-lb" htmlFor="src-name-pt">{t('admin.source.save.namePt')}</label><input className="ak-input" id="src-name-pt" maxLength={80} value={chat.name.pt} onChange={(event) => own.setName({ ...chat.name, pt: event.target.value })} /></div>
                    <div className="fld"><label className="ak-lb" htmlFor="src-name-en">{t('admin.source.save.nameEn')}</label><input className="ak-input" id="src-name-en" maxLength={80} value={chat.name.en} onChange={(event) => own.setName({ ...chat.name, en: event.target.value })} /></div>
                </div>
                {(chat.save === 'failed' || chat.save === 'refused') && <p className="ak-err-t" role="alert" data-save-problem={chat.save}>{t(`admin.source.save.${chat.save}`)}</p>}
                <div className="row2">
                    <span className="ak-hint">{t('admin.source.save.hint', { v: version })}</span>
                    <div className="acts">
                        <button type="submit" className="ak-btn pri" data-act="save-source" disabled={chat.busy || saving || !named}>{t(saving ? 'admin.source.save.doing' : 'admin.source.save.do')}</button>
                        <button type="button" className="ak-btn" data-act="cancel-source" onClick={onBack}>{t('admin.source.save.cancel')}</button>
                    </div>
                </div>
            </div>
        </form>
    )
}

export function SourceScreen({ own, crumbs, onBack }: { own: OwnSources; crumbs: { list: string; builder: string }; onBack: () => void }) {
    const locale = useLocale()
    const { chat } = own
    const [tab, setTab] = useState<Tab>('chat')
    // the phone's dot on «Prévia»: a version arrived that the preview tab has not shown yet
    const [seen, setSeen] = useState(0)
    const version = chat.current?.v ?? 0
    useEffect(() => { if (tab === 'preview') setSeen(version) }, [tab, version])
    const { current, before, take } = chat
    const preview = useMemo(() => (current ? previewOf(current, take, before) : null), [current, before, take])
    const toPreview = () => setTab('preview')
    return (
        <div className="srcs" data-source-screen data-busy={chat.busy} data-version={version} data-locale={locale}>
            <div className="ai-top">
                <p className="crumb"><button type="button" data-act="source-to-list" onClick={onBack}>{crumbs.list}</button> › <button type="button" data-act="source-to-builder" onClick={onBack}>{crumbs.builder}</button> › <span>{t('admin.source.crumb')}</span></p>
                <button type="button" className="ak-icon back" data-act="source-back" aria-label={t('admin.source.back')} onClick={onBack}><Icon name="ArrowLeft" className="src-i" /></button>
                <h1>{t('admin.source.title')}</h1>
                <p>{t('admin.source.lead')}</p>
            </div>
            <div className="akseg ptabs" role="group" aria-label={t('admin.source.tabs.label')} data-tabs>
                <button type="button" data-tab="chat" aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>{t('admin.source.tabs.chat')}</button>
                <button type="button" data-tab="preview" aria-pressed={tab === 'preview'} onClick={toPreview}>
                    {t('admin.source.tabs.preview')}{version > seen && tab === 'chat' && <><span className="dot" aria-hidden="true" data-new-version /><span className="sr">{t('admin.source.tabs.new')}</span></>}
                </button>
            </div>
            <div className={chat.busy ? 'aiw busy' : 'aiw'} data-tab={tab}>
                <ChatPane own={own} locale={locale} onPreview={toPreview} />
                <section className="pane pvp" aria-label={t('admin.source.preview.label')} data-pane="preview">
                    <div className="pane-h"><h2>{t('admin.source.preview.title')}</h2>{chat.current && <span className="ak-badge accent" data-preview-version={chat.current.v}>{t('admin.source.preview.version', { v: chat.current.v })}</span>}</div>
                    <div className="pane-b" aria-busy={chat.busy}><div className="pv2">{<PreviewBody own={own} preview={preview} />}</div></div>
                    <SaveFoot own={own} onBack={onBack} onKeep={() => { setTab('chat'); document.getElementById('src-say')?.focus() }} />
                </section>
            </div>
        </div>
    )
}
