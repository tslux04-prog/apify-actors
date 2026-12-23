import * as cheerio from 'cheerio';
import { BOT, getPage, isAllowed, loadRobots, normalizeUrl } from './web.js';

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const FILE = /\.(pdf|zip|png|jpe?g|gif|svg|webp|avif|ico|mp[34]|webm|xml|rss|dmg|exe|msi|gz|tar|txt|json|css|js|woff2?)$/i;

export function linksIn(html, base) {
    const $ = cheerio.load(html);
    return $('a[href]').toArray().flatMap((a) => { try { const u = new URL($(a).attr('href'), base); u.hash = ''; return /^https?:$/.test(u.protocol) ? [u.href] : []; } catch { return []; } });
}

async function sitemapUrls(robots, origin, limit) {
    const queue = robots.sitemaps.length ? robots.sitemaps.slice(0, 5) : [`${origin}/sitemap.xml`];
    const out = [];
    for (let n = 0; queue.length && n < 10 && out.length < limit; n++) {
        const r = await getPage(queue.shift(), { accept: 'application/xml' });
        if (!r.ok) continue;
        const locs = [...r.body.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/g)].map((m) => m[1].replaceAll('&amp;', '&'));
        if (/<sitemapindex/.test(r.body)) queue.push(...locs); else out.push(...locs);
    }
    return out.slice(0, limit * 5);
}

/** Reads pages of one website, breadth first, one request at a time, only below the start path. */
export async function* crawl(input, { maxPages, useSitemap = true, onlyBelowStart = true, onSkip = () => {} }) {
    const start = normalizeUrl(input);
    if (!start) throw new Error('not a valid website address');
    let { origin } = new URL(start);
    let robots = await loadRobots(origin);
    if (robots.unreachable) throw new Error('website could not be reached');
    const allowed = (u) => { const x = new URL(u); return isAllowed(robots, BOT, x.pathname + x.search); };
    if (!allowed(start)) throw new Error('robots.txt of the site does not allow this page');
    const first = await getPage(start);
    if (!first.ok) throw new Error(first.error ?? `HTTP ${first.status}`);
    const at = new URL(first.url);
    if (at.origin !== origin) { origin = at.origin; robots = await loadRobots(origin); }
    // "/docs/intro" limits to "/docs/". A start page stays unlimited.
    const prefix = onlyBelowStart && new URL(start).pathname !== '/' ? at.pathname.replace(/[^/]*$/, '') : '/';
    const wanted = (u) => { try { const x = new URL(u); return x.origin === origin && x.pathname.startsWith(prefix) && !FILE.test(x.pathname); } catch { return false; } };
    const key = (u) => u.replace(/\/$/, '');
    const seen = new Set([key(start), key(first.url)]);
    const queue = [];
    const add = (list) => { for (const u of list) if (wanted(u) && !seen.has(key(u)) && allowed(u)) { seen.add(key(u)); queue.push(u); } };
    const isHtml = (p) => /html/.test(p.headers['content-type'] ?? 'text/html');
    if (!isHtml(first)) throw new Error('the address does not return an HTML page');
    add(linksIn(first.body, first.url));
    if (useSitemap) add(await sitemapUrls(robots, origin, maxPages));
    yield first;
    for (let n = 1; n < maxPages && queue.length;) {
        const url = queue.shift();
        await sleep(200);
        const p = await getPage(url);
        if (!p.ok || !isHtml(p) || !wanted(p.url) || (key(p.url) !== key(url) && seen.has(key(p.url)))) { onSkip(url, p); continue; }
        seen.add(key(p.url));
        add(linksIn(p.body, p.url));
        n++;
        yield p;
    }
}
