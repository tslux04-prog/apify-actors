import * as cheerio from 'cheerio';

const STOP = new Set(`a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing don down during each few for from further get got had has have having he her here hers him his how i if in into is it its itself just let like ll m many may me might more most much must my new no nor not now of off on once one only or other our ours out over own per re s same she should so some still such t than that the their theirs them then there these they this those through to too under until up us use used using ve very was way we well were what when where which while who whom why will with within without would you your yours
including include includes included looking look looks move moved every everyone everything additional provide provides provided become becomes last make makes made making take takes need needs want wants good great best better way ways many lot different help helps helping even still see find keep give gives given without around across always never often usually really actually simply easily start started work works working thing things however since though another first second two three one able per via etc based set sure know go going come comes back while yet instead
read click learn share menu home search sign log login subscribe cookie cookies privacy policy terms copyright rights reserved skip content next previous page www com http https`.split(/\s+/));
const NOISE = 'script,style,noscript,template,svg,iframe,nav,footer,aside,form,[role="navigation"],[role="banner"],[role="contentinfo"],[aria-hidden="true"],[hidden],[class*="cookie" i]';

export function readPage(html, url) {
    const $ = cheerio.load(html);
    const schema = new Set();
    $('script[type="application/ld+json"]').each((_, el) => { try { const walk = (n) => { if (Array.isArray(n)) n.forEach(walk); else if (n && typeof n === 'object') { [n['@type']].flat().filter((t) => typeof t === 'string').forEach((t) => schema.add(t)); Object.values(n).forEach(walk); } }; walk(JSON.parse($(el).text())); } catch { /* invalid */ } });
    const title = $('head title').first().text().trim() || null;
    const description = $('meta[name="description"]').attr('content')?.trim() || null;
    $(NOISE).remove();
    const headings = $('h1,h2,h3').toArray().map((h) => ({ level: Number(h.tagName[1]), text: $(h).text().replace(/\s+/g, ' ').trim() })).filter((h) => h.text);
    const main = $('main, article').toArray().map((e) => $(e)).sort((a, b) => b.text().length - a.text().length)[0];
    const root = main && main.text().length > $('body').text().length * 0.3 ? main : $('body');
    // Block ends become sentence ends, so phrases never run across two blocks.
    root.find('p,li,h1,h2,h3,h4,h5,h6,td,th,div,br,dt,dd').after(' . ');
    const text = root.text().replace(/\s+/g, ' ');
    return { url, title, description, headings, text, words: (text.match(/[\p{L}\p{N}]+/gu) ?? []).length, images: root.find('img').length, lists: root.find('ul,ol').length, tables: root.find('table').length, schemaTypes: [...schema] };
}

