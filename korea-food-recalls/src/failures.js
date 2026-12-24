// 식품안전나라 OpenAPI, 검사부적합(국내).
import { SOURCE } from './api.js';
import { limitEn, measured, productTypeEn, resultEn, testEn, testType } from './english.js';

export const FAILURES = 'I2620';
const FIELDS = {
    PRDTNM: 'productName', PRDT_NM: 'productName', BSSH_NM: 'companyName', BSSHNM: 'companyName', ADDR: 'companyAddressKo', SITE_ADDR: 'companyAddressKo',
    PRDLST_CD_NM: 'productTypeKo', PRDLST_NM: 'productTypeKo', TEST_ITMNM: 'failedTestItemKo', TESTITM_NM: 'failedTestItemKo', STDR_STND: 'standardKo',
    TESTANALS_RSLT: 'resultKo', TEST_RSLT: 'resultKo', INSPCT_INSTT_NM: 'inspectionAgencyKo', INSTT_NM: 'inspectionAgencyKo', CRET_DTM: 'registeredAt',
    MNFDT: 'manufactureDateKo', DISTBTMLMT: 'expiryKo', LCNS_NO: 'businessLicenseNumber', PRDLST_REPORT_NO: 'productReportNumber', BRCDNO: 'barcode',
    FRMLCUNIT: 'packageUnit', IMG_FILE_PATH: 'imageUrl', TELNO: 'phone', INDUTY_NM: 'businessTypeKo', ADM_DISPS_NM: 'actionKo', REPORTR_TELNO: 'reporterPhone',
};
const clean = (v) => { if (typeof v === 'string') v = v.trim(); return v === '' || v === undefined || v === '데이터없음' ? null : v; };
export function toFailure(item) {
    const out = { recordType: 'inspection_failure' };
    for (const [api, name] of Object.entries(FIELDS)) if (api in item && out[name] == null) out[name] = clean(item[api]);
    for (const [k, v] of Object.entries(item)) if (!(k in FIELDS)) out[k] = clean(v);
    const iso = (v) => { const m = String(v ?? '').match(/(\d{4})[-.]?(\d{2})[-.]?(\d{2})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
    out.registeredAt = iso(out.registeredAt);
    out.manufactureDate = iso(out.manufactureDateKo);
    out.expiryDate = iso(out.expiryKo);
    Object.assign(out, measured(out.resultKo), {
        productType: productTypeEn(out.productTypeKo), failedTest: testEn(out.failedTestItemKo), problemType: testType(out.failedTestItemKo),
        limit: limitEn(out.standardKo), result: resultEn(out.resultKo),
    });
    out.source = SOURCE;
    return out;
}
