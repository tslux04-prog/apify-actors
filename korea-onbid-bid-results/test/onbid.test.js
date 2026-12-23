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
test('similar vehicles', () => {
    const add = comparer([sale({ modelYear: '2015', winningBidKrw: 100 }), sale({ modelYear: '2016', winningBidKrw: 300, model: '쏘나타 뉴 라이즈' }), sale({ modelYear: '2017', winningBidKrw: 200 }), sale({ modelYear: '2003', winningBidKrw: 5 }), sale({ model: '모닝', winningBidKrw: 5 })]);
    const car = { propertyType: 'vehicle', usageCategoryKo: '자동차 > 승용차', model: ' 쏘나타', appraisalKrw: 1000 };
    const same = add({ ...car, modelYear: '2016' }).similarSales;
    assert.deepEqual([same.basis, same.count, same.medianWinningBidKrw, same.roughPriceKrw], ['same_model_and_age', 3, 200, 800]);
    assert.equal(add({ ...car, modelYear: '2004' }).similarSales, null);
    assert.equal(add(car).similarSales.basis, 'same_model');
    const wide = comparer([5, 60, 150].map((winningBidToAppraisalPct) => sale({ winningBidToAppraisalPct })))(car).similarSales;
    assert.deepEqual([wide.middleHalfOfAppraisalPct, wide.roughPriceKrw], [[5, 60], null]);
    assert.equal(add({ ...car, disposalMethodKo: '임대' }).similarSales, null);
    assert.equal(add({ ...car, model: null }).similarSales, null);
});
test('similar real estate stays in the region', () => {
    const flat = (place, bid) => sale({ usageCategoryKo: '다세대', model: null, itemTitle: `${place} 1-1`, winningBidKrw: bid, buildingAreaSqm: 10 });
    const add = comparer([...[10, 20, 30].map((b) => flat('서울특별시 도봉구', b)), ...[100, 200, 300, 400].map((b) => flat('서울특별시 강남구', b)), flat('제주특별자치도 제주시', 1)]);
    const home = { propertyType: 'realEstate', usageCategoryKo: '다세대', province: '서울특별시', appraisalKrw: 1000 };
    const near = add({ ...home, city: '도봉구' }).similarSales;
    assert.deepEqual([near.basis, near.medianWinningBidKrw, near.medianPricePerSqmKrw], ['same_use_and_city', 20, 2]);
    assert.deepEqual([add({ ...home, city: '중구' }).similarSales.basis, add({ ...home, city: '중구' }).similarSales.count], ['same_use_and_province', 7]);
    assert.equal(add({ ...home, province: '제주특별자치도', city: '제주시' }).similarSales, null);
});
