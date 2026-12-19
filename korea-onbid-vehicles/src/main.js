import { Actor, log } from 'apify';

// 한국자산관리공사_차세대 온비드 차량 물건목록 조회서비스 (data.go.kr 15157233).
// Operation name confirmed from the data.go.kr application page.
const ENDPOINT = process.env.ONBID_CAR_ENDPOINT
    || 'https://apis.data.go.kr/B010003/OnbidCarListSrvc2/getCarCltrList2';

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

const looseKey = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const yn = (v) => (v === 'Y' ? true : v === 'N' ? false : null);
const CODE_EN = {
    assetCategory: (v) => ASSET_CATEGORY_EN[v] ?? v,
    disposal: (v) => ({ '0001': 'sale', '0002': 'lease' }[v] ?? v),
    bidMethod: (v) => ({ '0001': 'internet', '0002': 'onsite' }[v] ?? v),
    date: kstDateTime, num, yn,
    fuel: (v) => ({ 가솔린: 'gasoline', 휘발유: 'gasoline', 디젤: 'diesel', 경유: 'diesel', LPG: 'lpg', 전기: 'electric', 하이브리드: 'hybrid', 수소: 'hydrogen', CNG: 'cng' }[v] ?? null),
    transmission: (v) => ({ 오토: 'automatic', 자동: 'automatic', 수동: 'manual' }[v] ?? null),
};

// Every field the API returns (checked against a real response on 2026-12-19), in output order.
// Fields whose meaning is not certain are kept under their original names.
const FIELDS = [
    ['onbidCltrNm', 'itemTitle'],
    ['cltrMkrNm', 'maker'], ['carMdlNm', 'model'], ['yrmdl', 'modelYear'],
    ['drvDstc', 'mileageKm', 'num'], ['fuelCont', 'fuel', 'fuel'], ['fuelCont', 'fuelKo'],
    ['pnsNm', 'transmission', 'transmission'], ['dsvlm', 'engineDisplacementCc', 'num'],
    ['carVhknNm', 'vehicleClassKo'], ['carColrNm', 'colorKo'], ['vhrnoCont', 'plateNumber'], ['qntyCont', 'quantityKo'],
    ['lctnSdnm', 'province'], ['lctnSggnm', 'city'], ['lctnEmdNm', 'town'],
    ['pbctStatNm', 'statusKo'],
    ['apslEvlAmt', 'appraisalKrw', 'num'],
    ['lowstBidPrcIndctCont', 'minimumBidKrw', 'num'],
    ['apslPrcCtrsLowstBidRto', 'minimumBidToAppraisalPct', 'num'],
    ['frstBidPrc', 'firstRoundMinimumBidKrw', 'num'],
    ['frstCtrsLowstBidPrcRto', 'minimumBidToFirstRoundPct', 'num'],
    ['usbdNft', 'failedRounds', 'num'],
    ['cltrBidBgngDt', 'bidStart', 'date'], ['cltrBidEndDt', 'bidEnd', 'date'],
    ['pvctTrgtYn', 'privateSaleAvailable', 'yn'], ['batcBidYn', 'bundleBid', 'yn'],
    ['collbBidPsblYn', 'jointBidAllowed', 'yn'], ['subtBidPsblYn', 'proxyBidAllowed', 'yn'],
    ['prptDivCd', 'assetCategory', 'assetCategory'], ['prptDivNm', 'assetCategoryKo'],
    ['dspsMthodCd', 'disposalMethod', 'disposal'], ['dspsMthodNm', 'disposalMethodKo'],
    ['bidDivCd', 'bidMethod', 'bidMethod'], ['bidDivNm', 'bidMethodKo'],
    ['bidMthodNm', 'pricingMethodKo'], ['cptnMthodNm', 'competitionTypeKo'], ['totalamtUnpcDivNm', 'priceBasisKo'],
    ['orgNm', 'agency'], ['rqstOrgNm', 'requestingAgency'],
    ['thnlImgUrlAdr', 'thumbnailUrl'],
    ['onbidCltrno', 'listingId'], ['cltrMngNo', 'propertyId'], ['onbidPbancNo', 'noticeId'],
    ['pbctNo', 'auctionId'], ['pbctNsq', 'auctionRound'], ['pbctsn', 'auctionSequence'], ['pbctCdtnNo', 'auctionConditionId'],
    ['pbctStatCd', 'statusCode'], ['rentMthodNm', 'leaseMethodKo'], ['rentPerdCont', 'leasePeriodKo'],
    ['mdfcnDt', 'updatedAt', 'date'],
];
// Codes already given as names, and the category ids, are dropped.
const DROPPED = ['prptNm', 'mvastCmdtyNm', 'mdlNm', 'mnftYr', 'mvastSizeCont', 'cltrWt', 'prdlcPlorCont', 'usePerdQnty', 'autrNm', 'mbsNm', 'mbsSctnoCont', 'cltrCstdPlcNm', 'landSqms', 'bldSqms', 'evcRsbyTrgtCont', 'cltrPrdctNm', 'ltnoPnu', 'rdnmPnu', 'bidMthodCd', 'cptnMthodCd', 'totalamtUnpcDivCd', 'cltrUsgLclsCtgrId', 'cltrUsgMclsCtgrId', 'cltrUsgSclsCtgrId',
    'cltrUsgLclsCtgrNm', 'cltrUsgMclsCtgrNm', 'cltrUsgSclsCtgrNm'];
