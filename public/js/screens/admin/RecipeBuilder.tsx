/**
 * The builder of a recipe made of blocks (F92, REQ-01, REQ-06, REQ-09; the approved prototype, design/proposals/f92-recipes/prototype-v1.html,
 * tab «Admin · Construtor de receita»): a new recipe, «Em branco» or «Uma cópia de» a recipe of blocks on the list, or the blocks of one.
 * The numbered blocks - the source of the ranking, from the top or the bottom, skip and take on each album, leave out the short and the long
 * tracks, the grouping (no shuffle) -, the rule that is always the same, the texts and the look; at the side, the preview on a sample album
 * by the one engine (recipePreview.ts) and the card as the Blend screen draws it. One with no name is refused and says why. A new recipe
 * joins the list at its end, hidden.
 *
 * F102 (REQ-04): the numbers have no ceiling. Skip and take are − number +, and the number is a field the owner may type in; each length
 * has its slider for the usual range and, beside it, a field of seconds for any other. ONE rule is left: with both exclusions on, the
 * longest kept is above the shortest; a recipe that breaks it cannot be put on the list, and its preview waits.
 *
 * F103 (REQ-01; the approved prototype, design/proposals/f103-recipe-screen/option-c-tabs.html): the builder is two tabs. «Ingredientes ·
 * os blocos» holds the six blocks, the rule that is always the same and the preview; «Texto e aparência» holds the names, the look and the
 * card (the old block 7 is gone). The name is in the tab that is not the first: before any try its tab says «falta o nome»; refused, the
 * builder goes to that tab with the keyboard on the name, and the line by the button says where the name is.
 *
 * F106 (REQ-02, REQ-03; the approved prototype, design/proposals/f106-ingredients-and-seasonings/panel-ingredients-and-seasonings-v2-his-questions.html):
 * the blocks stand in the two groups of the rule «base e ajuste»: 1 to 4 under «Ingredientes» (the source, the priority, skip, select), 5 and
 * 6 under «Temperos» (the length of the tracks, the grouping). The title of each block is one of the owner's six questions, as he wrote
 * them; the priority is «Top» or «Bottom» with the words of the source; the line of blocks 3 and 4 says the tracks of THIS recipe («das
 * menos ouvidas»); block 5 says what is in use now in his three words («Qualquer», «Curtas», «Longas») over its two sliders. The playlist
 * setup and the total duration are not blocks: a note says where they are.
 */
import { useEffect, useRef, useState } from 'react'
import type { SourceStrategy } from './sourceModel'
import { RECIPE_GROUPINGS, RECIPE_MINIMUMS, RECIPE_SOURCES, ownSourceIdOf, ownSourceRef, validateRecipeDefinition } from '@shared/content/recipeDefinition.js'
import { t, tPlural } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { GroupPanel, GroupTabs, TextAndLook, WhereItShows, marksOf, textFieldId } from './RecipeGroups'
import { SubHead, lengthWords, priorityWords, wordsOf } from './RecipeQuestions'
import { FATES, OWN_SERIES, SAMPLE_SERIES, clockOf, lengthOf, previewOf, type AlbumPreview, type Fate, type SeriesPreview } from './recipePreview'
import { LOCALES, builderProblem, hasNoName, type Definition, type Group, type RecipeDraft } from './recipesModel'
import { nameOf, type Builder, type Recipes } from './useRecipes'
import type { OwnSources } from './useSources'
import type { OwnSource } from './sourcesStore'
import { getLocale } from '../../i18n/t.js'

/** REQ-13: with both exclusions on, the longest kept must be above the shortest. */
const lengthsCrossed = (definition: Definition): boolean => definition.minSeconds > 0 && definition.maxSeconds > 0 && definition.maxSeconds <= definition.minSeconds

const camel = (value: string): string => value.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase())

/** The numbered block: its number, its title and what it is, and its controls. */
function Block({ n, title, hint, bad, children }: { n: number; title: string; hint: string; bad?: boolean; children: React.ReactNode }) {
    return (
        <div className={bad ? 'rcp-blk bad' : 'rcp-blk'} data-block={n}>
            <div className="rcp-blk-h"><span className="ak-num">{n}</span><div><b>{title}</b><p>{hint}</p></div></div>
            {children}
        </div>
    )
}

