import { Actor, log } from 'apify';
import { crawl } from './crawl.js';
import { classify, probeAll, refsIn } from './links.js';

const ADVICE = { broken: 'Remove the link or point it to a working page.', redirects_to_home: 'The target page is gone and visitors land on the start page. Link to a better page.', redirect_chain: 'Link straight to the final address.', moved_permanently: 'Update the link to the new address.', invalid: 'The address is not valid. Fix it.' };
const SEVERITY = { broken: 'high', invalid: 'high', redirects_to_home: 'medium', redirect_chain: 'low', moved_permanently: 'low' };
const RANK = { high: 0, medium: 1, low: 2 };

async function auditSite(site, { maxPages, checkExternal, includeRedirects }) {
    const refs = new Map();
    const titles = new Map();
    let pages = 0;
    let host;
    const note = (r, page) => { if (!refs.has(r.url)) refs.set(r.url, { ...r, pages: new Map() }); const e = refs.get(r.url); if (!e.pages.has(page)) e.pages.set(page, r.text); };
    for await (const p of crawl(site, { maxPages, onlyBelowStart: true })) {
        pages++;
        host ??= new URL(p.url).host;
        const t = p.body.match(/<title[^>]*>([^<]*)/i)?.[1].trim();
        if (t) titles.set(t, [...(titles.get(t) ?? []), p.url]);
        for (const r of refsIn(p.body, p.url)) if (r.invalid || checkExternal || new URL(r.url).host === host) note(r, p.url);
    }
    const urls = [...refs.values()].filter((r) => !r.invalid).map((r) => r.url);
    log.info(`${site}: ${pages} pages read, checking ${urls.length} addresses`);
    const results = await probeAll(urls);
    const count = { ok: 0, unverified: 0 };
    const rows = [];
    const unverified = [];
    for (const r of refs.values()) {
        const res = r.invalid ? null : results.get(r.url);
        const problem = r.invalid ? 'invalid' : classify(res, r.url);
        count[problem] = (count[problem] ?? 0) + 1;
        if (problem === 'unverified') unverified.push({ url: r.url, status: res.status || null, error: res.error ?? null });
        if (!SEVERITY[problem] || (!includeRedirects && SEVERITY[problem] === 'low')) continue;
        rows.push({ type: 'problem', site, problem, severity: SEVERITY[problem], url: r.url, element: r.type, internal: r.invalid ? null : new URL(r.url).host === host, httpStatus: res?.status || null, error: res?.error ?? null, finalUrl: res?.hops.length ? res.finalUrl : null, redirectHops: res?.hops.length ?? 0, foundOnPages: r.pages.size, examples: [...r.pages].slice(0, 10).map(([page, text]) => ({ page, linkText: text })), advice: ADVICE[problem] });
    }
    rows.sort((a, b) => RANK[a.severity] - RANK[b.severity] || b.foundOnPages - a.foundOnPages);
    return [{ type: 'summary', site, pagesRead: pages, addressesChecked: urls.length, results: count, couldNotVerify: unverified.slice(0, 100), pagesWithSameTitle: [...titles].filter(([, l]) => l.length > 1).slice(0, 20).map(([title, l]) => ({ title, pages: l.slice(0, 10) })), checkedAt: new Date().toISOString() }, ...rows];
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const sites = [...new Set((input.websites ?? []).map((s) => String(typeof s === 'string' ? s : s?.url ?? '').trim()).filter(Boolean))];
if (!sites.length) throw new Error('Add at least one website.');
const options = { maxPages: Math.min(Math.max(Number(input.maxPagesPerSite ?? 50), 1), 2000), checkExternal: input.checkExternal !== false, includeRedirects: input.includeRedirects !== false };
const failed = [];
let problems = 0;
for (const s of sites) {
    try { const rows = await auditSite(s, options); await Actor.pushData(rows); problems += rows.length - 1; } catch (e) { failed.push({ website: s, reason: e.message }); log.warning(`${s}: ${e.message} (not charged)`); }
}
await Actor.setValue('FAILED', failed);
const summary = `${problems} link problems on ${sites.length - failed.length} websites. ${failed.length} websites failed (not charged).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
