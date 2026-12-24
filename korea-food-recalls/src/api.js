// 식품안전나라 OpenAPI. URL format: /api/{key}/{serviceId}/json/{startIdx}/{endIdx}[/PARAM=value]
const BASE = 'http://openapi.foodsafetykorea.go.kr/api';
export const PAGE = 500;
const BUSY_TRIES = 7;
export const SOURCE = 'Ministry of Food and Drug Safety (foodsafetykorea.go.kr)';

export async function readPage(key, service, start, extra = '') {
    const url = `${BASE}/${encodeURIComponent(key)}/${service}/json/${start}/${start + PAGE - 1}${extra}`;
    let json;
    for (let attempt = 1; !json; attempt++) {
        const res = await fetch(url);
        const text = await res.text();
        try { json = JSON.parse(text); } catch {
            if (attempt >= 3) throw new Error(`Food Safety Korea returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`);
        }
        // INFO-500: the key is in use at this moment, for example by another run.
        if (json && (json[service] ?? json).RESULT?.CODE === 'INFO-500' && attempt < BUSY_TRIES) json = null;
        if (!json) await new Promise((r) => { setTimeout(r, attempt * 2000 + Math.random() * 1000); });
    }
    const body = json[service] ?? json;
    const code = body.RESULT?.CODE;
    if (code === 'INFO-200') return { items: [], total: 0 };
    if (code && code !== 'INFO-000') throw new Error(`Food Safety Korea error ${code}: ${body.RESULT?.MSG}`);
    return { items: body.row ?? [], total: Number(body.total_count ?? 0) };
}