/** What was typed, as a whole number of `min` or more that JavaScript holds exactly; null for anything else (it is not taken). */
const typedNumber = (text: string, min: number): number | null => {
    const value = /^\d+$/.test(text.trim()) ? Number(text.trim()) : NaN
    return Number.isSafeInteger(value) && value >= min ? value : null
}

/**
 * A number the owner types, with no ceiling (F102 REQ-04). What is typed and is not a whole number of `min` or more stays in the field
 * while he types (marked invalid) and is not taken; leaving the field, or changing the number another way (the − and the +, the slider),
 * puts the number in use back.
 */
function NumberField({ id, label, value, min, onChange }: { id?: string; label: string; value: number; min: number; onChange: (value: number) => void }) {
    const [kept, setKept] = useState<{ text: string; over: number } | null>(null)
    const typed = kept && kept.over === value ? kept.text : null
    const setTyped = (text: string | null) => setKept(text === null ? null : { text, over: value })
    const hear = (text: string) => {
        const next = typedNumber(text, min)
        setTyped(next === null ? text : null)
        if (next !== null && next !== value) onChange(next)
    }
    return <input type="text" inputMode="numeric" pattern="[0-9]*" className="rcp-num" id={id} aria-label={label} aria-invalid={typed !== null} value={typed ?? String(value)} onChange={(event) => hear(event.target.value)} onBlur={() => setTyped(null)} />
}

/** − number +: from the floor of the block up, with no ceiling; the number itself is a field. */
function Stepper({ name, label, value, min, onChange }: { name: string; label: string; value: number; min: number; onChange: (value: number) => void }) {
    return (
        <span className="rcp-stp" data-stepper={name}>
            <button type="button" className="ak-icon" aria-label={t('admin.recipes.builder.less', { name: label })} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
            <NumberField label={label} value={value} min={min} onChange={onChange} />
            <button type="button" className="ak-icon" aria-label={t('admin.recipes.builder.more', { name: label })} disabled={value >= Number.MAX_SAFE_INTEGER} onClick={() => onChange(value + 1)}>+</button>
        </span>
    )
}

/** How far the slider of each length goes: the usual range. The field of seconds beside it takes any other, and the slider then reaches it. */
const SLIDER_TOP = { minSeconds: 300, maxSeconds: 1800 } as const

/** One length to leave out by: the slider, what it says, and the seconds as a field with no ceiling. */
function Length({ block, id, secondsId, label, says, value, onChange }: { block: 'minSeconds' | 'maxSeconds'; id: string; secondsId: string; label: string; says: string; value: number; onChange: (value: number) => void }) {
    return (
        <div className="rcp-rng" data-length={block}>
            <label className="rcp-rng-l" htmlFor={id}>{label}</label>
            <input type="range" id={id} min={RECIPE_MINIMUMS[block]} max={Math.max(SLIDER_TOP[block], value)} step={15} value={value} onChange={(event) => onChange(Number(event.target.value))} />
            <output>{says}</output>
            <span className="rcp-sec"><NumberField id={secondsId} label={t('admin.recipes.builder.inSeconds', { name: label })} value={value} min={RECIPE_MINIMUMS[block]} onChange={onChange} /><span aria-hidden="true">{t('admin.recipes.builder.seconds')}</span></span>
        </div>
    )
}

function Chip({ pressed, onPress, children, disabled, title }: { pressed: boolean; onPress?: () => void; children: React.ReactNode; disabled?: boolean; title?: string }) {
    return <button type="button" className="rcp-chip" aria-pressed={pressed} disabled={disabled} title={title} onClick={onPress}>{children}</button>
}

const FATE_TAG: Record<Fate, string> = { in: 'accent', skip: '', out: '', nodata: 'warn', short: 'warn', long: 'warn' }

/** One album of the sample series: what goes in, is skipped, stays out, has no data, is too short or too long. */
function AlbumRows({ album }: { album: AlbumPreview }) {
    return (
        <section className="rcp-pvalbum" data-preview-album={album.album.id}>
            <h4>{album.album.name}</h4>
            <p className="rcp-pvsum" data-taken={album.taken.length}><b>{tPlural('admin.recipes.builder.enter', album.taken.length, { count: album.taken.length })}</b> <span className="cms-soft">{t('admin.recipes.builder.fromAlbum')}</span> {album.taken.join(', ') || t('admin.recipes.builder.none')}</p>
            <ol className="rcp-pvlist">
                {album.rows.map((row) => (
                    <li key={row.title} className={`rcp-pvr ${row.fate}`} data-fate={row.fate}>
                        <span className="n">{row.rank ?? '–'}</span>
                        <span className="tt" title={row.title}>{row.title}<small>{row.length}</small></span>
                        <span className="b" aria-hidden="true"><i style={{ width: `${row.popularity ?? 0}%` }} /></span>
                        <span className="v"><span className={`ak-badge ${FATE_TAG[row.fate]}`}>{t(`admin.recipes.builder.row.${row.fate}`)}{row.popularity !== null ? ` · ${row.popularity}` : ''}</span></span>
                    </li>
                ))}
            </ol>
        </section>
    )
}

