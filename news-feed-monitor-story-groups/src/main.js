import { createHash } from 'node:crypto';
import { Actor, log } from 'apify';
import { discover, group, keywordHits, parseFeed } from './feeds.js';
import { getPage, normalizeUrl } from './web.js';

const XML = { accept: 'application/rss+xml,application/atom+xml,application/xml;q=0.9,text/html;q=0.5' };
async function readFeed(input) {
    const url = normalizeUrl(input);
    if (!url) throw new Error('not a valid address');
    let r = await getPage(url, XML);
    if (!r.ok) throw new Error(r.error ?? `HTTP ${r.status}`);
    let feed = parseFeed(r.body, r.url);
    if (!feed) {
        const found = discover(r.body, r.url);
        if (!found) throw new Error('no RSS or Atom feed found at this address');
        r = await getPage(found, XML);
        feed = r.ok ? parseFeed(r.body, r.url) : null;
        if (!feed) throw new Error(`the feed ${found} could not be read`);
    }
    return { feedUrl: r.url, source: feed.title ?? new URL(r.url).hostname, items: feed.items.filter((i) => i.title && i.url) };
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const feeds = [...new Set((input.feeds ?? []).map((s) => String(s).trim()).filter(Boolean))];
if (!feeds.length) throw new Error('Add at least one feed or website address.');
const keywords = (input.keywords ?? []).map((k) => String(k).trim()).filter(Boolean);
const max = Math.min(Number(input.maxItems ?? 100), 10000);
const failed = [];
const queue = [...feeds];
let items = [];
await Promise.all(Array.from({ length: Math.min(8, feeds.length) }, async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
        try { const r = await readFeed(f); items.push(...r.items.map((i) => ({ ...i, source: r.source, feedUrl: r.feedUrl }))); log.info(`${f}: ${r.items.length} items`); } catch (e) { failed.push({ feed: f, reason: e.message }); log.warning(`${f}: ${e.message}`); }
    }
}));
const seenUrl = new Set();
items = items.filter((i) => !seenUrl.has(i.url) && seenUrl.add(i.url)).sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')));
if (input.maxAgeHours) items = items.filter((i) => i.publishedAt && Date.now() - new Date(i.publishedAt) <= input.maxAgeHours * 36e5);

// Groups are built before the filters, so "reported by" counts every feed.
const groups = group(items);
const id = (s) => createHash('sha1').update(s).digest('hex').slice(0, 16);
const rows = groups.flatMap((g) => {
    const members = g.map((i) => items[i]);
    const sources = [...new Set(members.map((m) => m.source))];
    const storyId = id(members.at(-1).url);
    return members.map((m, n) => ({ title: m.title, url: m.url, source: m.source, publishedAt: m.publishedAt, summary: m.summary && m.summary.length > 300 ? `${m.summary.slice(0, 297)}…` : m.summary, matchedKeywords: keywordHits(m, keywords), categories: m.categories.slice(0, 10), storyId, storySources: sources.length, alsoReportedBy: members.filter((x) => x.source !== m.source).slice(0, 10).map((x) => ({ source: x.source, title: x.title, url: x.url })), isNewestOfStory: n === 0, feedUrl: m.feedUrl }));
}).filter((r) => (!keywords.length || r.matchedKeywords.length) && r.storySources >= Number(input.minSources ?? 1) && (!input.oneRowPerStory || r.isNewestOfStory));
rows.sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')));

let out = rows;
let store;
let known = {};
let firstRun = false;
const monitor = String(input.monitorName ?? 'default').toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'default';
if (input.onlyNew) {
    store = await Actor.openKeyValueStore(`news-monitor-${monitor}`);
    const saved = await store.getValue('SEEN');
    firstRun = !saved;
    known = saved ?? {};
    out = rows.filter((r) => !known[id(r.url)]);
}
out = out.slice(0, max);
if (out.length) await Actor.pushData(out);
if (store) {
    const now = Date.now();
    // The first run is the baseline: older items beyond the limit must not show up as new later.
    // Known items still in a feed are refreshed, so they do not expire and come back.
    for (const r of rows) if (firstRun || known[id(r.url)]) known[id(r.url)] = now;
    for (const r of out) known[id(r.url)] = now;
    await store.setValue('SEEN', Object.fromEntries(Object.entries(known).filter(([, t]) => now - t < 60 * 864e5)));
}
await Actor.setValue('FAILED', failed);
if (failed.length === feeds.length) throw new Error(`None of the feeds could be read. First problem: ${failed[0].reason}`);
const summary = `${out.length} news items saved from ${feeds.length - failed.length} feeds, ${failed.length} feeds failed.`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
