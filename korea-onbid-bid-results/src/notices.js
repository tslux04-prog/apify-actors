// Upcoming auction notices (한국자산관리공사_차세대 온비드 공고목록 조회서비스).
import { log } from 'apify';
import { ASSET_CATEGORY_EN, BID_METHOD, categoryCodes, DISPOSAL_METHOD, PROPERTY_TYPE, SOURCE, toYmd } from './codes.js';
import { noticeTypeEn } from './english.js';
import { addDays, crawl, kstDateTime, mapFields, todayKst } from './lib.js';

const ENDPOINT = `https://apis.data.go.kr/B010003/OnbidPbancListSrvc2/${process.env.ONBID_OPERATION || 'getPbancList2'}`;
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
    ['bidDivCd', 'bidMethod', 'bidMethod'],
    ['bidDivNm', 'bidMethodKo'],
    ['cltrBidBgngDt', 'bidStart', 'date'],
    ['cltrBidEndDt', 'bidEnd', 'date'],
    ['cltrOpbdDt', 'bidOpening', 'date'],
    ['pbancKindNm', 'noticeType'],
    ['pbancKindCd', 'noticeTypeCode'],
    ['pbctNo', 'auctionId'],
    ['pbctNsq', 'auctionRound'],
    ['pbctsn', 'auctionSequence'],
];
const CONVERT = {
    date: kstDateTime, assetCategory: (v) => ASSET_CATEGORY_EN[v] ?? v,
    disposal: (v) => ({ '0001': 'sale', '0002': 'lease' }[v] ?? v), bidMethod: (v) => ({ '0001': 'internet', '0002': 'onsite' }[v] ?? v),
};

export async function notices(input, serviceKey, track = null) {
    const propertyType = PROPERTY_TYPE[input.propertyType] ? input.propertyType : 'realEstate';
    const from = input.bidOpenFrom || todayKst();
    const to = input.bidOpenTo || addDays(from, 30);
    const params = { serviceKey, resultType: 'json', cltrTypeCd: PROPERTY_TYPE[propertyType], prptDivCd: categoryCodes(input.assetCategories), opbdDtStart: toYmd(from, 'bidOpenFrom'), opbdDtEnd: toYmd(to, 'bidOpenTo') };
    const words = [input.keyword, ...[input.region].flat()].map((w) => String(w ?? '').trim()).filter(Boolean);
    if (words[0]) params.onbidPbancNm = words[0];
    if (input.agency) params.orgNm = input.agency;
    if (BID_METHOD[input.bidMethod]) params.bidDivCd = BID_METHOD[input.bidMethod];
    if (DISPOSAL_METHOD[input.disposalMethod]) params.dspsMthodCd = DISPOSAL_METHOD[input.disposalMethod];
    log.info(`Searching Onbid notices: ${propertyType}, bid opening ${from} to ${to}`);
    const maxItems = Math.min(Number(input.maxItems ?? 100), 5000);
    const tracker = await track?.({ maxItems, id: (r) => `${r.noticeId}|${r.auctionId}|${r.auctionRound}`, watch: ['bidStart', 'bidEnd', 'bidOpening', 'noticeTypeCode'] });
    return crawl({
        tracker, endpoint: ENDPOINT, params, maxItems, label: 'Notices',
        toRows: (item) => {
            const row = { propertyType, ...mapFields(item, FIELDS, [], CONVERT), source: SOURCE, fetchedAt: new Date().toISOString() };
            row.noticeTypeEn = noticeTypeEn(row.noticeType);
            return words.every((w) => String(row.noticeTitle).includes(w)) ? [row] : [];
        },
    });
}