const KNOWN = new Set([...FIELDS.map(([api]) => api), ...DROPPED].map(looseKey));

function normalize(raw) {
    const byLoose = {};
    for (const [k, v] of Object.entries(raw)) byLoose[looseKey(k)] = v;
    const category = [raw.cltrUsgLclsCtgrNm, raw.cltrUsgMclsCtgrNm, raw.cltrUsgSclsCtgrNm].filter(Boolean).join(' > ');
    const out = { usageCategoryKo: category || null };
    for (const [api, name, conv] of FIELDS) {
        if (!name) continue;
        const rawValue = byLoose[looseKey(api)];
        const v = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
        out[name] = v === undefined || v === null || v === '' || v === '-' ? null : conv ? CODE_EN[conv](v) : v;
    }
    for (const [k, v] of Object.entries(raw)) if (!KNOWN.has(looseKey(k))) out[k] = v;
    out.source = 'onbid.co.kr (KAMCO) via data.go.kr';
    out.fetchedAt = new Date().toISOString();
    return out;
}

// Listings with no real bid date (placeholder year 2999) or whose bidding already ended.
function isScheduled(row) {
    const end = row.bidEnd ? new Date(row.bidEnd) : null;
    return end && !Number.isNaN(end.getTime()) && end.getFullYear() < 2900 && end >= new Date();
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

log.info(`Searching Onbid vehicle listings, up to ${maxItems} results`);

let pushed = 0;
const MAX_PAGES = Number(input.maxPages ?? 50);
for (let page = 1; pushed < maxItems && page <= MAX_PAGES; page++) {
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

    const region = (input.region ?? '').trim();
    const rows = items.map(normalize)
        .filter((r) => input.includeUnscheduled || isScheduled(r))
        .filter((r) => !region || [r.province, r.city, r.town, r.itemTitle, r.maker, r.model, r.vehicleClassKo].some((v) => v && String(v).includes(region)));
    const batch = rows.slice(0, maxItems - pushed);
    await Actor.pushData(batch);
    pushed += batch.length;
    log.info(`Page ${page}: saved ${batch.length} of ${items.length} listings (total ${pushed}, ${totalCount} in Onbid)`);
    if (page * PAGE_SIZE >= totalCount) break;
}

log.info(`Done. ${pushed} listings saved.`);
await Actor.exit();
