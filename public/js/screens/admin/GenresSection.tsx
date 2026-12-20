/**
 * The «Gêneros» section of the Painel (F120, S-93): the map the inventory groups the albums by. The owner picks a genre at the top
 * (the ones split in families, Brasil, the other genres) and edits, in place: the names of the genre and of each family in English and
 * Portuguese, the catalogues' names that lead to each one (one per line), the subgenres and their reference artists (one per line;
 * « *» at the end marks an artist the spreadsheet gave with a period). Families and subgenres are added, removed and moved up or down.
 * «Publicar» checks the whole map and saves it, as the recipes are saved; the inventory then classifies by it.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { BRAZIL_ID } from '@shared/content/genres.js'
import { t, tPlural } from '../../i18n/t.js'
import { TopKeys } from './TopKeys'
import {
    addFamily, addGenre, addOther, addSubgenre, countOf, fixedFamily, linesOf, move, placesOf, splitOf, textOfLines, withOthers, withSplit,
    type GenreMap, type GenrePlace, type Label,
} from './genresModel'
import type { Genres } from './useGenres'

/** A list typed one per line: the text is kept as typed while the field has the focus, and read into the list on leaving it. */
function LinesField({ label, value, onChange, field, rows = 3 }: { label: string; value: readonly string[] | undefined; onChange: (lines: string[]) => void; field: string; rows?: number }) {
    const [typed, setTyped] = useState<string | null>(null)
    return (
        <label className="cms-gnr-field">
            <span>{label}</span>
            <textarea className="ak-input" rows={rows} data-field={field} value={typed ?? textOfLines(value)}
                onChange={(event) => setTyped(event.target.value)}
                onBlur={() => { if (typed !== null) { onChange(linesOf(typed)); setTyped(null) } }} />
        </label>
    )
}

function LabelFields({ value, onChange, field }: { value: Label; onChange: (label: Label) => void; field: string }) {
    return (
        <div className="cms-gnr-label">
            {(['pt', 'en'] as const).map((locale) => (
                <label key={locale} className="cms-gnr-field">
                    <span>{t(`admin.genres.name.${locale}`)}</span>
                    <input type="text" className="ak-input" data-field={`${field}.${locale}`} value={value[locale]} maxLength={100} autoComplete="off"
                        onChange={(event) => onChange({ ...value, [locale]: event.target.value })} />
                </label>
            ))}
        </div>
    )
}

/** ↑ ↓ and «Remover» of an item of a list. */
function Moves({ at, count, onMove, onRemove, what, fixed = false }: { at: number; count: number; onMove: (by: -1 | 1) => void; onRemove: () => void; what: string; fixed?: boolean }) {
    return (
        <span className="cms-gnr-moves">
            <button type="button" className="ak-btn sm" data-act="move-up" data-what={what} disabled={at === 0} aria-label={t('admin.genres.up')} onClick={() => onMove(-1)}>↑</button>
            <button type="button" className="ak-btn sm" data-act="move-down" data-what={what} disabled={at === count - 1} aria-label={t('admin.genres.down')} onClick={() => onMove(1)}>↓</button>
            <button type="button" className="ak-btn sm" data-act="remove" data-what={what} disabled={fixed} title={fixed ? t('admin.genres.fixed') : undefined} onClick={onRemove}>{t('admin.genres.remove')}</button>
        </span>
    )
}

const nameIn = (label: Label, locale: 'pt' | 'en'): string => label[locale] || label.en || label.pt

function placeName(map: GenreMap, place: GenrePlace, locale: 'pt' | 'en'): string {
    if (place.kind === 'others') return t('admin.genres.others')
    const genre = splitOf(map, place.id)
    return genre ? (nameIn(genre.name, locale) || t('admin.genres.unnamed')) : ''
}

function Places({ genres, place, onPlace, locale }: { genres: Genres; place: GenrePlace; onPlace: (place: GenrePlace) => void; locale: 'pt' | 'en' }) {
    const map = genres.value
    const same = (one: GenrePlace) => one.kind === place.kind && (one.kind === 'others' || (place.kind === 'split' && one.id === place.id))
    return (
        <div className="cms-gnr-places" role="group" aria-label={t('admin.genres.places')}>
            {placesOf(map).map((one) => {
                const genre = one.kind === 'split' ? splitOf(map, one.id) : undefined
                const count = genre ? countOf(genre) : { families: map.others.length, subgenres: 0 }
                return (
                    <button key={one.kind === 'split' ? one.id : 'others'} type="button" aria-pressed={same(one)} className="cms-chip"
                        data-genre-place={one.kind === 'split' ? one.id : 'others'} onClick={() => onPlace(one)}>
                        {placeName(map, one, locale)}
                        <span className="cms-n">{genre ? tPlural('admin.genres.count.families', count.families, { count: count.families }) : tPlural('admin.genres.count.genres', count.families, { count: count.families })}</span>
                    </button>
                )
            })}
            <button type="button" className="ak-btn sm" data-act="genre-add" onClick={() => { const added = addGenre(map); genres.edit(added.map); onPlace({ kind: 'split', id: added.id }) }}>{t('admin.genres.addGenre')}</button>
        </div>
    )
}

