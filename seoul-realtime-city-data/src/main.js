import { Actor, log } from 'apify';

// 서울시 실시간 도시데이터 (data.seoul.go.kr OA-21285): one place per call.
// URL format: http://openapi.seoul.go.kr:8088/{KEY}/json/citydata/1/5/{place name or code}
const BASE = 'http://openapi.seoul.go.kr:8088';
const DEFAULT_PLACES = ['명동 관광특구', '홍대 관광특구', '강남역', '잠실 관광특구', '이태원 관광특구', '동대문 관광특구',
    '광화문·덕수궁', '경복궁', '여의도', '성수카페거리'];
const CONGESTION_EN = { 여유: 'relaxed', 보통: 'normal', '약간 붐빔': 'slightly_crowded', 붐빔: 'crowded' };

const first = (v) => (Array.isArray(v) ? v[0] : v) ?? {};
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

function summarize(city) {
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
        forecast: (p.FCST_PPLTN ?? []).map((f) => ({ time: f.FCST_TIME, congestion: CONGESTION_EN[f.FCST_CONGEST_LVL] ?? f.FCST_CONGEST_LVL, peopleMin: num(f.FCST_PPLTN_MIN), peopleMax: num(f.FCST_PPLTN_MAX) })),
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
        parkingLots: (city.PRK_STTS ?? []).length,
        source: '서울특별시 공공데이터 (Seoul Metropolitan Government open data): 서울 실시간 도시데이터, data.seoul.go.kr OA-21285. Not affiliated with or endorsed by Seoul Metropolitan Government.',
        events: (city.EVENT_STTS ?? []).map((e) => ({ name: e.EVENT_NM, period: e.EVENT_PERIOD, place: e.EVENT_PLACE, url: e.URL })),
    };
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const key = process.env.SEOUL_KEY;
if (!key) throw new Error('Actor owner setup missing: set the SEOUL_KEY environment variable (secret).');
const places = input.places?.length ? input.places : DEFAULT_PLACES;

let saved = 0;
for (const place of places) {
    const url = `${BASE}/${encodeURIComponent(key)}/json/citydata/1/5/${encodeURIComponent(place)}`;
    try {
        const res = await fetch(url);
        const text = await res.text();
        const json = JSON.parse(text);
        const city = json.CITYDATA;
        if (!city) { log.warning(`${place}: ${JSON.stringify(json.RESULT ?? json).slice(0, 200)}`); continue; }
        if (!saved) log.info(`API field names: ${Object.keys(city).join(', ')} | weather: ${Object.keys((Array.isArray(city.WEATHER_STTS) ? city.WEATHER_STTS[0] : city.WEATHER_STTS) ?? {}).join(', ')}`);
        const row = { ...summarize(city), fetchedAt: new Date().toISOString() };
        if (input.includeRaw) row.raw = city;
        await Actor.pushData(row);
        saved++;
    } catch (e) {
        log.warning(`${place}: ${e.message.slice(0, 200)}`);
    }
}
log.info(`Done. ${saved} places saved.`);
await Actor.exit();