/** The counts of the whole series; the ones of an exclusion that is off are not said. */
function Counts({ preview, definition }: { preview: SeriesPreview; definition: Definition }) {
    const shown = FATES.filter((fate) => (fate === 'short' ? definition.minSeconds > 0 : fate === 'long' ? definition.maxSeconds > 0 : true))
    return <div className="rcp-pvcount">{shown.map((fate) => <span key={fate} className={`ak-badge ${FATE_TAG[fate]}`} data-count={fate}>{t(`admin.recipes.builder.count.${fate}`, { count: preview.counts[fate] })}</span>)}</div>
}

/** F99 (UAT-343): the own source a recipe is over, and its strategy (loaded late): the preview orders by it. `waiting`: chosen, not loaded yet. */
function useOwnOrder(source: string, own?: OwnSources): { entry: OwnSource | undefined; strategy: SourceStrategy | undefined; waiting: boolean } {
    const chosen = ownSourceIdOf(source)
    const entry = chosen === null ? undefined : own?.read?.sources.find((one) => one.id === chosen)
    const [made, setMade] = useState<{ id: string; version: number; strategy: SourceStrategy } | null>(null)
    const strategyOf = own?.strategy
    useEffect(() => {
        if (!entry || !strategyOf) return undefined
        let alive = true
        strategyOf(entry.definition).then((strategy) => { if (alive) setMade({ id: entry.id, version: entry.version, strategy }) }, () => {})
        return () => { alive = false }
    }, [entry, strategyOf])
    const strategy = entry && made?.id === entry.id && made.version === entry.version ? made.strategy : undefined
    return { entry, strategy, waiting: Boolean(entry) && !strategy }
}

const previewFor = (definition: Definition, strategy: SourceStrategy | undefined, waiting: boolean): SeriesPreview | null => {
    if (waiting || !validateRecipeDefinition(definition).ok) return null
    return strategy ? previewOf(definition, OWN_SERIES, strategy) : previewOf(definition)
}

/** The line about the order of the preview, when the source is not Spotify's: a fixed source, the own source read, or the one gone. */
const guideOf = (source: string, entry: OwnSource | undefined): string => {
    if (source === 'spotify') return ''
    const key = ownSourceIdOf(source) === null ? 'guideOther' : entry ? 'guideOwnOrder' : 'guideOwn'
    return ` ${t(`admin.recipes.builder.${key}`)}`
}

/** The preview on a sample series (REQ-14): the playlist that comes out, then each album. */
function Preview({ builder, own }: { builder: Builder; own?: OwnSources }) {
    const definition = builder.recipe.definition!
    const { entry, strategy, waiting } = useOwnOrder(definition.source, own)
    const preview = previewFor(definition, strategy, waiting)
    return (
        <aside className="rcp-pv in-grp" aria-label={t('admin.recipes.builder.previewLabel')} data-preview="series">
            <h3>{t('admin.recipes.builder.preview')}</h3>
            <p className="rcp-pvguide"><b>{t('admin.recipes.builder.howToRead')}</b> {t('admin.recipes.builder.guide', { count: SAMPLE_SERIES.length })}{guideOf(definition.source, entry)}</p>
            {preview ? (
                <>
                    <p className="rcp-pvtotal" data-playlist-tracks={preview.playlist.tracks} data-playlist-seconds={preview.playlist.seconds}>
                        <b>{tPlural('admin.recipes.builder.total', preview.playlist.tracks, { count: preview.playlist.tracks, time: lengthOf(preview.playlist.seconds) })}</b>
                        <span className="cms-soft"> {t('admin.recipes.builder.totalOf', { count: SAMPLE_SERIES.length })}</span>
                    </p>
                    <Counts preview={preview} definition={definition} />
                    {preview.albums.map((album) => <AlbumRows key={album.album.id} album={album} />)}
                </>
            ) : waiting ? null : <p className="ak-err-t" data-preview-waits>{t('admin.recipes.builder.outOfBounds')}</p>}
        </aside>
    )
}

