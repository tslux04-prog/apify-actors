// Joins bills, plenary votes and lawmakers: party of the proposers, the vote count and how each party voted.
import { log } from 'apify';
import { asmPage, PARTY_EN } from './lib.js';
import { allMembers } from './members.js';
import { SERVICE as TALLIES, toTally } from './tallies.js';
import { toVote, VOTES } from './votes.js';

async function inParallel(items, size, fn) {
    const queue = [...items.entries()];
    const out = new Array(items.length);
    await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { for (let e = queue.shift(); e; e = queue.shift()) out[e[0]] = await fn(e[1]); }));
    return out;
}
const partyName = (ko) => PARTY_EN[ko] ?? ko ?? 'unknown';
export const countBy = (list) => Object.fromEntries(Object.entries(list.reduce((o, k) => { o[k] = (o[k] ?? 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]));

export function byParty(voteRows) {
    const out = {};
    for (const v of voteRows) {
        const p = (out[partyName(v.partyKo)] ??= { yes: 0, no: 0, abstain: 0, absent: 0 });
        if (v.vote) p[v.vote]++;
    }
    return out;
}

/** Party of the lead proposers. Several parties are joined with a comma. Empty when one of the proposers cannot be found, because half an answer would mislead. */
export function leadParty(bill, party, members) {
    const codes = bill.leadProposerMemberCodes;
    const names = String(bill.leadProposerKo ?? '').split(/[\s,ㆍ·‧・]+/).map((n) => n.replace(/(국회)?의원.*$/, '')).filter(Boolean);
    if (names.length < 2 && codes.length) return [...new Set(codes.map((c) => party.get(c)).filter(Boolean))].join(', ') || null;
    const found = names.map((n) => {
        const same = members.filter((m) => m.nameKo === n);
        return party.get((same.length > 1 ? same.find((m) => codes.includes(m.memberCode)) : same[0])?.memberCode);
    });
    return found.length && found.every(Boolean) ? [...new Set(found)].join(', ') : null;
}

export async function detailer(key, term) {
    // The member list holds current lawmakers only, so proposers who left office have no party here.
    const members = await allMembers(key).catch((e) => { log.warning(`Lawmaker list: ${e.message}`); return []; });
    const party = new Map(members.map((m) => [m.memberCode, partyName(m.partyKo)]));
    const english = new Map(members.map((m) => [m.memberCode, m.nameEn]));
    let tallies;
    const loadTallies = async () => {
        const first = await asmPage(key, TALLIES, { AGE: term }, 1, 100);
        const rest = await inParallel(Array.from({ length: Math.max(0, Math.ceil(first.total / 100) - 1) }, (_, i) => i + 2), 5, async (p) => (await asmPage(key, TALLIES, { AGE: term }, p, 100)).rows);
        return new Map([...first.rows, ...rest.flat()].map((r) => [r.BILL_ID, toTally(r)]));
    };
    const partyVotes = async (billId) => {
        try {
            const { rows } = await asmPage(key, VOTES, { AGE: term, BILL_ID: billId }, 1, 300);
            return rows.length ? byParty(rows.map(toVote)) : null;
        } catch (e) { log.warning(`Votes on ${billId}: ${e.message}`); return null; }
    };
    return {
        async bills(rows) {
            tallies ??= await loadTallies().catch((e) => { log.warning(`Vote results: ${e.message}`); return new Map(); });
            return inParallel(rows, 5, async (r) => {
                const t = tallies.get(r.billId);
                return {
                    ...r, leadProposerEn: r.leadProposerMemberCodes.map((c) => english.get(c)).filter(Boolean).join(', ') || null, leadProposerParty: leadParty(r, party, members),
                    coProposersByParty: countBy(r.coProposerMemberCodes.map((c) => party.get(c)).filter(Boolean)),
                    plenaryVote: t ? { voteDate: t.voteDate, votesCast: t.votesCast, yes: t.yes, no: t.no, abstain: t.abstain, absent: t.absent, yesPct: t.yesPct, byParty: await partyVotes(r.billId) } : null,
                };
            });
        },
        tallies: (rows) => inParallel(rows, 5, async (r) => ({ ...r, byParty: await partyVotes(r.billId) })),
    };
}
