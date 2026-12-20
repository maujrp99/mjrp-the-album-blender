/**
 * RecipeSteps - the two steps of the Blend screen a recipe is adjusted in (F106, REQ-02, REQ-03; the approved prototype,
 * design/proposals/f106-ingredients-and-seasonings/blend-option-a-v2-fewer-words-chips.html): the rule «base e ajuste».
 *
 *   BaseIngredients  step 3, the base every recipe needs: which ranking source, which priority, how many tracks to skip and how many to
 *                    select. What the recipe already decides is the row «Ingredientes já prontos:», one chip per answer; what the owner
 *                    turned on in the Painel is a control, in the order of the rule (source, skip, select).
 *   Seasonings       step 4, the optional adjustments: the row «Temperos já prontos:» (the length of the tracks, which only the blocks
 *                    change), the grouping (F115: «By Ranking» with its two seasonings, «Espalhar artistas» and «Faixas por bloco»), the
 *                    playlist setup and the total duration.
 *
 * The questions are the owner's own words (MJRP, 2026-11-30), from the dictionary (`ui.recipe.ask.*`). The words of THIS recipe live in the
 * controls, not in a line under the question (his «clutter, excesso de info»): the buttons are 1 to 10 on a recipe that reads from the
 * bottom, never «Top»; the legend of the skip says what position 1 is; the chip of the priority says the end and its words. They follow
 * the source and the priority of the recipe (models/recipeWords.js); when the person chooses the source, the source chosen.
 *
 * As the list it came from (Ingredients.tsx): no store and no service; a button draws its step anew (a new `key`), so the focus goes back
 * to the page, and a slider does not; a choice hidden by the recipe keeps its value.
 */
import { useId, useState, type ReactNode } from 'react'
import { Icon } from '../Icon'
import { t } from '../../i18n/t.js'
import { OUTPUT_MODES, RANKING_TYPES, TRACK_COUNTS, blockSizesOf, groupingsOf, showsDuration, skipRangeFor } from '../../models/recipeIngredients.js'
import { blockSizeFor, roundsOf } from '../../models/rankRounds.js'
import { clockOfSeconds, lengthKindOf, priorityOf, saysKeyOf, wordsKeyOf } from '../../models/recipeWords.js'
import { CHOSEN, Duration, PLAIN, Skip, WideOption, camel, type Choices, type Shown, type SkipRange } from './Ingredients'

/** The base of a recipe: the source it reads, the top or the bottom of it, and whether it takes by the duration (algorithms/recipeCatalog.js `baseOf`). */
export interface RecipeBase { source: string; direction: string; byDuration: boolean }

/** A recipe as the two steps take it. */
export interface RecipeOfSteps {
    id: string
    shown: Shown
    skipRange: SkipRange | null
    base: RecipeBase
    /** The blocks of a recipe made of blocks: what it skips and takes by itself, and the length of the tracks it keeps. */
    definition: { skip: number; take: number; minSeconds?: number; maxSeconds?: number } | null
}

export interface StepProps {
    recipe: RecipeOfSteps
    choices: Choices
    onChange: (next: Choices) => void
    /** How many times the owner chose a recipe: each one draws the step anew. */
    recipeChosen?: number
}

/* ---------- the pieces ---------- */

/** The icons the site's table lacks, drawn here: the arrow down of a priority from the bottom, and the skip. */
const LINE = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
const OWN_ICONS: Record<string, ReactNode> = {
    ArrowDown: <><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></>,
    SkipForward: <><polygon points="5 4 15 12 5 20 5 4" /><line x1="19" y1="5" x2="19" y2="19" /></>,
}
const CHIP_ICON = 'w-3.5 h-3.5 flex-none text-orange-400'
const ChipIcon = ({ name }: { name: string }) => (OWN_ICONS[name] ? <svg className={CHIP_ICON} {...LINE}>{OWN_ICONS[name]}</svg> : <Icon name={name} className={CHIP_ICON} />)

/** One answer the recipe already gives: its icon, its words and, where the words do not name the question, the name of it for a screen reader. */
export interface ReadyChip { key: string; icon: string; name?: string; text: string }

