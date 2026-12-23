const SEOUL = process.env.SEOUL_ENDPOINT ?? 'http://openapi.seoul.go.kr:8088';

export const clean = (v) => { const s = typeof v === 'string' ? v.trim() : v; return s === '' || s === undefined ? null : s; };
export const num = (v) => { const n = Number(String(v ?? '').replace(/,/g, '')); return v === null || v === undefined || String(v).trim() === '' || Number.isNaN(n) ? null : n; };
export const source = (name) => `서울특별시 공공데이터 (Seoul Open Data Plaza, ${name}). Not affiliated with Seoul Metropolitan Government.`;

/** Reads one address of the API. Never puts the key into an error message. */
export async function seoulJson(key, path) {
    const res = await fetch(`${SEOUL}/${encodeURIComponent(key)}/json/${path}`, { signal: AbortSignal.timeout(60000) });
    const text = await res.text();
    try { return JSON.parse(text); } catch { throw new Error(`Seoul API returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300).replaceAll(key, '***')}`); }
}

export async function seoulPage(key, service, start, end) {
    const json = await seoulJson(key, `${service}/${start}/${end}/`);
    const body = json[service] ?? json.rentBikeStatus ?? null;
    const result = body?.RESULT ?? json.RESULT ?? json;
    if (result.CODE === 'INFO-200') return [];
    if (!body || (result.CODE && result.CODE !== 'INFO-000')) throw new Error(`Seoul API ${service} error: ${JSON.stringify(result).slice(0, 300)}`);
    return body.row ?? [];
}

/** Yields pages of 1,000 records. A short page ends the list, because the bike list reports only the size of the page as its total. */
export async function* pages(key, service, log) {
    for (let start = 1; ; start += 1000) {
        const rows = await seoulPage(key, service, start, start + 999);
        if (start === 1) log?.info(`${service}: ${rows.length ? `field names: ${Object.keys(rows[0]).join(', ')}` : 'no records'}`);
        if (rows.length) yield rows;
        if (rows.length < 1000) return;
    }
}

export function distanceM(lat1, lon1, lat2, lon2) {
    const r = Math.PI / 180;
    const x = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
    return Math.round(2 * 6371000 * Math.asin(Math.sqrt(x)));
}

/** "37.5665,126.9780" to a point. Accepts the two numbers in either order. */
export function parsePoint(text) {
    if (!String(text ?? '').trim()) return null;
    const [a, b] = String(text).split(',').map(num);
    if (a === null || a === undefined || b === null || b === undefined) throw new Error('"Near" must be a latitude and a longitude, for example 37.5665,126.9780.');
    return a > 90 ? { lat: b, lon: a } : { lat: a, lon: b };
}

/** Rows within the radius, nearest first, with distanceM. Rows without coordinates are left out. */
export function nearest(rows, point, radiusM) {
    return rows.filter((r) => r.latitude && r.longitude).map((r) => ({ ...r, distanceM: distanceM(point.lat, point.lon, r.latitude, r.longitude) }))
        .filter((r) => r.distanceM <= radiusM).sort((a, b) => a.distanceM - b.distanceM);
}
