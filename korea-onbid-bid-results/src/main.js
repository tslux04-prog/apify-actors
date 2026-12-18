import { Actor, log } from 'apify';

// Request URL of 한국자산관리공사_차세대 온비드 공고 입찰결과목록 조회서비스 (data.go.kr 15157222),
// base + operation, e.g. https://apis.data.go.kr/B010003/<service>/<operation>. Filled in after the API application.
// Base URL from the data.go.kr catalog; the operation name follows the notice-list API's pattern (getPbancList2).
const ENDPOINT = process.env.ONBID_RESULT_ENDPOINT
    || 'https://apis.data.go.kr/B010003/OnbidPbancBidRsltListSrvc2/getPbancBidRsltList2';

const PROPERTY_TYPE = { realEstate: '0001', vehicle: '0002', movable: '0003' };
const ASSET_CATEGORY = {
    public: '0002', financialCollateral: '0003', surplus: '0004', otherGeneral: '0005',
    foreclosed: '0006', seized: '0007', trust: '0008', national: '0010',
    publicDevelopment: '0011', bankruptcy: '0013',
};
const ASSET_CATEGORY_EN = Object.fromEntries(Object.entries(ASSET_CATEGORY).map(([k, v]) => [v, k]));
const BID_METHOD = { internet: '0001', onsite: '0002' };
const DISPOSAL_METHOD = { sale: '0001', lease: '0002' };
const PAGE_SIZE = 100;

// 한국자산관리공사_차세대 온비드 공고 입찰결과상세 조회서비스 (data.go.kr 15157258): prices per notice.
const DETAIL_ENDPOINT = process.env.ONBID_RESULT_DETAIL_ENDPOINT
    || 'https://apis.data.go.kr/B010003/OnbidPbancBidRsltDtlSrvc2/getPbancBidRsltDtl2';
let detailsAvailable = true;

// Fetch the bid result details (winning price, appraisal, minimum bid, bidders) of one notice.
// Returns null when the detail API is not available, so the list still works without it.
async function fetchDetails(serviceKey, noticeNumber) {
    if (!detailsAvailable || !noticeNumber) return null;
    const params = new URLSearchParams({ serviceKey, resultType: 'json', pageNo: '1', numOfRows: '100', pbancMngNo: noticeNumber });
    const res = await fetch(`${DETAIL_ENDPOINT}?${params}`, { headers: { Accept: 'application/json' } });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch {
        log.warning(`Detail API unavailable (HTTP ${res.status}): ${text.slice(0, 200)}. Continuing without prices.`);
        detailsAvailable = false;
        return null;
    }
    const { header, items } = extractPage(json);
    const gatewayError = json.OpenAPI_ServiceResponse?.cmmMsgHeader;
    if (gatewayError) {
        log.warning(`Detail API refused: ${gatewayError.errMsg} (${gatewayError.returnAuthMsg}). Continuing without prices.`);
        detailsAvailable = false;
        return null;
    }
    if (header.resultCode && !['00', '0', '000'].includes(String(header.resultCode))) {
        log.warning(`Detail API error ${header.resultCode}: ${header.resultMsg}. Continuing without prices.`);
        detailsAvailable = false;
        return null;
    }
    if (!detailsLogged && items[0]) {
        detailsLogged = true;
        log.info(`Detail API field names: ${Object.keys(items[0]).map((k) => JSON.stringify(k)).join(', ')}`);
    }
    return items;
}
let detailsLogged = false;

