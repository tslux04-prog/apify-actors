// 열린국회정보 OpenAPI (open.assembly.go.kr).
const ASM = 'https://open.assembly.go.kr/portal/openapi';
export async function asmPage(key, service, params, page, size) {
    const url = `${ASM}/${service}?${new URLSearchParams({ KEY: key, Type: 'json', pIndex: String(page), pSize: String(size), ...params })}`;
    let json;
    for (let attempt = 1; !json; attempt++) {
        const res = await fetch(url);
        const text = await res.text();
        try { json = JSON.parse(text); } catch {
            if (attempt >= 3) throw new Error(`Assembly API returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`);
            await new Promise((r) => { setTimeout(r, attempt * 2000); });
        }
    }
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
/** Every row of a service, for runs that compare everything with the last run. */
export async function asmAll(key, service, params) {
    const size = 1000;
    const first = await asmPage(key, service, params, 1, size);
    const all = [...first.rows];
    const pages = Math.min(200, Math.ceil(first.total / size));
    for (let from = 2; from <= pages; from += 4) {
        const batch = Array.from({ length: Math.min(4, pages - from + 1) }, (_, i) => asmPage(key, service, params, from + i, size));
        for (const { rows } of await Promise.all(batch)) all.push(...rows);
    }
    return all;
}
export const clean = (v) => { if (typeof v === 'string') v = v.trim(); return v === '' || v === undefined ? null : v; };
export function mapFields(item, fields) {
    const out = {};
    for (const [api, name] of Object.entries(fields)) out[name] = clean(item[api]);
    for (const [k, v] of Object.entries(item)) if (!(k in fields)) out[k] = clean(v);
    return out;
}
export const PARTY_EN = { 더불어민주당: 'Democratic Party of Korea', 국민의힘: 'People Power Party', 조국혁신당: 'Rebuilding Korea Party', 개혁신당: 'Reform Party', 진보당: 'Progressive Party', 기본소득당: 'Basic Income Party', 사회민주당: 'Social Democratic Party', 무소속: 'Independent' };
export const SOURCE = 'Korean National Assembly (open.assembly.go.kr)';
