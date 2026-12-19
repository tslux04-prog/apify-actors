import { Actor, log } from 'apify';
const BASE = 'http://openapi.foodsafetykorea.go.kr/api';
const SERVICE = 'I2620'; // 검사부적합(국내)
const PAGE = 500;
const FIELDS = {
    PRDTNM: 'productName', PRDT_NM: 'productName', BSSH_NM: 'companyName', BSSHNM: 'companyName', ADDR: 'companyAddressKo', SITE_ADDR: 'companyAddressKo',
    PRDLST_CD_NM: 'productTypeKo', PRDLST_NM: 'productTypeKo', TEST_ITMNM: 'failedTestItemKo', TESTITM_NM: 'failedTestItemKo', STDR_STND: 'standardKo',
    TESTANALS_RSLT: 'resultKo', TEST_RSLT: 'resultKo', INSPCT_INSTT_NM: 'inspectionAgencyKo', INSTT_NM: 'inspectionAgencyKo', CRET_DTM: 'registeredAt',
    MNFDT: 'manufactureDateKo', DISTBTMLMT: 'expiryKo', LCNS_NO: 'businessLicenseNumber', PRDLST_REPORT_NO: 'productReportNumber', BRCDNO: 'barcode',
    FRMLCUNIT: 'packageUnit', IMG_FILE_PATH: 'imageUrl', TELNO: 'phone', INDUTY_NM: 'businessTypeKo', ADM_DISPS_NM: 'actionKo', REPORTR_TELNO: 'reporterPhone',
};
const clean = (v) => { if (typeof v === 'string') v = v.trim(); return v === '' || v === undefined || v === '데이터없음' ? null : v; };
function mapRow(item) {
    const out = {};
    for (const [api, name] of Object.entries(FIELDS)) if (api in item && out[name] == null) out[name] = clean(item[api]);
    for (const [k, v] of Object.entries(item)) if (!(k in FIELDS)) out[k] = clean(v);
    const iso = (v) => { const m = String(v ?? '').match(/(\d{4})[-.]?(\d{2})[-.]?(\d{2})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
    out.registeredAt = iso(out.registeredAt);
    out.manufactureDate = iso(out.manufactureDateKo);
    out.expiryDate = iso(out.expiryKo);
    const rv = String(out.resultKo ?? '').match(/(-?\d+(?:\.\d+)?)/); out.resultValue = rv ? Number(rv[1]) : null;
    const un = String(out.resultKo ?? '').match(/[\d.]+\s*([^\d\s].*)$/); out.resultUnit = un ? un[1].trim() : null;
    out.source = 'Ministry of Food and Drug Safety (foodsafetykorea.go.kr)';
    return out;
}
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.FOODSAFETY_KEY;
if (!key) throw new Error('Actor owner setup missing: set the FOODSAFETY_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 100), 20000);
const keyword = (input.keyword ?? '').trim();
let pushed = 0; let logged = false; const all = [];
for (let start = 1; start < 200000; start += PAGE) {
    const res = await fetch(`${BASE}/${encodeURIComponent(key)}/${SERVICE}/json/${start}/${start + PAGE - 1}`);
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new Error(`Food Safety Korea returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`); }
    const body = json[SERVICE] ?? json;
    const code = body.RESULT?.CODE;
    if (code && code !== 'INFO-000') { if (code === 'INFO-200') break; throw new Error(`Food Safety Korea error ${code}: ${body.RESULT?.MSG}`); }
    const items = body.row ?? [];
    if (!items.length) break;
    if (!logged) { logged = true; log.info(`API field names: ${Object.keys(items[0]).join(', ')}`); }
    all.push(...items.map(mapRow).filter((r) => !keyword || JSON.stringify(r).includes(keyword)));
    const total = Number(body.total_count ?? 0);
    log.info(`Fetched ${start + items.length - 1} of ${total}`);
    if (start + PAGE > total) break;
}
all.sort((a, b) => String(b.registeredAt ?? '').localeCompare(String(a.registeredAt ?? ''))); // newest first
const rows = all.slice(0, maxItems);
if (rows.length) await Actor.pushData(rows);
pushed = rows.length;
log.info(`Done. ${pushed} records saved (newest first).`);
await Actor.exit();
