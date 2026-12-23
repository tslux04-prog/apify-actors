// Result of each plenary vote (의안별 표결현황). One row per bill.
import { Actor, log } from 'apify';
import { detailer } from './details.js';
import { billKindEn, committeeEn } from './english.js';
import { describeBill } from './laws.js';
import { asmAll, asmPage, mapFields, SOURCE } from './lib.js';

export const SERVICE = 'ncocpgfiaoituanbr'; // 의안별 표결현황
const FIELDS = { BILL_ID: 'billId', BILL_NO: 'billNumber', BILL_NAME: 'billNameKo', PROC_DT: 'voteDate', PROC_RESULT_CD: 'resultKo', BILL_KIND_CD: 'billKindKo',
    CURR_COMMITTEE: 'committeeKo', CURR_COMMITTEE_ID: 'committeeId', AGE: 'assemblyTerm', MEMBER_TCNT: 'members', VOTE_TCNT: 'votesCast', YES_TCNT: 'yes', NO_TCNT: 'no', BLANK_TCNT: 'abstain', LINK_URL: 'detailUrl' };
const RESULT_EN = { 원안가결: 'passed', 수정가결: 'passed_amended', 부결: 'rejected', 가결: 'passed' };

export function toTally(r) {
    const o = mapFields(r, FIELDS);
    for (const k of ['members', 'votesCast', 'yes', 'no', 'abstain', 'assemblyTerm']) o[k] = o[k] == null ? null : Number(o[k]);
    o.result = RESULT_EN[(o.resultKo ?? '').replace(/\s/g, '')] ?? (o.resultKo ? 'other' : null);
    o.yesPct = o.votesCast ? Math.round((o.yes / o.votesCast) * 1000) / 10 : null;
    o.absent = o.members != null && o.votesCast != null ? o.members - o.votesCast : null;
    o.committee = committeeEn(o.committeeKo);
    o.billKind = billKindEn(o.billKindKo);
    Object.assign(o, describeBill(o.billNameKo));
    o.source = SOURCE;
    return o;
}

export async function voteResults(input, key, track = null) {
    const maxItems = Math.min(Number(input.maxItems ?? 100), 20000);
    const params = { AGE: String(input.assemblyTerm ?? 22) };
    if (input.billName) params.BILL_NAME = input.billName;
    const add = input.addDetails ? await detailer(key, params.AGE) : null;
    if (track) {
        const tracker = await track({ maxItems, id: (r) => r.billId, watch: ['resultKo'] });
        const rows = tracker.take((await asmAll(key, SERVICE, params)).map(toTally));
        tracker.save(add ? await add.tallies(rows) : rows);
        return tracker.finish();
    }
    let pushed = 0;
    for (let page = 1; pushed < maxItems; page++) {
        const { rows, total } = await asmPage(key, SERVICE, params, page, 100);
        if (!rows.length) break;
        let out = rows.map(toTally).slice(0, maxItems - pushed);
        if (add) out = await add.tallies(out);
        await Actor.pushData(out);
        pushed += out.length;
        log.info(`Page ${page}: total ${pushed} of ${total}`);
        if (page * 100 >= total) break;
    }
    return pushed;
}
