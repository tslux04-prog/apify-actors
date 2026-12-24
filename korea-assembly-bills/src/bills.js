// Bills proposed by lawmakers (국회의원 발의법률안).
import { Actor, log } from 'apify';
import { detailer } from './details.js';
import { committeeEn } from './english.js';
import { describeBill } from './laws.js';
import { asmAll, asmPage, SOURCE } from './lib.js';

const SERVICE = 'nzmimeepazxkubdpn';
const PAGE = 100;

const FIELDS = {
    BILL_NO: 'billNumber', BILL_NAME: 'billNameKo', PROPOSER: 'proposerKo', PROPOSE_DT: 'proposedDate',
    COMMITTEE: 'committeeKo', COMMITTEE_DT: 'committeeReferralDate', CMT_PROC_DT: 'committeeDecisionDate',
    CMT_PROC_RESULT_CD: 'committeeResultKo', LAW_PROC_DT: 'legislationCommitteeDate', LAW_PROC_RESULT_CD: 'legislationCommitteeResultKo',
    PROC_DT: 'plenaryDate', PROC_RESULT: 'resultKo', RST_PROPOSER: 'leadProposerKo', PUBL_PROPOSER: 'coProposersKo',
    MEMBER_LIST: 'membersUrl', DETAIL_LINK: 'detailUrl', BILL_ID: 'billId', AGE: 'assemblyTerm', COMMITTEE_ID: 'committeeId',
};

const RESULT_EN = { 원안가결: 'passed', 수정가결: 'passed_amended', 대안반영폐기: 'merged_into_alternative', 수정안반영폐기: 'merged_into_amendment', 폐기: 'discarded', 철회: 'withdrawn', 부결: 'rejected', 임기만료폐기: 'expired', 회기불계속폐기: 'expired' };
const resultEn = (ko) => (ko ? RESULT_EN[ko.replace(/\s/g, '')] ?? 'other' : null);

export function mapRow(item) {
    const out = {};
    for (const [api, name] of Object.entries(FIELDS)) {
        const v = typeof item[api] === 'string' ? item[api].trim() : item[api];
        out[name] = v === '' || v === undefined ? null : v;
    }
    for (const [k, v] of Object.entries(item)) if (!(k in FIELDS)) out[k] = v;
    const split = (v) => (v ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : []);
    out.coProposersKo = split(out.coProposersKo);
    // Two lead proposers are joined with a middle dot.
    out.leadProposerMemberCodes = String(item.RST_MONA_CD ?? '').split(/[\s,ㆍ·‧・]+/).filter(Boolean);
    out.coProposerMemberCodes = split(item.PUBL_MONA_CD);
    out.committeeSubmittedDate = item.CMT_PRESENT_DT || null;
    out.legislationCommitteeReferralDate = item.LAW_SUBMIT_DT || null;
    out.legislationCommitteeSubmittedDate = item.LAW_PRESENT_DT || null;
    for (const k of ['RST_MONA_CD', 'PUBL_MONA_CD', 'CMT_PRESENT_DT', 'LAW_SUBMIT_DT', 'LAW_PRESENT_DT']) delete out[k];
    if (out.assemblyTerm) out.assemblyTerm = Number(out.assemblyTerm);
    out.result = resultEn(out.resultKo);
    out.committeeResult = resultEn(out.committeeResultKo);
    out.legislationCommitteeResult = resultEn(out.legislationCommitteeResultKo);
    out.committee = committeeEn(out.committeeKo);
    Object.assign(out, describeBill(out.billNameKo));
    out.coProposerCount = out.coProposersKo.length;
    out.status = out.resultKo ? 'decided' : out.committeeKo ? 'in_committee' : 'proposed';
    out.source = SOURCE;
    return out;
}

export async function bills(input, key, track = null) {
    const maxItems = Math.min(Number(input.maxItems ?? 100), 50000);
    const params = { AGE: String(input.assemblyTerm ?? 22) };
    if (input.billName) params.BILL_NAME = input.billName;
    if (input.proposer) params.PROPOSER = input.proposer;
    if (input.committee) params.COMMITTEE = input.committee;
    if (input.result) params.PROC_RESULT = input.result;
    const add = input.addDetails ? await detailer(key, params.AGE) : null;
    if (track) {
        // Old bills change too, so all bills that match are compared.
        const tracker = await track({ maxItems, id: (r) => r.billId, watch: ['status', 'committeeKo', 'committeeResultKo', 'legislationCommitteeResultKo', 'resultKo', 'plenaryDate'] });
        const rows = tracker.take((await asmAll(key, SERVICE, params)).map(mapRow));
        tracker.save(add ? await add.bills(rows) : rows);
        return tracker.finish();
    }
    let pushed = 0;
    for (let page = 1; pushed < maxItems; page++) {
        const { rows: items, total } = await asmPage(key, SERVICE, params, page, PAGE);
        if (!items.length) break;
        let rows = items.map(mapRow).slice(0, maxItems - pushed);
        if (add) rows = await add.bills(rows);
        await Actor.pushData(rows);
        pushed += rows.length;
        log.info(`Page ${page}: saved ${rows.length} (total ${pushed}, ${total} available)`);
        if (page * PAGE >= total) break;
    }
    return pushed;
}
