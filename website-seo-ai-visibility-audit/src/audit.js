import * as cheerio from 'cheerio';
import { isAllowed } from './web.js';

// What each crawler is used for decides what blocking it costs.
export const BOTS = [
    ['Googlebot', 'search'], ['Bingbot', 'search'], ['Applebot', 'search'],
    ['OAI-SearchBot', 'ai_search'], ['ChatGPT-User', 'ai_search'], ['Claude-SearchBot', 'ai_search'], ['Claude-User', 'ai_search'], ['PerplexityBot', 'ai_search'], ['Perplexity-User', 'ai_search'],
    ['GPTBot', 'ai_training'], ['ClaudeBot', 'ai_training'], ['Google-Extended', 'ai_training'], ['Applebot-Extended', 'ai_training'], ['CCBot', 'ai_training'], ['meta-externalagent', 'ai_training'],
];
export const botAccess = (robots, path) => BOTS.map(([bot, purpose]) => ({ bot, purpose, allowed: isAllowed(robots, bot, path) }));

const WEIGHT = { high: 15, medium: 6, low: 2 };
const words = (s) => (s.match(/[\p{L}\p{N}]+/gu) ?? []).length;

const ORDER = ['high', 'medium', 'low'];

/** Scores and the issue list, worst first. */
export function scored(issues) {
    const score = (areas) => Math.max(0, 100 - issues.filter((i) => areas.includes(i.area)).reduce((n, i) => n + WEIGHT[i.severity] * (i.severity === 'high' ? 2 : 1), 0));
    return { seoScore: score(['seo', 'speed', 'links']), aiVisibilityScore: score(['ai']), issues: [...issues].sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity)) };
}

/** Adds what only a look at the whole website shows: links that do not work and titles used twice. */
export function addSiteFindings(row, linkProblems, pagesWithSameTitle) {
    const issues = [...row.issues];
    const count = (list) => linkProblems.filter((p) => list.includes(p.problem)).length;
    const [broken, home, redirects] = [count(['broken', 'invalid']), count(['redirects_to_home']), count(['redirect_chain', 'moved_permanently'])];
    if (broken) issues.push({ area: 'links', severity: 'high', code: 'broken_links', message: `${broken} link(s), image(s) or file(s) on this page do not work.` });
    if (home) issues.push({ area: 'links', severity: 'medium', code: 'links_lost_target', message: `${home} link(s) end on a start page because their target is gone.` });
    if (redirects) issues.push({ area: 'links', severity: 'low', code: 'links_redirected', message: `${redirects} link(s) point to an old address and are redirected.` });
    if (pagesWithSameTitle > 1) issues.push({ area: 'seo', severity: 'low', code: 'title_duplicate', message: `${pagesWithSameTitle} of the pages read have this title.` });
    return { ...row, ...scored(issues), brokenLinks: broken, linkProblems: linkProblems.slice(0, 50) };
}

