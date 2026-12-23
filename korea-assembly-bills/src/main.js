import { Actor, log } from 'apify';
import { bills } from './bills.js';
import { members } from './members.js';
import { voteResults } from './tallies.js';
import { votes } from './votes.js';

const WHAT = { bills, voteResults, memberVotes: votes, members };

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.ASSEMBLY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the ASSEMBLY_KEY environment variable (secret).');
// Without this field the Actor returns bills, as it did before the other data was added.
const what = WHAT[input.dataType] ? input.dataType : 'bills';
const saved = await WHAT[what](input, key);
const summary = saved ? `${saved} rows saved (${what}).` : 'Nothing matches these filters.';
log.info(summary);
await Actor.exit({ statusMessage: summary });
