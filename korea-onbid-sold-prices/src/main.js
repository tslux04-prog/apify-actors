import { Actor, log } from 'apify';
import { crawl, requireKey, resolveEndpoint, todayKst, addDays, kstDateTime, num, mapFields } from './lib.js';

// 한국자산관리공사_온비드 물건 입찰결과목록 조회서비스 (data.go.kr 15157252).
const BASE = 'https://apis.data.go.kr/B010003/OnbidCltrBidRsltListSrvc2';
const OPERATIONS = ['getCltrBidRsltList2', 'getCltrBidRsltList'];

const PROPERTY_TYPE = { realEstate: '0001', vehicle: '0002', movable: '0003' };
const ASSET_CATEGORY = {
    public: '0002', financialCollateral: '0003', surplus: '0004', otherGeneral: '0005', foreclosed: '0006',
    seized: '0007', trust: '0008', national: '0010', publicDevelopment: '0011', bankruptcy: '0013',
};
const ASSET_CATEGORY_EN = Object.fromEntries(Object.entries(ASSET_CATEGORY).map(([k, v]) => [v, k]));
const STATUS_EN = { 낙찰: 'sold', 유찰: 'no_sale', 수의계약가능: 'private_sale_available', 취소: 'cancelled' };

// Mapped after the first real response; unknown fields keep their API names.
const FIELDS = [
    ['onbidCltrNm', 'itemTitle'],
    ['pbctStatNm', 'resultStatusKo'],
    ['apslEvlAmt', 'appraisalKrw', 'num'],
    ['lowstBidPrcIndctCont', 'minimumBidKrw', 'num'],
    ['scfbAmt', 'winningBidKrw', 'num'],
    ['vldBddrNope', 'validBidders', 'num'],
    ['cltrOpbdDt', 'bidOpening', 'date'],
    ['prptDivCd', 'assetCategory', 'asset'], ['prptDivNm', 'assetCategoryKo'],
    ['apslPrcCtrsScfbPrcRto', 'winningBidToAppraisalPct', 'num'],
    ['lowstBidCtrsScfbPrcRto', 'winningBidToMinimumBidPct', 'num'],
    ['nfctBddrNope', 'invalidBidders', 'num'],
    ['cltrMkrNm', 'maker'], ['carMdlNm', 'model'], ['yrmdl', 'modelYear'], ['drvDstc', 'mileageKm', 'num'],
    ['fuelCont', 'fuelKo'], ['dsvlm', 'engineDisplacementCc', 'num'],
    ['landSqms', 'landAreaSqm', 'num'], ['bldSqms', 'buildingAreaSqm', 'num'],
    ['dspsMthodNm', 'disposalMethodKo'], ['pbctNsq', 'auctionRound'],
    ['orgNm', 'agency'],
    ['cltrMngNo', 'propertyId'], ['pbctCdtnNo', 'auctionConditionId'], ['onbidCltrno', 'listingId'],
    ['onbidPbancNo', 'noticeId'], ['pbctNo', 'auctionId'], ['pbctStatCd', 'resultStatusCode'],
];
const DROPPED = ['dspsMthodCd', 'cltrUsgLclsCtgrId', 'cltrUsgMclsCtgrId', 'cltrUsgSclsCtgrId', 'cltrUsgLclsCtgrNm', 'cltrUsgMclsCtgrNm', 'cltrUsgSclsCtgrNm', 'pbctsn'];
const CONVERT = { num, date: kstDateTime, asset: (v) => ASSET_CATEGORY_EN[v] ?? v };

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const serviceKey = requireKey();
const propertyType = input.propertyType ?? 'vehicle';
const to = input.bidOpenTo || todayKst();
const from = input.bidOpenFrom || addDays(to, -30);
const categories = (input.assetCategories?.length ? input.assetCategories : Object.keys(ASSET_CATEGORY)).map((c) => ASSET_CATEGORY[c]).filter(Boolean);
const params = {
    serviceKey, resultType: 'json',
    cltrTypeCd: PROPERTY_TYPE[propertyType],
    prptDivCd: categories.join(','),
    opbdDtStart: from.replaceAll('-', ''),
    opbdDtEnd: to.replaceAll('-', ''),
};
const keyword = (input.keyword ?? '').trim();

log.info(`Searching Onbid results: ${propertyType}, bid opening ${from} to ${to}`);
const endpoint = await resolveEndpoint(BASE, OPERATIONS, params);
const pushed = await crawl({
    endpoint, params, maxItems: Math.min(Number(input.maxItems ?? 100), 10000), maxPages: Number(input.maxPages ?? 50),
    toRows: (item) => {
        const row = mapFields(item, FIELDS, DROPPED, CONVERT);
        row.resultStatus = STATUS_EN[row.resultStatusKo] ?? null;
        row.usageCategoryKo = [item.cltrUsgLclsCtgrNm, item.cltrUsgMclsCtgrNm, item.cltrUsgSclsCtgrNm].filter(Boolean).join(' > ') || null;
        row.propertyType = propertyType;
        row.source = 'onbid.co.kr (KAMCO) via data.go.kr';
        if (input.soldOnly && row.resultStatus !== 'sold') return [];
        if (keyword && !JSON.stringify(row).includes(keyword)) return [];
        return [row];
    },
});
log.info(`Done. ${pushed} results saved.`);
await Actor.exit();
