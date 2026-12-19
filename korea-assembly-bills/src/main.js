import { Actor, log } from 'apify';

// 열린국회정보 OpenAPI: 국회의원 발의법률안 (nzmimeepazxkubdpn).
const ENDPOINT = 'https://open.assembly.go.kr/portal/openapi/nzmimeepazxkubdpn';
const SERVICE = 'nzmimeepazxkubdpn';
const PAGE = 100;

const FIELDS = {
    BILL_NO: 'billNumber', BILL_NAME: 'billNameKo', PROPOSER: 'proposerKo', PROPOSE_DT: 'proposedDate',
    COMMITTEE: 'committeeKo', COMMITTEE_DT: 'committeeReferralDate', CMT_PROC_DT: 'committeeDecisionDate',
    CMT_PROC_RESULT_CD: 'committeeResultKo', LAW_PROC_DT: 'legislationCommitteeDate', LAW_PROC_RESULT_CD: 'legislationCommitteeResultKo',
    PROC_DT: 'plenaryDate', PROC_RESULT: 'resultKo', RST_PROPOSER: 'leadProposerKo', PUBL_PROPOSER: 'coProposersKo',
    MEMBER_LIST: 'membersUrl', DETAIL_LINK: 'detailUrl', BILL_ID: 'billId', AGE: 'assemblyTerm', COMMITTEE_ID: 'committeeId',
};

function mapRow(item) {
    const out = {};
    for (const [api, name] of Object.entries(FIELDS)) {
        const v = typeof item[api] === 'string' ? item[api].trim() : item[api];
        out[name] = v === '' || v === undefined ? null : v;
    }
    for (const [k, v] of Object.entries(item)) if (!(k in FIELDS)) out[k] = v;
    const split = (v) => (v ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : []);
    out.coProposersKo = split(out.coProposersKo);
    out.leadProposerMemberCodes = split(item.RST_MONA_CD);
    out.coProposerMemberCodes = split(item.PUBL_MONA_CD);
    out.committeeSubmittedDate = item.CMT_PRESENT_DT || null;
    out.legislationCommitteeReferralDate = item.LAW_SUBMIT_DT || null;
    out.legislationCommitteeSubmittedDate = item.LAW_PRESENT_DT || null;
    for (const k of ['RST_MONA_CD', 'PUBL_MONA_CD', 'CMT_PRESENT_DT', 'LAW_SUBMIT_DT', 'LAW_PRESENT_DT']) delete out[k];
    if (out.assemblyTerm) out.assemblyTerm = Number(out.assemblyTerm);
    const RESULT_EN = { 원안가결: 'passed', 수정가결: 'passed_amended', 대안반영폐기: 'merged_into_alternative', 수정안반영폐기: 'merged_into_amendment', 폐기: 'discarded', 철회: 'withdrawn', 부결: 'rejected', 임기만료폐기: 'expired', 회기불계속폐기: 'expired' };
    out.result = out.resultKo ? (RESULT_EN[out.resultKo.replace(/\s/g, '')] ?? 'other') : null;
    out.status = out.resultKo ? 'decided' : out.committeeKo ? 'in_committee' : 'proposed';
    out.source = 'Korean National Assembly (open.assembly.go.kr)';
    return out;
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.ASSEMBLY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the ASSEMBLY_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 100), 50000);
const params = { KEY: key, Type: 'json', AGE: String(input.assemblyTerm ?? 22) };
if (input.billName) params.BILL_NAME = input.billName;
if (input.proposer) params.PROPOSER = input.proposer;
if (input.committee) params.COMMITTEE = input.committee;
if (input.result) params.PROC_RESULT = input.result;

let pushed = 0;
let logged = false;
for (let page = 1; pushed < maxItems; page++) {
    const res = await fetch(`${ENDPOINT}?${new URLSearchParams({ ...params, pIndex: String(page), pSize: String(PAGE) })}`);
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new Error(`Assembly API returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`); }
    if (json.RESULT?.CODE && json.RESULT.CODE !== 'INFO-000') {
        if (json.RESULT.CODE === 'INFO-200') break;
        throw new Error(`Assembly API error ${json.RESULT.CODE}: ${json.RESULT.MESSAGE}`);
    }
    const parts = json[SERVICE] ?? [];
    const head = parts[0]?.head ?? [];
    const total = Number(head.find((h) => h.list_total_count)?.list_total_count ?? 0);
    const code = head.find((h) => h.RESULT)?.RESULT?.CODE;
    if (code && code !== 'INFO-000') throw new Error(`Assembly API error ${code}`);
    const items = parts[1]?.row ?? [];
    if (!items.length) break;
    if (!logged) { logged = true; log.info(`API field names: ${Object.keys(items[0]).join(', ')}`); }
    const rows = items.map(mapRow).slice(0, maxItems - pushed);
    await Actor.pushData(rows);
    pushed += rows.length;
    log.info(`Page ${page}: saved ${rows.length} (total ${pushed}, ${total} available)`);
    if (page * PAGE >= total) break;
}
log.info(`Done. ${pushed} bills saved.`);
await Actor.exit();
