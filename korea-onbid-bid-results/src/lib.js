// Shared helpers for data.go.kr actors: paging, error handling, field-name logging.
import { Actor, log } from 'apify';

export const PAGE_SIZE = 100;

export function kstDateTime(v) {
    const m = /^(\d{4})-?(\d{2})-?(\d{2})(\d{2})?(\d{2})?/.exec(String(v ?? ''));
    if (!m) return v ?? null;
    if (!m[4]) return `${m[1]}-${m[2]}-${m[3]}`;
    return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5] ?? '00'}:00+09:00`;
}

export function todayKst() {
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDays(isoDate, days) {
    const d = new Date(`${isoDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

export const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const looseKey = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');

// fields: [[apiName, englishName, convert?]]; unknown fields are kept under their API names.
export function mapFields(raw, fields, dropped = [], convert = {}) {
    const byLoose = {};
    for (const [k, v] of Object.entries(raw)) byLoose[looseKey(k)] = typeof v === 'string' ? v.trim() : v;
    const known = new Set([...fields.map(([a]) => a), ...dropped].map(looseKey));
    const out = {};
    for (const [api, name, conv] of fields) {
        const v = byLoose[looseKey(api)];
        if (out[name] !== undefined && (v === undefined || v === null || v === '')) continue;
        out[name] = v === undefined || v === null || v === '' || v === '-' ? null : conv ? (convert[conv] ?? ((x) => x))(v) : v;
    }
    for (const [k, v] of Object.entries(raw)) if (!known.has(looseKey(k))) out[k] = typeof v === 'string' ? v.trim() : v;
    return out;
}

function extractPage(json) {
    const gateway = json.OpenAPI_ServiceResponse?.cmmMsgHeader;
    if (gateway) throw new Error(`data.go.kr refused the request: ${gateway.errMsg} (${gateway.returnAuthMsg})`);
    const root = json.response ?? json;
    const header = root.header ?? {};
    const body = root.body ?? root;
    let items = body.items?.item ?? body.items ?? body.item ?? body.data ?? [];
    if (!Array.isArray(items)) items = items ? [items] : [];
    return { header, items, totalCount: Number(body.totalCount ?? items.length) };
}

// Short failures of data.go.kr. A refused key or a used-up quota does not get better with a retry.
const BUSY = /SERVICETIMEOUT|SERVICE_TIMEOUT|HTTP_ERROR|APPLICATION_ERROR/;
const TRIES = 5;

/** Reads one answer of data.go.kr. Timeouts and answers that are not JSON are tried again. */
export async function fetchJson(url) {
    for (let attempt = 1; ; attempt++) {
        let problem;
        try {
            const res = await fetch(url, { headers: { Accept: 'application/json' } });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                const gateway = json.OpenAPI_ServiceResponse?.cmmMsgHeader;
                if (!gateway || !BUSY.test(gateway.errMsg)) return json;
                problem = `data.go.kr is not answering: ${gateway.errMsg} (${gateway.returnAuthMsg})`;
            } catch {
                problem = `API returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`;
            }
        } catch (e) {
            problem = `No connection to the API: ${e.cause?.code ?? e.message}`;
        }
        if (attempt >= TRIES) throw new Error(problem);
        log.warning(`${problem.slice(0, 150)}. Retrying in ${attempt * 2}s`);
        await new Promise((r) => setTimeout(r, attempt * 2000));
    }
}

export async function fetchPage(endpoint, params) {
    const json = await fetchJson(`${endpoint}?${new URLSearchParams(params)}`);
    const page = extractPage(json);
    const code = page.header.resultCode ?? json.resultCode;
    if (code && !['00', '0', '000', 'INFO-000'].includes(String(code))) {
        throw new Error(`API error ${code}: ${page.header.resultMsg ?? json.resultMsg}`);
    }
    return page;
}

/** Reads every page, for runs that compare everything with the last run. Pages are large, and the size that the API really returns is respected. */
export async function readAll(read, onItems, { size = 1000, maxPages = 400 } = {}) {
    let first = await read(1, size).catch((e) => { log.warning(`Pages of ${size} were refused (${e.message.slice(0, 200)}). Trying ${PAGE_SIZE}.`); size = PAGE_SIZE; return read(1, size); });
    const total = first.totalCount;
    if (first.items.length && first.items.length < size && first.items.length < total) size = first.items.length;
    const pages = Math.min(maxPages, Math.ceil(total / size));
    onItems(first.items);
    first = null;
    for (let from = 2; from <= pages; from += 3) {
        const batch = Array.from({ length: Math.min(3, pages - from + 1) }, (_, i) => read(from + i, size));
        for (const { items } of await Promise.all(batch)) onItems(items);
    }
    log.info(`Read ${total} records in ${pages} pages of ${size}`);
    if (pages * size < total) log.warning(`Only the first ${pages * size} of ${total} records were compared.`);
}

// Pages through an API until maxItems rows are saved. toRows(item) returns rows (0 or more) to save.
export async function crawl({ endpoint, params, maxItems, toRows, maxPages = 100, label = 'API', tracker = null }) {
    if (tracker) {
        await readAll((page, size) => fetchPage(endpoint, { ...params, pageNo: String(page), numOfRows: String(size) }), (items) => tracker.save(tracker.take(items.flatMap(toRows))));
        return tracker.finish();
    }
    let pushed = 0;
    let logged = false;
    for (let page = 1; pushed < maxItems && page <= maxPages; page++) {
        const { items, totalCount } = await fetchPage(endpoint, { ...params, pageNo: String(page), numOfRows: String(PAGE_SIZE) });
        if (!items.length) break;
        if (!logged) { logged = true; log.info(`${label} field names: ${Object.keys(items[0]).map((k) => JSON.stringify(k)).join(', ')}`); }
        const rows = (await Promise.all(items.map(toRows))).flat().slice(0, maxItems - pushed);
        if (rows.length) await Actor.pushData(rows);
        pushed += rows.length;
        log.info(`Page ${page}: saved ${rows.length} (total ${pushed}, ${totalCount} available)`);
        if (page * PAGE_SIZE >= totalCount) break;
    }
    return pushed;
}

export function requireKey() {
    const key = process.env.DATA_GO_KR_KEY || process.env.ONBID_SERVICE_KEY;
    if (!key) throw new Error('Actor owner setup missing: set the ONBID_SERVICE_KEY environment variable (secret).');
    return key;
}

// Some operation names are not published; try candidates in order and remember the first that answers.
export async function resolveEndpoint(base, candidates, params) {
    let lastError;
    for (const op of candidates) {
        const endpoint = `${base}/${op}`;
        try {
            await fetchPage(endpoint, { ...params, pageNo: '1', numOfRows: '1' });
            log.info(`Using ${endpoint}`);
            return endpoint;
        } catch (e) {
            if (/refused the request/.test(e.message) && !/NOT_FOUND|NO_OPENAPI/i.test(e.message)) throw e;
            lastError = e;
        }
    }
    throw new Error(`No working operation among ${candidates.join(', ')}: ${lastError?.message}`);
}
