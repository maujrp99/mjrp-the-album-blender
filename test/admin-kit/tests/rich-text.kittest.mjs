// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The reader of a published rich text (F386, REQ-02; TASK-01): drawn as elements, never as HTML, and no address that leaves the
// site dressed as one of the site. The risk is the XSS and the open redirect of a text an author (or an agent) wrote.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { installTsHooks } from './support/ts-hooks.mjs';

installTsHooks();
const ROOT = path.resolve(import.meta.dirname, '..');
const UI = path.resolve(ROOT, process.env.ADMIN_KIT_UI ?? 'ui');
const { RichText } = await import(pathToFileURL(path.join(UI, 'components/RichText.tsx')).href);
const draw = (value) => renderToStaticMarkup(h(RichText, { value }));

test('as amostras ruins do link e do HTML: texto, nunca elemento nem endereço para fora', () => {
    const bad = [
        '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '[a](javascript:alert(1))', '[a](/\\evil.com)', '[a](//evil.com)', '[a](/%5Cevil.com)',
        '[a](data:text/html,x)', '![x](http://insecure.example/a.png)', '[**a**](vbscript:x)',
    ];
    for (const sample of bad) {
        const html = draw(sample);
        assert.doesNotMatch(html, /<script|<img[^>]*onerror|href="(javascript|data|vbscript):|href="\/\/|href="\/\\|<img[^>]*src="http:/i, sample);
    }
    // the tag is shown as text
    assert.match(draw('<b>x</b>'), /&lt;b&gt;x&lt;\/b&gt;/);
});

test('o link para fora abre em outra aba sem dar a janela; o do site e o âncora ficam como estão', () => {
    const html = draw('[fora](https://a.example/x) [dentro](/livro/x) [topo](#t) [mail](mailto:a@b.c)');
    assert.match(html, /<a href="https:\/\/a\.example\/x" target="_blank" rel="noopener noreferrer">fora<\/a>/);
    assert.match(html, /<a href="\/livro\/x">dentro<\/a>/);
    assert.match(html, /<a href="#t">topo<\/a>/);
    assert.match(html, /<a href="mailto:a@b\.c">mail<\/a>/);
});

test('cada bloco e cada marca vira o seu elemento, e o tamanho leva data-size', () => {
    const md = [
        '**forte** _leve_ ++sob++ ~~cort~~ ==dest== [grande]{.large}', '', '- um', '- dois', '', '1. a', '', '> citação', '', '---', '',
        '> [!NOTE]', '> aviso', '', '![desc](/a.jpg "legenda")', '', '[Livro](/livro/x-y "livro")',
    ].join('\n');
    const html = draw(md);
    for (const part of ['<strong>forte</strong>', '<em>leve</em>', '<u>sob</u>', '<s>cort</s>', '<mark>dest</mark>', '<span data-size="large">grande</span>', '<ul>', '<ol', '<blockquote>', '<hr/>',
        'data-rich="callout"', '<img src="/a.jpg" alt="desc"', '<figcaption>legenda</figcaption>', 'data-rich="book"']) {
        assert.ok(html.includes(part), `falta ${part} em ${html}`);
    }
});

const CORPUS = path.join(ROOT, 'tests', 'corpus');

// The corpus stays in the harness (a child's copy of the tests has none): this is the harness's proof before a tag.
test('o corpus inteiro desenha sem HTML cru nem link perigoso, e todo link para fora leva rel', { skip: existsSync(CORPUS) ? false : 'the corpus stays in the harness' }, () => {
    const dir = CORPUS;
    const entries = readdirSync(dir).filter((name) => name.endsWith('.json') && !name.endsWith('.src.json')).flatMap((name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8')).entries);
    assert.ok(entries.length > 100);
    for (const { id, text } of entries) {
        const html = draw(text);
        assert.doesNotMatch(html, /<script|href="(javascript|data|vbscript):|href="\/\/|href="\/\\/i, id);
        for (const open of html.match(/<a [^>]*target="_blank"[^>]*>/g) ?? []) assert.match(open, /rel="noopener noreferrer"/, id);
    }
});
