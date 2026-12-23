import { Actor, log } from 'apify';
import { bikes } from './bikes.js';
import { bookings } from './bookings.js';
import { events } from './events.js';
import { nearest, parsePoint } from './lib.js';
import { places } from './places.js';

const TYPES = { places, bikes, events, bookings };
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.SEOUL_KEY;
if (!key) throw new Error('Actor owner setup missing: set the SEOUL_KEY environment variable (secret).');
const dataType = input.dataType ?? 'places';
if (!TYPES[dataType]) throw new Error(`Unknown data type "${dataType}".`);
const maxItems = Math.min(Number(input.maxItems ?? 200), 20000);
const point = dataType === 'places' ? null : parsePoint(input.near);
const failed = [];

let saved = 0;
const save = async (rows) => { const part = rows.slice(0, maxItems - saved); if (part.length) await Actor.pushData(part); saved += part.length; };
const found = [];
for await (const rows of TYPES[dataType](key, input, log, failed)) {
    // The nearest rows are known only after all pages are read.
    if (point) found.push(...rows); else await save(rows);
    if (saved >= maxItems) break;
}
if (point) await save(nearest(found, point, Number(input.radiusM ?? 1000)));
await Actor.setValue('FAILED', failed);
if (!saved && failed.length) throw new Error(`No place could be read. First reason: ${failed[0].place}: ${failed[0].reason}`);
const summary = saved ? `${saved} rows saved (${dataType}).${failed.length ? ` ${failed.length} places failed (listed in the FAILED record, not charged).` : ''}` : `Nothing matches these filters (${dataType}).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
