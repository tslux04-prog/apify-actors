// Results per item (한국자산관리공사_온비드 물건 입찰결과목록 조회서비스, data.go.kr 15157252), and what similar items sold for.
import { Actor, log } from 'apify';
import { ASSET_CATEGORY_EN, categoryCodes, CATEGORY_FIELDS, PROPERTY_TYPE, SOURCE, toYmd, usageCategory } from './codes.js';
import { fuelEn, makerEn, placeFromAddress, useEn } from './english.js';
import { addDays, fetchPage, kstDateTime, mapFields, num, PAGE_SIZE, readAll, resolveEndpoint, todayKst } from './lib.js';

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
    return { ...row, resultStatus: STATUS_EN[row.resultStatusKo] ?? null, usageCategoryKo: usageCategory(item), usageCategory: useEn(usageCategory(item)), ...placeFromAddress(propertyType === 'realEstate' ? row.itemTitle : ''), makerEn: makerEn(row.maker), fuel: fuelEn(row.fuelKo), propertyType, source: SOURCE };
}

const SOLD = '0010';
async function query(input, serviceKey, propertyType, from, to) {
    const params = { serviceKey, resultType: 'json', cltrTypeCd: PROPERTY_TYPE[propertyType], prptDivCd: categoryCodes(input.assetCategories), opbdDtStart: toYmd(from, 'bidOpenFrom'), opbdDtEnd: toYmd(to, 'bidOpenTo'), ...(input.soldOnly === false ? {} : { pbctStatCd: SOLD }) };
    const endpoint = await resolveEndpoint(BASE, OPERATIONS, params);
    return (page, size = PAGE_SIZE) => fetchPage(endpoint, { ...params, pageNo: String(page), numOfRows: String(size) });
}

export async function soldPrices(input, serviceKey, track = null) {
    const propertyType = PROPERTY_TYPE[input.propertyType] ? input.propertyType : 'realEstate';
    const to = input.bidOpenTo || todayKst();
    const from = input.bidOpenFrom || addDays(to, -30);
    const maxItems = Math.min(Number(input.maxItems ?? 100), 5000);
    const words = [input.keyword, ...[input.region].flat()].map((w) => String(w ?? '').trim().toLowerCase()).filter(Boolean);
    log.info(`Searching Onbid sold prices: ${propertyType}, bid opening ${from} to ${to}`);
    const read = await query(input, serviceKey, propertyType, from, to);
    const wanted = (items) => items.map((i) => toResult(i, propertyType)).filter((r) => (input.soldOnly === false || r.resultStatus === 'sold') && words.every((w) => JSON.stringify(r).toLowerCase().includes(w)));
    if (track) {
        const tracker = await track({ maxItems, id: (r) => `${r.propertyId}|${r.auctionConditionId}|${r.auctionRound}|${r.bidOpening}`, watch: ['resultStatus', 'winningBidKrw'] });
        await readAll(read, (items) => tracker.save(tracker.take(wanted(items))));
        return tracker.finish();
    }
    let pushed = 0;
    for (let page = 1; pushed < maxItems && page <= Number(input.maxPages ?? 50); page++) {
        const { items, totalCount } = await read(page);
        if (!items.length) break;
        const rows = wanted(items).slice(0, maxItems - pushed);
        if (rows.length) await Actor.pushData(rows);
        pushed += rows.length;
        log.info(`Page ${page}: saved ${rows.length} (total ${pushed}, ${totalCount} results in this period)`);
        if (page * PAGE_SIZE >= totalCount) break;
    }
    return pushed;
}

