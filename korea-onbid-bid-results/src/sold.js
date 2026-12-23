// Results per item (한국자산관리공사_온비드 물건 입찰결과목록 조회서비스, data.go.kr 15157252), and what similar items sold for.
import { Actor, log } from 'apify';
import { ASSET_CATEGORY_EN, categoryCodes, CATEGORY_FIELDS, PROPERTY_TYPE, SOURCE, toYmd, usageCategory } from './codes.js';
import { addDays, fetchPage, kstDateTime, mapFields, num, PAGE_SIZE, resolveEndpoint, todayKst } from './lib.js';

const BASE = 'https://apis.data.go.kr/B010003/OnbidCltrBidRsltListSrvc2';
const OPERATIONS = ['getCltrBidRsltList2', 'getCltrBidRsltList'];
const STATUS_EN = { 낙찰: 'sold', 유찰: 'no_sale', 수의계약가능: 'private_sale_available', 취소: 'cancelled' };
const FIELDS = [
    ['onbidCltrNm', 'itemTitle'], ['pbctStatNm', 'resultStatusKo'],
    ['apslEvlAmt', 'appraisalKrw', 'num'], ['lowstBidPrcIndctCont', 'minimumBidKrw', 'num'], ['scfbAmt', 'winningBidKrw', 'num'],
    ['vldBddrNope', 'validBidders', 'num'], ['cltrOpbdDt', 'bidOpening', 'date'],
    ['prptDivCd', 'assetCategory', 'asset'], ['prptDivNm', 'assetCategoryKo'],
    ['apslPrcCtrsScfbPrcRto', 'winningBidToAppraisalPct', 'num'], ['lowstBidCtrsScfbPrcRto', 'winningBidToMinimumBidPct', 'num'], ['nfctBddrNope', 'invalidBidders', 'num'],
    ['cltrMkrNm', 'maker'], ['carMdlNm', 'model'], ['yrmdl', 'modelYear'], ['drvDstc', 'mileageKm', 'num'], ['fuelCont', 'fuelKo'], ['dsvlm', 'engineDisplacementCc', 'num'],
    ['landSqms', 'landAreaSqm', 'num'], ['bldSqms', 'buildingAreaSqm', 'num'],
    ['dspsMthodNm', 'disposalMethodKo'], ['pbctNsq', 'auctionRound'], ['orgNm', 'agency'],
    ['cltrMngNo', 'propertyId'], ['pbctCdtnNo', 'auctionConditionId'], ['onbidCltrno', 'listingId'],
    ['onbidPbancNo', 'noticeId'], ['pbctNo', 'auctionId'], ['pbctStatCd', 'resultStatusCode'],
];
const DROPPED = ['dspsMthodCd', 'pbctsn', ...CATEGORY_FIELDS];
const CONVERT = { num, date: kstDateTime, asset: (v) => ASSET_CATEGORY_EN[v] ?? v };

export function toResult(item, propertyType) {
    const row = mapFields(item, FIELDS, DROPPED, CONVERT);
    return { ...row, resultStatus: STATUS_EN[row.resultStatusKo] ?? null, usageCategoryKo: usageCategory(item), propertyType, source: SOURCE };
}

async function query(input, serviceKey, propertyType, from, to) {
    const params = { serviceKey, resultType: 'json', cltrTypeCd: PROPERTY_TYPE[propertyType], prptDivCd: categoryCodes(input.assetCategories), opbdDtStart: toYmd(from, 'bidOpenFrom'), opbdDtEnd: toYmd(to, 'bidOpenTo') };
    const endpoint = await resolveEndpoint(BASE, OPERATIONS, params);
    return (page) => fetchPage(endpoint, { ...params, pageNo: String(page), numOfRows: String(PAGE_SIZE) });
}

