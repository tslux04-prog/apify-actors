import assert from 'node:assert/strict';
import test from 'node:test';
import { isScheduled, matches, toListing } from '../src/listings.js';
import { comparer } from '../src/sold.js';

const sale = (o) => ({ usageCategoryKo: '자동차 > 승용차', model: '쏘나타', winningBidKrw: 100, winningBidToAppraisalPct: 80, validBidders: 2, bidOpening: '2026-12-01', itemTitle: '서울특별시 강남구', ...o });
test('listings', () => {
    const r = toListing({ onbidCltrNm: '포터 화물', lctnSdnm: '경기도', cltrMkrNm: '현대', fuelCont: '경유', cltrBidEndDt: '203001011600', lowstBidPrcIndctCont: '-' }, 'vehicle');
    assert.deepEqual([r.itemTitle, r.fuel, r.minimumBidKrw, r.bidEnd], ['포터 화물', 'diesel', null, '2030-01-01T16:00:00+09:00']);
    assert.equal(isScheduled(r, new Date('2026-12-23')), true);
    assert.equal(isScheduled({ bidEnd: '2999-12-31T16:00:00+09:00' }), false);
    assert.equal(matches(r, 'vehicle', { region: '경기', keyword: '포터' }), true);
    assert.equal(matches(r, 'vehicle', { region: '서울', keyword: '포터' }), false);
});
test('similar sales', () => {
    const add = comparer([sale({ winningBidKrw: 100 }), sale({ winningBidKrw: 300, model: '쏘나타 뉴 라이즈' }), sale({ winningBidKrw: 200 }), sale({ model: '모닝', winningBidKrw: 5 })]);
    const same = add({ usageCategoryKo: '자동차 > 승용차', model: ' 쏘나타', appraisalKrw: 1000 }).similarSales;
    assert.deepEqual([same.basis, same.count, same.medianWinningBidKrw, same.roughPriceKrw], ['same_model', 3, 200, 800]);
    assert.equal(add({ usageCategoryKo: '자동차 > 승용차', model: null, province: '서울특별시', appraisalKrw: null }).similarSales.basis, 'same_use_and_province');
    assert.equal(add({ usageCategoryKo: '자동차 > 승용차', province: '부산광역시' }).similarSales.basis, 'same_use');
    assert.equal(add({ usageCategoryKo: '토지' }).similarSales, null);
});
