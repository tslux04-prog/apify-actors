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

const SERVICE = 'culturalEventInfo';
const FIELDS = { CODENAME: 'categoryKo', GUNAME: 'districtKo', TITLE: 'titleKo', DATE: 'dateTextKo', PLACE: 'venueKo', ORG_NAME: 'organizerKo',
    USE_TRGT: 'audienceKo', USE_FEE: 'feeKo', PLAYER: 'performersKo', PROGRAM: 'programKo', ETC_DESC: 'notesKo', ORG_LINK: 'detailUrl',
    MAIN_IMG: 'imageUrl', RGSTDATE: 'registeredDate', TICKET: 'ticketTypeKo', STRTDATE: 'startDate', END_DATE: 'endDate', THEMECODE: 'themeKo',
    LOT: 'longitudeRaw', LAT: 'latitudeRaw', IS_FREE: 'isFreeKo', HMPG_ADDR: 'seoulCultureUrl', INQUIRY: 'contactPhone', PRO_TIME: 'timeKo' };
const CAT_EN = { '전시/미술': 'exhibition_art', 클래식: 'classical', '축제-문화/예술': 'festival_culture_art', '축제-전통/역사': 'festival_tradition', '축제-자연/경관': 'festival_nature', '축제-시민화합': 'festival_community', '축제-기타': 'festival_other', 콘서트: 'concert', '뮤지컬/오페라': 'musical_opera', '연극': 'theater', 무용: 'dance', 국악: 'korean_traditional_music', '독주/독창회': 'recital', '교육/체험': 'education_experience', '영화': 'film', 기타: 'other' };
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.SEOUL_KEY;
if (!key) throw new Error('Actor owner setup missing: set the SEOUL_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 200), 20000);
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
let pushed = 0; let logged = false;
for (let start = 1; pushed < maxItems; start += 1000) {
    const { rows, total } = await seoulPage(key, SERVICE, start, start + 999);
    if (!rows.length) break;
    if (!logged) { logged = true; log.info(`API field names: ${Object.keys(rows[0]).join(', ')}`); }
    const out = [];
    for (const r of rows) {
        const o = {};
        for (const [api, name] of Object.entries(FIELDS)) o[name] = clean(r[api]);
        for (const [k, v] of Object.entries(r)) if (!(k in FIELDS)) o[k] = clean(v);
        o.startDate = o.startDate ? String(o.startDate).slice(0, 10) : null;
        o.endDate = o.endDate ? String(o.endDate).slice(0, 10) : null;
        o.registeredDate = o.registeredDate ? String(o.registeredDate).slice(0, 10) : null;
        let lat = num(o.latitudeRaw), lon = num(o.longitudeRaw);
        if (lat && lon && lat > 100) [lat, lon] = [lon, lat]; // API sometimes swaps LAT/LOT
        o.latitude = lat; o.longitude = lon; delete o.latitudeRaw; delete o.longitudeRaw;
        o.isFree = o.isFreeKo === '무료' ? true : o.isFreeKo === '유료' ? false : null;
        o.category = CAT_EN[o.categoryKo] ?? null;
        o.ticketType = o.ticketTypeKo === '기관' ? 'organization' : o.ticketTypeKo === '시민' ? 'public' : null;
        o.source = '서울특별시 공공데이터 (Seoul Open Data Plaza, culturalEventInfo). Not affiliated with Seoul Metropolitan Government.';
        if (input.category && o.categoryKo !== input.category) continue;
        if (input.district && o.districtKo !== input.district) continue;
        if ((input.upcomingOnly ?? true) && o.endDate && o.endDate < today) continue;
        if (input.freeOnly && !o.isFree) continue;
        out.push(o);
        if (pushed + out.length >= maxItems) break;
    }
    if (out.length) await Actor.pushData(out);
    pushed += out.length;
    log.info(`Records ${start}-${start + rows.length - 1}: saved ${out.length} (total ${pushed}, ${total} available)`);
    if (start + 1000 > total) break;
}
log.info(`Done. ${pushed} events saved.`);
await Actor.exit();
