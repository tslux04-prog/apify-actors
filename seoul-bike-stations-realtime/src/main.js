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

const SERVICE = 'bikeList';
function dist(a, b, c, d) { const R = 6371000, r = Math.PI / 180; const x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(x))); }
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.SEOUL_KEY;
if (!key) throw new Error('Actor owner setup missing: set the SEOUL_KEY environment variable (secret).');
const maxItems = Math.min(Number(input.maxItems ?? 200), 5000);
const all = []; let logged = false;
for (let start = 1; start < 10000; start += 1000) {
    const { rows } = await seoulPage(key, SERVICE, start, start + 999);
    if (!rows.length) break;
    if (!logged) { logged = true; log.info(`API field names: ${Object.keys(rows[0]).join(', ')}`); }
    all.push(...rows);
    if (rows.length < 1000) break;
}
const fetchedAt = new Date().toISOString();
let out = all.map((r) => ({
    stationId: clean(r.stationId), stationNameKo: clean(r.stationName), latitude: num(r.stationLatitude), longitude: num(r.stationLongitude),
    racks: num(r.rackTotCnt), bikesAvailable: num(r.parkingBikeTotCnt), occupancyPct: num(r.shared), fetchedAt,
    source: '서울특별시 공공데이터 (Seoul Open Data Plaza, bikeList). Not affiliated with Seoul Metropolitan Government.',
}));
if (input.nameContains) out = out.filter((o) => (o.stationNameKo ?? '').includes(input.nameContains));
if (input.near) {
    const [la, lo] = String(input.near).split(',').map(Number);
    const rad = Number(input.radiusM ?? 1000);
    out = out.map((o) => ({ ...o, distanceM: dist(la, lo, o.latitude, o.longitude) })).filter((o) => o.distanceM <= rad).sort((a, b) => a.distanceM - b.distanceM);
}
out = out.slice(0, maxItems);
await Actor.pushData(out);
log.info(`Done. ${out.length} stations saved (${all.length} total).`);
await Actor.exit();
