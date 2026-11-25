/**
 * A few named texts of the site, edited where they belong (F100: the app's name, the title of the tab, the names of the
 * menu): the same rows as «Textos» (English and Portuguese side by side, the kit's fields, «translate»), on the same state
 * and the same save bar, so a change made here is the change «Textos» shows, with «Descartar», the confirmation and the
 * conflict of versions. No new storage and no new rule: these are published texts like any other.
 */
import { useState } from 'react'
import { SaveBar } from './SaveBar'
import { TextRow, type RowDeps } from './TextRow'
import type { Panel } from './usePanel'

/** The keys of the list the stored content knows (a key the code lost is left out: «Textos» shows it as an orphan). */
export const knownKeys = (panel: Panel, keys: readonly string[]): string[] => keys.filter((key) => panel.stored?.sources.code.en[key] !== undefined)

export function KeyRows({ keys, panel, deps, bar = true }: { keys: readonly string[]; panel: Panel; deps: RowDeps; bar?: boolean }) {
    const [open, setOpen] = useState<string | null>(null)
    return (
        <>
            {bar && <SaveBar panel={panel} />}
            <div className="cms-rows">
                {knownKeys(panel, keys).map((key) => (
                    <TextRow key={key} id={key} panel={panel} deps={deps} open={open === key} onOpen={setOpen} rejected={{}} selected={false} onSelect={() => {}} />
                ))}
            </div>
        </>
    )
}
