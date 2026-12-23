// Codes shared by the Onbid APIs.
export const ASSET_CATEGORY = {
    public: '0002', financialCollateral: '0003', surplus: '0004', otherGeneral: '0005',
    foreclosed: '0006', seized: '0007', trust: '0008', national: '0010',
    publicDevelopment: '0011', bankruptcy: '0013',
};
export const ASSET_CATEGORY_EN = Object.fromEntries(Object.entries(ASSET_CATEGORY).map(([k, v]) => [v, k]));
export const PROPERTY_TYPE = { realEstate: '0001', vehicle: '0002', movable: '0003' };
export const BID_METHOD = { internet: '0001', onsite: '0002' };
export const DISPOSAL_METHOD = { sale: '0001', lease: '0002' };
export const SOURCE = 'onbid.co.kr (KAMCO) via data.go.kr';

export const categoryCodes = (list) => (list?.length ? list : Object.keys(ASSET_CATEGORY)).map((c) => ASSET_CATEGORY[c]).filter(Boolean).join(',');
export const usageCategory = (item) => [item.cltrUsgLclsCtgrNm, item.cltrUsgMclsCtgrNm, item.cltrUsgSclsCtgrNm].filter(Boolean).join(' > ') || null;
export const CATEGORY_FIELDS = ['cltrUsgLclsCtgrId', 'cltrUsgMclsCtgrId', 'cltrUsgSclsCtgrId', 'cltrUsgLclsCtgrNm', 'cltrUsgMclsCtgrNm', 'cltrUsgSclsCtgrNm'];

export function toYmd(isoDate, fieldName) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) throw new Error(`${fieldName} must look like 2026-12-31, got "${isoDate}"`);
    return isoDate.replaceAll('-', '');
}
