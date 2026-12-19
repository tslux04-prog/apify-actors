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

const SERVICE = 'nwvrqwxyaytdsfvhu'; // 국회의원 인적사항
const FIELDS = {
    HG_NM: 'nameKo', HJ_NM: 'nameHanja', ENG_NM: 'nameEn', BTH_GBN_NM: 'birthCalendarKo', BTH_DATE: 'birthDate',
    JOB_RES_NM: 'positionKo', POLY_NM: 'partyKo', ORIG_NM: 'constituencyKo', ELECT_GBN_NM: 'electionTypeKo',
    CMIT_NM: 'mainCommitteeKo', CMITS: 'committeesKo', REELE_GBN_NM: 'termsKo', UNITS: 'assemblyTermsKo',
    SEX_GBN_NM: 'genderKo', TEL_NO: 'phone', E_MAIL: 'email', HOMEPAGE: 'homepage', STAFF: 'staffKo',
    SECRETARY: 'secretariesKo', SECRETARY2: 'secretaries2Ko', MONA_CD: 'memberCode', MEM_TITLE: 'careerKo', ASSEM_ADDR: 'officeKo',
};
const PARTY_EN = { 더불어민주당: 'Democratic Party of Korea', 국민의힘: 'People Power Party', 조국혁신당: 'Rebuilding Korea Party', 개혁신당: 'Reform Party', 진보당: 'Progressive Party', 기본소득당: 'Basic Income Party', 사회민주당: 'Social Democratic Party', 무소속: 'Independent' };
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.ASSEMBLY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the ASSEMBLY_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 300), 1000);
const params = {};
if (input.party) params.POLY_NM = input.party;
if (input.name) params.HG_NM = input.name;
let pushed = 0;
for (let page = 1; pushed < maxItems; page++) {
    const { rows, total } = await asmPage(key, SERVICE, params, page, 100);
    if (!rows.length) break;
    if (page === 1) log.info(`API field names: ${Object.keys(rows[0]).join(', ')}`);
    const out = rows.map((r) => {
        const o = mapFields(r, FIELDS);
        o.party = PARTY_EN[o.partyKo] ?? null;
        o.gender = o.genderKo === '남' ? 'male' : o.genderKo === '여' ? 'female' : null;
        o.electionType = o.electionTypeKo === '지역구' ? 'constituency' : o.electionTypeKo === '비례대표' ? 'proportional' : null;
        o.committeesKo = o.committeesKo ? String(o.committeesKo).split(',').map((s) => s.trim()).filter(Boolean) : [];
        const t = String(o.termsKo ?? '').match(/(\d+)/); o.termCount = /초선/.test(o.termsKo ?? '') ? 1 : t ? Number(t[1]) : null;
        o.source = 'Korean National Assembly (open.assembly.go.kr)';
        return o;
    }).slice(0, maxItems - pushed);
    await Actor.pushData(out);
    pushed += out.length;
    log.info(`Page ${page}: total ${pushed} of ${total}`);
    if (page * 100 >= total) break;
}
log.info(`Done. ${pushed} members saved.`);
await Actor.exit();