/** «Ingredientes já prontos:» / «Temperos já prontos:»: read-only, so no border and no hover; a list with its title as its name. */
function Ready({ title, chips, kind }: { title: string; chips: ReadyChip[]; kind: string }) {
    const id = useId()
    return (
        <div className="blend-ready flex flex-wrap items-center gap-x-3 gap-y-2" data-ready={kind}>
            <b id={id} className="blend-ready__title text-sm font-semibold leading-5 text-white">{title}</b>
            <ul aria-labelledby={id} className="blend-ready__list flex-1 min-w-0 flex flex-wrap gap-1.5 m-0 p-0 list-none">
                {chips.map(chip => (
                    <li key={chip.key} data-chip={chip.key} className="blend-ready__chip inline-flex items-center gap-1.5 min-h-[28px] py-1 pl-2 pr-2.5 whitespace-nowrap rounded-full bg-white/[0.07] text-white text-[13px] font-semibold leading-5">
                        <ChipIcon name={chip.icon} />{chip.name ? <span className="sr-only">{chip.name}: </span> : null}{chip.text}
                    </li>
                ))}
            </ul>
        </div>
    )
}

/** The owner's question as the label of a control, alone on its line, with its unit beside it («por álbum»). */
function Ask({ icon, question, unit, htmlFor }: { icon: string; question: string; unit?: string; htmlFor?: string }) {
    const inside = <><Icon name={icon} className="w-4 h-4 inline mr-2 align-[-3px]" />{question}{unit ? <>{' '}<span className="blend-ask__unit ml-1 text-[13px] font-normal text-[#a0a0a8] whitespace-nowrap">{unit}</span></> : null}</>
    const className = 'blend-ask block text-[15px] font-semibold text-white mb-2.5'
    return htmlFor ? <label className={className} htmlFor={htmlFor}>{inside}</label> : <p className={className}>{inside}</p>
}

/* ---------- the words of a recipe ---------- */

/** The base the words follow: the recipe's, with the source the person chose when the recipe lets it be chosen. */
const wordedBase = (recipe: RecipeOfSteps, choices: Choices): RecipeBase => (recipe.shown.rankingType ? { ...recipe.base, source: choices.rankingType } : recipe.base)

const SOURCE_ICON: Record<string, string> = { spotify: 'TrendingUp', bea: 'Award', combined: 'Scale', user: 'User' }
const SOURCE_NAME: Record<string, string> = { spotify: 'ui.recipe.source.spotify.label', bea: 'ui.recipe.source.bea.label', combined: 'ui.recipe.source.combined.label', user: 'ui.recipe.ready.userSource' }

/** What the recipe skips and takes by itself, when the person does not choose it. */
function countChips(recipe: RecipeOfSteps, choices: Choices): ReadyChip[] {
    if (recipe.base.byDuration) return [{ key: 'take', icon: 'Music', text: t('ui.recipe.ready.takeByDuration') }]
    const chips: ReadyChip[] = []
    const skip = recipe.definition?.skip ?? 0
    if (!recipe.shown.skip) chips.push({ key: 'skip', icon: 'SkipForward', text: skip > 0 ? t('ui.recipe.ready.skip', { n: skip }) : t('ui.recipe.ready.skipNone') })
    // a «Top N» whose Top # the owner hid takes the Top # in use
    if (!recipe.shown.trackCount) chips.push({ key: 'take', icon: 'Music', text: t('ui.recipe.ready.take', { n: recipe.definition?.take ?? choices.trackCount }) })
    return chips
}

/** The answers of the base the recipe already gives: the source (when it is not chosen here), the priority, and what it skips and takes. */
export function baseChips(recipe: RecipeOfSteps, choices: Choices): ReadyChip[] {
    const base = wordedBase(recipe, choices)
    const source = recipe.shown.rankingType ? [] : [{ key: 'source', icon: SOURCE_ICON[base.source] ?? 'Scale', name: t('ui.recipe.ready.source'), text: t(SOURCE_NAME[base.source] ?? 'ui.recipe.ready.ownSource') }]
    const bottom = priorityOf(base.direction) === 'bottom'
    const priority = { key: 'priority', icon: bottom ? 'ArrowDown' : 'ArrowUp', name: t('ui.recipe.ready.priority'), text: t(bottom ? 'ui.recipe.ready.bottom' : 'ui.recipe.ready.top', { words: t(wordsKeyOf(base)) }) }
    return [...source, priority, ...countChips(recipe, choices)]
}

