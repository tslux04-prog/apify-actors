import { Actor, log } from 'apify';

// 식품안전나라 OpenAPI, 회수·판매중지 정보 (service I0490).
// URL format: /api/{key}/{serviceId}/json/{startIdx}/{endIdx}[/PARAM=value]
const BASE = 'http://openapi.foodsafetykorea.go.kr/api';
const SERVICE = 'I0490';
const PAGE = 500;

const FIELDS = {
    PRDTNM: 'productName', PRDLST_CD_NM: 'productTypeKo', PRDLST_TYPE: 'foodCategoryKo',
    RTRVLPRVNS: 'recallReasonKo', RTRVL_GRDCD_NM: 'recallGradeKo', RTRVLPLANDOC_RTRVLMTHD: 'recallMethodKo',
    BSSHNM: 'manufacturer', ADDR: 'manufacturerAddressKo', TELNO: 'manufacturerPhone', LCNS_NO: 'businessLicenseNumber',
    BRCDNO: 'barcode', FRMLCUNIT: 'packageUnit', MNFDT: 'manufactureDateKo', DISTBTMLMT: 'expiryKo',
    IMG_FILE_PATH: 'imageUrl', CRET_DTM: 'registeredAt', PRDLST_REPORT_NO: 'productReportNumber',
    PRDLST_CD: 'productTypeCode', RTRVLDSUSE_SEQ: 'recallId',
};

function mapRow(item) {
    const out = {};
    for (const [api, name] of Object.entries(FIELDS)) {
        const v = typeof item[api] === 'string' ? item[api].trim() : item[api];
        out[name] = v === '' || v === undefined ? null : v;
    }
    for (const [k, v] of Object.entries(item)) if (!(k in FIELDS)) out[k] = v;
    if (out.registeredAt && /^\d{8}/.test(out.registeredAt)) {
        const s = String(out.registeredAt);
        out.registeredAt = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
    }
    out.source = 'Ministry of Food and Drug Safety (foodsafetykorea.go.kr)';
    return out;
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.FOODSAFETY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the FOODSAFETY_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 100), 20000);
const keyword = (input.keyword ?? '').trim();
const extra = input.registeredDate ? `/CRET_DTM=${String(input.registeredDate).replaceAll('-', '')}` : '';

let pushed = 0;
let logged = false;
for (let start = 1; pushed < maxItems; start += PAGE) {
    const url = `${BASE}/${encodeURIComponent(key)}/${SERVICE}/json/${start}/${start + PAGE - 1}${extra}`;
    const res = await fetch(url);
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new Error(`Food Safety Korea returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`); }
    const body = json[SERVICE] ?? {};
    const code = body.RESULT?.CODE;
    if (code && code !== 'INFO-000') {
        if (code === 'INFO-200') break; // no data
        throw new Error(`Food Safety Korea error ${code}: ${body.RESULT?.MSG}`);
    }
    const items = body.row ?? [];
    if (!items.length) break;
    if (!logged) { logged = true; log.info(`API field names: ${Object.keys(items[0]).join(', ')}`); }
    const rows = items.map(mapRow).filter((r) => !keyword || JSON.stringify(r).includes(keyword)).slice(0, maxItems - pushed);
    if (rows.length) await Actor.pushData(rows);
    pushed += rows.length;
    const total = Number(body.total_count ?? 0);
    log.info(`Records ${start}-${start + items.length - 1}: saved ${rows.length} (total ${pushed}, ${total} available)`);
    if (start + PAGE > total) break;
}
log.info(`Done. ${pushed} recalls saved.`);
await Actor.exit();
