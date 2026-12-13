// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
/**
 * The default menu of an admin (F342, REQ-01): the sections every project's panel starts with, in this order, under the
 * overview `KitApp` already draws — identity and brand, icon and tab, text as a file (.md), header and menu — and then the
 * project's own sections. A project copies this file into its own schema module (the schema is the project's layer: its
 * ids, its paths, its words), hands each part its fields and writes `sections: defaultMenu(parts, ownSections)`.
 *
 * It lives with the example (`tests/example/`), so it travels with the tests and the kit's tests draw it inside `KitApp`.
 * Plain data and two pure functions: no React, no project import. The words are English, as every word of the kit; a
 * project hands its own (`README.md` has the Portuguese ones).
 */
/**
 * @typedef {import('../../ui/schema').KitSection} KitSection
 * @typedef {import('../../ui/schema').KitBlock} KitBlock
 * @typedef {import('../../ui/schema').KitElement} KitElement
 * @typedef {{ title: string; path: string; menuTitle?: string; subtitle?: string }} MenuEntryWords
 * @typedef {{ overview: { title: string; subtitle: string }; identity: MenuEntryWords; browser: MenuEntryWords; copyFile: MenuEntryWords; header: MenuEntryWords }} DefaultMenuWords
 */

/** The names of the default menu, in the order it shows. `overview` is what a project hands `KitApp` as its `overview`. */
/** @type {DefaultMenuWords} */
export const DEFAULT_MENU_EN = {
    overview: { title: 'Overview', subtitle: 'The whole site, top to bottom' },
    identity: { title: 'Identity and brand', path: 'identity', subtitle: 'Holds for every part of the site' },
    browser: { title: 'Icon and tab', path: 'tab', subtitle: 'The icon and the title of each browser tab' },
    copyFile: { title: 'Text as a file', menuTitle: 'Text as a file (.md)', path: 'file', subtitle: 'Download the texts, edit them elsewhere and send them back' },
    header: { title: 'Header and menu', path: 'header', subtitle: 'The menu, the header and the order of the sections' },
};

/** The ids of the default sections: fixed, so a link, a test and a project's `arrange` can name them. */
export const DEFAULT_MENU_IDS = /** @type {const} */ (['identity', 'browser', 'copy-file', 'header']);

/**
 * A place that has a browser tab (the site, the panel itself): where its icon and its title live, and what it shows
 * until the author sends another icon.
 * @typedef {object} BrowserPlace
 * @property {string} id            The block's id.
 * @property {string} title         The block's title («Browser tab · the site»).
 * @property {string} [subtitle]
 * @property {string} iconKey       The key of the icon (an image) in the content.
 * @property {string} titleKey      The key of the tab's title (a text per language) in the content.
 * @property {string} slot          The image slot of the icon; the project's ports hold its rule.
 * @property {string} iconLabel
 * @property {{ src: string; text: string }} standard   The icon the code carries, and the line under it.
 * @property {Record<string, string>} titleLabels       The label of the title's field, by language: one field per language, side by side.
 * @property {Record<string, string>} [standardTitle]   The title the tab has while the author writes none, by language.
 * @property {string} [rule]        The rule of the upload, in one line, under the icon.
 */

/**
 * The block of one browser tab, with the kit's own pieces: the sample tab in the dark and the light theme (the custom
 * element `browser-identity-tab`, which `KitApp` draws by itself), the icon with its standard, and the title in every
 * language side by side (a field pinned to its language).
 * @param {BrowserPlace} place
 * @returns {KitBlock}
 */
export function browserIdentityBlock(place) {
    const languages = Object.keys(place.titleLabels);
    /** @type {KitElement[]} */
    const elements = [
        { kind: 'custom', id: 'browser-identity-tab', data: { iconKey: place.iconKey, titleKey: place.titleKey, standard: place.standard.src, fallback: place.standardTitle?.[languages[0]] ?? '', wide: '1' } },
        { kind: 'image', id: place.iconKey, label: place.iconLabel, key: place.iconKey, slot: place.slot, square: true, small: true, quiet: true, buildNote: true, standard: place.standard },
        ...languages.map((language) => /** @type {KitElement} */ ({
            kind: 'field', id: `${place.titleKey}-${language}`, label: place.titleLabels[language], key: place.titleKey, type: 'short', language, quiet: true,
            ...(place.standardTitle?.[language] ? { placeholder: place.standardTitle[language] } : {}),
        })),
    ];
    if (place.rule) elements.splice(2, 0, { kind: 'note', id: `${place.iconKey}-rule`, text: place.rule });
    return { id: place.id, title: place.title, ...(place.subtitle ? { subtitle: place.subtitle } : {}), elements };
}

/**
 * What a project hands the default menu. Each part is the blocks of its section, or `false` when the project has no such
 * screen (said on purpose, never by omission).
 * @typedef {object} DefaultMenuParts
 * @property {KitBlock[] | false} identity   The company's name, the brand's texts, the logo.
 * @property {BrowserPlace[] | false} browser   One block per place that has a browser tab.
 * @property {string | false} copyFile   The id of the project's own piece (`extensions[id]`) that draws the download and the upload of the texts as a .md file.
 * @property {KitBlock[] | false} header   The order of the site's sections (an `order` element) and the names in the menu.
 * @property {Partial<DefaultMenuWords>} [words]   The project's words, part by part; what it leaves out stays in English.
 */

/** @param {string} id @param {MenuEntryWords} words @param {KitBlock[]} blocks @returns {KitSection} */
const sectionOf = (id, words, blocks) => ({ id, ...words, blocks });

/** @param {KitSection[]} sections */
function refuseRepeats(sections) {
    for (const key of /** @type {const} */ (['id', 'path'])) {
        const seen = new Set();
        for (const section of sections) {
            if (seen.has(section[key])) throw new Error(`admin-kit default menu: two sections share the ${key} «${section[key]}»`);
            seen.add(section[key]);
        }
    }
}

/**
 * The sections of a panel: the default ones, in the default order, then the project's own.
 * @param {DefaultMenuParts} parts
 * @param {KitSection[]} [own]
 * @returns {KitSection[]}
 */
export function defaultMenu(parts, own = []) {
    const words = { ...DEFAULT_MENU_EN, ...parts.words };
    /** @type {KitSection[]} */
    const sections = [];
    if (parts.identity) sections.push(sectionOf('identity', words.identity, parts.identity));
    if (parts.browser) sections.push(sectionOf('browser', words.browser, parts.browser.map(browserIdentityBlock)));
    // The block has no title: the project's piece draws the whole screen (its steps, its buttons).
    if (parts.copyFile) sections.push(sectionOf('copy-file', words.copyFile, [{ id: 'copy-file', title: '', elements: [{ kind: 'custom', id: parts.copyFile }] }]));
    if (parts.header) sections.push(sectionOf('header', words.header, parts.header));
    sections.push(...own);
    refuseRepeats(sections);
    return sections;
}
