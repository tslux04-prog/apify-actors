import assert from 'node:assert/strict';
import test from 'node:test';
import { toBooking, wantedBooking } from '../src/bookings.js';
import { toEvent, wantedEvent } from '../src/events.js';
import { nearest, parsePoint } from '../src/lib.js';
import { centerOf, nearbyOf } from '../src/places.js';

test('points and distance', () => {
    assert.deepEqual(parsePoint('126.978, 37.5665'), { lat: 37.5665, lon: 126.978 });
    assert.equal(parsePoint(''), null);
    assert.throws(() => parsePoint('City Hall'));
    assert.deepEqual(nearest([{ latitude: 37.51, longitude: 127 }, { latitude: 37.5, longitude: 127 }, { latitude: null }, { latitude: 38, longitude: 127 }], { lat: 37.5, lon: 127 }, 2000).map((r) => r.distanceM), [0, 1112]);
});
test('events and bookings', () => {
    const e = toEvent({ TITLE: ' 공연 ', LAT: '126.97', LOT: '37.5', IS_FREE: '무료', STRTDATE: '2026-12-01 00:00:00.0', END_DATE: '2026-12-24 00:00:00.0', CODENAME: '콘서트' });
    assert.deepEqual([e.titleKo, e.latitude, e.longitude, e.isFree, e.endDate, e.category], ['공연', 37.5, 126.97, true, '2026-12-24', 'concert']);
    assert.equal(wantedEvent(e, {}, '2026-12-25'), false);
    assert.equal(wantedEvent(e, { upcomingOnly: false, freeOnly: true }, '2026-12-25'), true);
    const b = toBooking({ SVCNM: '테니스장', SVCSTATNM: '접수중', PAYATNM: '유료', RCPTENDDT: '2026-12-31 18:00:00.0' });
    assert.deepEqual([b.status, b.isFree, b.bookingEnd], ['open', false, '2026-12-31T18:00:00+09:00']);
    assert.equal(wantedBooking(b, { openOnly: true, keyword: '테니스' }), true);
});
test('what is near a place', () => {
    const city = { SBIKE_STTS: [{ SBIKE_X: '127.0', SBIKE_Y: '37.5', SBIKE_PARKING_CNT: '4' }], SUB_STTS: [{ SUB_STN_X: '', SUB_STN_Y: '' }] };
    assert.deepEqual(centerOf(city), { lat: 37.5, lon: 127 });
    const n = nearbyOf(city, { eventRows: [{ latitude: 37.5, longitude: 127 }], bookingRows: null }, 500);
    assert.deepEqual([n.bikesAvailable, n.eventsNow, n.openBookings], [4, 1, null]);
    assert.equal(centerOf({}), null);
});