/** The length of the tracks the recipe keeps: «Faixas de qualquer duração», or its limits. */
export function lengthChip(recipe: RecipeOfSteps): ReadyChip {
    const kind = lengthKindOf(recipe.definition)
    const times = { min: clockOfSeconds(recipe.definition?.minSeconds ?? 0), max: clockOfSeconds(recipe.definition?.maxSeconds ?? 0) }
    return { key: 'length', icon: 'Clock', text: t(kind === 'any' ? 'ui.recipe.ready.anyLength' : `ui.recipe.ready.${kind}`, times) }
}

/** What the skip does, in the words of the recipe: «Pula as 2 menos ouvidas de cada álbum no Spotify e pega as 3 seguintes (da 3ª à 5ª).» */
export function skipSaysOf(base: RecipeBase, skip: number, take: number): string {
    const where = base.source === 'spotify' ? ` ${t('ui.recipe.skip.onSpotify')}` : ''
    return t(saysKeyOf(skip, take), { skip, take, first: skip + 1, last: skip + take, word: t(wordsKeyOf(base, true)), words: t(wordsKeyOf(base)), where })
}

/* ---------- what a step leaves to the person (F106, REQ-06) ---------- */

/** The skip the person sets, when the recipe shows it and has a range for it. */
const skipRangeOf = (recipe: RecipeOfSteps, choices: Choices): SkipRange | null => (recipe.shown.skip ? skipRangeFor(recipe.skipRange, choices) as SkipRange | null : null)

/** Step 3 has something for the person to adjust (the source, the skip or how many to select); false when every ingredient is «já pronto». */
export const adjustsBase = (recipe: RecipeOfSteps, choices: Choices): boolean => Boolean(recipe.shown.rankingType || recipe.shown.trackCount || skipRangeOf(recipe, choices))

/** Step 4 has something for the person to adjust (the grouping, the playlist setup or the total duration). */
export const adjustsSeasonings = (recipe: RecipeOfSteps, choices: Choices): boolean => Boolean(recipe.shown.groupingStrategy || recipe.shown.outputMode || showsDuration(recipe.shown, choices.outputMode))

/* ---------- step 3: the base ---------- */

const OPTION = 'px-3 py-2 min-h-[44px] rounded-lg border transition-all duration-200 text-center'

/** «Quantas faixas selecionar?»: 1 to 10 on a recipe that reads from the bottom, «Top 1» to «Top 10» on one that reads from the top. */
function Select({ base, chosen, onChoose }: { base: RecipeBase; chosen: number; onChoose: (count: number) => void }) {
    const bottom = priorityOf(base.direction) === 'bottom'
    const question = t('ui.recipe.ask.take')
    return (
        <div data-ingredient="trackCount">
            <Ask icon="Music" question={question} unit={t('ui.recipe.ask.perAlbum')} />
            <div className="grid grid-cols-5 gap-2" role="group" aria-label={`${question} ${t('ui.recipe.ask.takeOf', { words: t(wordsKeyOf(base)) })}`}>
                {TRACK_COUNTS.map(n => (
                    <button key={n} type="button" className={`blend-track-count-btn ${OPTION} ${chosen === n ? 'border-orange-400 bg-orange-400/20 text-orange-400 ring-1 ring-orange-400' : PLAIN}`} data-count={n} aria-pressed={chosen === n} onClick={() => onChoose(n)}>
                        <span className="font-semibold text-sm">{bottom ? n : t('ui.recipe.topNumber.option', { n })}</span>
                    </button>
                ))}
            </div>
        </div>
    )
}

function SourceQuestion({ chosen, onChoose }: { chosen: string; onChoose: (value: string) => void }) {
    const question = t('ui.recipe.ask.source')
    return (
        <div data-ingredient="rankingType">
            <Ask icon="TrendingUp" question={question} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3" role="group" aria-label={question}>
                {RANKING_TYPES.map(({ value, icon }) => (
                    <WideOption key={value} cls="blend-ranking-btn" attribute={{ 'data-ranking': value }} icon={icon} isChosen={chosen === value} pressed={chosen === value} label={t(`ui.recipe.source.${value}.label`)} description={t(`ui.recipe.source.${value}.description`)} onPress={() => onChoose(value)} />
                ))}
            </div>
        </div>
    )
}

