// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
/**
 * The rule of a short rich field (F386, REQ-03): a visible label written with the short bar says one paragraph, with bold,
 * italic, a link and the size of the letter, and nothing else. The editor already keeps the author inside it; this is the
 * rule a project's validator calls on what reaches it (a text an import or an agent wrote, a field switched to short after
 * it had a text), so a short field is short everywhere it is read.
 *
 * Pure JavaScript with JSDoc types: no package, no engine global.
 */
import { parseRich } from './markdown.js';

/** @typedef {import('./doc.js').RichInline} RichInline */
/** Why a text is not short: it has a line break or more than one paragraph (`break`), a block that is not a paragraph (`block`), or a mark the short bar does not have (`mark`). @typedef {'break' | 'block' | 'mark'} ShortFault */

/** What the short bar's spans may be: text, bold, italic, the link and the size. */
const SHORT_SPANS = new Set(['text', 'strong', 'em', 'link', 'size']);

/**
 * The first fault in a run of spans, or null.
 * @param {RichInline[]} spans
 * @returns {ShortFault | null}
 */
function faultInSpans(spans) {
    for (const span of spans) {
        if (span.t === 'br') return 'break';
        if (!SHORT_SPANS.has(span.t)) return 'mark';
        const inside = 'c' in span ? faultInSpans(span.c) : null;
        if (inside) return inside;
    }
    return null;
}

/**
 * Whether a Markdown text is short: `{ ok: true }`, or `{ ok: false, reason }`. An empty text is short.
 * @param {string} markdown
 * @returns {{ ok: true } | { ok: false, reason: ShortFault }}
 */
export function shortProblem(markdown) {
    const doc = parseRich(markdown);
    if (doc.length > 1) return { ok: false, reason: doc.every((block) => block.t === 'p') ? 'break' : 'block' };
    const [block] = doc;
    if (!block) return { ok: true };
    if (block.t !== 'p') return { ok: false, reason: 'block' };
    const reason = faultInSpans(block.c);
    return reason ? { ok: false, reason } : { ok: true };
}