function StartFrom({ recipes }: { recipes: Recipes }) {
    const builder = recipes.builder!
    const copies = recipes.draft.order.filter((id) => recipes.draft.recipes[id].definition)
    return (
        <div className="rcp-chips" role="group" aria-label={t('admin.recipes.builder.startFrom')} data-start-from>
            <span className="cms-soft">{t('admin.recipes.builder.startFrom')}</span>
            <Chip pressed={builder.from === 'blank'} onPress={() => recipes.build({ from: 'blank' })}>{t('admin.recipes.builder.blank')}</Chip>
            {copies.map((id) => <Chip key={id} pressed={builder.from === id} onPress={() => recipes.build({ from: 'copy', id })}>{t('admin.recipes.builder.copyOf', { name: nameOf(recipes.draft.recipes[id]) })}</Chip>)}
        </div>
    )
}

/** The name of an own source in the language of the Painel, else in the other. */
export const sourceNameOf = (source: OwnSource): string => (getLocale() === 'pt' ? source.name.pt || source.name.en : source.name.en || source.name.pt)

/**
 * Block 1's own part (F99, REQ-04): each source the owner saved, as one more chip with the mark «própria»; the chip that opens the
 * screen where one is made with AI; and, when the recipe points to a source this Painel cannot read, the notice that says so.
 */
function OwnSourceChips({ own, source, onChoose }: { own: OwnSources; source: string; onChoose: (source: string) => void }) {
    const list = own.read?.sources ?? []
    const chosen = ownSourceIdOf(source)
    const gone = chosen !== null && !list.some((entry) => entry.id === chosen)
    return (
        <>
            {list.map((entry) => (
                <Chip key={entry.id} pressed={chosen === entry.id} onPress={() => onChoose(ownSourceRef(entry.id))}>
                    <span data-own-source={entry.id}>{sourceNameOf(entry)}</span><span className="ak-badge">{t('admin.recipes.builder.ownBadge')}</span>
                </Chip>
            ))}
            {gone && <Chip pressed disabled><span data-own-source-gone={chosen}>{t('admin.recipes.builder.ownGone')}</span></Chip>}
            <button type="button" className="rcp-chip" data-act="to-own-source" onClick={own.show}><Icon name="Wand" className="w-4 h-4" />{t(list.length ? 'admin.recipes.builder.ownSourceMore' : 'admin.recipes.builder.ownSource')}<Icon name="ChevronRight" className="w-4 h-4" /></button>
        </>
    )
}

function OwnSourceNotes({ own, source }: { own: OwnSources; source: string }) {
    const list = own.read?.sources ?? []
    const chosen = ownSourceIdOf(source)
    const entry = list.find((one) => one.id === chosen)
    if (chosen !== null && !entry) return <p className="ak-err-t" role="alert" data-own-gone>{t('admin.recipes.builder.ownGoneHint')}</p>
    if (entry && own.chat.saved?.source.id === entry.id) return <div className="cms-msg ok" role="status" data-own-chosen={entry.id}><span>{t('admin.recipes.builder.ownChosen', { name: sourceNameOf(entry) })}</span></div>
    return list.length ? null : <p className="ak-hint" data-own-hint>{t('admin.recipes.builder.ownHint')}</p>
}

/** Blocks 1 to 4, the base: the ranking source, the priority, how many tracks to skip and how many to select. */
function BaseBlocks({ definition, set, own }: { definition: Definition; set: (change: Partial<Definition>) => void; own?: OwnSources }) {
    const priority = t('admin.recipes.ask.priority')
    const skip = t('ui.recipe.ask.skip')
    const take = t('ui.recipe.ask.take')
    const words = wordsOf(definition)
    return (
        <>
            <Block n={1} title={t('ui.recipe.ask.source')} hint={t('admin.recipes.builder.sourceHint')}>
                <div className="rcp-chips">
                    {RECIPE_SOURCES.map((source: string) => <Chip key={source} pressed={definition.source === source} onPress={() => set({ source })}>{t(`admin.recipes.builder.sources.${source}`)}</Chip>)}
                    {own && <OwnSourceChips own={own} source={definition.source} onChoose={(source) => set({ source })} />}
                </div>
                {own && <OwnSourceNotes own={own} source={definition.source} />}
            </Block>
            <Block n={2} title={priority} hint={t('admin.recipes.ask.priorityHint')}>
                <span className="rcp-seg" role="group" aria-label={priority}>
                    {(['top', 'bottom'] as const).map((direction) => <button key={direction} type="button" data-direction={direction} aria-pressed={definition.direction === direction} onClick={() => set({ direction })}>{priorityWords({ source: definition.source, direction })}</button>)}
                </span>
            </Block>
            <Block n={3} title={skip} hint={t('admin.recipes.builder.mine.skip', { words })}>
                <Stepper name="skip" label={skip} value={definition.skip} min={RECIPE_MINIMUMS.skip} onChange={(value) => set({ skip: value })} />
            </Block>
            <Block n={4} title={take} hint={t('admin.recipes.builder.mine.take', { words })}>
                <Stepper name="take" label={take} value={definition.take} min={RECIPE_MINIMUMS.take} onChange={(value) => set({ take: value })} />
            </Block>
        </>
    )
}

