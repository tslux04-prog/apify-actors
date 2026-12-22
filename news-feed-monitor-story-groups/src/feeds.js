import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', textNodeName: '#', cdataPropName: false, processEntities: true, htmlEntities: true, parseTagValue: false, parseAttributeValue: false });
const list = (x) => (x === undefined || x === null || x === '' ? [] : Array.isArray(x) ? x : [x]);
const str = (x) => (x === undefined || x === null ? null : typeof x === 'object' ? str(list(x)[0]?.['#'] ?? null) : String(x));
const text = (x) => { const s = str(x); return s ? s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, '’').replace(/\s+/g, ' ').trim() || null : null; };
const date = (x) => { const d = new Date(str(x) ?? NaN); return Number.isNaN(d.getTime()) ? null : d.toISOString(); };

/** RSS 2.0, RSS 1.0 (RDF) and Atom. Returns null when the text is not a feed. */
export function parseFeed(xml, url) {
    let d;
    try { d = parser.parse(xml); } catch { return null; }
    const abs = (l) => { try { return new URL(l, url).href; } catch { return null; } };
    if (d.feed) {
        const link = (e) => { const ls = list(e.link); return abs((ls.find((l) => (l['@rel'] ?? 'alternate') === 'alternate') ?? ls[0])?.['@href'] ?? ''); };
        return { title: text(d.feed.title), items: list(d.feed.entry).map((e) => ({ title: text(e.title), url: link(e), publishedAt: date(e.published ?? e.updated), summary: text(e.summary ?? e.content), categories: list(e.category).map((c) => c['@term']).filter(Boolean) })) };
    }
    const channel = d.rss?.channel ?? d['rdf:RDF']?.channel;
    if (!channel) return null;
    return { title: text(channel.title), items: list(channel.item ?? d['rdf:RDF']?.item).map((e) => ({ title: text(e.title), url: abs(str(e.link) ?? str(e.guid) ?? ''), publishedAt: date(e.pubDate ?? e['dc:date']), summary: text(e.description), categories: list(e.category).map(str).filter(Boolean) })) };
}
/** Feed address named in the head of a web page. */
export function discover(html, url) {
    for (const m of html.matchAll(/<link\b[^>]*>/gi)) if (/application\/(rss|atom)\+xml/i.test(m[0])) { const h = m[0].match(/href=["']?([^"'\s>]+)/i); if (h) try { return new URL(h[1].replaceAll('&amp;', '&'), url).href; } catch { /* next */ } }
    return null;
}

const STOP = new Set('a an and are as at be but by for from has have he her his how in into is it its new not of on or our she that the their this to was we were what when who why will with you your after over says say said could would may more than amid about up out'.split(' '));
export const wordsOf = (t) => new Set((String(t ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(?:'s|s)$/, '') : w)));

/** Gives items about the same event one story id: similar titles, at most three days apart. */
export function group(items, threshold = 0.5) {
    const stories = [];
    const freq = new Map();
    const sets = items.map((i) => { const s = wordsOf(i.title); for (const w of s) freq.set(w, (freq.get(w) ?? 0) + 1); return s; });
    const weight = (w) => Math.log(1 + items.length / freq.get(w));
    const sum = (ws) => [...ws].reduce((n, w) => n + weight(w), 0);
    items.forEach((item, i) => {
        const time = item.publishedAt ? new Date(item.publishedAt).getTime() : null;
        let best = null;
        for (const s of stories) {
            if (time && s.time && Math.abs(time - s.time) > 3 * 864e5) continue;
            const common = [...sets[i]].filter((w) => s.words.has(w));
            if (common.length < 3) continue;
            const score = (2 * sum(common)) / (sum(sets[i]) + sum(s.words));
            if (score >= threshold && (!best || score > best.score)) best = { s, score };
        }
        if (best) best.s.members.push(i); else stories.push({ words: sets[i], time, members: [i] });
    });
    return stories.map((s) => s.members);
}
export function keywordHits(item, keywords) {
    const t = `${item.title ?? ''} ${item.summary ?? ''}`.toLowerCase();
    return keywords.filter((k) => new RegExp(`(?<![\\p{L}\\p{N}])${k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(t) || (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(k) && t.includes(k.toLowerCase())));
}