// Today in Korea time as YYYY-MM-DD.
function todayKst() {
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function addDays(isoDate, days) {
    const d = new Date(`${isoDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

function toYmd(isoDate, fieldName) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
        throw new Error(`${fieldName} must look like 2026-12-31, got "${isoDate}"`);
    }
    return isoDate.replaceAll('-', '');
}

// data.go.kr APIs wrap results in slightly different shapes; find the item list wherever it is.
function extractPage(json) {
    const root = json.response ?? json;
    const header = root.header ?? {};
    const body = root.body ?? {};
    let items = body.items?.item ?? body.items ?? body.item ?? [];
    if (!Array.isArray(items)) items = items ? [items] : [];
    const totalCount = Number(body.totalCount ?? items.length);
    return { header, items, totalCount };
}

// "202612101040" (Korea time) -> "2026-12-10T10:40:00+09:00"
function kstDateTime(v) {
    const m = /^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/.exec(String(v ?? ''));
    if (!m) return v ?? null;
    if (!m[4]) return `${m[1]}-${m[2]}-${m[3]}`;
    return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5] ?? '00'}:00+09:00`;
}

const BID_METHOD_EN = { '0001': 'internet', '0002': 'onsite' };
const DISPOSAL_EN = { '0001': 'sale', '0002': 'lease' };

// Field names from the API can differ in case or underscores, so match loosely.
const looseKey = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');

// Every field the API returns (bid-results API, checked against a real response on 2026-12-18), in output order.
// [API field, English name, how to convert]
const FIELDS = [
    ['onbidPbancNo', 'noticeId'],
    ['pbancMngNo', 'noticeNumber'],
    ['onbidPbancNm', 'noticeTitle'],
    ['orgNm', 'agency'],
    ['rspbSbrNm', 'department'],
    ['pbancYmd', 'noticeDate', 'date'],
    ['prptDivCd', 'assetCategory', 'assetCategory'],
    ['prptDivNm', 'assetCategoryKo'],
    ['dspsMthodCd', 'disposalMethod', 'disposal'],
    ['dspsMthodNm', 'disposalMethodKo'],
    ['cltrOpbdDt', 'bidOpening', 'date'],
    ['exctStatNm', 'resultStatusKo'],
    ['exctStatCd', 'resultStatusCode'],
    ['pbancKindNm', 'noticeType'],
    ['pbancKindCd', 'noticeTypeCode'],
    ['pbctNo', 'auctionId'],
    ['pbctNsq', 'auctionRound'],
    ['pbctsn', 'auctionSequence'],
];
const KNOWN = new Set(FIELDS.map(([api]) => looseKey(api)));

const CONVERT = {
    date: kstDateTime,
    assetCategory: (v) => ASSET_CATEGORY_EN[v] ?? v,
    disposal: (v) => DISPOSAL_EN[v] ?? v,
    bidMethod: (v) => BID_METHOD_EN[v] ?? v,
};

// Clean English field names; a field the API adds later is kept under its original name.
function normalize(raw, propertyType) {
    const byLoose = {};
    for (const [k, v] of Object.entries(raw)) byLoose[looseKey(k)] = v;
    const out = { propertyType };
    for (const [api, name, conv] of FIELDS) {
        const v = byLoose[looseKey(api)];
        out[name] = v === undefined || v === null || v === '' ? null : conv ? CONVERT[conv](v) : v;
    }
    for (const [k, v] of Object.entries(raw)) if (!KNOWN.has(looseKey(k))) out[k] = v;
    out.source = 'onbid.co.kr (KAMCO) via data.go.kr';
    out.fetchedAt = new Date().toISOString();
    return out;
}

await Actor.init();

const input = (await Actor.getInput()) ?? {};
const serviceKey = process.env.ONBID_SERVICE_KEY;
if (!serviceKey) {
    throw new Error('Actor owner setup missing: set ONBID_SERVICE_KEY (secret) and the API endpoint.');
}

const propertyType = input.propertyType ?? 'realEstate';
const categories = (input.assetCategories?.length ? input.assetCategories : Object.keys(ASSET_CATEGORY))
    .map((c) => ASSET_CATEGORY[c])
    .filter(Boolean);
const to = input.bidOpenTo || todayKst();
const from = input.bidOpenFrom || addDays(to, -30);
const maxItems = Math.min(Number(input.maxItems ?? 100), 5000);

const baseParams = {
    serviceKey,
    resultType: 'json',
    numOfRows: String(PAGE_SIZE),
    cltrTypeCd: PROPERTY_TYPE[propertyType],
    prptDivCd: categories.join(','),
    opbdDtStart: toYmd(from, 'bidOpenFrom'),
    opbdDtEnd: toYmd(to, 'bidOpenTo'),
};
if (input.keyword) baseParams.onbidPbancNm = input.keyword;
if (input.agency) baseParams.orgNm = input.agency;
if (BID_METHOD[input.bidMethod]) baseParams.bidDivCd = BID_METHOD[input.bidMethod];
if (DISPOSAL_METHOD[input.disposalMethod]) baseParams.dspsMthodCd = DISPOSAL_METHOD[input.disposalMethod];

log.info(`Searching Onbid bid results: ${propertyType}, bid opening ${from} to ${to}, up to ${maxItems} results`);

const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const RESULT_STATUS_EN = { 낙찰: 'sold', 유찰: 'no_sale', 수의계약가능: 'private_sale_available', 취소: 'cancelled', 개찰완료: 'opened' };

// One row per auctioned property, with prices, from the bid result detail API.
function propertyRows(noticeRow, detail) {
    const rows = [];
    for (const d of detail ?? []) {
        const noticeExtra = {
            pricingMethodKo: d.bidMthodNm ?? null,
            competitionTypeKo: d.cptnMthodNm ?? null,
            priceBasisKo: d.totalamtUnpcDivNm ?? null,
            bidAmountsPublic: d.bidAmtRlsYn === 'Y' ? true : d.bidAmtRlsYn === 'N' ? false : null,
        };
        for (const c of d.cltrBidRsltClgList ?? []) {
            const appraisal = num(c.apslEvlAmt);
            const minimumBid = num(c.lowstBidPrcIndctCont);
            const winningBid = num(c.scfbAmt);
            const category = [c.cltrUsgLclsCtgrNm, c.cltrUsgMclsCtgrNm, c.cltrUsgSclsCtgrNm].filter(Boolean).join(' > ');
            const prop = {
                propertyId: c.cltrMngNo ?? null,
                propertyName: c.onbidCltrNm ?? null,
                usageCategoryKo: category || null,
                resultStatus: RESULT_STATUS_EN[c.pbctStatNm] ?? null,
                resultStatusKo: c.pbctStatNm ?? null,
                appraisalKrw: appraisal,
                minimumBidKrw: minimumBid,
                winningBidKrw: winningBid,
                winningBidToAppraisalPct: winningBid && appraisal ? Math.round((winningBid / appraisal) * 1000) / 10 : null,
                validBidders: num(c.vldBddrNope),
                invalidBidders: num(c.nfctBddrNope),
                landAreaSqm: num(c.landSqms),
                buildingAreaSqm: num(c.bldSqms),
                bundleBid: c.batcBidYn === 'Y',
                vehicleYear: c.yrmdl ?? null,
                vehicleMileageKm: num(c.drvDstc),
                vehicleFuel: c.fuelCont ?? null,
                engineDisplacementCc: num(c.dsvlm),
                bidOpening: kstDateTime(c.cltrOpbdDt) ?? noticeRow.bidOpening,
                auctionRound: c.pbctNsq ?? noticeRow.auctionRound,
            };
            // Notice fields follow; the property's own values win, and the notice-level status code is dropped.
            const rest = Object.entries(noticeRow).filter(([k]) => !(k in prop) && k !== 'resultStatusCode');
            rows.push({ ...prop, ...Object.fromEntries(rest), ...noticeExtra });
        }
    }
    return rows;
}

let pushed = 0;
for (let page = 1; pushed < maxItems; page++) {
    const params = new URLSearchParams({ ...baseParams, pageNo: String(page) });
    const url = `${ENDPOINT}?${params}`;

    let json;
    for (let attempt = 1; ; attempt++) {
        const res = await fetch(url, { headers: { Accept: 'application/json' } });
        const text = await res.text();
        try {
            json = JSON.parse(text);
            break;
        } catch {
            // The gateway answers errors (bad key, quota) in XML.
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

    const notices = items.map((item) => normalize(item, propertyType));
    let saved = 0;
    for (const notice of notices) {
        if (pushed >= maxItems) break;
        let rows = [notice];
        if (input.includePrices !== false) {
            const detail = await fetchDetails(serviceKey, notice.noticeNumber);
            const props = propertyRows(notice, detail);
            if (props.length) rows = props;
        }
        rows = rows.slice(0, maxItems - pushed);
        await Actor.pushData(rows);
        pushed += rows.length;
        saved += rows.length;
    }
    log.info(`Page ${page}: saved ${saved} rows (total ${pushed}, ${totalCount} notices found)`);

    if (page * PAGE_SIZE >= totalCount) break;
}

log.info(`Done. ${pushed} rows saved.`);
await Actor.exit();
