/**
 * The builder of a recipe made of blocks (F92, REQ-01, REQ-06, REQ-09; the approved prototype, design/proposals/f92-recipes/prototype-v1.html,
 * tab «Admin · Construtor de receita»): a new recipe, «Em branco» or «Uma cópia de» a recipe of blocks on the list, or the blocks of one.
 * The numbered blocks - the source of the ranking, from the top or the bottom, skip (0 to 10) and take (1 to 10) on each album with skip plus
 * take at most 15, leave out the short tracks, the grouping (no shuffle) -, the rule that is always the same, the texts and the look; at the
 * side, the preview on a sample album by the one engine (recipePreview.ts) and the card as the Blend screen draws it. A recipe out of the
 * limits cannot be put on the list; one with no name is refused and says why. A new recipe joins the list at its end, hidden.
 */
import { RECIPE_GROUPINGS, RECIPE_LIMITS, RECIPE_SOURCES, ownSourceIdOf, ownSourceRef, validateRecipeDefinition } from '@shared/content/recipeDefinition.js'
import { t, tPlural } from '../../i18n/t.js'
import { Icon } from '../../ui/Icon'
import { LookPicker, TextsFields, WhereItShows } from './RecipesPanel'
import { FATES, SAMPLE_SERIES, clockOf, lengthOf, previewOf, type AlbumPreview, type Fate, type SeriesPreview } from './recipePreview'
import { builderProblem, type Definition, type RecipeDraft } from './recipesModel'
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