function SplitEditor({ genres, id, onGone }: { genres: Genres; id: string; onGone: () => void }) {
    const map = genres.value
    const genre = splitOf(map, id)
    if (!genre) return null
    const brazil = id === BRAZIL_ID
    const change = (step: Parameters<typeof withSplit>[2]) => genres.edit(withSplit(map, id, step))
    const at = map.mapped.findIndex((one) => one.id === id)
    return (
        <section className="cms-gnr-genre" data-genre={id}>
            <div className="cms-gnr-head">
                <LabelFields value={genre.name} field="genre.name" onChange={(name) => change((one) => { one.name = name })} />
                {!brazil && (
                    <Moves at={at} count={map.mapped.length} what="genre"
                        onMove={(by) => genres.edit({ ...map, mapped: (() => { const list = [...map.mapped]; move(list, at, by); return list })() })}
                        onRemove={() => { genres.edit({ ...map, mapped: map.mapped.filter((one) => one.id !== id) }); onGone() }} />
                )}
            </div>
            <LinesField label={t(brazil ? 'admin.genres.names.brazil' : 'admin.genres.names.genre')} field="genre.names" value={genre.names} rows={2}
                onChange={(names) => change((one) => { one.names = names })} />
            <ol className="cms-gnr-families">
                {genre.families.map((family, index) => (
                    <li key={family.id} className="cms-gnr-family" data-family={family.id}>
                        <details open={genre.families.length <= 1 || undefined}>
                            <summary>
                                <b>{nameIn(family.name, 'pt') || t('admin.genres.unnamed')}</b>
                                <span className="cms-soft"> · {tPlural('admin.genres.count.subgenres', family.subgenres.length, { count: family.subgenres.length })}</span>
                            </summary>
                            <div className="cms-gnr-head">
                                <LabelFields value={family.name} field="family.name" onChange={(name) => change((one) => { one.families[index].name = name })} />
                                <Moves at={index} count={genre.families.length} what="family" fixed={fixedFamily(id, family.id)}
                                    onMove={(by) => change((one) => move(one.families, index, by))}
                                    onRemove={() => change((one) => { one.families.splice(index, 1) })} />
                            </div>
                            <LinesField label={t('admin.genres.names.family')} field="family.names" value={family.names} rows={2}
                                onChange={(names) => change((one) => { one.families[index].names = names })} />
                            {brazil && (
                                <LinesField label={t('admin.genres.artists.family')} field="family.artists" value={family.artists}
                                    onChange={(artists) => change((one) => { one.families[index].artists = artists })} />
                            )}
                            <ul className="cms-gnr-subs">
                                {family.subgenres.map((sub, place) => (
                                    <li key={place} className="cms-gnr-sub" data-subgenre={place}>
                                        <div className="cms-gnr-head">
                                            <label className="cms-gnr-field">
                                                <span>{t('admin.genres.subgenre')}</span>
                                                <input type="text" className="ak-input" data-field="subgenre.name" value={sub.name} maxLength={100} autoComplete="off"
                                                    onChange={(event) => change((one) => { one.families[index].subgenres[place].name = event.target.value })} />
                                            </label>
                                            <Moves at={place} count={family.subgenres.length} what="subgenre"
                                                onMove={(by) => change((one) => move(one.families[index].subgenres, place, by))}
                                                onRemove={() => change((one) => { one.families[index].subgenres.splice(place, 1) })} />
                                        </div>
                                        <div className="cms-gnr-two">
                                            <LinesField label={t('admin.genres.names.subgenre')} field="subgenre.names" value={sub.names}
                                                onChange={(names) => change((one) => { one.families[index].subgenres[place].names = names })} />
                                            <LinesField label={t('admin.genres.artists.subgenre')} field="subgenre.artists" value={sub.artists}
                                                onChange={(artists) => change((one) => { one.families[index].subgenres[place].artists = artists })} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                            <button type="button" className="ak-btn sm" data-act="subgenre-add" onClick={() => genres.edit(addSubgenre(map, id, index))}>{t('admin.genres.addSubgenre')}</button>
                        </details>
                    </li>
                ))}
            </ol>
            <button type="button" className="ak-btn" data-act="family-add" onClick={() => genres.edit(addFamily(map, id))}>{t('admin.genres.addFamily')}</button>
        </section>
    )
}

function OthersEditor({ genres }: { genres: Genres }) {
    const map = genres.value
    const change = (step: Parameters<typeof withOthers>[1]) => genres.edit(withOthers(map, step))
    return (
        <section className="cms-gnr-genre" data-genre="others">
            <p className="ak-hint">{t('admin.genres.others.hint')}</p>
            <ul className="cms-gnr-subs">
                {map.others.map((other, index) => (
                    <li key={other.id} className="cms-gnr-sub" data-other={other.id}>
                        <div className="cms-gnr-head">
                            <LabelFields value={other.name} field="other.name" onChange={(name) => change((list) => { list[index].name = name })} />
                            <Moves at={index} count={map.others.length} what="other" onMove={(by) => change((list) => move(list, index, by))} onRemove={() => change((list) => { list.splice(index, 1) })} />
                        </div>
                        <LinesField label={t('admin.genres.names.genre')} field="other.names" value={other.names} rows={2} onChange={(names) => change((list) => { list[index].names = names })} />
                    </li>
                ))}
            </ul>
            <button type="button" className="ak-btn" data-act="other-add" onClick={() => genres.edit(addOther(map))}>{t('admin.genres.addOther')}</button>
        </section>
    )
}

function Outcome({ genres }: { genres: Genres }) {
    const save = genres.save
    let shown: ReactNode = null
    if (save.step === 'saving') shown = <div className="ak-notice" role="status" data-genres-save="saving">{t('admin.genres.saving')}</div>
    else if (save.step === 'saved' || save.step === 'unchanged') shown = <div className="ak-notice cms-ok" role="status" data-genres-save={save.step} ref={(node) => node?.scrollIntoView?.({ block: 'nearest' })}>✓ {t(`admin.genres.${save.step}`)}</div>
    else if (save.step === 'invalid') shown = <div className="ak-notice err" role="alert" data-genres-save="invalid">{t('admin.genres.invalid', { where: save.where })}</div>
    else if (save.step === 'conflict') shown = <div className="ak-notice err" role="alert" data-genres-save="conflict">{t('admin.genres.conflict')}</div>
    else if (save.step === 'failed') shown = <div className="ak-notice err" role="alert" data-genres-save="failed" data-reason={save.reason}>{t(`admin.genres.failed.${save.reason}`)}</div>
    return shown
}

/** The map of the code got things after this map was published (F130's artists): said, with the way to bring them in. */
function FromCode({ genres }: { genres: Genres }) {
    const { count, added } = genres.fromCode
    if (count === 0) return null
    const parts = (['artists', 'names', 'subgenres', 'families', 'genres'] as const).filter((kind) => added[kind] > 0)
        .map((kind) => tPlural(`admin.genres.fromCode.${kind}`, added[kind], { count: added[kind] }))
    return (
        <div className="ak-notice" role="status" data-genres-from-code={count}>
            {t('admin.genres.fromCode.text', { what: parts.join(', ') })}
            {' '}<button type="button" className="ak-btn sm pri" data-act="genres-from-code" onClick={genres.takeFromCode}>{t('admin.genres.fromCode.take')}</button>
        </div>
    )
}

function Bar({ genres }: { genres: Genres }) {
    const busy = genres.save.step === 'saving'
    const unsaved = genres.changed.length > 0
    return (
        <TopKeys>
            <div className={unsaved ? 'cms-bar has' : 'cms-bar'} data-unsaved={unsaved ? 1 : 0}>
                <span className="cms-bar-info">{unsaved ? t('admin.genres.unsaved') : t('admin.bar.saved')}</span>
                <div className="cms-acts">
                    <button type="button" className="ak-btn" data-act="discard" disabled={!unsaved || busy} onClick={genres.discard}>{t('admin.bar.discard')}</button>
                    <button type="button" className="ak-btn pri" data-act="save" disabled={!unsaved || busy} onClick={() => { void genres.publish() }}>{t('admin.genres.publish')}</button>
                </div>
            </div>
        </TopKeys>
    )
}

export function GenresSection({ genres, locale }: { genres: Genres; locale: 'pt' | 'en' }) {
    const [place, setPlace] = useState<GenrePlace>(() => placesOf(genres.value)[0])
    // a genre removed, or a map read again without it: back to the first place
    const known = place.kind === 'others' || Boolean(splitOf(genres.value, place.id))
    useEffect(() => { if (!known) setPlace(placesOf(genres.value)[0]) }, [known, genres.value])
    return (
        <div className="cms-gnr" data-genres-source={genres.source}>
            <Bar genres={genres} />
            <p className="cms-site" data-genres-live={genres.source}>
                <span className="cms-soft">{t('admin.genres.source.label')}:</span> <b>{t(`admin.genres.source.${genres.source}`)}</b>
                {' '}<button type="button" className="cms-lnk" data-act="genres-to-code" onClick={genres.toCode}>{t('admin.genres.toCode')}</button>
            </p>
            <Outcome genres={genres} />
            <FromCode genres={genres} />
            <Places genres={genres} place={place} onPlace={setPlace} locale={locale} />
            {place.kind === 'others' ? <OthersEditor genres={genres} />
                : known && <SplitEditor key={place.id} genres={genres} id={place.id} onGone={() => setPlace(placesOf(genres.value)[0])} />}
        </div>
    )
}
