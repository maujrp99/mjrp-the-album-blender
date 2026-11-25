/** A picture the bundler gives an address (vite): the site imports the mark of the menu (public/js/shell/wordmark.ts). */
declare module '*.jpg' {
    const url: string
    export default url
}

/** The same for a PNG: the site's own icon of the tab, the fallback when the owner sent none (public/js/shell/pageIdentity.ts; F100, UAT-337). */
declare module '*.png' {
    const url: string
    export default url
}
