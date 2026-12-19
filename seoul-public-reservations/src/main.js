import { Actor, log } from 'apify';

const SEOUL = 'http://openapi.seoul.go.kr:8088';
async function seoulPage(key, service, start, end, extra = '') {
    const res = await fetch(`${SEOUL}/${encodeURIComponent(key)}/json/${service}/${start}/${end}/${extra}`);
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new Error(`Seoul API returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`); }
    const body = json[service] ?? json.rentBikeStatus ?? null;
    if (!body) {
        const code = json.RESULT?.CODE ?? json.CODE;
        if (code === 'INFO-200') return { rows: [], total: 0 };
        throw new Error(`Seoul API ${service} error: ${JSON.stringify(json.RESULT ?? json).slice(0, 300)}`);
    }
    const code = body.RESULT?.CODE;
    if (code && code !== 'INFO-000') { if (code === 'INFO-200') return { rows: [], total: 0 }; throw new Error(`Seoul API ${service} error ${code}: ${body.RESULT?.MESSAGE}`); }
    return { rows: body.row ?? [], total: Number(body.list_total_count ?? 0) };
}
const clean = (v) => { if (typeof v === 'string') v = v.trim(); return v === '' || v === undefined ? null : v; };
const num = (v) => { const n = Number(String(v ?? '').replace(/,/g, '')); return v === null || v === undefined || v === '' || Number.isNaN(n) ? null : n; };


const CANDIDATES = ['tvYeyakCOllect', 'ListPublicReservationDetail'];
const FIELDS = { GUBUN: 'kindKo', SVCID: 'serviceId', MAXCLASSNM: 'categoryKo', MINCLASSNM: 'subcategoryKo', SVCSTATNM: 'statusKo', SVCNM: 'nameKo',
    PAYATNM: 'feeKo', PLACENM: 'placeKo', USETGTINFO: 'audienceKo', SVCURL: 'bookingUrl', X: 'longitude', Y: 'latitude', SVCOPNBGNDT: 'serviceStart',
    SVCOPNENDDT: 'serviceEnd', RCPTBGNDT: 'bookingStart', RCPTENDDT: 'bookingEnd', AREANM: 'districtKo', IMGURL: 'imageUrl', DTLCONT: 'detailKo',
    TELNO: 'phone', V_MIN: 'useStartTime', V_MAX: 'useEndTime', REVSTDDAYNM: 'cancelRuleBasisKo', REVSTDDAY: 'cancelDays' };
const STATUS_EN = { 접수중: 'open', 안내중: 'info_only', 예약마감: 'closed', 접수종료: 'closed', 일시중지: 'paused', 예약일시중지: 'paused' };
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.SEOUL_KEY;
if (!key) throw new Error('Actor owner setup missing: set the SEOUL_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 200), 20000);
let service = null;
for (const c of CANDIDATES) {
    try { const { rows } = await seoulPage(key, c, 1, 1); if (rows.length) { service = c; break; } } catch (e) { log.warning(`${c}: ${e.message.slice(0, 200)}`); }
}
if (!service) throw new Error('Seoul reservation API not reachable.');
log.info(`Using service ${service}`);
let pushed = 0; let logged = false;
for (let start = 1; pushed < maxItems; start += 1000) {
    const { rows, total } = await seoulPage(key, service, start, start + 999);
    if (!rows.length) break;
    if (!logged) { logged = true; log.info(`API field names: ${Object.keys(rows[0]).join(', ')}`); }
    const out = [];
    for (const r of rows) {
        const o = {};
        for (const [api, name] of Object.entries(FIELDS)) o[name] = clean(r[api]);
        for (const [k, v] of Object.entries(r)) if (!(k in FIELDS)) o[k] = clean(v);
        for (const k of ['serviceStart', 'serviceEnd', 'bookingStart', 'bookingEnd']) { const m = String(o[k] ?? '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/); if (m) o[k] = `${m[1]}T${m[2]}+09:00`; }
        o.latitude = num(o.latitude); o.longitude = num(o.longitude);
        o.status = STATUS_EN[o.statusKo] ?? null;
        for (const k of ['DIV', 'SERVICE']) delete o[k];
        o.isFree = o.feeKo ? /무료/.test(o.feeKo) : null;
        o.source = '서울특별시 공공데이터 (Seoul Open Data Plaza, public service reservations). Not affiliated with Seoul Metropolitan Government.';
        if (input.category && !`${o.categoryKo} ${o.subcategoryKo} ${o.kindKo}`.includes(input.category)) continue;
        if (input.district && o.districtKo !== input.district) continue;
        if (input.openOnly && o.statusKo !== '접수중') continue;
        out.push(o);
        if (pushed + out.length >= maxItems) break;
    }
    if (out.length) await Actor.pushData(out);
    pushed += out.length;
    log.info(`Records ${start}-${start + rows.length - 1}: saved ${out.length} (total ${pushed}, ${total} available)`);
    if (start + 1000 > total) break;
}
log.info(`Done. ${pushed} items saved.`);
await Actor.exit();
