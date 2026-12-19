/**
 * SavedPlaylistsFilterService.js
 * 
 * Logic for filtering and sorting Saved Series.
 * Uses Generic FilterUtils.
 */

import { FilterUtils } from '../utils/FilterUtils.js'

/** The values a dropdown asks for: a text is one, a list is several (F114); 'all' or empty is none. */
const wanted = (value) => (Array.isArray(value) ? value : [value]).filter(item => item && item !== 'all').map(String)

export const SavedPlaylistsFilterService = {

    /**
     * Filter and Sort Series list.
     * @param {Array} seriesList - List of Series objects
     * @param {Object} criteria - Filter criteria
     * @param {string} criteria.search - Search query
     * @param {string|string[]} criteria.seriesId - Series ID match: one, or several (F114)
     * @param {string|string[]} criteria.batchName - Batch name match: one, or several (F114)
     * @param {string} criteria.sort - Sort key ('updated_desc', 'name_asc', 'name_desc')
     * @returns {Array} Filtered and Sorted list
     */
    filterSeries(seriesList, criteria = {}) {
        if (!seriesList || !Array.isArray(seriesList)) return []

        let filtered = [...seriesList]

        // 1. Text Search (Name)
        if (criteria.search) {
            filtered = filtered.filter(series =>
                FilterUtils.textMatch(series, ['name'], criteria.search)
                // TODO: Add batch name search? 
                // The current structure of series puts batches inside.
                // If we want to search by batch name, we'd need to check if any batch matches.
                || (series.batches && series.batches.some(b => FilterUtils.textMatch(b, ['name'], criteria.search)))
            )
        }

        // 2. Series Dropdown (Exact Match)
        const seriesIds = wanted(criteria.seriesId)
        if (seriesIds.length) {
            filtered = filtered.filter(s => seriesIds.includes(String(s.id)))
        }

        // 3. Batch Dropdown (Exact Match)
        const batchNames = wanted(criteria.batchName)
        if (batchNames.length) {
            // Check if series contains one of the batches
            filtered = filtered.filter(s =>
                s.batches && s.batches.some(b => batchNames.includes(b.name))
            )
        }

        // 4. Sorting
        const sortKey = criteria.sort || 'updated_desc'

        switch (sortKey) {
            case 'name_asc':
                filtered.sort((a, b) => FilterUtils.sortBy(a, b, 'name', 'asc'))
                break
            case 'name_desc':
                filtered.sort((a, b) => FilterUtils.sortBy(a, b, 'name', 'desc'))
                break
            case 'updated_desc':
            default:
                filtered.sort((a, b) => FilterUtils.dateSort(a, b, 'updatedAt', 'desc'))
                break
        }

        return filtered
    },

    /**
     * Get unique generic values for dropdowns
     * @param {Array} seriesList 
     * @returns {{ seriesOptions: Array<{ value: string, label: string }>, batchOptions: Array<{ value: string, label: string }> }}
     */
    getDropdownOptions(seriesList) {
        if (!seriesList) return { seriesOptions: [], batchOptions: [] }

        // Series Options
        const seriesOptions = seriesList.map(s => ({ value: s.id, label: s.name }))

        // Batch Options (Deep extraction)
        const batchSet = new Set()
        seriesList.forEach(s => {
            if (s.batches) {
                s.batches.forEach(b => {
                    if (b.name) batchSet.add(b.name)
                })
            }
        })
        const batchOptions = Array.from(batchSet).sort().map(name => ({ value: name, label: name }))

        return { seriesOptions, batchOptions }
    }
}