/** Sold items of the last `days` days. Reads the first page, then the rest up to maxPages, 4 at a time. */
export async function soldHistory(serviceKey, propertyType, { days = 90, maxPages = 60 } = {}) {
    const to = todayKst();
    const read = await query({}, serviceKey, propertyType, addDays(to, -days), to);
    const first = await read(1);
    const pages = Math.min(maxPages, Math.ceil(first.totalCount / PAGE_SIZE));
    const all = [...first.items];
    const queue = Array.from({ length: Math.max(0, pages - 1) }, (_, i) => i + 2);
    await Promise.all(Array.from({ length: 4 }, async () => { for (let p = queue.shift(); p; p = queue.shift()) all.push(...(await read(p)).items); }));
    const sold = all.map((i) => toResult(i, propertyType)).filter((r) => r.resultStatus === 'sold' && r.winningBidKrw > 0);
    log.info(`Past prices: ${sold.length} sold items among ${all.length} of ${first.totalCount} sales in the last ${days} days`);
    return sold;
}

const median = (list) => { const s = list.filter((n) => typeof n === 'number').sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : null; };
const quantile = (list, q) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * q)] ?? null;
const plain = (s) => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

const firstYear = (v) => num(String(v ?? '').match(/\d{4}/)?.[0]);
const close = (a, b, share) => !a || !b || Math.abs(a - b) <= share * a;
const perSqm = (r) => { const area = r.buildingAreaSqm || r.landAreaSqm; return area ? Math.round(r.winningBidKrw / area) : null; };

/** Groups of past sales from close to loose. There is no "same use anywhere" group: such prices say nothing about the item. */
function groups(row, sold) {
    if (row.propertyType === 'realEstate') {
        const inPlace = (place) => sold.filter((r) => String(r.itemTitle ?? '').startsWith(place));
        return row.province ? [...(row.city ? [['same_use_and_city', inPlace(`${row.province} ${row.city}`)]] : []), ['same_use_and_province', inPlace(row.province)]] : [];
    }
    const model = plain(row.model);
    if (model.length < 2) return [];
    const same = sold.filter((r) => { const m = plain(r.model); return m.length > 1 && (m.includes(model) || model.includes(m)); });
    const year = firstYear(row.modelYear);
    const alike = year ? same.filter((r) => Math.abs((firstYear(r.modelYear) ?? 0) - year) <= 3 && close(row.engineDisplacementCc, r.engineDisplacementCc, 0.2)) : [];
    return year ? [['same_model_and_age', alike]] : [['same_model', same]];
}

/** Returns a function that adds `similarSales` to a listing. Sales are compared with sales, leases with leases. */
export function comparer(sold, { minimum = 3 } = {}) {
    const byUse = new Map();
    const key = (r) => `${r.usageCategoryKo}|${r.disposalMethodKo}`;
    for (const r of sold) { if (!byUse.has(key(r))) byUse.set(key(r), []); byUse.get(key(r)).push(r); }
    return (row) => {
        const [basis, found] = groups(row, byUse.get(key(row)) ?? []).find(([, l]) => l.length >= minimum) ?? [];
        if (!basis) return { ...row, similarSales: null };
        const shares = found.map((r) => r.winningBidToAppraisalPct).filter((n) => n > 0);
        const pct = shares.length >= minimum ? median(shares) : null;
        const [low, high] = [quantile(shares, 0.25), quantile(shares, 0.75)];
        // Forest land, for example, sells for anything from 5% to 150% of the appraisal. A price from such a median would mislead.
        const steady = pct && high <= 2 * low;
        return { ...row, similarSales: {
            basis, count: found.length, medianWinningBidKrw: median(found.map((r) => r.winningBidKrw)), medianWinningBidToAppraisalPct: pct, middleHalfOfAppraisalPct: pct ? [low, high] : null,
            medianPricePerSqmKrw: row.propertyType === 'realEstate' ? median(found.map(perSqm)) : null, medianBidders: median(found.map((r) => r.validBidders)),
            roughPriceKrw: steady && row.appraisalKrw ? Math.round((row.appraisalKrw * pct) / 100) : null,
            examples: [...found].sort((a, b) => String(b.bidOpening).localeCompare(String(a.bidOpening))).slice(0, 3).map((r) => ({ itemTitle: r.itemTitle, modelYear: r.modelYear ?? null, appraisalKrw: r.appraisalKrw, winningBidKrw: r.winningBidKrw, bidOpening: r.bidOpening })),
        } };
    };
}
