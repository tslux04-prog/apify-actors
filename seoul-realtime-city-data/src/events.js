import { clean, num, pages, source } from './lib.js';

const FIELDS = { CODENAME: 'categoryKo', GUNAME: 'districtKo', TITLE: 'titleKo', DATE: 'dateTextKo', PLACE: 'venueKo', ORG_NAME: 'organizerKo',
    USE_TRGT: 'audienceKo', USE_FEE: 'feeKo', PLAYER: 'performersKo', PROGRAM: 'programKo', ETC_DESC: 'notesKo', ORG_LINK: 'detailUrl',
    MAIN_IMG: 'imageUrl', RGSTDATE: 'registeredDate', TICKET: 'ticketTypeKo', STRTDATE: 'startDate', END_DATE: 'endDate', THEMECODE: 'themeKo',
    LOT: 'longitude', LAT: 'latitude', IS_FREE: 'isFreeKo', HMPG_ADDR: 'seoulCultureUrl', INQUIRY: 'contactPhone', PRO_TIME: 'timeKo' };
const CATEGORY = { '전시/미술': 'exhibition_art', 클래식: 'classical', '축제-문화/예술': 'festival_culture_art', '축제-전통/역사': 'festival_tradition', '축제-자연/경관': 'festival_nature', '축제-시민화합': 'festival_community', '축제-기타': 'festival_other', 콘서트: 'concert', '뮤지컬/오페라': 'musical_opera', 연극: 'theater', 무용: 'dance', 국악: 'korean_traditional_music', '독주/독창회': 'recital', '교육/체험': 'education_experience', 영화: 'film', 기타: 'other' };

export function toEvent(r) {
    const o = {};
    for (const [api, name] of Object.entries(FIELDS)) o[name] = clean(r[api]);
    for (const [k, v] of Object.entries(r)) if (!(k in FIELDS)) o[k] = clean(v);
    for (const k of ['startDate', 'endDate', 'registeredDate']) o[k] = o[k] ? String(o[k]).slice(0, 10) : null;
    const [lat, lon] = [num(o.latitude), num(o.longitude)];
    // The API sometimes swaps latitude and longitude.
    [o.latitude, o.longitude] = lat && lon && lat > 100 ? [lon, lat] : [lat, lon];
    o.isFree = { 무료: true, 유료: false }[o.isFreeKo] ?? null;
    o.category = CATEGORY[o.categoryKo] ?? null;
    o.ticketType = { 기관: 'organization', 시민: 'public' }[o.ticketTypeKo] ?? null;
    o.source = source('culturalEventInfo');
    return o;
}

export function wantedEvent(o, input, today) {
    return (!input.category || (o.categoryKo ?? '').includes(input.category)) && (!input.district || o.districtKo === input.district)
        && (input.upcomingOnly === false || !o.endDate || o.endDate >= today) && (!input.freeOnly || o.isFree === true)
        && (!input.keyword || `${o.titleKo} ${o.venueKo}`.includes(input.keyword));
}

export async function* events(key, input, log) {
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    for await (const rows of pages(key, 'culturalEventInfo', log)) yield rows.map(toEvent).filter((o) => wantedEvent(o, input, today));
}
