// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
/**
 * The reader of a rich text (F386, REQ-02): the published text drawn as React elements, the way the site shows it. Nothing
 * goes in as HTML: every span and block is an element made here from the document, so a tag in the text is text; an address
 * becomes a link only through `safeHref`, and one that leaves the site opens with `rel="noopener noreferrer"`.
 *
 * The kit draws structure and classes only (`ak-rich*`, `data-size`): the site's skin gives the sizes and the look.
 */
import { Fragment, type ReactNode } from 'react';
import { bookPath, normalizeDoc, parseRich, safeHref as safeUrl, safeImage, videoOf, type RichBlock, type RichDoc, type RichInline } from '@mjrp/admin-kit-core';

export interface RichTextProps {
    /** The text as the kit's Markdown; ignored when `doc` is given. */
    value?: string;
    /** The document, when the project has already read it. */
    doc?: RichDoc;
    className?: string;
    /** A short label (the short bar's field): the spans of its one paragraph in a `span`, so it can sit inside a button, a menu row or a line of text. */
    inline?: boolean;
}

const EXTERNAL = /^https?:/i;

/** The marks that are one element each. */
const MARK_TAG = { strong: 'strong', em: 'em', u: 'u', s: 's', mark: 'mark', sup: 'sup', sub: 'sub' } as const;

function Link({ to, children }: { to: string; children: ReactNode }) {
    const address = safeUrl(to);
    if (!address) return <>{children}</>;
    return EXTERNAL.test(address)
        ? <a href={address} target="_blank" rel="noopener noreferrer">{children}</a>
        : <a href={address}>{children}</a>;
}

function Span({ span }: { span: RichInline }) {
    switch (span.t) {
        case 'text': return <>{span.v}</>;
        case 'br': return <br />;
        case 'code': return <code>{span.v}</code>;
        case 'link': return <Link to={span.href}><Inline spans={span.c} /></Link>;
        case 'size': return <span data-size={span.size}><Inline spans={span.c} /></span>;
        default: {
            const Tag = MARK_TAG[span.t];
            return <Tag><Inline spans={span.c} /></Tag>;
        }
    }
}

function Inline({ spans }: { spans: RichInline[] }) {
    return <>{spans.map((span, index) => <Span key={index} span={span} />)}</>;
}

const Items = ({ items }: { items: RichInline[][] }) => <>{items.map((item, index) => <li key={index}><Inline spans={item} /></li>)}</>;
const Parts = ({ parts }: { parts: RichInline[][] }) => <>{parts.map((part, index) => <p key={index}><Inline spans={part} /></p>)}</>;

function Picture({ block }: { block: Extract<RichBlock, { t: 'image' }> }) {
    const src = safeImage(block.src);
    if (!src) return null;
    return (
        <figure className={block.wide ? 'ak-rich-media wide' : 'ak-rich-media'} data-rich="image">
            <img src={src} alt={block.alt} loading="lazy" />
            {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
    );
}

/** A video is a link to its page, not an embed: reading a text loads nothing from another site. */
function Clip({ block }: { block: Extract<RichBlock, { t: 'video' }> }) {
    const video = videoOf(block.url);
    if (!video) return null;
    return (
        <p className="ak-rich-media" data-rich="video" data-provider={video.provider}>
            <Link to={block.url}>{block.caption || block.url}</Link>
        </p>
    );
}

type Drawn<T extends RichBlock['t']> = (block: Extract<RichBlock, { t: T }>) => ReactNode;
const BLOCKS: { [T in RichBlock['t']]: Drawn<T> } = {
    p: (block) => <p><Inline spans={block.c} /></p>,
    lead: (block) => <p className="ak-rich-lead"><Inline spans={block.c} /></p>,
    h3: (block) => <h3><Inline spans={block.c} /></h3>,
    quote: (block) => <blockquote><Parts parts={block.c} /></blockquote>,
    callout: (block) => <div className="ak-rich-callout" data-rich="callout"><Parts parts={block.c} /></div>,
    ul: (block) => <ul><Items items={block.c} /></ul>,
    ol: (block) => <ol start={block.start}><Items items={block.c} /></ol>,
    hr: () => <hr />,
    image: (block) => <Picture block={block} />,
    video: (block) => <Clip block={block} />,
    book: (block) => <p className="ak-rich-book" data-rich="book"><Link to={bookPath(block.slug)}>{block.title}</Link></p>,
};

/** One block, by the table of its kind. */
function Block({ block }: { block: RichBlock }) {
    const draw = BLOCKS[block.t] as (block: RichBlock) => ReactNode;
    return <>{draw(block)}</>;
}

/** A published rich text, drawn as elements. */
export function RichText({ value = '', doc, className, inline }: RichTextProps) {
    const blocks = normalizeDoc(doc ?? parseRich(value));
    if (inline) {
        const first = blocks.find((block) => block.t === 'p');
        return <span className={['ak-rich', 'ak-rich-inline', className].filter(Boolean).join(' ')}>{first?.t === 'p' && <Inline spans={first.c} />}</span>;
    }
    return (
        <div className={['ak-rich', className].filter(Boolean).join(' ')}>
            {blocks.map((block, index) => <Fragment key={index}><Block block={block} /></Fragment>)}
        </div>
    );
}
