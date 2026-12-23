// What is on offer now: real estate, vehicles, or equipment and goods. One API each, with mostly the same fields.
import { Actor, log } from 'apify';
import { ASSET_CATEGORY_EN, categoryCodes, CATEGORY_FIELDS, SOURCE, usageCategory } from './codes.js';
import { competitionEn, evictionEn, fuelEn, listingStatusEn, makerEn, placeEn, priceBasisEn, pricingEn, provinceEn, useEn } from './english.js';
import { fetchPage, kstDateTime, mapFields, num, PAGE_SIZE, readAll } from './lib.js';

const CONVERT = {
    num, date: kstDateTime, yn: (v) => (v === 'Y' ? true : v === 'N' ? false : null),
    assetCategory: (v) => ASSET_CATEGORY_EN[v] ?? v,
    disposal: (v) => ({ '0001': 'sale', '0002': 'lease' }[v] ?? v),
    bidMethod: (v) => ({ '0001': 'internet', '0002': 'onsite' }[v] ?? v),
    fuel: fuelEn,
    transmission: (v) => ({ 오토: 'automatic', 자동: 'automatic', 수동: 'manual' }[v] ?? null),
};

const PLACE_AND_PRICE = [
    ['lctnSdnm', 'province'], ['lctnSggnm', 'city'], ['lctnEmdNm', 'town'], ['pbctStatNm', 'statusKo'],
    ['apslEvlAmt', 'appraisalKrw', 'num'], ['lowstBidPrcIndctCont', 'minimumBidKrw', 'num'],
    ['apslPrcCtrsLowstBidRto', 'minimumBidToAppraisalPct', 'num'], ['frstBidPrc', 'firstRoundMinimumBidKrw', 'num'],
    ['frstCtrsLowstBidPrcRto', 'minimumBidToFirstRoundPct', 'num'], ['usbdNft', 'failedRounds', 'num'],
    ['cltrBidBgngDt', 'bidStart', 'date'], ['cltrBidEndDt', 'bidEnd', 'date'],
];
const AREA = [['landSqms', 'landAreaSqm', 'num'], ['bldSqms', 'buildingAreaSqm', 'num']];
const TERMS = [
    ['pvctTrgtYn', 'privateSaleAvailable', 'yn'], ['batcBidYn', 'bundleBid', 'yn'],
    ['collbBidPsblYn', 'jointBidAllowed', 'yn'], ['subtBidPsblYn', 'proxyBidAllowed', 'yn'],
];
const DETAILS = [
    ['prptDivCd', 'assetCategory', 'assetCategory'], ['prptDivNm', 'assetCategoryKo'],
    ['dspsMthodCd', 'disposalMethod', 'disposal'], ['dspsMthodNm', 'disposalMethodKo'],
    ['bidDivCd', 'bidMethod', 'bidMethod'], ['bidDivNm', 'bidMethodKo'],
    ['bidMthodNm', 'pricingMethodKo'], ['cptnMthodNm', 'competitionTypeKo'], ['totalamtUnpcDivNm', 'priceBasisKo'],
    ['orgNm', 'agency'], ['rqstOrgNm', 'requestingAgency'], ['thnlImgUrlAdr', 'thumbnailUrl'],
];
const IDS = [
    ['onbidCltrno', 'listingId'], ['cltrMngNo', 'propertyId'], ['onbidPbancNo', 'noticeId'],
    ['pbctNo', 'auctionId'], ['pbctNsq', 'auctionRound'], ['pbctsn', 'auctionSequence'], ['pbctCdtnNo', 'auctionConditionId'],
    ['pbctStatCd', 'statusCode'], ['rentMthodNm', 'leaseMethodKo'], ['rentPerdCont', 'leasePeriodKo'], ['mdfcnDt', 'updatedAt', 'date'],
];
const LOT = [['ltnoPnu', 'lotPnu'], ['rdnmPnu', 'roadAddressCode']];
const DROPPED = ['bidMthodCd', 'cptnMthodCd', 'totalamtUnpcDivCd', ...CATEGORY_FIELDS];
const NOT_FOR_GOODS = ['landSqms', 'bldSqms', 'evcRsbyTrgtCont', 'cltrPrdctNm', 'ltnoPnu', 'rdnmPnu'];

