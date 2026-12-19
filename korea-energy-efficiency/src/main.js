import { Actor, log } from 'apify';
import { crawl, requireKey, kstDateTime, num, mapFields } from './lib.js';

// 한국에너지공단_에너지소비효율등급 제품정보 (data.go.kr 15100647).
// Each product group has its own operation: EEP_01_LIST, EEP_02_LIST, ...
const BASE = 'https://apis.data.go.kr/B553530/eep';
const GROUPS = Array.from({ length: 30 }, (_, i) => `EEP_${String(i + 1).padStart(2, '0')}_LIST`);

const FIELDS = [
    ['MACH_TERM', 'productTypeKo'],
    ['ENTE_TERM', 'company'],
    ['MODEL_TERM', 'model'],
    ['OLDX_MODEL_TERM', 'previousModel'],
    ['MANUFAC_MAN_TERM', 'manufacturer'],
    ['GRADE', 'efficiencyGrade'],
    ['CONS_PWR', 'powerConsumption'],
    ['STANDARD_CAPA', 'standardCapacity'],
    ['R', 'efficiencyIndex'],
    ['HPRO_YN_NM', 'domesticOrImportKo'],
    ['TEST_ORG_TERM', 'testLab'],
    ['SHIP_PRARG_DD', 'shipmentDate', 'date'],
    ['DATA_REG_DT', 'registeredAt', 'date'],
    ['APP_NO', 'applicationNumber'],
    ['EFFIC', 'efficiency'], ['CONS_EFFIC', 'energyEfficiency'], ['SAMPLE_EFFIC', 'sampleEfficiency'],
    ['INPUT_PWR', 'inputPower'], ['MEAS_CONS_PWR', 'measuredPowerConsumption'], ['WAIT_PWR', 'standbyPower'],
    ['CAPA', 'capacity'], ['MAX_CAPA', 'maxCapacity'], ['STANDARD_CONS_AREA', 'standardCoverageArea'],
    ['FAN_DIAMETER', 'fanDiameter'], ['FORM_CODE', 'formKo'], ['BR_NUM', 'businessRegistrationNumber'],
];

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const serviceKey = requireKey();
const params = { serviceKey, apiType: 'json', resultType: 'json' };
if (input.model) params.q2 = input.model;
if (input.company) params.q3 = input.company;
const maxItems = Math.min(Number(input.maxItems ?? 100), 50000);
const groups = input.productGroups?.length ? input.productGroups : GROUPS;

let pushed = 0;
for (const op of groups) {
    if (pushed >= maxItems) break;
    try {
        pushed += await crawl({
            endpoint: `${BASE}/${op}`, params, maxItems: maxItems - pushed, maxPages: Number(input.maxPages ?? 20), label: op,
            toRows: (item) => {
                const row = mapFields(item, FIELDS, [], { num, date: kstDateTime });
                for (const k of Object.keys(row)) if (row[k] === 'NULL') row[k] = null;
                if (!row.model && !row.company) return [];
                return [{ ...row, productGroup: op, source: 'Korea Energy Agency via data.go.kr' }];
            },
        });
    } catch (e) {
        log.warning(`${op}: ${e.message.slice(0, 200)}`);
    }
}
log.info(`Done. ${pushed} products saved.`);
await Actor.exit();