export function BaseIngredients({ recipe, choices, onChange, recipeChosen = 0 }: StepProps) {
    // a button draws the step anew; the slider does not
    const [pressed, setPressed] = useState(0)
    const choose = (change: Partial<Choices>) => { onChange({ ...choices, ...change }); setPressed(count => count + 1) }
    const { shown } = recipe
    const base = wordedBase(recipe, choices)
    const range = skipRangeOf(recipe, choices)
    return (
        <div key={`${recipeChosen}.${pressed}`} className="space-y-5">
            <Ready kind="ingredients" title={t('ui.recipe.ready.ingredients')} chips={baseChips(recipe, choices)} />
            {shown.rankingType ? <SourceQuestion chosen={choices.rankingType} onChoose={(rankingType) => choose({ rankingType })} /> : null}
            {range ? (
                <div data-ingredient="skip">
                    <Skip range={range} choices={choices} onChange={onChange} says={(skip, take) => skipSaysOf(base, skip, take)} first={t('ui.recipe.skip.first', { word: t(wordsKeyOf(base, true)) })}
                        head={<Ask icon="Compass" question={t('ui.recipe.ask.skip')} unit={t('ui.recipe.ask.perAlbum')} htmlFor="blend-skip-slider" />} />
                </div>
            ) : null}
            {shown.trackCount ? <Select base={base} chosen={choices.trackCount} onChoose={(trackCount) => choose({ trackCount })} /> : null}
        </div>
    )
}

/* ---------- step 4: the seasonings ---------- */

/** The grid of the groupings: one column on the phone, one per option from the tablet up (the classes are written whole for Tailwind). */
const GROUPING_COLUMNS: Record<number, string> = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' }

/** How many tracks of each album the recipe takes: the Top # chosen when it shows it, else its own take. */
const takeOf = (recipe: RecipeOfSteps, choices: Choices): number => (recipe.shown.trackCount ? choices.trackCount : (recipe.definition?.take ?? choices.trackCount))

/** The positions of each round in words: «1-3, depois 4-6, depois 7-10 de cada álbum» (four rounds at most, then «…»). */
const MOST_ROUNDS = 4
export function roundsSayOf(take: number, blockSize: number): string {
    const rounds = roundsOf(take, blockSize).map(([first, last]) => (first === last ? `${first}` : `${first}–${last}`))
    const shown = rounds.slice(0, MOST_ROUNDS).join(t('ui.recipe.grouping.block.then'))
    return t('ui.recipe.grouping.block.says', { rounds: rounds.length > MOST_ROUNDS ? `${shown}${t('ui.recipe.grouping.block.then')}${t('ui.recipe.grouping.block.more')}` : shown })
}

