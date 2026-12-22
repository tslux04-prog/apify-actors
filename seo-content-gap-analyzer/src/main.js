import { Actor, log } from 'apify';
import { analyse, readPage } from './gap.js';
import { BOT, getPage, isAllowed, loadRobots, normalizeUrl } from './web.js';

async function load(input) {
    const url = normalizeUrl(input);
    if (!url) throw new Error('not a valid address');
    const u = new URL(url);
    const robots = await loadRobots(u.origin);
    if (robots.unreachable) throw new Error('website could not be reached');
    if (!isAllowed(robots, BOT, u.pathname + u.search)) throw new Error('robots.txt of the site does not allow this page');
    const p = await getPage(url);
    if (!p.ok) throw new Error(p.error ?? `HTTP ${p.status}`);
    const page = readPage(p.body, p.url);
    if (page.words < 50) throw new Error('almost no text in the HTML. The page may need JavaScript');
    return page;
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const list = [...new Set((input.competitorUrls ?? []).map((s) => String(s).trim()).filter(Boolean))].slice(0, 10);
if (!input.yourUrl || list.length < 2) throw new Error('Add your page and at least two competitor pages.');
const failed = [];
const mine = await load(input.yourUrl).catch((e) => { throw new Error(`Your page ${input.yourUrl}: ${e.message}`); });
const others = (await Promise.all(list.map((u) => load(u).catch((e) => { failed.push({ url: u, reason: e.message }); log.warning(`${u}: ${e.message}`); return null; })))).filter(Boolean);
if (others.length < 2) throw new Error(`Only ${others.length} competitor page(s) could be read. At least two are needed. Nothing was charged for the result.`);
await Actor.pushData({ ...analyse(mine, others, { keyword: input.keyword }), pagesNotRead: failed, checkedAt: new Date().toISOString() });
const summary = `Compared with ${others.length} competitor pages, ${failed.length} could not be read.`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