/** Blocks 5 and 6, the seasonings: the length of the tracks (any, short, long) and the grouping. */
function SeasoningBlocks({ definition, set }: { definition: Definition; set: (change: Partial<Definition>) => void }) {
    const crossed = lengthsCrossed(definition)
    const off = t('admin.recipes.builder.off')
    return (
        <>
            <Block n={5} title={t('admin.recipes.ask.length')} hint={t('admin.recipes.builder.lengthHint')} bad={crossed}>
                <p className="rcp-len" aria-live="polite" data-length-now>{t('admin.recipes.builder.now')} <b>{lengthWords(definition)}</b></p>
                <Length block="maxSeconds" id="rcp-long" secondsId="rcp-long-seconds" label={t('admin.recipes.builder.shortTracks')} value={definition.maxSeconds} onChange={(maxSeconds) => set({ maxSeconds })}
                    says={definition.maxSeconds ? t('admin.recipes.builder.upTo', { time: clockOf(definition.maxSeconds) }) : off} />
                <Length block="minSeconds" id="rcp-short" secondsId="rcp-short-seconds" label={t('admin.recipes.builder.longTracks')} value={definition.minSeconds} onChange={(minSeconds) => set({ minSeconds })}
                    says={definition.minSeconds ? t('admin.recipes.builder.from', { time: clockOf(definition.minSeconds) }) : off} />
                {crossed && <p className="ak-err-t" role="alert" data-crossed>{t('admin.recipes.builder.crossed', { min: clockOf(definition.minSeconds), max: clockOf(definition.maxSeconds) })}</p>}
            </Block>
            <Block n={6} title={t('ui.recipe.ask.grouping')} hint={t('admin.recipes.builder.groupingHint')}>
                <div className="rcp-chips">
                    {RECIPE_GROUPINGS.map((grouping: string) => <Chip key={grouping} pressed={definition.grouping === grouping} onPress={() => set({ grouping })}>{t(`ui.recipe.grouping.${camel(grouping)}.label`)}</Chip>)}
                </div>
                <p className="ak-hint">{t('admin.recipes.builder.noShuffle')}</p>
            </Block>
        </>
    )
}

/** The six blocks in the two groups, and where the two seasonings that are not blocks are adjusted. */
function Blocks({ recipes, own }: { recipes: Recipes; own?: OwnSources }) {
    const builder = recipes.builder!
    const definition = builder.recipe.definition!
    const set = (change: Partial<Definition>) => recipes.shape({ recipe: { ...builder.recipe, definition: { ...definition, ...change } } })
    return (
        <>
            <SubHead kind="ing" inBuilder />
            <BaseBlocks definition={definition} set={set} own={own} />
            <SubHead kind="sea" inBuilder />
            <SeasoningBlocks definition={definition} set={set} />
            <p className="rcp-later-s" data-not-blocks>
                {t('admin.recipes.builder.others.lead')} <b>{t('admin.recipes.builder.others.setup')}</b> {t('admin.recipes.builder.others.and')} <b>{t('admin.recipes.builder.others.duration')}</b>{t('admin.recipes.builder.others.where')}
            </p>
        </>
    )
}

/** The id the builder's pieces carry on the page (its tabs, its fields). */
const BUILDER = 'builder'