export function auditPage(page, { robots, sitemapFound, llmsTxtFound }) {
    const $ = cheerio.load(page.body);
    const u = new URL(page.url);
    const issues = [];
    const add = (area, severity, code, message) => issues.push({ area, severity, code, message });
    const meta = (n) => $(`meta[name="${n}"],meta[property="${n}"]`).first().attr('content')?.trim() || null;

    const title = $('head title').first().text().trim() || null;
    const description = meta('description');
    const h1 = $('h1').map((_, e) => $(e).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean);
    const canonicalRaw = $('link[rel="canonical"]').attr('href')?.trim() || null;
    let canonical = null;
    try { canonical = canonicalRaw && new URL(canonicalRaw, page.url).href; } catch { add('seo', 'medium', 'canonical_invalid', `The canonical link "${canonicalRaw}" is not a valid address.`); }
    const robotsMeta = `${meta('robots') ?? ''},${page.headers['x-robots-tag'] ?? ''}`.toLowerCase();
    const noindex = /noindex|\bnone\b/.test(robotsMeta);
    const schemaTypes = new Set();
    let badJsonLd = 0;
    $('script[type="application/ld+json"]').each((_, el) => {
        try {
            const walk = (n) => {
                if (Array.isArray(n)) { n.forEach(walk); return; }
                if (!n || typeof n !== 'object') return;
                [n['@type']].flat().filter((t) => typeof t === 'string').forEach((t) => schemaTypes.add(t));
                Object.values(n).forEach(walk);
            };
            walk(JSON.parse($(el).text()));
        } catch { badJsonLd++; }
    });
    const images = $('img').length;
    const imagesWithoutAlt = $('img:not([alt])').length;
    const lang = $('html').attr('lang')?.trim() || null;
    const viewport = meta('viewport');
    const og = { title: meta('og:title'), description: meta('og:description'), image: meta('og:image') };
    const hreflang = $('link[rel="alternate"][hreflang]').length;
    const headings = $('h2,h3').length;
    const internalLinks = $('a[href]').filter((_, a) => { try { return new URL($(a).attr('href'), page.url).hostname === u.hostname; } catch { return false; } }).length;
    const scripts = $('script[src]').length;
    $('script,style,noscript,template,svg').remove();
    const wordCount = words($('body').text());
    const needsJs = wordCount < 50 && scripts > 0;
    const access = botAccess(robots, u.pathname + u.search);
    const blocked = (p) => access.filter((b) => b.purpose === p && !b.allowed).map((b) => b.bot);

    if (noindex) add('seo', 'high', 'noindex', 'The page tells search engines not to list it (noindex).');
    if (blocked('search').length) add('seo', 'high', 'search_bots_blocked', `robots.txt blocks ${blocked('search').join(', ')}.`);
    if (u.protocol !== 'https:') add('seo', 'high', 'no_https', 'The page is not served over HTTPS.');
    if (!title) add('seo', 'high', 'title_missing', 'The page has no title.');
    else if (title.length < 15) add('seo', 'low', 'title_short', `The title has only ${title.length} characters.`);
    else if (title.length > 65) add('seo', 'low', 'title_long', `The title has ${title.length} characters and will probably be cut in search results.`);
    if (!description) add('seo', 'medium', 'description_missing', 'The page has no meta description.');
    else if (description.length > 170) add('seo', 'low', 'description_long', `The meta description has ${description.length} characters and will probably be cut.`);
    if (!h1.length) add('seo', 'medium', 'h1_missing', 'The page HTML has no H1 heading.');
    else if (h1.length > 1) add('seo', 'low', 'h1_multiple', `The page has ${h1.length} H1 headings.`);
    if (!canonicalRaw) add('seo', 'low', 'canonical_missing', 'The page has no canonical link.');
    else if (canonical && new URL(canonical).hostname !== u.hostname) add('seo', 'medium', 'canonical_other_site', `The canonical link points to another host: ${canonical}`);
    if (!viewport) add('seo', 'medium', 'viewport_missing', 'No viewport tag, so the page may not fit phone screens.');
    if (!lang) add('seo', 'low', 'lang_missing', 'The html tag has no lang attribute.');
    if (!sitemapFound) add('seo', 'low', 'sitemap_missing', 'No XML sitemap was found in robots.txt or at /sitemap.xml.');
    if (images && imagesWithoutAlt / images > 0.2) add('seo', 'low', 'alt_missing', `${imagesWithoutAlt} of ${images} images have no alt text.`);
    if (!og.title || !og.image) add('seo', 'low', 'social_preview_incomplete', 'The og:title or og:image tag is missing, so shared links look plain.');
    if (page.responseMs > 1500) add('speed', 'medium', 'slow_response', `The server took ${page.responseMs} ms to answer.`);
    if (page.bytes > 1_000_000) add('speed', 'low', 'html_large', `The HTML alone is ${(page.bytes / 1e6).toFixed(1)} MB.`);

    if (blocked('ai_search').length) add('ai', 'high', 'ai_search_blocked', `robots.txt blocks AI search bots, so these assistants cannot read or cite the page: ${blocked('ai_search').join(', ')}.`);
    if (needsJs) add('ai', 'high', 'content_needs_javascript', `The HTML holds only ${wordCount} words before JavaScript runs. Many AI crawlers do not run JavaScript.`);
    else if (wordCount < 150) add('ai', 'medium', 'little_text', `The page has only ${wordCount} words of text to quote.`);
    if (/nosnippet|max-snippet:\s*0/.test(robotsMeta)) add('ai', 'medium', 'nosnippet', 'A nosnippet rule stops search and AI answers from quoting the page.');
    if (badJsonLd) add('ai', 'medium', 'structured_data_invalid', `${badJsonLd} structured data block(s) contain invalid JSON.`);
    if (!schemaTypes.size) add('ai', 'medium', 'structured_data_missing', 'The page has no JSON-LD structured data that says who or what it is about.');
    if (wordCount > 300 && !headings) add('ai', 'low', 'no_subheadings', 'Long text without H2 or H3 headings is harder to quote.');

    return {
        url: page.url, status: page.status, ...scored(issues),
        title, titleLength: title?.length ?? 0, description, descriptionLength: description?.length ?? 0, h1, canonical, language: lang, indexable: !noindex && !blocked('search').includes('Googlebot'),
        wordCount, contentNeedsJavaScript: needsJs, subheadings: headings, internalLinks, images, imagesWithoutAlt, hreflangLinks: hreflang, openGraph: og, structuredDataTypes: [...schemaTypes].slice(0, 40),
        crawlerAccess: Object.fromEntries(access.map((b) => [b.bot, b.allowed])), aiTrainingBotsBlocked: blocked('ai_training'),
        sitemapFound, llmsTxtFound, responseMs: page.responseMs, htmlBytes: page.bytes, compressed: Boolean(page.headers['content-encoding']),
    };
}

/** Google Lighthouse scores and real-visitor speed from a PageSpeed Insights answer. */
export function readPageSpeed(d) {
    const c = d.lighthouseResult?.categories ?? {};
    const pct = (x) => (typeof x?.score === 'number' ? Math.round(x.score * 100) : null);
    const m = d.loadingExperience?.metrics ?? {};
    return {
        lighthouse: { performance: pct(c.performance), accessibility: pct(c.accessibility), bestPractices: pct(c['best-practices']), seo: pct(c.seo) },
        realVisitors: d.loadingExperience?.overall_category ? {
            overall: d.loadingExperience.overall_category, scope: d.loadingExperience.origin_fallback ? 'whole_site' : 'this_page', lcpMs: m.LARGEST_CONTENTFUL_PAINT_MS?.percentile ?? null, inpMs: m.INTERACTION_TO_NEXT_PAINT?.percentile ?? null,
            cls: m.CUMULATIVE_LAYOUT_SHIFT_SCORE ? m.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100 : null,
        } : null,
    };
}
