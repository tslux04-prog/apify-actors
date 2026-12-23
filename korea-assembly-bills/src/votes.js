// How each lawmaker voted (국회의원 본회의 표결정보). One row per lawmaker and bill.
import { Actor, log } from 'apify';
import { asmPage, mapFields, PARTY_EN, SOURCE } from './lib.js';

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
    o.assemblyTerm = o.assemblyTerm ? Number(o.assemblyTerm) : null;
    const m = String(o.voteDate ?? '').match(/^(\d{4})(\d{2})(\d{2})\s*(\d{2})?(\d{2})?(\d{2})?/);
    if (m) o.voteDate = m[4] ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+09:00` : `${m[1]}-${m[2]}-${m[3]}`;
    o.source = SOURCE;
    return o;
}

export async function votes(input, key) {
    const age = String(input.assemblyTerm ?? 22);
    const maxItems = Math.min(Number(input.maxItems ?? 1000), 200000);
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
            const out = rows.map(toVote).slice(0, maxItems - pushed);
            await Actor.pushData(out);
            pushed += out.length; n += out.length;
            if (page * 300 >= total) break;
        }
        log.info(`${billId}: ${n} votes`);
    }
    return pushed;
}