const stem = (w) => (w.length > 4 && /[^s]s$/.test(w) && !/(us|is)$/.test(w) ? w.slice(0, -1) : w);
/** One to three word phrases with their count. Phrases neither start nor end with a filler word. */
export function phrases(text) {
    const count = new Map();
    for (const part of text.toLowerCase().replace(/(?<=\p{L})-(?=\p{L})/gu, ' ').split(/[.!?;:()"“”|,\n]+/)) {
        const w = (part.match(/[\p{L}\p{N}][\p{L}\p{N}'’+#-]*/gu) ?? []).map((x) => stem(x.replace(/['’]s?$/, '')));
        for (let i = 0; i < w.length; i++) {
            for (let n = 1; n <= 3 && i + n <= w.length; n++) {
                const g = w.slice(i, i + n);
                if (STOP.has(g[0]) || STOP.has(g[n - 1]) || g.some((x) => /^\d+$/.test(x)) || (n === 1 && g[0].length < 3)) continue;
                const k = g.join(' ');
                count.set(k, (count.get(k) ?? 0) + 1);
            }
        }
    }
    return count;
}

export function gaps(mine, others, { limit = 40 } = {}) {
    const own = phrases(`${mine.text} . ${mine.title ?? ''}`);
    const theirs = others.map((o) => phrases(`${o.text} . ${o.title ?? ''}`));
    const need = Math.max(2, Math.ceil(others.length / 2));
    const all = new Set(theirs.flatMap((m) => [...m.keys()]));
    const rows = [];
    for (const p of all) {
        const used = theirs.filter((m) => (m.get(p) ?? 0) >= 1);
        if (used.length < Math.min(need, others.length)) continue;
        const avg = theirs.reduce((n, m) => n + (m.get(p) ?? 0), 0) / others.length;
        if (avg < 1) continue;
        const me = own.get(p) ?? 0;
        if (me >= avg / 3) continue;
        const inHeadings = others.filter((o) => o.headings.some((h) => [...phrases(h.text).keys()].includes(p))).length;
        rows.push({ phrase: p, usedByCompetitors: used.length, averageUses: Math.round(avg * 10) / 10, yourUses: me, inCompetitorHeadings: inHeadings, weight: used.length * Math.log2(1 + avg) * p.split(' ').length ** 1.2 * (1 + inHeadings / others.length) });
    }
    rows.sort((a, b) => b.weight - a.weight);
    // Keep "email marketing tool" and drop its parts when they add no uses.
    const kept = [];
    for (const r of rows) if (!kept.some((k) => k.phrase.includes(r.phrase) && r.averageUses <= k.averageUses * 1.3)) kept.push(r);
    return kept.slice(0, limit).map(({ weight, ...r }) => r);
}

const QUESTION = /\?$|^(how|what|why|when|where|which|who|can|does|do|is|are|should)\b/i;
export function analyse(mine, others, { keyword } = {}) {
    const avg = (f) => Math.round(others.reduce((n, o) => n + f(o), 0) / others.length);
    const ownTerms = phrases(mine.headings.map((h) => h.text).join(' . '));
    const covered = (h) => { const t = [...phrases(h).keys()].filter((k) => !k.includes(' ')); return t.length > 0 && t.filter((k) => ownTerms.has(k)).length / t.length >= 0.6; };
    const heads = others.flatMap((o) => o.headings.filter((h) => h.level > 1).map((h) => ({ heading: h.text, url: o.url })));
    const said = new Set();
    const missingHeadings = heads.filter((h) => h.heading.length > 5 && h.heading.length < 140 && !covered(h.heading) && !said.has(h.heading.toLowerCase()) && said.add(h.heading.toLowerCase()));
    const k = keyword?.toLowerCase().trim();
    const has = (s) => (k ? String(s ?? '').toLowerCase().includes(k) : null);
    const stats = (p) => ({ words: p.words, headings: p.headings.length, images: p.images, lists: p.lists, tables: p.tables, structuredData: p.schemaTypes });
    const schemas = [...new Set(others.flatMap((o) => o.schemaTypes))].map((t) => ({ type: t, competitors: others.filter((o) => o.schemaTypes.includes(t)).length })).filter((s) => !mine.schemaTypes.includes(s.type) && s.competitors >= Math.ceil(others.length / 2));
    return {
        yourPage: { url: mine.url, title: mine.title, ...stats(mine) }, competitorAverage: { words: avg((o) => o.words), headings: avg((o) => o.headings.length), images: avg((o) => o.images), lists: avg((o) => o.lists), tables: avg((o) => o.tables) },
        missingPhrases: gaps(mine, others), missingQuestions: missingHeadings.filter((h) => QUESTION.test(h.heading)).slice(0, 20), missingSections: missingHeadings.filter((h) => !QUESTION.test(h.heading)).slice(0, 30), missingStructuredData: schemas,
        keyword: k ? { keyword, inYourTitle: has(mine.title), inYourH1: mine.headings.filter((h) => h.level === 1).some((h) => has(h.text)), inYourDescription: has(mine.description), yourUses: mine.text.toLowerCase().replace(/(?<=\p{L})-(?=\p{L})/gu, ' ').split(k).length - 1, competitorAverageUses: avg((o) => o.text.toLowerCase().replace(/(?<=\p{L})-(?=\p{L})/gu, ' ').split(k).length - 1), competitorsWithItInTitle: others.filter((o) => has(o.title)).length } : null,
        competitors: others.map((o) => ({ url: o.url, title: o.title, ...stats(o) })),
    };
}