/** The trail, the title (the name of the recipe whose blocks change) and, for a new recipe, what it starts from. The keyboard lands on the title (the audit's finding 13). */
function Head({ recipes }: { recipes: Recipes }) {
    const builder = recipes.builder!
    const title = useRef<HTMLHeadingElement>(null)
    useEffect(() => { title.current?.focus({ preventScroll: true }) }, [])
    const name = builder.editing ? nameOf(recipes.draft.recipes[builder.editing]) : null
    return (
        <>
            <p className="rcp-crumb"><button type="button" data-act="to-list" onClick={recipes.closeBuilder}>{t('admin.recipes.builder.crumb')}</button> › {name === null ? t('admin.recipes.builder.newTitle') : t('admin.recipes.builder.editCrumb', { name })}</p>
            <header className="cms-head">
                <h1 ref={title} tabIndex={-1}>{name ?? t('admin.recipes.builder.newTitle')}</h1>
                <p>{t('admin.recipes.builder.lead')}</p>
            </header>
            {name === null && <StartFrom recipes={recipes} />}
        </>
    )
}

/** «Guardar os blocos» or «Pôr na lista, escondida», «Cancelar», and, refused with no name, where the name is. */
function Keys({ recipes, missing, awayFromName, onKeep, onName }: { recipes: Recipes; missing: boolean; awayFromName: boolean; onKeep: () => void; onName: () => void }) {
    const builder = recipes.builder!
    const words = builder.editing ? { keep: 'keep', note: 'keepNote' } : { keep: 'put', note: 'putNote' }
    return (
        <div className="rcp-bact">
            <button type="button" className="ak-btn pri" data-act="keep-builder" disabled={!validateRecipeDefinition(builder.recipe.definition!).ok} onClick={onKeep}>{t(`admin.recipes.builder.${words.keep}`)}</button>
            <button type="button" className="ak-btn" data-act="cancel-builder" onClick={recipes.closeBuilder}>{t('admin.recipes.builder.cancel')}</button>
            <p>{t(`admin.recipes.builder.${words.note}`)}</p>
            {missing && (
                <p className="ak-err-t rcp-refusal" role="alert" data-refusal>
                    {t('admin.recipes.builder.noNameWhere')}
                    {awayFromName && <> <button type="button" className="rcp-lnk" data-act="goto-name" onClick={onName}>{t('admin.recipes.builder.toName')}</button></>}
                </p>
            )}
        </div>
    )
}

export function RecipeBuilder({ recipes, own, onKept }: { recipes: Recipes; own?: OwnSources; onKept?: (id: string) => void }) {
    const builder = recipes.builder!
    const [tab, setTab] = useState<Group>('ing')
    const [wanted, setWanted] = useState<string | null>(null)
    useEffect(() => {
        if (!wanted) return
        document.getElementById(wanted)?.focus()
        setWanted(null)
    }, [wanted])
    const noName = hasNoName(builder.recipe)
    const missing = builder.tried && noName
    const marks = marksOf(builder.recipe, builder.editing ? recipes.saved.recipes[builder.editing] : undefined, missing, !builder.tried && noName)
    const change = (next: Partial<RecipeDraft>) => recipes.shape({ recipe: { ...builder.recipe, ...next } })
    const toName = () => { setTab('txt'); setWanted(textFieldId(BUILDER, 'name', LOCALES[0])) }
    const keep = () => {
        // with no name the builder refuses and goes to where the name is
        if (builderProblem(builder.recipe) === 'name') toName()
        const kept = recipes.keepBuilder()
        if (kept) onKept?.(kept)
    }
    return (
        <div className="rcp-builder" data-builder={builder.editing ? 'edit' : 'new'}>
            <Head recipes={recipes} />
            <GroupTabs id={BUILDER} tab={tab} onTab={setTab} marks={marks} inBuilder />
            <GroupPanel id={BUILDER} tab={tab} changed={marks[tab].changed} inBuilder>
                {tab === 'ing' ? (
                    <div className="rcp-bcols">
                        <div className="rcp-col">
                            <Blocks recipes={recipes} own={own} />
                            <div className="rcp-fixed"><b>{t('admin.recipes.builder.fixedTitle')}</b> {t('admin.recipes.builder.fixed')}</div>
                        </div>
                        <Preview builder={builder} own={own} />
                    </div>
                ) : <TextAndLook id={BUILDER} recipe={builder.recipe} missingName={missing} onChange={change} side={<WhereItShows id={BUILDER} recipe={{ ...builder.recipe, visible: true }} isRecommended={false} />} />}
            </GroupPanel>
            <Keys recipes={recipes} missing={missing} awayFromName={tab !== 'txt'} onKeep={keep} onName={toName} />
        </div>
    )
}
