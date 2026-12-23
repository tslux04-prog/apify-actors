import { Actor, log } from 'apify';
import { addSiteFindings, auditPage, readPageSpeed } from './audit.js';
import { crawl } from './crawl.js';
import { linkCollector, problemRow, problemsOn } from './problems.js';
import { getPage, loadRobots } from './web.js';

async function pageSpeed(url, key) {
    const q = new URLSearchParams({ url, strategy: 'mobile', key });
    for (const c of ['performance', 'accessibility', 'best-practices', 'seo']) q.append('category', c);
    try {
        const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(90000) });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error?.message?.slice(0, 200) ?? `HTTP ${res.status}`);
        return readPageSpeed(body);
    } catch (e) {
        log.warning(`PageSpeed data for ${url} is missing: ${e.message}`);
        return null;
    }
}

async function siteFacts(origin) {
    const robots = await loadRobots(origin);
    const [llms, sitemap] = await Promise.all([
        getPage(`${origin}/llms.txt`, { accept: 'text/plain', timeout: 10000 }),
        robots.sitemaps.length ? null : getPage(`${origin}/sitemap.xml`, { accept: 'application/xml', timeout: 10000 }),
    ]);
    return { robots, llmsTxtFound: llms.ok && !/^\s*</.test(llms.body) && llms.body.trim().length > 0, sitemapFound: robots.sitemaps.length > 0 || Boolean(sitemap?.ok && /<(urlset|sitemapindex)/.test(sitemap.body)) };
}

async function checkSite(site, { report, maxPages, checkLinks, key, ...linkOptions }) {
    const links = linkCollector(linkOptions);
    const rows = [];
    const titles = new Map();
    let facts;
    let pages = 0;
    for await (const p of crawl(site, { maxPages })) {
        pages++;
        facts ??= await siteFacts(new URL(p.url).origin);
        const row = { site, ...auditPage(p, facts) };
        if (row.title) titles.set(row.title, [...(titles.get(row.title) ?? []), p.url]);
        if (report === 'pages') rows.push(row);
        if (checkLinks) links.add(p.body, p.url);
    }
    log.info(`${site}: ${pages} pages read${checkLinks ? ', checking their links' : ''}`);
    const found = await links.test();
    const checkedAt = new Date().toISOString();
    if (report === 'links') {
        const sameTitle = [...titles].filter(([, l]) => l.length > 1).slice(0, 20).map(([title, l]) => ({ title, pages: l.slice(0, 10) }));
        await Actor.pushData([{ type: 'summary', site, pagesRead: pages, addressesChecked: found.checked, results: found.count, couldNotVerify: found.unverified.slice(0, 100), pagesWithSameTitle: sameTitle, checkedAt }, ...found.problems.map((p) => problemRow(site, p))]);
        return { pages, problems: found.problems.length };
    }
    for (const row of rows) {
        const full = addSiteFindings(row, problemsOn(found.problems, row.url), titles.get(row.title)?.length ?? 0);
        if (!checkLinks) { full.brokenLinks = null; full.linkProblems = null; }
        if (key) full.pageSpeed = await pageSpeed(row.url, key);
        await Actor.pushData({ ...full, checkedAt });
    }
    return { pages, problems: found.problems.length };
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const sites = [...new Set((input.websites ?? []).map((s) => String(typeof s === 'string' ? s : s?.url ?? '').trim()).filter(Boolean))];
if (!sites.length) throw new Error('Add at least one website, for example "nodejs.org".');
const report = input.report ?? 'pages';
if (!['pages', 'links'].includes(report)) throw new Error(`Unknown report "${report}".`);
const options = {
    report, maxPages: Math.min(Math.max(Number(input.maxPagesPerSite ?? 5), 1), 2000), checkLinks: report === 'links' || input.checkLinks !== false,
    checkExternal: input.checkExternal !== false, includeRedirects: input.includeRedirects !== false, key: input.pageSpeedApiKey,
};
const failed = [];
const total = { pages: 0, problems: 0 };
const queue = [...sites];
await Promise.all(Array.from({ length: Math.min(3, sites.length) }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
        try {
            const r = await checkSite(s, options);
            total.pages += r.pages;
            total.problems += r.problems;
            log.info(`${s}: ${r.pages} pages, ${r.problems} link problems`);
        } catch (e) {
            failed.push({ website: s, reason: e.message });
            log.warning(`${s}: ${e.message} (not charged)`);
        }
    }
}));
await Actor.setValue('FAILED', failed);
const summary = `${total.pages} pages checked, ${total.problems} link problems found. ${failed.length} websites failed (listed in the FAILED record, not charged).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
