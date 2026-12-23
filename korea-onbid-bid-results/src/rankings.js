// Onbid's own rankings: biggest price drops, most watched, most viewed.
import { log } from 'apify';
import { CATEGORY_FIELDS, SOURCE, usageCategory } from './codes.js';
import { listingStatusEn, placeFromAddress, useEn } from './english.js';
import { crawl, kstDateTime, mapFields, num, resolveEndpoint } from './lib.js';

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
const DROPPED = ['cltrDivNm', 'prptDivCd', 'dspsMthodCd', 'pbctStatCd', ...CATEGORY_FIELDS];

export async function rankings(input, serviceKey, track = null) {
    const ranking = RANKINGS[input.ranking] ? input.ranking : 'bargains';
    const propertyType = ITEM_TYPE[input.propertyType] ? input.propertyType : 'realEstate';
    const params = { serviceKey, resultType: 'json', type: 'json', cltrDivNm: ITEM_TYPE[propertyType] };
    log.info(`Onbid ranking: ${ranking}, ${propertyType}`);
    const endpoint = await resolveEndpoint(RANKINGS[ranking].base, RANKINGS[ranking].ops, params);
    const maxItems = Math.min(Number(input.maxItems ?? 100), 1000);
    const tracker = await track?.({ maxItems, id: (r) => `${r.propertyId}|${r.auctionConditionId}`, watch: ['minimumBidKrw'] });
    return crawl({
        tracker, endpoint, params, maxItems, maxPages: 10, label: 'Ranking',
        toRows: (item) => {
            const row = { ranking, propertyType, ...mapFields(item, FIELDS, DROPPED, { num, date: kstDateTime }), usageCategoryKo: usageCategory(item), source: SOURCE, fetchedAt: new Date().toISOString() };
            return [{ ...row, usageCategory: useEn(row.usageCategoryKo), status: listingStatusEn(row.statusKo), ...placeFromAddress(row.itemTitle) }];
        },
    });
}