/** − value +, inside the limits of the block. */
function Stepper({ name, label, value, min, max, onChange }: { name: string; label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
    return (
        <span className="rcp-stp" data-stepper={name}>
            <button type="button" className="ak-icon" aria-label={t('admin.recipes.builder.less', { name: label })} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
            <output aria-live="polite">{value}</output>
            <button type="button" className="ak-icon" aria-label={t('admin.recipes.builder.more', { name: label })} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
        </span>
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

/** The preview on a sample series (REQ-14): the playlist that comes out, then each album. */
function Preview({ builder }: { builder: Builder }) {
    const definition = builder.recipe.definition!
    const preview = validateRecipeDefinition(definition).ok ? previewOf(definition) : null
    return (
        <aside className="rcp-pv" aria-label={t('admin.recipes.builder.previewLabel')} data-preview="series">
            <h3>{t('admin.recipes.builder.preview')}</h3>
            <p className="rcp-pvguide"><b>{t('admin.recipes.builder.howToRead')}</b> {t('admin.recipes.builder.guide', { count: SAMPLE_SERIES.length })}{definition.source === 'spotify' ? '' : ` ${t(ownSourceIdOf(definition.source) === null ? 'admin.recipes.builder.guideOther' : 'admin.recipes.builder.guideOwn')}`}</p>
            {preview ? (
                <>
                    <p className="rcp-pvtotal" data-playlist-tracks={preview.playlist.tracks} data-playlist-seconds={preview.playlist.seconds}>
                        <b>{tPlural('admin.recipes.builder.total', preview.playlist.tracks, { count: preview.playlist.tracks, time: lengthOf(preview.playlist.seconds) })}</b>
                        <span className="cms-soft"> {t('admin.recipes.builder.totalOf', { count: SAMPLE_SERIES.length })}</span>
                    </p>
                    <Counts preview={preview} definition={definition} />
                    {preview.albums.map((album) => <AlbumRows key={album.album.id} album={album} />)}
                </>
            ) : <p className="ak-err-t">{t('admin.recipes.builder.outOfBounds')}</p>}
            <WhereItShows id="builder" recipe={{ ...builder.recipe, visible: true }} isRecommended={false} />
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

function Blocks({ recipes, own }: { recipes: Recipes; own?: OwnSources }) {
    const builder = recipes.builder!
    const definition = builder.recipe.definition!
    const set = (change: Partial<Definition>) => recipes.shape({ recipe: { ...builder.recipe, definition: { ...definition, ...change } } })
    const over = definition.skip + definition.take > RECIPE_LIMITS.skipPlusTake
    const crossed = lengthsCrossed(definition)
    const most = RECIPE_LIMITS.skipPlusTake - definition.skip
    return (
        <>
            <Block n={1} title={t('admin.recipes.builder.source')} hint={t('admin.recipes.builder.sourceHint')}>
                <div className="rcp-chips">
                    {RECIPE_SOURCES.map((source: string) => <Chip key={source} pressed={definition.source === source} onPress={() => set({ source })}>{t(`admin.recipes.builder.sources.${source}`)}</Chip>)}
                    {own && <OwnSourceChips own={own} source={definition.source} onChoose={(source) => set({ source })} />}
                </div>
                {own && <OwnSourceNotes own={own} source={definition.source} />}
            </Block>
            <Block n={2} title={t('admin.recipes.builder.direction')} hint={t('admin.recipes.builder.directionHint')}>
                <span className="rcp-seg" role="group" aria-label={t('admin.recipes.builder.direction')}>
                    {(['top', 'bottom'] as const).map((direction) => <button key={direction} type="button" aria-pressed={definition.direction === direction} onClick={() => set({ direction })}>{t(`admin.recipes.builder.${direction}`)}</button>)}
                </span>
            </Block>
            <Block n={3} title={t('admin.recipes.builder.skip')} hint={t('admin.recipes.builder.skipHint')} bad={over}>
                <Stepper name="skip" label={t('admin.recipes.builder.skip')} value={definition.skip} min={RECIPE_LIMITS.skip.min} max={RECIPE_LIMITS.skip.max} onChange={(skip) => set({ skip })} />
            </Block>
            <Block n={4} title={t('admin.recipes.builder.take')} hint={t('admin.recipes.builder.takeHint')} bad={over}>
                <Stepper name="take" label={t('admin.recipes.builder.take')} value={definition.take} min={RECIPE_LIMITS.take.min} max={RECIPE_LIMITS.take.max} onChange={(take) => set({ take })} />
                <p className={over ? 'rcp-meter bad' : 'rcp-meter'}>{t('admin.recipes.builder.meter', { sum: definition.skip + definition.take })}</p>
                {over && <p className="ak-err-t" role="alert" data-over>{t('admin.recipes.builder.over', { skip: definition.skip, take: definition.take, most })}</p>}
            </Block>
            <Block n={5} title={t('admin.recipes.builder.short')} hint={t('admin.recipes.builder.shortHint')} bad={crossed}>
                <div className="rcp-rng">
                    <label className="rcp-rng-l" htmlFor="rcp-short">{t('admin.recipes.builder.shortLabel')}</label>
                    <input type="range" id="rcp-short" min={RECIPE_LIMITS.minSeconds.min} max={RECIPE_LIMITS.minSeconds.max} step={15} value={definition.minSeconds} onChange={(event) => set({ minSeconds: Number(event.target.value) })} />
                    <output>{definition.minSeconds ? t('admin.recipes.builder.shortUnder', { time: clockOf(definition.minSeconds) }) : t('admin.recipes.builder.shortNone')}</output>
                </div>
                <div className="rcp-rng" data-long>
                    <label className="rcp-rng-l" htmlFor="rcp-long">{t('admin.recipes.builder.long')}</label>
                    <input type="range" id="rcp-long" min={RECIPE_LIMITS.maxSeconds.min} max={RECIPE_LIMITS.maxSeconds.max} step={15} value={definition.maxSeconds} onChange={(event) => set({ maxSeconds: Number(event.target.value) })} />
                    <output>{definition.maxSeconds ? t('admin.recipes.builder.longOver', { time: clockOf(definition.maxSeconds) }) : t('admin.recipes.builder.shortNone')}</output>
                </div>
                {crossed && <p className="ak-err-t" role="alert" data-crossed>{t('admin.recipes.builder.crossed', { min: clockOf(definition.minSeconds), max: clockOf(definition.maxSeconds) })}</p>}
            </Block>
            <Block n={6} title={t('admin.recipes.builder.grouping')} hint={t('admin.recipes.builder.groupingHint')}>
                <div className="rcp-chips">
                    {RECIPE_GROUPINGS.map((grouping: string) => <Chip key={grouping} pressed={definition.grouping === grouping} onPress={() => set({ grouping })}>{t(`ui.recipe.grouping.${camel(grouping)}.label`)}</Chip>)}
                </div>
                <p className="ak-hint">{t('admin.recipes.builder.noShuffle')}</p>
            </Block>
        </>
    )
}

function Names({ recipes }: { recipes: Recipes }) {
    const builder = recipes.builder!
    const noName = builder.tried && builderProblem(builder.recipe) === 'name'
    const change = (next: Partial<RecipeDraft>) => recipes.shape({ recipe: { ...builder.recipe, ...next } })
    return (
        <Block n={7} title={t('admin.recipes.builder.names')} hint={t('admin.recipes.builder.namesHint')} bad={noName}>
            <TextsFields id="builder" recipe={builder.recipe} invalid={noName} onChange={(texts) => change({ texts })} />
            {noName && <p className="ak-err-t" role="alert" data-no-name>{t('admin.recipes.builder.noName')}</p>}
            <LookPicker recipe={builder.recipe} onChange={(look) => change({ look })} />
        </Block>
    )
}

export function RecipeBuilder({ recipes, own }: { recipes: Recipes; own?: OwnSources }) {
    const builder = recipes.builder!
    const editing = builder.editing ? recipes.draft.recipes[builder.editing] : null
    const definition = builder.recipe.definition!
    const over = !validateRecipeDefinition(definition).ok
    const name = nameOf(editing ?? undefined)
    return (
        <div className="rcp-builder" data-builder={builder.editing ? 'edit' : 'new'}>
            <p className="rcp-crumb"><button type="button" data-act="to-list" onClick={recipes.closeBuilder}>{t('admin.recipes.builder.crumb')}</button> › {editing ? t('admin.recipes.builder.editCrumb', { name }) : t('admin.recipes.builder.newTitle')}</p>
            <header className="cms-head">
                <h1>{editing ? t('admin.recipes.builder.editTitle', { name }) : t('admin.recipes.builder.newTitle')}</h1>
                <p>{t('admin.recipes.builder.lead')}</p>
            </header>
            {!editing && <StartFrom recipes={recipes} />}
            <div className="rcp-bld">
                <div className="rcp-col">
                    <Blocks recipes={recipes} own={own} />
                    <div className="rcp-fixed"><b>{t('admin.recipes.builder.fixedTitle')}</b> {t('admin.recipes.builder.fixed')}</div>
                    <Names recipes={recipes} />
                </div>
                <Preview builder={builder} />
            </div>
            <div className="rcp-bact">
                <button type="button" className="ak-btn pri" data-act="keep-builder" disabled={over} onClick={recipes.keepBuilder}>{t(editing ? 'admin.recipes.builder.keep' : 'admin.recipes.builder.put')}</button>
                <button type="button" className="ak-btn" data-act="cancel-builder" onClick={recipes.closeBuilder}>{t('admin.recipes.builder.cancel')}</button>
                <p>{t(editing ? 'admin.recipes.builder.keepNote' : 'admin.recipes.builder.putNote')}</p>
            </div>
        </div>
    )
}
