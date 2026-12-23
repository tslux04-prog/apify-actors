// How each lawmaker voted (국회의원 본회의 표결정보). One row per lawmaker and bill.
import { Actor, log } from 'apify';
import { committeeEn, constituencyEn } from './english.js';
import { describeBill } from './laws.js';
import { asmAll, asmPage, mapFields, PARTY_EN, SOURCE } from './lib.js';
import { allMembers } from './members.js';

export const VOTES = 'nojepdqqaweusdfbi'; // 국회의원 본회의 표결정보 (per lawmaker)
const BILL_TALLY_CANDIDATES = ['ncocpgfiaoituanbr', 'nwbpacrgavhjryiph']; // 의안별 표결현황 / 본회의 처리안건
const BILLS = 'nzmimeepazxkubdpn';
const VOTE_EN = { 찬성: 'yes', 반대: 'no', 기권: 'abstain', 불참: 'absent' };
const FIELDS = { HG_NM: 'nameKo', HJ_NM: 'nameHanja', POLY_NM: 'partyKo', ORIG_NM: 'constituencyKo', MEMBER_NO: 'memberNumber', MONA_CD: 'memberCode',
    RESULT_VOTE_MOD: 'voteKo', BILL_ID: 'billId', BILL_NO: 'billNumber', BILL_NAME: 'billNameKo', VOTE_DATE: 'voteDate', AGE: 'assemblyTerm', CURR_COMMITTEE: 'committeeKo', BILL_URL: 'billUrl', LAW_TITLE: 'lawTitleKo', DEPT_CD: 'deptCode', CURR_COMMITTEE_ID: 'committeeId', DISP_ORDER: 'order', BILL_NAME_URL: 'billNameUrl', SESSION_CD: 'session', CURRENTS_CD: 'sitting', POLY_CD: 'partyCode', ORIG_CD: 'constituencyCode' };

export function toVote(r) {
    const o = mapFields(r, FIELDS);
    o.vote = VOTE_EN[o.voteKo] ?? null;
    o.party = PARTY_EN[o.partyKo] ?? null;
    o.constituency = constituencyEn(o.constituencyKo);
    o.committee = committeeEn(o.committeeKo);
    Object.assign(o, describeBill(o.billNameKo));
    o.assemblyTerm = o.assemblyTerm ? Number(o.assemblyTerm) : null;
    const m = String(o.voteDate ?? '').match(/^(\d{4})(\d{2})(\d{2})\s*(\d{2})?(\d{2})?(\d{2})?/);
    if (m) o.voteDate = m[4] ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+09:00` : `${m[1]}-${m[2]}-${m[3]}`;
    o.source = SOURCE;
    return o;
}

/** Bills voted on since the last run. Votes do not change, so a bill that was read completely is not read again. */
async function newVotes(tracker, input, key, age, english) {
    let ids = (input.billIds ?? []).map((s) => s.trim()).filter(Boolean);
    if (!ids.length) ids = (await asmAll(key, BILL_TALLY_CANDIDATES[0], { AGE: age, ...(input.billName ? { BILL_NAME: input.billName } : {}) })).map((r) => r.BILL_ID).filter(Boolean);
    const maxBills = Number(input.maxBills ?? 3);
    let read = 0;
    let asked = 0;
    for (const id of ids) {
        if (!tracker.isNewGroup(id)) continue;
        if (tracker.room > 0 && read < maxBills && asked < maxBills + 20) {
            asked++;
            const { rows } = await asmPage(key, VOTES, { AGE: age, BILL_ID: id }, 1, 1000);
            if (!rows.length) continue; // the votes per lawmaker are published later than the result
            read++;
            const waiting = tracker.waiting;
            tracker.save(tracker.take(rows.map(toVote).map(english)));
            if (tracker.waiting > waiting && !tracker.firstRun) continue;
            tracker.forget(rows.map((r) => `${id}|${r.MONA_CD}`));
        } else if (!tracker.firstRun) { tracker.waiting++; continue; }
        tracker.markGroup(id);
    }
}

export async function votes(input, key, track = null) {
    const age = String(input.assemblyTerm ?? 22);
    const maxItems = Math.min(Number(input.maxItems ?? 1000), 200000);
    const names = new Map((await allMembers(key).catch((e) => { log.warning(`Lawmaker list: ${e.message}`); return []; })).map((m) => [m.memberCode, m.nameEn]));
    const english = (v) => ({ ...v, nameEn: names.get(v.memberCode) ?? null });
    if (track) {
        const tracker = await track({ maxItems, id: (r) => `${r.billId}|${r.memberCode}` });
        await newVotes(tracker, input, key, age, english);
        return tracker.finish();
    }
    let billIds = (input.billIds ?? []).map((s) => s.trim()).filter(Boolean);
    if (!billIds.length) {
        const want = Math.min(Number(input.maxBills ?? 3), 500);
        const extra = input.billName ? { BILL_NAME: input.billName } : {};
        for (const svc of BILL_TALLY_CANDIDATES) {
            try {
                for (let page = 1; billIds.length < want; page++) {
                    const { rows, total } = await asmPage(key, svc, { AGE: age, ...extra }, page, 100);
                    if (!rows.length) break;
                    for (const r of rows) if (r.BILL_ID && !billIds.includes(r.BILL_ID)) billIds.push(r.BILL_ID);
                    if (page * 100 >= total) break;
                }
                if (billIds.length) { log.info(`Voted bills from ${svc}: ${billIds.length}`); break; }
            } catch (e) { log.warning(`${svc}: ${e.message.slice(0, 200)}`); }
        }
        if (!billIds.length) { // fallback: decided bills from the bill list
            for (let page = 1; billIds.length < want && page <= 50; page++) {
                const { rows } = await asmPage(key, BILLS, { AGE: age, ...extra }, page, 100);
                if (!rows.length) break;
                for (const r of rows) if (r.PROC_RESULT && /가결|부결/.test(r.PROC_RESULT)) billIds.push(r.BILL_ID);
            }
            log.info(`Voted bills from bill list fallback: ${billIds.length}`);
        }
        billIds = billIds.slice(0, want);
    }
    let pushed = 0;
    for (const billId of billIds) {
        if (pushed >= maxItems) break;
        let n = 0;
        for (let page = 1; pushed < maxItems; page++) {
            const { rows, total } = await asmPage(key, VOTES, { AGE: age, BILL_ID: billId }, page, 300);
            if (!rows.length) break;
            const out = rows.map(toVote).map(english).slice(0, maxItems - pushed);
            await Actor.pushData(out);
            pushed += out.length; n += out.length;
            if (page * 300 >= total) break;
        }
        log.info(`${billId}: ${n} votes`);
    }
    return pushed;
}
