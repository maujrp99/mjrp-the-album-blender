/**
 * F136: the report of an Apple Music export names the tracks unavailable in the person's region (a warning, as the ones not found) and
 * says, in one muted line, how many went in as the edition of that region.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { AppleExportReport, type AppleReport } from '../../public/js/ui/AppleExportReport'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const host = document.createElement('div')
const root = createRoot(host)
afterEach(async () => { await act(async () => { root.render(null) }) })

const report = (extra: Partial<AppleReport>): AppleReport => ({
    folder: { name: 'S', created: true }, created: [{ name: '1. B - Mix', tracks: 2, total: 3 }], failed: [], empty: [], notFound: [],
    notCreated: [], unchecked: 0, uncheckedTracks: [], failure: null, ...extra
})
const draw = async (one: AppleReport) => { await act(async () => { root.render(<AppleExportReport report={one} progress={null} onRetry={() => { }} onClose={() => { }} />) }) }

describe('the report of the export, by region (F136)', () => {
    it('names the tracks unavailable in the region, and how many went in as the edition of the region', async () => {
        await draw(report({ unavailable: ['Whitesnake - Medicine Man'], replaced: 2, region: 'br' }))
        expect(host.textContent).toContain('Whitesnake - Medicine Man')
        expect(host.querySelector('[data-apple-replaced]')?.textContent).toMatch(/2/)
    })

    it('says nothing new when every track was sold as it was', async () => {
        await draw(report({ unavailable: [], replaced: 0, region: 'br' }))
        expect(host.querySelector('[data-apple-replaced]')).toBeNull()
        expect(host.querySelector('details')).toBeNull()
    })
})
