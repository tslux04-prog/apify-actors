import { Actor, log } from 'apify';
import { listings } from './listings.js';
import { notices } from './notices.js';
import { rankings } from './rankings.js';
import { auctionResults } from './results.js';
import { comparer, soldHistory, soldPrices } from './sold.js';

async function listingsWithPrices(input, serviceKey) {
    const propertyType = input.propertyType ?? 'realEstate';
    if (!input.addSimilarSales || propertyType === 'movable') {
        if (input.addSimilarSales) log.info('Past prices are added to real estate and vehicles only.');
        return listings(input, serviceKey);
    }
    let add;
    try {
        add = comparer(await soldHistory(serviceKey, propertyType));
    } catch (e) {
        log.warning(`Past prices are not available now: ${e.message}. Listings are saved without them.`);
        add = (r) => ({ ...r, similarSales: null });
    }
    return listings(input, serviceKey, add);
}

const WHAT = { auctionResults, listings: listingsWithPrices, soldPrices, notices, rankings };

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const serviceKey = process.env.ONBID_SERVICE_KEY || process.env.DATA_GO_KR_KEY;
if (!serviceKey) throw new Error('Actor owner setup missing: set the ONBID_SERVICE_KEY environment variable (secret).');
// Without this field the Actor does what it did before the other data was added.
const what = WHAT[input.dataType] ? input.dataType : 'auctionResults';
const saved = await WHAT[what](input, serviceKey);
const summary = saved ? `${saved} rows saved (${what}).` : 'Nothing matches these filters.';
log.info(summary);
await Actor.exit({ statusMessage: summary });
