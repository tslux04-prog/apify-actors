// 식품안전나라 OpenAPI, 회수·판매중지 정보.
import { SOURCE } from './api.js';
import { problemType, productTypeEn, reasonEn } from './english.js';

export const RECALLS = 'I0490';
const FIELDS = {
    PRDTNM: 'productName', PRDLST_CD_NM: 'productTypeKo', PRDLST_TYPE: 'foodCategoryKo',
    RTRVLPRVNS: 'recallReasonKo', RTRVL_GRDCD_NM: 'recallGradeKo', RTRVLPLANDOC_RTRVLMTHD: 'recallMethodKo',
    BSSHNM: 'manufacturer', ADDR: 'manufacturerAddressKo', TELNO: 'manufacturerPhone', LCNS_NO: 'businessLicenseNumber',
    BRCDNO: 'barcode', FRMLCUNIT: 'packageUnit', MNFDT: 'manufactureDateKo', DISTBTMLMT: 'expiryKo',
    IMG_FILE_PATH: 'imageUrl', CRET_DTM: 'registeredAt', PRDLST_REPORT_NO: 'productReportNumber',
    PRDLST_CD: 'productTypeCode', RTRVLDSUSE_SEQ: 'recallId',
};

export function toRecall(item) {
    const out = { recordType: 'recall' };
    for (const [api, name] of Object.entries(FIELDS)) {
        const v = typeof item[api] === 'string' ? item[api].trim() : item[api];
        out[name] = v === '' || v === undefined ? null : v;
    }
    for (const [k, v] of Object.entries(item)) if (!(k in FIELDS)) out[k] = v;
    for (const k of Object.keys(out)) if (out[k] === '데이터없음' || out[k] === '없음') out[k] = null;
    if (out.registeredAt) {
        const s = String(out.registeredAt);
        const m = s.match(/^(\d{4})-?(\d{2})-?(\d{2})(?:[ T](\d{2}):(\d{2}):(\d{2}))?/);
        if (m) out.registeredAt = m[4] ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+09:00` : `${m[1]}-${m[2]}-${m[3]}`;
    }
    const g = String(out.recallGradeKo ?? '').match(/(\d)/);
    out.recallGrade = g ? Number(g[1]) : null; // 1 = most serious (health hazard), 3 = least
    out.imageUrls = out.imageUrl ? String(out.imageUrl).split(',').map((u) => u.trim()).filter(Boolean) : [];
    delete out.imageUrl;
    const ex = String(out.expiryKo ?? '').match(/(\d{4}-\d{2}-\d{2})/);
    out.expiryDate = ex ? ex[1] : null;
    out.expiryType = /소비기한/.test(out.expiryKo ?? '') ? 'use_by' : /유통기한/.test(out.expiryKo ?? '') ? 'sell_by' : null;
    out.foodCategory = { 가공식품: 'processed_food', 축산물: 'livestock_product', 농산물: 'agricultural_product', 수산물: 'fishery_product', 건강기능식품: 'health_functional_food', 식품첨가물: 'food_additive', '기구 및 용기·포장': 'utensil_container_packaging', 기구용기포장: 'utensil_container_packaging', 주류: 'alcoholic_beverage', '즉석판매제조가공업 제조식품': 'made_to_order_food', 기타: 'other' }[out.foodCategoryKo] ?? null;
    out.productType = productTypeEn(out.productTypeKo);
    out.recallReason = reasonEn(out.recallReasonKo);
    out.problemType = problemType(out.recallReasonKo);
    out.source = SOURCE;
    return out;
}
