// Auction results per notice, with prices from the detail API. One row per auctioned property.
import { Actor, log } from 'apify';
import { ASSET_CATEGORY_EN, BID_METHOD, categoryCodes, DISPOSAL_METHOD, PROPERTY_TYPE, toYmd } from './codes.js';
import { competitionEn, fuelEn, noticeTypeEn, placeFromAddress, priceBasisEn, pricingEn, useEn } from './english.js';
import { addDays, kstDateTime, num, todayKst } from './lib.js';

// Request URL of 한국자산관리공사_차세대 온비드 공고 입찰결과목록 조회서비스 (data.go.kr 15157222),
// base + operation, e.g. https://apis.data.go.kr/B010003/<service>/<operation>. Filled in after the API application.
// Base URL from the data.go.kr catalog; the operation name follows the notice-list API's pattern (getPbancList2).
const ENDPOINT = process.env.ONBID_RESULT_ENDPOINT
    || 'https://apis.data.go.kr/B010003/OnbidPbancBidRsltListSrvc2/getPbancBidRsltList2';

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
    out.noticeTypeEn = noticeTypeEn(out.noticeType);
    out.source = 'onbid.co.kr (KAMCO) via data.go.kr';
    out.fetchedAt = new Date().toISOString();
    return out;
}

const RESULT_STATUS_EN = { 낙찰: 'sold', 유찰: 'no_sale', 수의계약가능: 'private_sale_available', 취소: 'cancelled', 개찰완료: 'opened' };

// One row per auctioned property, with prices, from the bid result detail API.
function propertyRows(noticeRow, detail) {
    const rows = [];
    for (const d of detail ?? []) {
        const noticeExtra = {
            pricingMethodKo: d.bidMthodNm ?? null,
            competitionTypeKo: d.cptnMthodNm ?? null,
            priceBasisKo: d.totalamtUnpcDivNm ?? null,
            pricingMethod: pricingEn(d.bidMthodNm),
            competitionType: competitionEn(d.cptnMthodNm),
            priceBasis: priceBasisEn(d.totalamtUnpcDivNm),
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
                usageCategory: useEn(category),
                ...placeFromAddress(noticeRow.propertyType === 'realEstate' ? c.onbidCltrNm : ''),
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
                fuel: fuelEn(c.fuelCont),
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

/** Reads the prices of new and changed notices only. The list has one entry per round and auction, so one notice can have many. */
export async function trackNotices(tracker, entries, withPrices) {
    const notices = new Map();
    for (const e of entries) {
        const key = String(e.noticeId);
        if (!notices.has(key)) notices.set(key, []);
        notices.get(key).push(e);
    }
    let read = 0;
    for (const [key, list] of notices) {
        const parts = [...new Set(list.map((e) => `${e.auctionId}|${e.auctionRound}|${e.bidOpening}|${e.resultStatusCode}`))];
        if (!tracker.isNewGroup(key, parts)) continue;
        if (tracker.room > 0) {
            // Older rounds of a known notice were there in earlier runs, also when they did not fit under maxItems then.
            const since = tracker.groupSince(key);
            read++;
            const priced = await withPrices(list);
            if (!priced) { tracker.waiting++; tracker.keepGroupWaiting(key); continue; }
            const waiting = tracker.waiting;
            tracker.save(tracker.take(since ? priced.filter((r) => String(r.bidOpening).slice(0, 10) >= since) : priced));
            if (tracker.waiting > waiting && !tracker.firstRun) { tracker.keepGroupWaiting(key); continue; }
        } else if (!tracker.firstRun) { tracker.waiting++; tracker.keepGroupWaiting(key); continue; }
        tracker.markGroup(key, parts);
    }
    log.info(`${entries.length} list entries, ${notices.size} notices, ${read} read because they are new or changed`);
}

export async function auctionResults(input, serviceKey, track = null) {
    const propertyType = input.propertyType ?? 'realEstate';
    const to = input.bidOpenTo || todayKst();
    const from = input.bidOpenFrom || addDays(to, -30);
    const maxItems = Math.min(Number(input.maxItems ?? 100), 5000);

    const baseParams = {
        serviceKey,
        resultType: 'json',
        numOfRows: String(PAGE_SIZE),
        cltrTypeCd: PROPERTY_TYPE[propertyType],
        prptDivCd: categoryCodes(input.assetCategories),
        opbdDtStart: toYmd(from, 'bidOpenFrom'),
        opbdDtEnd: toYmd(to, 'bidOpenTo'),
    };
    if (input.keyword) baseParams.onbidPbancNm = input.keyword;
    if (input.agency) baseParams.orgNm = input.agency;
    if (BID_METHOD[input.bidMethod]) baseParams.bidDivCd = BID_METHOD[input.bidMethod];
    if (DISPOSAL_METHOD[input.disposalMethod]) baseParams.dspsMthodCd = DISPOSAL_METHOD[input.disposalMethod];

    log.info(`Searching Onbid bid results: ${propertyType}, bid opening ${from} to ${to}, up to ${maxItems} results`);

    const tracker = await track?.({ maxItems, id: (r) => (r.propertyId ? `${r.noticeId}|${r.propertyId}|${r.auctionRound}|${r.bidOpening}` : `notice|${r.noticeId}|${r.auctionId}|${r.auctionRound}`), watch: ['resultStatus', 'resultStatusKo', 'winningBidKrw'] });
    // The detail API answers for the whole notice, so the other list entries of the same notice would repeat its rows.
    const priced = new Set();
    const withPrices = async (entries) => {
        const [notice] = entries;
        if (priced.has(notice.noticeNumber)) return [];
        const details = input.includePrices === false ? [] : await fetchDetails(serviceKey, notice.noticeNumber);
        // Without prices a tracked notice waits for the next run, because it would not be read again.
        if (tracker && !details) return null;
        const props = propertyRows(notice, details);
        if (props.length) priced.add(notice.noticeNumber);
        return props.length ? props : entries;
    };
    const tracked = [];

    let pushed = 0;
    for (let page = 1; tracker || pushed < maxItems; page++) {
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
        if (tracker) {
            tracked.push(...notices);
            if (page * PAGE_SIZE >= totalCount) break;
            continue;
        }
        let saved = 0;
        for (const notice of notices) {
            if (pushed >= maxItems) break;
            const rows = (await withPrices([notice])).slice(0, maxItems - pushed);
            await Actor.pushData(rows);
            pushed += rows.length;
            saved += rows.length;
        }
        log.info(`Page ${page}: saved ${saved} rows (total ${pushed}, ${totalCount} notices found)`);

        if (page * PAGE_SIZE >= totalCount) break;
    }

    if (tracker) await trackNotices(tracker, tracked, withPrices);
    return tracker ? tracker.finish() : pushed;
}
