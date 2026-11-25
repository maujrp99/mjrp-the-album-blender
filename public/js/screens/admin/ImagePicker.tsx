/**
 * An image of the app the owner sends from the Painel (F100; UAT-335): the mark and the icon of the tab. The file is read
 * in the browser and kept as a data: address inside the published identity (shared/content/identity.js): no storage of
 * files, and never an address somebody else controls. A file of another type, or one too large for the document, is refused
 * here with the reason, before anything is changed; what is picked is on screen at once and goes live at the save.
 */
import { useState } from 'react'
import { t } from '../../i18n/t.js'

export interface ImagePickerProps {
    /** `mark` or `icon`: the words are `admin.image.<id>.*`. */
    id: 'mark' | 'icon'
    /** The image sent ('' = none: the file of the site shows). */
    value: string
    /** The file of the site, shown while nothing was sent. */
    fallback: string
    /** The media types accepted (`image/png`, …). */
    types: readonly string[]
    /** The largest data: address, in characters (the rule of the database holds the same number). */
    max: number
    onPick: (image: string) => void
    width: number
    height: number
    className?: string
}

/** The names of the two keys of each image, written whole (a name put together at run time is not read by the build's check of the classes). */
const ACTS = { mark: { upload: 'upload-mark', clear: 'clear-mark' }, icon: { upload: 'upload-icon', clear: 'clear-icon' } } as const

/** The file as a data: address. */
const addressOf = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('unreadable'))
    reader.readAsDataURL(file)
})

/** The largest file, in kB, that fits `max` characters of a data: address (base64 writes 3 bytes in 4 characters). */
export const kilobytesOf = (max: number): number => Math.floor(((max - 40) * 3) / 4 / 1024)

export function ImagePicker({ id, value, fallback, types, max, onPick, width, height, className }: ImagePickerProps) {
    const [refused, setRefused] = useState<'type' | 'size' | 'read' | null>(null)
    const names = types.map((type) => type.slice(6).toUpperCase()).join(', ')
    const pick = async (file: File) => {
        if (!types.includes(file.type)) { setRefused('type'); return }
        try {
            const image = await addressOf(file)
            if (image.length > max) { setRefused('size'); return }
            setRefused(null)
            onPick(image)
        } catch {
            setRefused('read')
        }
    }
    return (
        <div className="cms-mark" data-image={id} data-sent={value ? '' : undefined}>
            <img className={className} src={value || fallback} alt={t(`admin.image.${id}.alt`)} width={width} height={height} />
            <div className="cms-image-acts">
                <span className="ak-badge" data-image-state="">{t(value ? 'admin.image.sent' : 'admin.image.site')}</span>
                <label className="ak-btn" data-act={ACTS[id].upload}>
                    {t(`admin.image.${id}.upload`)}
                    <input type="file" className="ak-vh" accept={types.join(',')} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void pick(file) }} />
                </label>
                {value && <button type="button" className="ak-btn" data-act={ACTS[id].clear} onClick={() => { setRefused(null); onPick('') }}>{t('admin.image.back')}</button>}
                <p className="ak-hint">{t('admin.image.rule', { types: names, kb: kilobytesOf(max) })}</p>
                {refused && <span className="ak-err-t" role="alert" data-image-refused={refused}>{t(`admin.image.refused.${refused}`, { types: names, kb: kilobytesOf(max) })}</span>}
            </div>
        </div>
    )
}
