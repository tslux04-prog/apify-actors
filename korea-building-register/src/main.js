import { Actor, log } from 'apify';
import { crawl, requireKey, kstDateTime, num, mapFields } from './lib.js';

// 국토교통부_건축HUB_건축물대장정보 서비스 (data.go.kr 15134735), 표제부 (building title section).
const ENDPOINT = 'https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo';

const FIELDS = [
    ['platPlc', 'lotAddressKo'], ['newPlatPlc', 'roadAddressKo'], ['bldNm', 'buildingName'], ['dongNm', 'buildingBlockName'],
    ['mainPurpsCdNm', 'mainUseKo'], ['etcPurps', 'otherUseKo'], ['strctCdNm', 'structureKo'], ['roofCdNm', 'roofKo'],
    ['grndFlrCnt', 'floorsAboveGround', 'num'], ['ugrndFlrCnt', 'floorsBelowGround', 'num'], ['heit', 'heightM', 'num'],
    ['platArea', 'siteAreaSqm', 'num'], ['archArea', 'buildingAreaSqm', 'num'], ['totArea', 'totalFloorAreaSqm', 'num'],
    ['bcRat', 'buildingCoveragePct', 'num'], ['vlRat', 'floorAreaRatioPct', 'num'],
    ['hhldCnt', 'households', 'num'], ['hoCnt', 'units', 'num'], ['fmlyCnt', 'families', 'num'],
    ['rideUseElvtCnt', 'passengerElevators', 'num'], ['emgenUseElvtCnt', 'emergencyElevators', 'num'],
    ['indrMechUtcnt', 'indoorMechanicalParking', 'num'], ['indrAutoUtcnt', 'indoorParking', 'num'],
    ['oudrMechUtcnt', 'outdoorMechanicalParking', 'num'], ['oudrAutoUtcnt', 'outdoorParking', 'num'],
    ['useAprDay', 'useApprovalDate', 'date'], ['pmsDay', 'permitDate', 'date'], ['stcnsDay', 'constructionStartDate', 'date'],
    ['engrGrade', 'energyGrade'], ['rserthqkDsgnApplyYn', 'seismicDesign'],
    ['regstrKindCdNm', 'registerTypeKo'], ['mainAtchGbCdNm', 'mainOrAnnexKo'],
    ['sigunguCd', 'sigunguCode'], ['bjdongCd', 'legalDongCode'], ['bun', 'mainLotNumber'], ['ji', 'subLotNumber'],
    ['mgmBldrgstPk', 'registerId'], ['crtnDay', 'updatedDate', 'date'],
];

const pad4 = (v) => (v === undefined || v === null || v === '' ? undefined : String(v).padStart(4, '0'));

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const serviceKey = requireKey();
const lots = input.lots?.length ? input.lots : [{ legalDongCode: input.legalDongCode, mainLotNumber: input.mainLotNumber, subLotNumber: input.subLotNumber }];
const maxItems = Math.min(Number(input.maxItems ?? 100), 20000);

let pushed = 0;
for (const lot of lots) {
    const code = String(lot.legalDongCode ?? '').replace(/\D/g, '');
    if (code.length !== 10) { log.warning(`Skipping lot with invalid 10-digit legal dong code: ${JSON.stringify(lot)}`); continue; }
    const params = { serviceKey, _type: 'json', sigunguCd: code.slice(0, 5), bjdongCd: code.slice(5) };
    if (pad4(lot.mainLotNumber)) params.bun = pad4(lot.mainLotNumber);
    if (pad4(lot.subLotNumber)) params.ji = pad4(lot.subLotNumber);
    pushed += await crawl({
        endpoint: ENDPOINT, params, maxItems: maxItems - pushed, maxPages: Number(input.maxPages ?? 20),
        toRows: (item) => {
            const row = mapFields(item, FIELDS, ['rnum', 'regstrKindCd', 'mainAtchGbCd', 'strctCd', 'mainPurpsCd', 'roofCd'], { num, date: kstDateTime });
            for (const k of Object.keys(row)) if (row[k] === '') row[k] = null;
            return [{ ...row, source: 'MOLIT building register via data.go.kr' }];
        },
    });
    if (pushed >= maxItems) break;
}
log.info(`Done. ${pushed} buildings saved.`);
await Actor.exit();
