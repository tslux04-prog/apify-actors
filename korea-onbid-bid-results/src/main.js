import { Actor, log } from 'apify';
import { listings } from './listings.js';
import { notices } from './notices.js';
import { rankings } from './rankings.js';
import { auctionResults } from './results.js';
import { keywordKo, regionKo } from './english.js';
import { comparer, soldHistory, soldPrices } from './sold.js';
import { affordable, openTracker } from './tracker.js';

async function listingsWithPrices(input, serviceKey, track) {
    const propertyType = input.propertyType ?? 'realEstate';
    if (!input.addSimilarSales || propertyType === 'movable') {
        if (input.addSimilarSales) log.info('Past prices are added to real estate and vehicles only.');
        return listings(input, serviceKey, undefined, track);
    }
    let add;
    try {
        add = comparer(await soldHistory(serviceKey, propertyType));
    } catch (e) {
        log.warning(`Past prices are not available now: ${e.message}. Listings are saved without them.`);
        add = (r) => ({ ...r, similarSales: null });
    }
    return listings(input, serviceKey, add, track);
}

const WHAT = { auctionResults, listings: listingsWithPrices, soldPrices, notices, rankings };

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const serviceKey = process.env.ONBID_SERVICE_KEY || process.env.DATA_GO_KR_KEY;
if (!serviceKey) throw new Error('Actor owner setup missing: set the ONBID_SERVICE_KEY environment variable (secret).');
// Without this field the Actor does what it did before the other data was added.
const what = WHAT[input.dataType] ? input.dataType : 'auctionResults';
const wantedItems = Number(input.maxItems ?? 100);
const maxItems = affordable(wantedItems);
if (maxItems < wantedItems) log.warning(`The spending limit of this run allows ${maxItems} rows, so it stops there.`);

// Onbid knows Korean words only.
const keyword = keywordKo(input.keyword);
const region = regionKo(input.region);
const notes = [];
if (!keyword.known) notes.push(`No Korean word is known for "${keyword.word}", so it was searched as written. If results are missing, use the Korean word.`);
if (region.unknown.length) notes.push(`Place not recognized: ${region.unknown.join(', ')}. Use a province, city or district, or write it in Korean.`);
if (keyword.word !== String(input.keyword ?? '').trim() || region.words.some((w) => !String(input.region).includes(w))) log.info(`Searching in Korean: ${[keyword.word, ...region.words].filter(Boolean).join(', ')}`);
notes.forEach((n) => log.warning(n));

const track = input.onlyNew ? (options) => openTracker('korea-onbid-seen', { ...input, dataType: what }, { ...options, ignore: ['addSimilarSales', 'includePrices'] }) : null;
const saved = await WHAT[what]({ ...input, maxItems, keyword: keyword.word, region: region.words }, serviceKey, track);
const nothing = track ? 'Nothing new or changed since the last run with these filters.' : 'Nothing matches these filters.';
const summary = [saved ? `${saved} rows saved (${what}${track ? ', new and changed only' : ''}).` : nothing, ...notes].join(' ');
log.info(summary);
await Actor.exit({ statusMessage: summary });
