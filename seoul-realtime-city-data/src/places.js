import { bookings } from './bookings.js';
import { events } from './events.js';
import { clean, nearest, num, seoulJson } from './lib.js';

// 서울시 실시간 도시데이터 (data.seoul.go.kr OA-21285): one place per call.
const DEFAULT_PLACES = ['명동 관광특구', '홍대 관광특구', '강남역', '잠실 관광특구', '이태원 관광특구', '동대문 관광특구',
    '광화문·덕수궁', '경복궁', '여의도', '성수카페거리'];
const CONGESTION_EN = { 여유: 'relaxed', 보통: 'normal', '약간 붐빔': 'slightly_crowded', 붐빔: 'crowded' };

const list = (v) => (Array.isArray(v) ? v : []);
const first = (v) => (Array.isArray(v) ? v[0] : v) ?? {};

export function summarize(city) {
    const p = first(city.LIVE_PPLTN_STTS);
    const w = first(city.WEATHER_STTS);
    const road = city.ROAD_TRAFFIC_STTS?.AVG_ROAD_DATA ?? {};
    return {
        place: city.AREA_NM ?? null,
        placeCode: city.AREA_CD ?? null,
        congestion: CONGESTION_EN[p.AREA_CONGEST_LVL] ?? null,
        congestionKo: p.AREA_CONGEST_LVL ?? null,
        congestionMessageKo: p.AREA_CONGEST_MSG ?? null,
        peopleMin: num(p.AREA_PPLTN_MIN),
        peopleMax: num(p.AREA_PPLTN_MAX),
        residentPct: num(p.RESNT_PPLTN_RATE),
        visitorPct: num(p.NON_RESNT_PPLTN_RATE),
        populationTime: p.PPLTN_TIME ?? null,
        forecast: list(p.FCST_PPLTN).map((f) => ({ time: f.FCST_TIME, congestion: CONGESTION_EN[f.FCST_CONGEST_LVL] ?? f.FCST_CONGEST_LVL, peopleMin: num(f.FCST_PPLTN_MIN), peopleMax: num(f.FCST_PPLTN_MAX) })),
        temperatureC: num(w.TEMP),
        maxTempC: num(w.MAX_TEMP),
        minTempC: num(w.MIN_TEMP),
        windSpeedMs: num(w.WIND_SPD),
        uvIndex: num(w.UV_INDEX),
        humidityPct: num(w.HUMIDITY),
        airQualityKo: w.AIR_IDX ?? null,
        pm10: num(w.PM10),
        pm25: num(w.PM25),
        precipitationMessageKo: w.PCP_MSG ?? null,
        roadTraffic: ({ 원활: 'smooth', 서행: 'slow', 정체: 'congested' })[road.ROAD_TRAFFIC_IDX] ?? null,
        roadTrafficKo: road.ROAD_TRAFFIC_IDX ?? null,
        roadSpeedKmh: num(road.ROAD_TRAFFIC_SPD),
        roadMessageKo: road.ROAD_MSG ?? null,
        parkingLots: list(city.PRK_STTS).length,
        source: '서울특별시 공공데이터 (Seoul Metropolitan Government open data): 서울 실시간 도시데이터, data.seoul.go.kr OA-21285. Not affiliated with or endorsed by Seoul Metropolitan Government.',
        events: list(city.EVENT_STTS).map((e) => ({ name: e.EVENT_NM, period: e.EVENT_PERIOD, place: e.EVENT_PLACE, url: e.URL })),
    };
}

/** Bike stations that Seoul lists for a place. */
export const placeBikes = (city) => list(city.SBIKE_STTS).map((b) => ({ stationNameKo: clean(b.SBIKE_SPOT_NM), bikesAvailable: num(b.SBIKE_PARKING_CNT), racks: num(b.SBIKE_RACK_CNT), latitude: num(b.SBIKE_Y), longitude: num(b.SBIKE_X) }));

/** The place data has no coordinates of its own. The middle of its bike stations, subway stations and parking lots is close enough. */
export function centerOf(city) {
    const points = [...placeBikes(city).map((b) => [b.latitude, b.longitude]), ...list(city.SUB_STTS).map((s) => [num(s.SUB_STN_Y), num(s.SUB_STN_X)]), ...list(city.PRK_STTS).map((p) => [num(p.LAT), num(p.LNG)])]
        .filter(([lat, lon]) => lat > 37 && lat < 38 && lon > 126 && lon < 128);
    const middle = (n) => { const s = points.map((p) => p[n]).sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
    return points.length ? { lat: middle(0), lon: middle(1) } : null;
}

export function nearbyOf(city, { eventRows, bookingRows }, radiusM) {
    const center = centerOf(city);
    const stations = placeBikes(city);
    const close = (rows) => (center && rows ? nearest(rows, center, radiusM) : null);
    const [e, b] = [close(eventRows), close(bookingRows)];
    return {
        approxLatitude: center?.lat ?? null, approxLongitude: center?.lon ?? null, radiusM,
        bikeStations: stations.length, bikesAvailable: stations.length ? stations.reduce((n, s) => n + (s.bikesAvailable ?? 0), 0) : null,
        eventsNow: e?.length ?? null, eventExamples: (e ?? []).slice(0, 10).map((x) => ({ titleKo: x.titleKo, category: x.category, venueKo: x.venueKo, startDate: x.startDate, endDate: x.endDate, isFree: x.isFree, distanceM: x.distanceM, url: x.seoulCultureUrl ?? x.detailUrl })),
        openBookings: b?.length ?? null, bookingExamples: (b ?? []).slice(0, 10).map((x) => ({ nameKo: x.nameKo, categoryKo: x.categoryKo, placeKo: x.placeKo, isFree: x.isFree, bookingEnd: x.bookingEnd, distanceM: x.distanceM, url: x.bookingUrl })),
    };
}

async function all(rows, name, log) {
    const out = [];
    try { for await (const r of rows) out.push(...r); return out; } catch (e) { log.warning(`Nearby ${name} are missing: ${e.message}`); return null; }
}

export async function* places(key, input, log, failed) {
    const wanted = [...new Set((input.places ?? []).map((p) => String(p).trim()).filter(Boolean))];
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    let around = null;
    if (input.addNearby) {
        const [eventRows, bookingRows] = await Promise.all([all(events(key, {}, log), 'events', log), all(bookings(key, { openOnly: true }, log), 'bookings', log)]);
        around = { eventRows: eventRows?.filter((e) => e.startDate && e.startDate <= today), bookingRows };
    }
    for (const place of wanted.length ? wanted : DEFAULT_PLACES) {
        try {
            const json = await seoulJson(key, `citydata/1/5/${encodeURIComponent(place)}`);
            const city = json.CITYDATA;
            if (!city) throw new Error(`no data for this name (${JSON.stringify(json.RESULT ?? json).slice(0, 150)})`);
            yield [{ ...summarize(city), ...(around ? { nearby: nearbyOf(city, around, Number(input.radiusM ?? 1000)) } : {}), fetchedAt: new Date().toISOString(), ...(input.includeRaw ? { raw: city } : {}) }];
        } catch (e) {
            failed.push({ place, reason: e.message });
            log.warning(`${place}: ${e.message} (not charged)`);
        }
    }
}
