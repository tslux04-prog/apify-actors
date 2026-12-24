import { Actor, log } from 'apify';
import { PAGE, readPage } from './api.js';
import { searcher } from './english.js';
import { FAILURES, toFailure } from './failures.js';
import { RECALLS, toRecall } from './recalls.js';
import { affordable, openTracker } from './tracker.js';

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.FOODSAFETY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the FOODSAFETY_KEY environment variable (secret).');
const wantedItems = Math.min(Number(input.maxItems ?? 100), 20000);
const maxItems = affordable(wantedItems);
if (maxItems < wantedItems) log.warning(`The spending limit of this run allows ${maxItems} rows, so it stops there.`);
const search = searcher(input.keyword);
if (search.korean) log.info(`Searching for "${input.keyword}" and ${search.korean}`);
const note = search.known ? '' : ` No Korean word is known for "${input.keyword}", so only that spelling was searched. If results are missing, use the Korean word.`;
const wanted = (r) => search.matches(r) && (!input.registeredDate || String(r.registeredAt).startsWith(input.registeredDate));

/** Recalls arrive newest first, so reading stops at the limit. */
async function recalls(limit) {
    const extra = input.registeredDate ? `/CRET_DTM=${String(input.registeredDate).replaceAll('-', '')}` : '';
    const found = [];
    for (let start = 1; found.length < limit; start += PAGE) {
        const { items, total } = await readPage(key, RECALLS, start, extra);
        found.push(...items.map(toRecall).filter(search.matches));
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
const what = ['inspectionFailures', 'both'].includes(input.dataType) ? input.dataType : 'recalls';
// With "only new and changed" every record is compared. There are only a few hundred.
const limit = input.onlyNew ? Infinity : maxItems;
let rows;
// One list after the other: the API refuses a second request while the first is open.
if (input.dataType === 'inspectionFailures') rows = await failures(limit);
else if (input.dataType === 'both') rows = [...await recalls(limit), ...await failures(limit)].sort(newestFirst).slice(0, limit);
else rows = await recalls(limit);
let saved = rows.length;
if (input.onlyNew) {
    const id = (r) => (r.recordType === 'recall' ? `recall|${r.recallId}` : ['failure', r.productReportNumber, r.barcode, r.productName, r.failedTestItemKo, r.resultKo, r.registeredAt].join('|'));
    const tracker = await openTracker('korea-food-safety-seen', { ...input, dataType: what }, { maxItems, id, watch: ['recallGradeKo', 'recallReasonKo'] });
    tracker.save(tracker.take(rows));
    saved = await tracker.finish();
} else for (let i = 0; i < rows.length; i += 1000) await Actor.pushData(rows.slice(i, i + 1000));
const nothing = input.onlyNew ? 'Nothing new or changed since the last run with these filters.' : 'Nothing matches these filters.';
const summary = (saved ? `${saved} ${input.onlyNew ? 'new or changed ' : ''}records saved.` : nothing) + note;
log.info(summary);
await Actor.exit({ statusMessage: summary });
