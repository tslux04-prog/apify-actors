import * as cheerio from 'cheerio';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
td.use(gfm);
const NOISE = 'script,style,noscript,template,iframe,svg,form,[role="tablist"],dialog,nav,footer,aside,[role="navigation"],[role="banner"],[role="contentinfo"],[role="dialog"],[aria-hidden="true"],[hidden],[class*="cookie" i],[id*="cookie" i],[class*="breadcrumb" i],[class*="sidebar" i],[class*="share-" i],.visually-hidden,.sr-only';

export function convert(html, url) {
    const $ = cheerio.load(html);
    const meta = (n) => $(`meta[name="${n}"],meta[property="${n}"]`).first().attr('content')?.trim() || null;
    const info = {
        title: $('head title').first().text().trim() || $('h1').first().text().trim() || null, description: meta('description') ?? meta('og:description'), language: $('html').attr('lang')?.trim() || null,
        author: meta('author'), publishedAt: meta('article:published_time'), modifiedAt: meta('article:modified_time'), canonical: $('link[rel="canonical"]').attr('href') ?? null,
        noindex: /noindex/i.test(meta('robots') ?? ''),
    };
    // Prefer the marked main content when it holds a fair share of the page text.
    const size = (el) => el.text().replace(/\s+/g, ' ').length;
    $(NOISE).remove();
    // Buttons are controls, but some sites build highlighted code from them.
    $('button').filter((_, b) => !$(b).closest('code').length).remove();
    const body = $('body');
    const main = $('main, article, [role="main"]').toArray().map((e) => $(e)).sort((a, b) => size(b) - size(a))[0];
    const root = main && size(main) > size(body) * 0.3 ? main : body;
    if (root === body) $('body > header').remove();
    root.find('a[href]').each((_, a) => { try { $(a).attr('href', new URL($(a).attr('href'), url).href); } catch { $(a).removeAttr('href'); } });
    root.find('img').each((_, i) => { const src = $(i).attr('src'); if (!src || src.startsWith('data:') || !$(i).attr('alt')) $(i).remove(); else try { $(i).attr('src', new URL(src, url).href); } catch { $(i).remove(); } });
    // Headings often link to themselves.
    root.find('h1 a,h2 a,h3 a,h4 a,h5 a,h6 a').each((_, a) => { if (($(a).attr('href') ?? '').split('#')[0] === url.split('#')[0]) { if (/^[#¶§\s]*$/.test($(a).text())) $(a).remove(); else $(a).replaceWith($(a).contents()); } });
    root.find('a').each((_, a) => { if (!$(a).text().trim() && !$(a).find('img').length) $(a).remove(); });
    const markdown = td.turndown(root.html() ?? '').replace(/\n{3,}/g, '\n\n').trim();
    return { ...info, markdown };
}

const tokens = (s) => Math.ceil([...s].reduce((n, c) => n + (c > '\u2e80' ? 1 : 0.25), 0));
export const estimateTokens = tokens;

/** Splits at headings, then at paragraphs. Every chunk knows its heading path. Code blocks are never read as headings. */
export function chunk(markdown, maxTokens = 500) {
    const sections = [];
    const path = [];
    let cur = { headings: [], lines: [] };
    let fence = false;
    for (const line of markdown.split('\n')) {
        if (/^\s*(```|~~~)/.test(line)) fence = !fence;
        const h = !fence && line.match(/^(#{1,6})\s+(.*)/);
        if (h) {
            sections.push(cur);
            path.length = Math.min(path.length, h[1].length - 1);
            path[h[1].length - 1] = h[2].trim();
            cur = { headings: path.filter(Boolean), lines: [] };
        }
        cur.lines.push(line);
    }
    sections.push(cur);
    const out = [];
    for (const s of sections) {
        let buf = '';
        const flush = () => { const text = buf.trim(); if (text) out.push({ headings: s.headings, text, tokens: tokens(text) }); buf = ''; };
        for (const p of s.lines.join('\n').split(/\n{2,}/)) {
            if (buf && tokens(buf) + tokens(p) > maxTokens) flush();
            buf += `${buf ? '\n\n' : ''}${p}`;
        }
        flush();
    }
    // A heading without text says nothing alone.
    return out.filter((c) => !/^#{1,6} .*$/.test(c.text) || c.text.includes('\n'));
}

/** llms.txt as described at llmstxt.org: name, summary, then links grouped by first path part. */
export function llmsTxt(pages, origin) {
    const home = pages.find((p) => new URL(p.url).pathname === '/') ?? pages[0];
    const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/[[\]]/g, '').trim();
    const groups = {};
    for (const p of pages) {
        const part = new URL(p.url).pathname.split('/').filter(Boolean);
        if (/^[a-z]{2}(-[a-z]{2})?$/i.test(part[0] ?? '')) part.shift(); // language folder
        (groups[part.length > 1 ? part[0] : 'Main pages'] ??= []).push(p);
    }
    const name = (g) => (g === 'Main pages' ? g : decodeURIComponent(g).replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase()));
    return `# ${clean(home?.title) || new URL(origin).hostname}\n\n${home?.description ? `> ${clean(home.description)}\n\n` : ''}${Object.entries(groups).sort((a, b) => Number(b[0] === 'Main pages') - Number(a[0] === 'Main pages')).map(([g, l]) => `## ${name(g)}\n\n${l.map((p) => `- [${clean(p.title) || p.url}](${p.url})${p.description ? `: ${clean(p.description).slice(0, 200)}` : ''}`).join('\n')}`).join('\n\n')}\n`;
}
