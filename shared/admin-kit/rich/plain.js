// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
/**
 * A plain text that becomes rich (F386, REQ-02): a label written as plain text has `*`, `_`, `[`, a number and a dot at the
 * start of a line... and the day its field turns rich, the reader would take them for marks. `escapePlain` writes a plain text
 * in the dialect so the reader gives the same text back; the keys that hold such a text are the «texts to convert» list.
 *
 * Pure JavaScript with JSDoc types: no package, no engine global.
 */
import { parseRich, toMarkdown } from './markdown.js';
import { plainText } from './doc.js';

/**
 * The version of the dialect the reader and the writer speak (F386, TASK-07). It changes only when a text already published
 * would read differently; the kit's corpus holds that it has not, so it stays 1 across the 1.x versions.
 */
export const DIALECT = 1;

/**
 * A plain text as the dialect's Markdown, so that `plainText(parseRich(escapePlain(text)))` is the text. Meant for a text of one
 * line, as a label is; a line break becomes a paragraph break and reads back as one.
 * @param {string} text
 * @returns {string}
 */
export function escapePlain(text) {
    return toMarkdown([{ t: 'p', c: [{ t: 'text', v: text }] }]);
}

/**
 * Whether turning a plain text into a rich one would change it: the text the reader gives back from the text itself, read as
 * Markdown, is not the text. These are the texts the list «to convert» holds, each to be passed through `escapePlain`.
 * @param {string} text
 * @returns {boolean}
 */
export function needsEscape(text) {
    return plainText(parseRich(text)) !== text;
}
