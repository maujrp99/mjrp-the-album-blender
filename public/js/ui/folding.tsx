/**
 * The folding of the groups of a list: which groups are folded, one group turned by its own chevron, and all of them at once by the icon
 * on the filter bar (F113, moved here by F114 so Album Series, Playlists and the inventory fold the same way).
 *
 * The state is «all folded or all open» plus the groups turned the other way since, so «Collapse all» stays true for groups that arrive
 * later (the next page, a series that loaded late) and one chevron still turns one group.
 */
import { useState } from 'react'
import { t } from '../i18n/t.js'
import { IconButton } from './IconButton'

interface Folding {
    all: boolean
    except: ReadonlySet<string>
}

const folded = (folding: Folding, id: string): boolean => folding.all !== folding.except.has(id)

function toggleOne(folding: Folding, id: string): Folding {
    const except = new Set(folding.except)
    if (except.has(id)) except.delete(id)
    else except.add(id)
    return { all: folding.all, except }
}

export interface FoldState {
    /** True when there are groups to fold. */
    grouped: boolean
    isFolded: (id: string) => boolean
    toggle: (id: string) => void
    /** True once every group on the page is folded: the icon then says «Expand all». */
    allFolded: boolean
    toggleAll: () => void
}

/** The folding of the groups given; `grouped` false (no groups, the page of one series) leaves nothing to fold. */
export function useFolding(ids: readonly string[], grouped = ids.length > 0): FoldState {
    const [folding, setFolding] = useState<Folding>({ all: false, except: new Set() })
    const allFolded = grouped && ids.length > 0 && ids.every(id => folded(folding, id))
    return {
        grouped,
        isFolded: (id: string) => folded(folding, id),
        toggle: (id: string) => setFolding(current => toggleOne(current, id)),
        allFolded,
        toggleAll: () => setFolding({ all: !allFolded, except: new Set() })
    }
}

/** The icon on the filter bar that folds or opens every group at once (Mauctus «Recolher tudo»), or nothing when there is nothing to fold. */
export function FoldAllButton({ state, id, labels }: { state: FoldState; id: string; labels?: { fold: string; unfold: string } }) {
    if (!state.grouped) return null
    const label = state.allFolded ? (labels?.unfold ?? t('ui.filter.unfoldAll')) : (labels?.fold ?? t('ui.filter.foldAll'))
    return (
        <span className="fold-all">
            <IconButton id={id} icon={state.allFolded ? 'ChevronsUpDown' : 'ChevronsDownUp'} label={label} pressed={state.allFolded} onClick={state.toggleAll} />
        </span>
    )
}
