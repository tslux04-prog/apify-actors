import { Actor, log } from 'apify';

// 한국자산관리공사_차세대 온비드 부동산 물건목록 조회서비스 (data.go.kr 15157207).
// Operation name follows the other Onbid APIs' pattern (getPbancList2, getPbancBidRsltList2).
const ENDPOINT = process.env.ONBID_PROPERTY_ENDPOINT
    || 'https://apis.data.go.kr/B010003/OnbidRlstListSrvc2/getRlstList2';

const ASSET_CATEGORY = {
    public: '0002', financialCollateral: '0003', surplus: '0004', otherGeneral: '0005',
    foreclosed: '0006', seized: '0007', trust: '0008', national: '0010',
    publicDevelopment: '0011', bankruptcy: '0013',
};
const ASSET_CATEGORY_EN = Object.fromEntries(Object.entries(ASSET_CATEGORY).map(([k, v]) => [v, k]));
const PAGE_SIZE = 100;

// "202612101040" (Korea time) -> "2026-12-10T10:40:00+09:00"
function kstDateTime(v) {
    const m = /^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/.exec(String(v ?? ''));
    if (!m) return v ?? null;
    if (!m[4]) return `${m[1]}-${m[2]}-${m[3]}`;
    return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5] ?? '00'}:00+09:00`;
}

// data.go.kr APIs wrap results in slightly different shapes; find the item list wherever it is.
function extractPage(json) {
    const gateway = json.OpenAPI_ServiceResponse?.cmmMsgHeader;
    if (gateway) throw new Error(`data.go.kr refused the request: ${gateway.errMsg} (${gateway.returnAuthMsg})`);
    const root = json.response ?? json;
    const header = root.header ?? {};
    const body = root.body ?? {};
    let items = body.items?.item ?? body.items ?? body.item ?? [];
    if (!Array.isArray(items)) items = items ? [items] : [];
    return { header, items, totalCount: Number(body.totalCount ?? items.length) };
}

// Field names are mapped to English once a real response has been seen; until then rows keep the API's names.
function normalize(item) {
    return {
        assetCategory: ASSET_CATEGORY_EN[item.prptDivCd] ?? null,
        ...item,
        source: 'onbid.co.kr (KAMCO) via data.go.kr',
        fetchedAt: new Date().toISOString(),
    };
}

await Actor.init();

const input = (await Actor.getInput()) ?? {};
const serviceKey = process.env.ONBID_SERVICE_KEY;
if (!serviceKey) throw new Error('Actor owner setup missing: set the ONBID_SERVICE_KEY environment variable (secret).');

const categories = (input.assetCategories?.length ? input.assetCategories : Object.keys(ASSET_CATEGORY))
    .map((c) => ASSET_CATEGORY[c]).filter(Boolean);
const maxItems = Math.min(Number(input.maxItems ?? 100), 5000);
const baseParams = {
    serviceKey,
    resultType: 'json',
    numOfRows: String(PAGE_SIZE),
    prptDivCd: categories.join(','),
    pvctTrgtYn: input.privateSaleOnly ? 'Y' : 'N',
};

log.info(`Searching Onbid real estate listings, up to ${maxItems} results`);

let pushed = 0;
for (let page = 1; pushed < maxItems; page++) {
    const url = `${ENDPOINT}?${new URLSearchParams({ ...baseParams, pageNo: String(page) })}`;
    let json;
    for (let attempt = 1; ; attempt++) {
        const res = await fetch(url, { headers: { Accept: 'application/json' } });
        const text = await res.text();
        try { json = JSON.parse(text); break; } catch {
            if (attempt >= 3) throw new Error(`Onbid API returned non-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`);
            log.warning(`Non-JSON answer (HTTP ${res.status}), retrying in ${attempt * 2}s`);
            await new Promise((r) => setTimeout(r, attempt * 2000));
        }
    }
    const { header, items, totalCount } = extractPage(json);
    if (header.resultCode && !['00', '0', '000'].includes(String(header.resultCode))) {
        throw new Error(`Onbid API error ${header.resultCode}: ${header.resultMsg}`);
    }
    if (items.length === 0) break;
    if (page === 1) log.info(`API field names: ${Object.keys(items[0]).map((k) => JSON.stringify(k)).join(', ')}`);

    const batch = items.slice(0, maxItems - pushed).map(normalize);
    await Actor.pushData(batch);
    pushed += batch.length;
    log.info(`Page ${page}: saved ${batch.length} listings (total ${pushed} of ${totalCount})`);
    if (page * PAGE_SIZE >= totalCount) break;
}

log.info(`Done. ${pushed} listings saved.`);
await Actor.exit();
