import { clean, num, pages, source } from './lib.js';

export const toStation = (r, fetchedAt = new Date().toISOString()) => ({
    stationId: clean(r.stationId), stationNameKo: clean(r.stationName), latitude: num(r.stationLatitude), longitude: num(r.stationLongitude),
    racks: num(r.rackTotCnt), bikesAvailable: num(r.parkingBikeTotCnt), occupancyPct: num(r.shared), fetchedAt, source: source('bikeList'),
});

export async function* bikes(key, input, log) {
    const fetchedAt = new Date().toISOString();
    for await (const rows of pages(key, 'bikeList', log)) yield rows.map((r) => toStation(r, fetchedAt)).filter((s) => !input.keyword || (s.stationNameKo ?? '').includes(input.keyword));
}
