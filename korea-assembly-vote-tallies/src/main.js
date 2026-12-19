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


const SERVICE = 'ncocpgfiaoituanbr'; // 의안별 표결현황
const FIELDS = { BILL_ID: 'billId', BILL_NO: 'billNumber', BILL_NAME: 'billNameKo', PROC_DT: 'voteDate', PROC_RESULT_CD: 'resultKo', BILL_KIND_CD: 'billKindKo',
    CURR_COMMITTEE: 'committeeKo', CURR_COMMITTEE_ID: 'committeeId', AGE: 'assemblyTerm', MEMBER_TCNT: 'members', VOTE_TCNT: 'votesCast', YES_TCNT: 'yes', NO_TCNT: 'no', BLANK_TCNT: 'abstain', LINK_URL: 'detailUrl' };
const RESULT_EN = { 원안가결: 'passed', 수정가결: 'passed_amended', 부결: 'rejected', 가결: 'passed' };
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.ASSEMBLY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the ASSEMBLY_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 200), 20000);
const params = { AGE: String(input.assemblyTerm ?? 22) };
if (input.billName) params.BILL_NAME = input.billName;
let pushed = 0;
for (let page = 1; pushed < maxItems; page++) {
    const { rows, total } = await asmPage(key, SERVICE, params, page, 100);
    if (!rows.length) break;
    if (page === 1) log.info(`API field names: ${Object.keys(rows[0]).join(', ')}`);
    const out = rows.map((r) => {
        const o = mapFields(r, FIELDS);
        for (const k of ['members', 'votesCast', 'yes', 'no', 'abstain', 'assemblyTerm']) o[k] = o[k] == null ? null : Number(o[k]);
        o.result = RESULT_EN[(o.resultKo ?? '').replace(/\s/g, '')] ?? (o.resultKo ? 'other' : null);
        o.yesPct = o.votesCast ? Math.round((o.yes / o.votesCast) * 1000) / 10 : null;
        o.absent = o.members != null && o.votesCast != null ? o.members - o.votesCast : null;
        o.source = 'Korean National Assembly (open.assembly.go.kr)';
        return o;
    }).slice(0, maxItems - pushed);
    await Actor.pushData(out);
    pushed += out.length;
    log.info(`Page ${page}: total ${pushed} of ${total}`);
    if (page * 100 >= total) break;
}
log.info(`Done. ${pushed} vote results saved.`);
await Actor.exit();
