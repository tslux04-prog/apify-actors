import { Actor, log } from 'apify';
import { PAGE, readPage } from './api.js';
import { FAILURES, toFailure } from './failures.js';
import { RECALLS, toRecall } from './recalls.js';

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.FOODSAFETY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the FOODSAFETY_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 100), 20000);
const keyword = (input.keyword ?? '').trim();
const wanted = (r) => (!keyword || JSON.stringify(r).includes(keyword)) && (!input.registeredDate || String(r.registeredAt).startsWith(input.registeredDate));

/** Recalls arrive newest first, so reading stops at the limit. */
async function recalls(limit) {
    const extra = input.registeredDate ? `/CRET_DTM=${String(input.registeredDate).replaceAll('-', '')}` : '';
    const found = [];
    for (let start = 1; found.length < limit; start += PAGE) {
        const { items, total } = await readPage(key, RECALLS, start, extra);
        found.push(...items.map(toRecall).filter((r) => !keyword || JSON.stringify(r).includes(keyword)));
        log.info(`Recalls ${start}-${start + items.length - 1} of ${total}: ${found.length} match`);
        if (!items.length || start + PAGE > total) break;
    }
    return found.slice(0, limit);
}
/** Failures have no fixed order, so all are read and sorted. */
async function failures(limit) {
    const found = [];
    for (let start = 1; start < 200000; start += PAGE) {
        const { items, total } = await readPage(key, FAILURES, start);
        found.push(...items.map(toFailure).filter(wanted));
        if (!items.length || start + PAGE > total) { log.info(`Inspection failures: ${found.length} of ${total} match`); break; }
    }
    return found.sort(newestFirst).slice(0, limit);
}
const newestFirst = (a, b) => String(b.registeredAt ?? '').localeCompare(String(a.registeredAt ?? ''));

// Without this field the Actor returns recalls, as it did before inspection failures were added.
let rows;
if (input.dataType === 'inspectionFailures') rows = await failures(maxItems);
else if (input.dataType === 'both') rows = (await Promise.all([recalls(maxItems), failures(maxItems)])).flat().sort(newestFirst).slice(0, maxItems);
else rows = await recalls(maxItems);
for (let i = 0; i < rows.length; i += 1000) await Actor.pushData(rows.slice(i, i + 1000));
const summary = rows.length ? `${rows.length} records saved.` : 'Nothing matches these filters.';
log.info(summary);
await Actor.exit({ statusMessage: summary });
