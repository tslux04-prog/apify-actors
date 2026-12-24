import { Actor, log } from 'apify';
import { bills } from './bills.js';
import { committeeKo, partyKo, resultKo } from './english.js';
import { topicKo } from './laws.js';
import { memberNameKo, members } from './members.js';
import { voteResults } from './tallies.js';
import { affordable, openTracker } from './tracker.js';
import { votes } from './votes.js';

const WHAT = { bills, voteResults, memberVotes: votes, members };

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.ASSEMBLY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the ASSEMBLY_KEY environment variable (secret).');
// Without this field the Actor returns bills, as it did before the other data was added.
const what = WHAT[input.dataType] ? input.dataType : 'bills';
const wantedItems = Number(input.maxItems ?? 100);
const maxItems = affordable(wantedItems);
if (maxItems < wantedItems) log.warning(`The spending limit of this run allows ${maxItems} rows, so it stops there.`);

// The Assembly's search knows Korean words only.
const korean = { billName: topicKo(input.billName), committee: committeeKo(input.committee), result: resultKo(input.result), party: partyKo(input.party), proposer: what === 'bills' ? await memberNameKo(input.proposer?.trim(), key) : { word: '', known: true } };
const notes = Object.entries(korean).filter(([, v]) => !v.known).map(([name, v]) => `${name} "${v.word}" could not be translated, so it was searched as written. If results are missing, use the Korean word.`);
const translated = Object.entries(korean).filter(([name, v]) => v.known && v.word && v.word !== String(input[name]).trim());
if (translated.length) log.info(`Searching in Korean: ${translated.map(([name, v]) => `${name} ${v.word}`).join(', ')}`);
notes.forEach((n) => log.warning(n));

const track = input.onlyNew ? (options) => openTracker('korea-assembly-seen', { ...input, dataType: what }, { ...options, ignore: ['addDetails', 'maxBills'] }) : null;
const saved = await WHAT[what]({ ...input, maxItems, ...Object.fromEntries(Object.entries(korean).map(([name, v]) => [name, v.word])) }, key, track);
const nothing = track ? 'Nothing new or changed since the last run with these filters.' : 'Nothing matches these filters.';
const summary = [saved ? `${saved} rows saved (${what}${track ? ', new and changed only' : ''}).` : nothing, ...notes].join(' ');
log.info(summary);
await Actor.exit({ statusMessage: summary });
