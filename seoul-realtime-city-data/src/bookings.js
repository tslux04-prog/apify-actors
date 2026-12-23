import { clean, num, pages, seoulPage, source } from './lib.js';

const SERVICES = ['tvYeyakCOllect', 'ListPublicReservationDetail'];
const FIELDS = { GUBUN: 'kindKo', SVCID: 'serviceId', MAXCLASSNM: 'categoryKo', MINCLASSNM: 'subcategoryKo', SVCSTATNM: 'statusKo', SVCNM: 'nameKo',
    PAYATNM: 'feeKo', PLACENM: 'placeKo', USETGTINFO: 'audienceKo', SVCURL: 'bookingUrl', X: 'longitude', Y: 'latitude', SVCOPNBGNDT: 'serviceStart',
    SVCOPNENDDT: 'serviceEnd', RCPTBGNDT: 'bookingStart', RCPTENDDT: 'bookingEnd', AREANM: 'districtKo', IMGURL: 'imageUrl', DTLCONT: 'detailKo',
    TELNO: 'phone', V_MIN: 'useStartTime', V_MAX: 'useEndTime', REVSTDDAYNM: 'cancelRuleBasisKo', REVSTDDAY: 'cancelDays' };
const STATUS = { 접수중: 'open', 안내중: 'info_only', 예약마감: 'closed', 접수종료: 'closed', 일시중지: 'paused', 예약일시중지: 'paused' };

export function toBooking(r) {
    const o = {};
    for (const [api, name] of Object.entries(FIELDS)) o[name] = clean(r[api]);
    for (const [k, v] of Object.entries(r)) if (!(k in FIELDS) && k !== 'DIV' && k !== 'SERVICE') o[k] = clean(v);
    for (const k of ['serviceStart', 'serviceEnd', 'bookingStart', 'bookingEnd']) { const m = String(o[k] ?? '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/); if (m) o[k] = `${m[1]}T${m[2]}+09:00`; }
    o.latitude = num(o.latitude);
    o.longitude = num(o.longitude);
    o.status = STATUS[o.statusKo] ?? null;
    o.isFree = o.feeKo ? /무료/.test(o.feeKo) : null;
    o.source = source('public service reservations');
    return o;
}

export function wantedBooking(o, input) {
    return (!input.category || `${o.categoryKo} ${o.subcategoryKo} ${o.kindKo}`.includes(input.category)) && (!input.district || o.districtKo === input.district)
        && (!input.openOnly || o.status === 'open') && (!input.freeOnly || o.isFree === true) && (!input.keyword || `${o.nameKo} ${o.placeKo}`.includes(input.keyword));
}

export async function* bookings(key, input, log) {
    let service = null;
    for (const s of SERVICES) {
        try { if ((await seoulPage(key, s, 1, 1)).length) { service = s; break; } } catch (e) { log.warning(e.message.slice(0, 200)); }
    }
    if (!service) throw new Error('The Seoul reservation API could not be reached.');
    for await (const rows of pages(key, service, log)) yield rows.map(toBooking).filter((o) => wantedBooking(o, input));
}