/** F115: the two seasonings of «By Ranking», under it: «Espalhar artistas» (a switch) and «Faixas por bloco» (1 to the top). */
function RankSeasonings({ take, choices, choose }: { take: number; choices: Choices; choose: (change: Partial<Choices>) => void }) {
    const spread = Boolean(choices.spreadArtists)
    const sizes = blockSizesOf(take)
    const size = blockSizeFor(choices.blockSize, take)
    const question = t('ui.recipe.grouping.block.question')
    return (
        <div className="blend-rank-seasonings mt-3 p-3 rounded-lg border border-white/10 bg-white/[0.03] space-y-4" data-rank-seasonings>
            <button type="button" role="switch" aria-checked={spread} className={`blend-spread-btn w-full flex items-center gap-3 p-3 min-h-[44px] rounded-lg border text-left transition-all duration-200 ${spread ? CHOSEN : PLAIN}`} onClick={() => choose({ spreadArtists: !spread })}>
                <Icon name="GitMerge" className={`w-4 h-4 flex-none ${spread ? 'text-orange-400' : 'text-muted'}`} />
                <span className="flex-1 min-w-0">
                    <span className={`block font-medium text-sm ${spread ? 'text-orange-400' : ''}`}>{t('ui.recipe.grouping.spread.label')}</span>
                    <span className="block text-[10px] text-muted leading-tight">{t('ui.recipe.grouping.spread.description')}</span>
                </span>
                <span aria-hidden="true" className={`flex-none w-9 h-5 rounded-full p-0.5 transition-colors ${spread ? 'bg-orange-400' : 'bg-white/20'}`}>
                    <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${spread ? 'translate-x-4' : ''}`} />
                </span>
            </button>
            {sizes.length ? (
                <div data-block-size>
                    <Ask icon="Layers" question={question} unit={t('ui.recipe.grouping.block.unit')} />
                    <div className="grid grid-cols-5 gap-2" role="group" aria-label={`${question} ${t('ui.recipe.grouping.block.unit')}`}>
                        {sizes.map(n => (
                            <button key={n} type="button" className={`blend-block-size-btn ${OPTION} ${size === n ? 'border-orange-400 bg-orange-400/20 text-orange-400 ring-1 ring-orange-400' : PLAIN}`} data-block={n} aria-pressed={size === n} onClick={() => choose({ blockSize: n })}>
                                <span className="font-semibold text-sm">{n}</span>
                            </button>
                        ))}
                    </div>
                    <p className="text-xs text-muted mt-2" data-block-says>{roundsSayOf(take, size)}</p>
                </div>
            ) : null}
        </div>
    )
}

function GroupingQuestion({ shown, take, choices, choose }: { shown: Shown; take: number; choices: Choices; choose: (change: Partial<Choices>) => void }) {
    const question = t('ui.recipe.ask.grouping')
    const chosen = choices.groupingStrategy
    const options = groupingsOf(shown)
    return (
        <div data-ingredient="groupingStrategy">
            <Ask icon="Layers" question={question} />
            <div className={`grid grid-cols-1 ${GROUPING_COLUMNS[options.length] ?? 'md:grid-cols-3'} gap-3`} role="group" aria-label={question}>
                {options.map(({ value, icon }) => (
                    <button key={value} type="button" className={`blend-grouping-btn p-3 rounded-lg border text-left transition-all duration-200 ${chosen === value ? CHOSEN : PLAIN}`} data-grouping={value} aria-pressed={chosen === value} onClick={() => choose({ groupingStrategy: value })}>
                        <div className="flex items-center gap-2 mb-1">
                            <div className={chosen === value ? 'text-orange-400' : 'text-muted'}><Icon name={icon} className="w-4 h-4" /></div>
                            <span className={`font-medium text-sm ${chosen === value ? 'text-orange-400' : ''}`}>{t(`ui.recipe.grouping.${camel(value)}.label`)}</span>
                        </div>
                        <span className="text-[10px] text-muted block leading-tight">{t(`ui.recipe.grouping.${camel(value)}.description`)}</span>
                    </button>
                ))}
            </div>
            {chosen === 'flat_ranked' ? <RankSeasonings take={take} choices={choices} choose={choose} /> : null}
            {shown.noShuffle ? <p className="text-xs text-muted mt-2" data-no-shuffle>{t('ui.recipe.grouping.noShuffle')}</p> : null}
        </div>
    )
}

function SetupQuestion({ chosen, onChoose }: { chosen: string; onChoose: (value: string) => void }) {
    const question = t('ui.recipe.ask.structure')
    return (
        <div data-ingredient="outputMode">
            <Ask icon="LayoutGrid" question={question} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3" role="group" aria-label={question}>
                {OUTPUT_MODES.map(({ value, icon }) => (
                    <WideOption key={value} cls="blend-output-btn" attribute={{ 'data-output': value }} icon={icon} isChosen={chosen === value} pressed={chosen === value} label={t(`ui.recipe.structure.${value}.label`)} description={t(`ui.recipe.structure.${value}.description`)} onPress={() => onChoose(value)} />
                ))}
            </div>
        </div>
    )
}

export function Seasonings({ recipe, choices, onChange, recipeChosen = 0 }: StepProps) {
    const [pressed, setPressed] = useState(0)
    const choose = (change: Partial<Choices>) => { onChange({ ...choices, ...change }); setPressed(count => count + 1) }
    const { shown } = recipe
    const duration = showsDuration(shown, choices.outputMode)
    const none = !adjustsSeasonings(recipe, choices)
    return (
        <div key={`${recipeChosen}.${pressed}`} className="space-y-5">
            <Ready kind="seasonings" title={t('ui.recipe.ready.seasonings')} chips={[lengthChip(recipe)]} />
            {none ? <p className="text-[13px] text-[#a0a0a8]" data-no-seasonings>{t('ui.recipe.seasonings.none')}</p> : null}
            {shown.groupingStrategy ? <GroupingQuestion shown={shown} take={takeOf(recipe, choices)} choices={choices} choose={choose} /> : null}
            {shown.outputMode ? <SetupQuestion chosen={choices.outputMode} onChoose={(outputMode) => choose({ outputMode })} /> : null}
            {duration ? (
                <div data-ingredient="duration">
                    <Duration choices={choices} onChange={onChange} valueText={(minutes) => t('ui.recipe.duration.minutes', { minutes })} head={<Ask icon="Clock" question={t('ui.recipe.ask.duration')} htmlFor="blend-duration-slider" />} />
                </div>
            ) : null}
        </div>
    )
}
