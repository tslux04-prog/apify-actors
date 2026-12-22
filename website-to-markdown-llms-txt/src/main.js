import { Actor, log } from 'apify';
import { chunk, convert, estimateTokens, llmsTxt } from './convert.js';
import { crawl } from './crawl.js';

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const sites = [...new Set((input.startUrls ?? []).map((s) => String(typeof s === 'string' ? s : s?.url ?? '').trim()).filter(Boolean))];
if (!sites.length) throw new Error('Add at least one website address.');
const maxPages = Math.min(Math.max(Number(input.maxPagesPerSite ?? 20), 1), 5000);
const failed = [];
let saved = 0;
const queue = [...sites.entries()];
await Promise.all(Array.from({ length: Math.min(4, sites.length) }, async () => {
    for (let e = queue.shift(); e; e = queue.shift()) {
        const [i, site] = e;
        const pages = [];
        const texts = new Set();
        try {
            for await (const p of crawl(site, { maxPages, useSitemap: input.useSitemap !== false, onlyBelowStart: input.onlyBelowStartPath !== false })) {
                const c = convert(p.body, p.url);
                if (!c.markdown || texts.has(c.markdown)) continue; // empty or the same text under another address
                texts.add(c.markdown);
                pages.push({ url: p.url, title: c.title, description: c.description });
                await Actor.pushData({ url: p.url, ...c, tokens: estimateTokens(c.markdown), ...(input.chunkTokens ? { chunks: chunk(c.markdown, Number(input.chunkTokens)) } : {}), readAt: new Date().toISOString() });
                saved++;
            }
            if (!pages.length) throw new Error('no text found. The site may show its text only with JavaScript');
            await Actor.setValue(sites.length === 1 ? 'llms.txt' : `llms-${i + 1}-${new URL(pages[0].url).hostname}.txt`, llmsTxt(pages, new URL(pages[0].url).origin), { contentType: 'text/plain; charset=utf-8' });
            log.info(`${site}: ${pages.length} pages`);
        } catch (err) { failed.push({ website: site, reason: err.message }); log.warning(`${site}: ${err.message}`); }
    }
}));
await Actor.setValue('FAILED', failed);
const summary = `${saved} pages saved, ${failed.length} websites failed.`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