export async function soldPrices(input, serviceKey) {
    const propertyType = PROPERTY_TYPE[input.propertyType] ? input.propertyType : 'realEstate';
    const to = input.bidOpenTo || todayKst();
    const from = input.bidOpenFrom || addDays(to, -30);
    const maxItems = Math.min(Number(input.maxItems ?? 100), 5000);
    const words = [input.keyword, input.region].map((w) => String(w ?? '').trim()).filter(Boolean);
    log.info(`Searching Onbid sold prices: ${propertyType}, bid opening ${from} to ${to}`);
    const read = await query(input, serviceKey, propertyType, from, to);
    let pushed = 0;
    for (let page = 1; pushed < maxItems && page <= Number(input.maxPages ?? 50); page++) {
        const { items, totalCount } = await read(page);
        if (!items.length) break;
        const rows = items.map((i) => toResult(i, propertyType)).filter((r) => (input.soldOnly === false || r.resultStatus === 'sold') && words.every((w) => JSON.stringify(r).includes(w))).slice(0, maxItems - pushed);
        if (rows.length) await Actor.pushData(rows);
        pushed += rows.length;
        log.info(`Page ${page}: saved ${rows.length} (total ${pushed}, ${totalCount} results in this period)`);
        if (page * PAGE_SIZE >= totalCount) break;
    }
    return pushed;
}

/** Sold items of the last `days` days. Reads the first page, then the rest up to maxPages, 4 at a time. */
export async function soldHistory(serviceKey, propertyType, { days = 90, maxPages = 40 } = {}) {
    const to = todayKst();
    const read = await query({}, serviceKey, propertyType, addDays(to, -days), to);
    const first = await read(1);
    const pages = Math.min(maxPages, Math.ceil(first.totalCount / PAGE_SIZE));
    const all = [...first.items];
    const queue = Array.from({ length: Math.max(0, pages - 1) }, (_, i) => i + 2);
    await Promise.all(Array.from({ length: 4 }, async () => { for (let p = queue.shift(); p; p = queue.shift()) all.push(...(await read(p)).items); }));
    const sold = all.map((i) => toResult(i, propertyType)).filter((r) => r.resultStatus === 'sold' && r.winningBidKrw > 0);
    log.info(`Past prices: ${sold.length} sold items among ${all.length} of ${first.totalCount} results in the last ${days} days`);
    return sold;
}

const median = (list) => { const s = list.filter((n) => typeof n === 'number').sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : null; };
const plain = (s) => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Returns a function that adds `similarSales` to a listing: same model for vehicles, otherwise same use, in the same province when there are enough sales. */
export function comparer(sold, { minimum = 3 } = {}) {
    const byUse = new Map();
    for (const r of sold) byUse.set(r.usageCategoryKo, [...(byUse.get(r.usageCategoryKo) ?? []), r]);
    return (row) => {
        const use = byUse.get(row.usageCategoryKo) ?? [];
        const model = plain(row.model);
        const tries = [
            ['same_model', model.length > 1 ? use.filter((r) => plain(r.model).includes(model) || (plain(r.model).length > 1 && model.includes(plain(r.model)))) : []],
            ['same_use_and_province', row.province ? use.filter((r) => String(r.itemTitle ?? '').startsWith(row.province)) : []],
            ['same_use', use],
        ];
        const [basis, found] = tries.find(([, l]) => l.length >= minimum) ?? [];
        if (!basis) return { ...row, similarSales: null };
        const pct = median(found.map((r) => r.winningBidToAppraisalPct).filter((n) => n > 0));
        return { ...row, similarSales: {
            basis, count: found.length, medianWinningBidKrw: median(found.map((r) => r.winningBidKrw)), medianWinningBidToAppraisalPct: pct, medianBidders: median(found.map((r) => r.validBidders)),
            roughPriceKrw: pct && row.appraisalKrw ? Math.round((row.appraisalKrw * pct) / 100) : null,
            examples: [...found].sort((a, b) => String(b.bidOpening).localeCompare(String(a.bidOpening))).slice(0, 3).map((r) => ({ itemTitle: r.itemTitle, appraisalKrw: r.appraisalKrw, winningBidKrw: r.winningBidKrw, bidOpening: r.bidOpening })),
        } };
    };
}
