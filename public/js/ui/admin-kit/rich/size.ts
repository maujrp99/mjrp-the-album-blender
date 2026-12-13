// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
/**
 * The size of the letter in the editable body (F386, REQ-03): one span `data-size` around the selected stretch, never nested in
 * another, and the normal size is no span. The editor reads the span back into the document (`fromEditor`), so what is written
 * here is only the DOM. A selection across two blocks is left alone: a span would hold two paragraphs.
 */
import type { RichSizeChoice } from './tools';

const BLOCKS = 'p, h1, h2, h3, h4, li, blockquote, div.callout';

const elementOf = (node: Node): Element | null => (node.nodeType === 1 ? (node as Element) : node.parentElement);
const blockOf = (node: Node): Element | null | undefined => elementOf(node)?.closest(BLOCKS);
const unwrap = (span: Element): void => span.replaceWith(...Array.from(span.childNodes));

/** The span of a size the whole selection is already inside, when it is inside one of this body. */
function enclosing(body: HTMLElement, range: Range): Element | null {
    const span = elementOf(range.commonAncestorContainer)?.closest('[data-size]') ?? null;
    return span && body.contains(span) ? span : null;
}

/** The selected stretch inside a new span of the size; the sizes inside it go, so none nests; the selection stays on it. */
function wrap(selection: Selection, range: Range, size: string): void {
    const span = document.createElement('span');
    span.setAttribute('data-size', size);
    span.append(range.extractContents());
    span.querySelectorAll('[data-size]').forEach(unwrap);
    range.insertNode(span);
    selection.removeAllRanges();
    const next = document.createRange();
    next.selectNodeContents(span);
    selection.addRange(next);
}

/** Puts the choice on the selection; whether the body changed. */
export function applySize(body: HTMLElement, selection: Selection | null, choice: RichSizeChoice): boolean {
    if (!selection?.rangeCount || selection.isCollapsed) return false;
    const range = selection.getRangeAt(0);
    if (blockOf(range.startContainer) !== blockOf(range.endContainer)) return false;
    const inside = enclosing(body, range);
    if (inside) {
        if (choice === 'normal') unwrap(inside);
        else inside.setAttribute('data-size', choice);
        return true;
    }
    if (choice === 'normal') return false;
    wrap(selection, range, choice);
    return true;
}