const KINDS = {
    realEstate: {
        endpoint: process.env.ONBID_PROPERTY_ENDPOINT || 'https://apis.data.go.kr/B010003/OnbidRlstListSrvc2/getRlstCltrList2', // data.go.kr 15157207
        fields: [['onbidCltrNm', 'propertyName'], ...PLACE_AND_PRICE, ...AREA, ...TERMS, ['evcRsbyTrgtCont', 'evictionResponsibilityKo'], ...DETAILS, ...LOT, ...IDS],
        dropped: DROPPED, searched: ['propertyName'],
    },
    vehicle: {
        endpoint: process.env.ONBID_CAR_ENDPOINT || 'https://apis.data.go.kr/B010003/OnbidCarListSrvc2/getCarCltrList2', // data.go.kr 15157233
        fields: [['onbidCltrNm', 'itemTitle'], ['cltrMkrNm', 'maker'], ['carMdlNm', 'model'], ['yrmdl', 'modelYear'], ['drvDstc', 'mileageKm', 'num'],
            ['fuelCont', 'fuel', 'fuel'], ['fuelCont', 'fuelKo'], ['pnsNm', 'transmission', 'transmission'], ['dsvlm', 'engineDisplacementCc', 'num'],
            ['carVhknNm', 'vehicleClassKo'], ['carColrNm', 'colorKo'], ['vhrnoCont', 'plateNumber'], ['qntyCont', 'quantityKo'],
            ...PLACE_AND_PRICE, ...TERMS, ...DETAILS, ...IDS],
        dropped: [...DROPPED, ...NOT_FOR_GOODS, 'prptNm', 'mvastCmdtyNm', 'mdlNm', 'mnftYr', 'mvastSizeCont', 'cltrWt', 'prdlcPlorCont', 'usePerdQnty', 'autrNm', 'mbsNm', 'mbsSctnoCont', 'cltrCstdPlcNm'],
        searched: ['itemTitle', 'maker', 'model', 'vehicleClassKo'],
    },
    movable: {
        endpoint: process.env.ONBID_MOVABLE_ENDPOINT || 'https://apis.data.go.kr/B010003/OnbidMvastListSrvc2/getMvastCltrList2', // data.go.kr 15157232
        fields: [['onbidCltrNm', 'itemTitle'], ['prptNm', 'itemName'], ['mvastCmdtyNm', 'itemDescriptionKo'], ['cltrMkrNm', 'maker'], ['mdlNm', 'model'],
            ['mnftYr', 'manufactureYear'], ['qntyCont', 'quantity'], ['mvastSizeCont', 'sizeKo'], ['cltrWt', 'weight'], ['prdlcPlorCont', 'originKo'],
            ['usePerdQnty', 'usagePeriod'], ['autrNm', 'artistKo'], ['mbsNm', 'membershipName'], ['mbsSctnoCont', 'membershipNumber'], ['cltrCstdPlcNm', 'storageLocationKo'],
            ...PLACE_AND_PRICE, ...TERMS, ...DETAILS, ...IDS],
        dropped: [...DROPPED, ...NOT_FOR_GOODS], searched: ['itemTitle', 'itemName', 'itemDescriptionKo', 'maker', 'model'],
    },
};

export function toListing(item, propertyType) {
    const kind = KINDS[propertyType];
    const row = { propertyType, usageCategoryKo: usageCategory(item), ...mapFields(item, kind.fields, kind.dropped, CONVERT), source: SOURCE, fetchedAt: new Date().toISOString() };
    // Onbid sends 0 when the first price is not published.
    row.firstRoundMinimumBidKrw ||= null;
    return Object.assign(row, {
        usageCategory: useEn(row.usageCategoryKo), status: listingStatusEn(row.statusKo),
        provinceEn: provinceEn(row.province), cityEn: placeEn(row.city), townEn: placeEn(row.town),
        pricingMethod: pricingEn(row.pricingMethodKo), competitionType: competitionEn(row.competitionTypeKo), priceBasis: priceBasisEn(row.priceBasisKo),
        ...(propertyType === 'realEstate' ? { evictionResponsibility: evictionEn(row.evictionResponsibilityKo) } : { makerEn: makerEn(row.maker) }),
    });
}

/** False for listings without a real bid date (placeholder year 2999) and for ended bidding. */
export function isScheduled(row, now = new Date()) {
    const end = row.bidEnd ? new Date(row.bidEnd) : null;
    return Boolean(end) && !Number.isNaN(end.getTime()) && end.getFullYear() < 2900 && end >= now;
}

export function matches(row, propertyType, { region = '', keyword = '' }) {
    const texts = [row.province, row.city, row.town, ...KINDS[propertyType].searched.map((f) => row[f])].filter(Boolean).map((t) => String(t).toLowerCase());
    return [...[region].flat(), keyword].map((w) => String(w ?? '').trim().toLowerCase()).filter(Boolean).every((w) => texts.some((t) => t.includes(w)));
}

/** addTo(row) can add more columns, for example past prices. */
export async function listings(input, serviceKey, addTo = (r) => r, track = null) {
    const propertyType = KINDS[input.propertyType] ? input.propertyType : 'realEstate';
    const maxItems = Math.min(Number(input.maxItems ?? 100), 5000);
    const maxPages = Number(input.maxPages ?? 50);
    const params = { serviceKey, resultType: 'json', numOfRows: String(PAGE_SIZE), prptDivCd: categoryCodes(input.assetCategories), pvctTrgtYn: input.privateSaleOnly ? 'Y' : 'N' };
    log.info(`Searching Onbid ${propertyType} listings, up to ${maxItems} results`);
    const read = (items) => items.map((i) => toListing(i, propertyType)).filter((r) => (input.includeUnscheduled || isScheduled(r)) && matches(r, propertyType, input));
    if (track) {
        // A listing can be new anywhere in the list, so all of it is read.
        const tracker = await track({ maxItems, id: (r) => `${r.propertyId}|${r.auctionConditionId}`, watch: ['minimumBidKrw', 'appraisalKrw', 'bidStart', 'bidEnd', 'privateSaleAvailable'] });
        await readAll((page, size) => fetchPage(KINDS[propertyType].endpoint, { ...params, numOfRows: String(size), pageNo: String(page) }), (items) => tracker.save(tracker.take(read(items)).map(addTo)));
        return tracker.finish();
    }
    let pushed = 0;
    for (let page = 1; pushed < maxItems && page <= maxPages; page++) {
        const { items, totalCount } = await fetchPage(KINDS[propertyType].endpoint, { ...params, pageNo: String(page) });
        if (!items.length) break;
        const rows = read(items).slice(0, maxItems - pushed).map(addTo);
        if (rows.length) await Actor.pushData(rows);
        pushed += rows.length;
        log.info(`Page ${page}: saved ${rows.length} of ${items.length} listings (total ${pushed}, ${totalCount} in Onbid)`);
        if (page * PAGE_SIZE >= totalCount) break;
    }
    return pushed;
}
