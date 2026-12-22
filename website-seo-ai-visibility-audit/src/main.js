import { Actor, log } from 'apify';
import { auditPage, pageLinks, readPageSpeed } from './audit.js';
import { BOT, getPage, isAllowed, loadRobots, normalizeUrl } from './web.js';

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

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

async function auditSite(input, { maxPages, key }) {
    const start = normalizeUrl(input);
    if (!start) throw new Error('not a valid website address');
    const { origin: firstOrigin } = new URL(start);
    let robots = await loadRobots(firstOrigin);
    if (robots.unreachable) throw new Error('website could not be reached');
    const allowed = (u) => { const x = new URL(u); return isAllowed(robots, BOT, x.pathname + x.search); };
    if (!allowed(start)) throw new Error('robots.txt of the site does not allow this page');
    const first = await getPage(start);
    if (!first.ok) throw new Error(first.error ?? `HTTP ${first.status}`);
    const { origin } = new URL(first.url);
    if (origin !== firstOrigin) robots = await loadRobots(origin);

    const [llms, sitemap] = await Promise.all([
        getPage(`${origin}/llms.txt`, { accept: 'text/plain', timeout: 10000 }),
        robots.sitemaps.length ? null : getPage(`${origin}/sitemap.xml`, { accept: 'application/xml', timeout: 10000 }),
    ]);
    const site = { robots, llmsTxtFound: llms.ok && !/^\s*</.test(llms.body) && llms.body.trim().length > 0, sitemapFound: robots.sitemaps.length > 0 || Boolean(sitemap?.ok && /<(urlset|sitemapindex)/.test(sitemap.body)) };

    const done = new Set([start, first.url]);
    const queue = pageLinks(first.body, first.url);
    let page = first;
    let saved = 0;
    while (page) {
        if (page.ok && /html/.test(page.headers['content-type'] ?? 'text/html')) {
            const row = { site: input, ...auditPage(page, site) };
            if (key) row.pageSpeed = await pageSpeed(page.url, key);
            await Actor.pushData({ ...row, checkedAt: new Date().toISOString() });
            saved++;
        }
        page = null;
        while (saved < maxPages && queue.length && !page) {
            const next = queue.shift();
            if (done.has(next) || !allowed(next)) continue;
            done.add(next);
            await sleep(300);
            const p = await getPage(next);
            if (p.ok && new URL(p.url).origin === origin && (p.url === next || !done.has(p.url))) { done.add(p.url); page = p; }
        }
    }
    if (!saved) throw new Error('the address does not return an HTML page');
    return saved;
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const sites = [...new Set((input.websites ?? []).map((s) => String(typeof s === 'string' ? s : s?.url ?? '').trim()).filter(Boolean))];
if (!sites.length) throw new Error('Add at least one website, for example "nodejs.org".');
const maxPages = Math.min(Math.max(Number(input.maxPagesPerSite ?? 5), 1), 100);
const failed = [];
let saved = 0;
const queue = [...sites];
await Promise.all(Array.from({ length: Math.min(4, sites.length) }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
        try {
            const n = await auditSite(s, { maxPages, key: input.pageSpeedApiKey });
            saved += n;
            log.info(`${s}: ${n} page(s) audited`);
        } catch (e) {
            failed.push({ website: s, reason: e.message });
            log.warning(`${s}: ${e.message} (not charged)`);
        }
    }
}));
await Actor.setValue('FAILED', failed);
const summary = `${saved} pages audited, ${failed.length} websites failed (listed in the FAILED record, not charged).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
