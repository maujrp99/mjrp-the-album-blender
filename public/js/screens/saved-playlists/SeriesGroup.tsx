/**
 * One series on the saved playlists list: its header with the actions (Add, Open Series, Delete All), its batches and, when its
 * playlists could not be read, a notice with «try again» (F83 wave 1; it was components/playlists/SavedSeriesGroup.js).
 * It draws the entry it is given (stores/savedPlaylists.js) and asks for nothing. On the phone it is a header row that opens
 * the batches, closed until opened (F76), and every action is in a sheet (PhoneParts.tsx). On the computer a chevron folds the batches
 * away and the bar folds all of them at once; «Delete all» is a neutral bin (F114, REQ-05).
 */
import { useState } from 'react'
import { Icon } from '../../ui/Icon'
import { SeriesPlaylistsStatus } from '../../models/savedPlaylists.js'
import { t } from '../../i18n/t.js'
import { BatchCard } from './BatchCard'
import { BatchRow, SeriesHead } from './PhoneParts'
import type { Handlers, SeriesGroupData } from './types'

function Failure({ showingOlder, onRetry }: { showingOlder: boolean; onRetry: () => void }) {
    return (
        <div className="series-failed flex items-center gap-3 text-red-400 mb-4" role="alert">
            <span>{t(showingOlder ? 'savedPlaylists.series.failedStale' : 'savedPlaylists.series.failed')}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>{t('savedPlaylists.tryAgain')}</button>
        </div>
    )
}

/** The chevron of one series on the computer: folds its batches away, the header stays (F114, REQ-05). */
function FoldButton({ name, seriesId, folded, onFold }: { name: string; seriesId: string; folded: boolean; onFold: () => void }) {
    const label = t(folded ? 'ui.filter.unfold' : 'ui.filter.fold', { name })
    return (
        <button type="button" className="series-fold btn-icon text-white/60 hover:text-white transition-colors" data-action="fold-series" data-series-id={seriesId} aria-expanded={!folded} aria-label={label} title={label} onClick={onFold}>
            <Icon name={folded ? 'ChevronRight' : 'ChevronDown'} className="w-5 h-5" />
        </button>
    )
}

function Header({ group, hasPlaylists, handlers, fold }: { group: SeriesGroupData; hasPlaylists: boolean; handlers: Handlers; fold?: { folded: boolean; onFold: () => void } }) {
    const { id, name } = group.series
    return (
        <div className="group-header flex flex-col md:flex-row justify-between items-start md:items-center mb-6 border-b border-white/10 pb-4">
            <div className="mb-4 md:mb-0">
                <h2 className="text-2xl font-bold text-accent-primary flex items-center gap-2">
                    {fold ? <FoldButton name={name} seriesId={id} folded={fold.folded} onFold={fold.onFold} /> : null}
                    <Icon name="Layers" className="w-6 h-6" />{` ${name}`}
                </h2>
                <span className="saved-series-id text-xs text-muted font-mono bg-black/30 px-2 py-1 rounded ml-8">
                    {t('savedPlaylists.series.id', { id: id.slice(0, 8) })}
                </span>
            </div>
            <div className="flex gap-2">
                <button
                    type="button"
                    className="btn btn-primary btn-sm flex items-center gap-1 group-hover:bg-accent-primary group-hover:text-white transition-colors"
                    onClick={() => handlers.onNavigate()}
                >
                    <Icon name="Plus" className="w-4 h-4" />{` ${t('savedPlaylists.series.add')}`}
                </button>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm group-hover:bg-white/10 transition-colors"
                    onClick={() => handlers.onOpenSeries(id)}
                >
                    {`${t('savedPlaylists.series.open')} `}<Icon name="ArrowLeft" className="w-4 h-4 rotate-180 ml-1" />
                </button>
                {hasPlaylists ? (
                    <button
                        type="button"
                        className="btn btn-ghost btn-sm btn-trash"
                        data-trash="series"
                        title={t('savedPlaylists.series.deleteAllTitle')}
                        aria-label={t('savedPlaylists.series.deleteAllLabel', { name })}
                        onClick={() => handlers.onDeleteAll(id, name)}
                    >
                        <Icon name="Trash2" className="w-4 h-4" />
                    </button>
                ) : null}
            </div>
        </div>
    )
}

function ComputerSeries({ group, handlers, folded, onFold }: { group: SeriesGroupData; handlers: Handlers; folded: boolean; onFold?: () => void }) {
    const seriesId = group.series.id
    const failed = group.status === SeriesPlaylistsStatus.FAILED
    const fold = onFold ? { folded, onFold } : undefined
    return (
        <div className={`series-group glass-panel p-6 rounded-xl animate-scale-in${folded ? ' is-folded' : ''}`} data-series-id={seriesId} data-status={group.status}>
            <Header group={group} hasPlaylists={group.batches.length > 0} handlers={handlers} fold={fold} />
            {failed ? <Failure showingOlder={group.batches.length > 0} onRetry={() => handlers.onRetry(seriesId)} /> : null}
            <div className="saved-series-batches" id={`savedSeriesBatches_${seriesId}`} hidden={folded || undefined}>
                {group.batches.map(batch => (
                    <BatchCard key={batch.name} batch={batch} seriesId={seriesId} seriesName={group.series.name} albumQueries={group.series.albumQueries} thumbnails={group.thumbnails} handlers={handlers} />
                ))}
            </div>
        </div>
    )
}

function PhoneSeries({ group, startsOpen, onToggle, handlers }: {
    group: SeriesGroupData
    startsOpen: boolean
    onToggle: (seriesId: string, open: boolean) => void
    handlers: Handlers
}) {
    const [open, setOpen] = useState(startsOpen)
    const seriesId = group.series.id
    const boxId = `savedSeriesBatches_${seriesId}`
    const failed = group.status === SeriesPlaylistsStatus.FAILED
    return (
        <div className="series-group saved-phone-series" data-series-id={seriesId} data-status={group.status}>
            <SeriesHead group={group} open={open} boxId={boxId} handlers={handlers} onToggle={() => { setOpen(!open); onToggle(seriesId, !open) }} />
            {failed ? <Failure showingOlder={group.batches.length > 0} onRetry={() => handlers.onRetry(seriesId)} /> : null}
            <div className="saved-series-batches" id={boxId} hidden={!open}>
                {group.batches.map(batch => <BatchRow key={batch.name} batch={batch} seriesId={seriesId} seriesName={group.series.name} handlers={handlers} />)}
            </div>
        </div>
    )
}

export function SeriesGroup({ group, phone, startsOpen, onToggle, handlers, folded = false, onFold }: {
    group: SeriesGroupData
    phone: boolean
    startsOpen: boolean
    onToggle: (seriesId: string, open: boolean) => void
    handlers: Handlers
    /** The computer: the series folded by its chevron or by «Collapse all» on the bar (F114). */
    folded?: boolean
    onFold?: () => void
}) {
    const failed = group.status === SeriesPlaylistsStatus.FAILED
    if (group.batches.length === 0 && !failed) return null
    return phone
        ? <PhoneSeries group={group} startsOpen={startsOpen} onToggle={onToggle} handlers={handlers} />
        : <ComputerSeries group={group} handlers={handlers} folded={folded} onFold={onFold} />
}
