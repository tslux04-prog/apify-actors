import { Actor, log } from 'apify';

const ASM = 'https://open.assembly.go.kr/portal/openapi';
async function asmPage(key, service, params, page, size) {
    const res = await fetch(`${ASM}/${service}?${new URLSearchParams({ KEY: key, Type: 'json', pIndex: String(page), pSize: String(size), ...params })}`);
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new Error(`Assembly API returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`); }
    if (json.RESULT?.CODE) {
        if (json.RESULT.CODE === 'INFO-200') return { rows: [], total: 0 };
        throw new Error(`Assembly API ${service} error ${json.RESULT.CODE}: ${json.RESULT.MESSAGE}`);
    }
    const parts = json[service] ?? [];
    const head = parts[0]?.head ?? [];
    const total = Number(head.find((h) => h.list_total_count)?.list_total_count ?? 0);
    const code = head.find((h) => h.RESULT)?.RESULT?.CODE;
    if (code && code !== 'INFO-000') throw new Error(`Assembly API ${service} error ${code}`);
    return { rows: parts[1]?.row ?? [], total };
}
const clean = (v) => { if (typeof v === 'string') v = v.trim(); return v === '' || v === undefined ? null : v; };
function mapFields(item, fields) {
    const out = {};
    for (const [api, name] of Object.entries(fields)) out[name] = clean(item[api]);
    for (const [k, v] of Object.entries(item)) if (!(k in fields)) out[k] = clean(v);
    return out;
}

const VOTES = 'nojepdqqaweusdfbi'; // 국회의원 본회의 표결정보 (per lawmaker)
const BILL_TALLY_CANDIDATES = ['ncocpgfiaoituanbr', 'nwbpacrgavhjryiph']; // 의안별 표결현황 / 본회의 처리안건
const BILLS = 'nzmimeepazxkubdpn';
const VOTE_EN = { 찬성: 'yes', 반대: 'no', 기권: 'abstain', 불참: 'absent' };
const FIELDS = { HG_NM: 'nameKo', HJ_NM: 'nameHanja', POLY_NM: 'partyKo', ORIG_NM: 'constituencyKo', MEMBER_NO: 'memberNumber', MONA_CD: 'memberCode',
    RESULT_VOTE_MOD: 'voteKo', BILL_ID: 'billId', BILL_NO: 'billNumber', BILL_NAME: 'billNameKo', VOTE_DATE: 'voteDate', AGE: 'assemblyTerm', CURR_COMMITTEE: 'committeeKo', BILL_URL: 'billUrl', LAW_TITLE: 'lawTitleKo', DEPT_CD: 'deptCode', CURR_COMMITTEE_ID: 'committeeId', DISP_ORDER: 'order', BILL_NAME_URL: 'billNameUrl', SESSION_CD: 'session', CURRENTS_CD: 'sitting', POLY_CD: 'partyCode', ORIG_CD: 'constituencyCode' };
const PARTY_EN = { 더불어민주당: 'Democratic Party of Korea', 국민의힘: 'People Power Party', 조국혁신당: 'Rebuilding Korea Party', 개혁신당: 'Reform Party', 진보당: 'Progressive Party', 기본소득당: 'Basic Income Party', 사회민주당: 'Social Democratic Party', 무소속: 'Independent' };
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.ASSEMBLY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the ASSEMBLY_KEY environment variable (secret).');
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
                if (page === 1 && rows[0]) log.info(`${svc} fields: ${Object.keys(rows[0]).join(', ')}`);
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
let pushed = 0; let logged = false;
for (const billId of billIds) {
    if (pushed >= maxItems) break;
    let n = 0;
    for (let page = 1; pushed < maxItems; page++) {
        const { rows, total } = await asmPage(key, VOTES, { AGE: age, BILL_ID: billId }, page, 300);
        if (!rows.length) break;
        if (!logged) { logged = true; log.info(`API field names: ${Object.keys(rows[0]).join(', ')}`); }
        const out = rows.map((r) => { const o = mapFields(r, FIELDS); o.vote = VOTE_EN[o.voteKo] ?? null; o.party = PARTY_EN[o.partyKo] ?? null; o.assemblyTerm = o.assemblyTerm ? Number(o.assemblyTerm) : null; { const m = String(o.voteDate ?? '').match(/^(\d{4})(\d{2})(\d{2})\s*(\d{2})?(\d{2})?(\d{2})?/); if (m) o.voteDate = m[4] ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+09:00` : `${m[1]}-${m[2]}-${m[3]}`; } o.source = 'Korean National Assembly (open.assembly.go.kr)'; return o; }).slice(0, maxItems - pushed);
        await Actor.pushData(out);
        pushed += out.length; n += out.length;
        if (page * 300 >= total) break;
    }
    log.info(`${billId}: ${n} votes`);
}
log.info(`Done. ${pushed} vote rows saved from ${billIds.length} bills.`);
await Actor.exit();
