import { Actor, log } from 'apify';
import { crawl, requireKey, resolveEndpoint, kstDateTime, num, mapFields } from './lib.js';

// 한국자산관리공사_온비드 순위물건목록 조회서비스 (data.go.kr 15157709 / 15157699 / 15157704).
// Operation names are not published, so the actor tries likely names in order.
const RANKINGS = {
    bargains: { base: 'https://apis.data.go.kr/B010003/Onbid50PctDecrCltrSrvc', ops: ['get50PctDecrCltrList', 'getOnbid50PctDecrCltrList', 'get50PctDecrCltr', 'getDecrCltrList'] },
    mostWatched: { base: 'https://apis.data.go.kr/B010003/OnbidItrsCltrRnkClgSrvc', ops: ['getItrsCltrRnkClgList', 'getItrsCltrRnkClg', 'getOnbidItrsCltrRnkClg', 'getItrsCltrRnkList'] },
    mostViewed: { base: 'https://apis.data.go.kr/B010003/OnbidInqRnkClgSrvc', ops: ['getInqRnkClgList', 'getInqRnkClg', 'getOnbidInqRnkClg', 'getInqRnkList'] },
};
const ITEM_TYPE = { realEstate: '부동산', movable: '동산', vehicle: '자동차' };

const FIELDS = [
    ['sn', 'rank', 'num'],
    ['onbidCltrNm', 'itemTitle'],
    ['pbctStatNm', 'statusKo'],
    ['apslEvlAmt', 'appraisalKrw', 'num'],
    ['lowstBidPrcIndctCont', 'minimumBidKrw', 'num'],
    ['apslPrcCtrsLowstBidRto', 'minimumBidToAppraisalPct', 'num'],
    ['frstCtrsLowstBidPrcRto', 'minimumBidToFirstRoundPct', 'num'],
    ['cltrBidBgngDt', 'bidStart', 'date'], ['cltrBidEndDt', 'bidEnd', 'date'],
    ['prptDivNm', 'assetCategoryKo'], ['dspsMthodNm', 'disposalMethodKo'],
    ['thnlImgUrlAdr', 'thumbnailUrl'], ['totDt', 'rankingDate', 'date'],
    ['cltrMngNo', 'propertyId'], ['pbctCdtnNo', 'auctionConditionId'], ['onbidPbancNo', 'noticeId'], ['pbctNo', 'auctionId'],
];
const DROPPED = ['cltrDivNm', 'prptDivCd', 'dspsMthodCd', 'pbctStatCd', 'cltrUsgLclsCtgrId', 'cltrUsgMclsCtgrId', 'cltrUsgSclsCtgrId',
    'cltrUsgLclsCtgrNm', 'cltrUsgMclsCtgrNm', 'cltrUsgSclsCtgrNm'];

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const serviceKey = requireKey();
const ranking = RANKINGS[input.ranking] ? input.ranking : 'bargains';
const itemType = ITEM_TYPE[input.itemType] ? input.itemType : 'realEstate';
const params = { serviceKey, resultType: 'json', type: 'json', cltrDivNm: ITEM_TYPE[itemType] };

log.info(`Onbid ranking: ${ranking}, ${itemType}`);
const endpoint = await resolveEndpoint(RANKINGS[ranking].base, RANKINGS[ranking].ops, params);
const pushed = await crawl({
    endpoint, params, maxItems: Math.min(Number(input.maxItems ?? 100), 1000), maxPages: 10,
    toRows: (item) => {
        const row = mapFields(item, FIELDS, DROPPED, { num, date: kstDateTime });
        row.usageCategoryKo = [item.cltrUsgLclsCtgrNm, item.cltrUsgMclsCtgrNm, item.cltrUsgSclsCtgrNm].filter(Boolean).join(' > ') || null;
        return [{ ranking, itemType, ...row, source: 'onbid.co.kr (KAMCO) via data.go.kr', fetchedAt: new Date().toISOString() }];
    },
});
log.info(`Done. ${pushed} items saved.`);
await Actor.exit();
