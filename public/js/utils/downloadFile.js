/**
 * Hands the person a file made on the page, as the browser's own download: a blob: address made here, on a link that is
 * clicked and let go. One place for it: the JSON of the person's playlists (controllers/playlistExports.js) and the file of
 * texts of the Painel (F100, screens/admin/PanelShell.tsx).
 *
 * @param {string} name the name of the file
 * @param {string} content its text
 * @param {string} type its media type
 */
export function downloadFile(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
}
