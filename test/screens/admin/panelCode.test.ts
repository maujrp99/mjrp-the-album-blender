/**
 * F93 (NFR-03; F82): the words of the feature «Discogs values» left the site's dictionaries (a visitor with the feature off
 * never downloads them) and stay EDITABLE in the Painel's «Textos»: the Painel works on the site's dictionaries and on the
 * dictionary of the feature, in English and in Portuguese, and lists those words on the screens they belong to.
 */
import { describe, expect, it } from 'vitest'
import { panelEnglish, panelPortuguese } from '../../../public/js/screens/admin/panelCode'
import { screensOf, toKitValues } from '../../../public/js/screens/admin/model'
import { en } from '../../../public/js/i18n/en/index.js'
import { pt } from '../../../public/js/i18n/pt/index.js'
import { en as featureEn, pt as featurePt } from '../../../public/js/features/discogs/texts.js'
import { validateText } from '../../../shared/content/texts.js'
import { admin as adminEn } from '../../../public/js/i18n/en/admin.js'
import { admin as adminPt } from '../../../public/js/i18n/pt/admin.js'

const FEATURE_EN = featureEn as Record<string, string>
const KEYS = Object.keys(FEATURE_EN)

describe('the texts the Painel works on', () => {
    it('the words of the feature are not in the dictionaries every visitor downloads', () => {
        expect(KEYS.length).toBeGreaterThan(50)
        expect(KEYS.filter(key => key in en)).toEqual([])
        expect(KEYS.filter(key => key in pt)).toEqual([])
        expect(Object.keys(featurePt).sort()).toEqual([...KEYS].sort())
    })

    it('the Painel has every word of the site and every word of the feature, in the two languages', () => {
        expect(Object.keys(en).filter(key => !(key in panelEnglish))).toEqual([])
        // and, since F101, every word of the Painel itself
        expect(Object.keys(adminEn).filter(key => panelEnglish[key] !== (adminEn as Record<string, string>)[key])).toEqual([])
        expect(Object.keys(adminPt).filter(key => panelPortuguese[key] !== (adminPt as Record<string, string>)[key])).toEqual([])
        expect(Object.keys(adminEn).filter(key => key in en || key in pt)).toEqual([]) // none of them is in the dictionaries every visitor downloads
        expect(KEYS.filter(key => panelEnglish[key] !== FEATURE_EN[key])).toEqual([])
        expect(KEYS.filter(key => panelPortuguese[key] !== (featurePt as Record<string, string>)[key])).toEqual([])
        expect(Object.keys(panelPortuguese).sort()).toEqual(Object.keys(panelEnglish).sort())
    })

    it('«Textos» lists the words of the feature on their screens, as it lists any other', () => {
        const values = toKitValues({ code: { en: panelEnglish, pt: panelPortuguese }, published: { en: {}, pt: {} }, approved: [] })
        expect(KEYS.filter(key => !(key in values))).toEqual([])
        const screens = screensOf(values).map(screen => screen.id)
        expect(screens).toContain('inventory')
    })

    it('a text the owner writes for one of them is checked against the English of the feature (its placeholders must stay)', () => {
        const key = KEYS.find(name => /\{\w+\}/.test(FEATURE_EN[name])) as string
        expect(validateText('nothing to fill', panelEnglish[key], { kind: 'plain' }).ok).toBe(false)
        expect(validateText(panelEnglish[key], panelEnglish[key], { kind: 'plain' }).ok).toBe(true)
    })
})
