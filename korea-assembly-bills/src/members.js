// Current lawmakers (국회의원 인적사항).
import { Actor, log } from 'apify';
import { committeeEn, constituencyEn, positionEn, sameName } from './english.js';
import { asmPage, mapFields, PARTY_EN, SOURCE } from './lib.js';

const SERVICE = 'nwvrqwxyaytdsfvhu'; // 국회의원 인적사항
const FIELDS = {
    HG_NM: 'nameKo', HJ_NM: 'nameHanja', ENG_NM: 'nameEn', BTH_GBN_NM: 'birthCalendarKo', BTH_DATE: 'birthDate',
    JOB_RES_NM: 'positionKo', POLY_NM: 'partyKo', ORIG_NM: 'constituencyKo', ELECT_GBN_NM: 'electionTypeKo',
    CMIT_NM: 'mainCommitteeKo', CMITS: 'committeesKo', REELE_GBN_NM: 'termsKo', UNITS: 'assemblyTermsKo',
    SEX_GBN_NM: 'genderKo', TEL_NO: 'phone', E_MAIL: 'email', HOMEPAGE: 'homepage', STAFF: 'staffKo',
    SECRETARY: 'secretariesKo', SECRETARY2: 'secretaries2Ko', MONA_CD: 'memberCode', MEM_TITLE: 'careerKo', ASSEM_ADDR: 'officeKo',
};

export function toMember(r) {
    const o = mapFields(r, FIELDS);
    o.party = PARTY_EN[o.partyKo] ?? null;
    o.gender = o.genderKo === '남' ? 'male' : o.genderKo === '여' ? 'female' : null;
    o.electionType = o.electionTypeKo === '지역구' ? 'constituency' : o.electionTypeKo === '비례대표' ? 'proportional' : null;
    o.committeesKo = o.committeesKo ? String(o.committeesKo).split(',').map((s) => s.trim()).filter(Boolean) : [];
    o.committees = o.committeesKo.map((c) => committeeEn(c) ?? c);
    o.constituency = constituencyEn(o.constituencyKo);
    o.position = positionEn(o.positionKo);
    const t = String(o.termsKo ?? '').match(/(\d+)/); o.termCount = /초선/.test(o.termsKo ?? '') ? 1 : t ? Number(t[1]) : null;
    o.source = SOURCE;
    // Names of office staff are public, but nobody needs them for research on votes and bills.
    for (const k of ['staffKo', 'secretariesKo', 'secretaries2Ko']) delete o[k];
    return o;
}

export async function allMembers(key, params = {}, maxItems = 1000) {
    const list = [];
    for (let page = 1; list.length < maxItems; page++) {
        const { rows, total } = await asmPage(key, SERVICE, params, page, 100);
        list.push(...rows.map(toMember));
        if (!rows.length || page * 100 >= total) break;
    }
    return list.slice(0, maxItems);
}

export async function members(input, key, track = null) {
    const params = {};
    if (input.party) params.POLY_NM = input.party;
    const latin = input.memberName && !/[가-힣]/.test(input.memberName);
    if (input.memberName && !latin) params.HG_NM = input.memberName;
    const maxItems = Math.min(Number(input.maxItems ?? 300), 1000);
    const found = (await allMembers(key, params, latin || track ? 1000 : maxItems)).filter((m) => !latin || sameName(input.memberName, m.nameEn));
    if (track) {
        const tracker = await track({ maxItems, id: (r) => r.memberCode, watch: ['partyKo', 'constituencyKo', 'mainCommitteeKo', 'positionKo'] });
        tracker.save(tracker.take(found));
        return tracker.finish();
    }
    const rows = found.slice(0, maxItems);
    if (rows.length) await Actor.pushData(rows);
    log.info(`${rows.length} members saved`);
    return rows.length;
}

/** Korean name for "Lee Hae-min". Bills can only be searched by the Korean name. */
export async function memberNameKo(name, key) {
    if (!name || /[가-힣]/.test(name)) return { word: name ?? '', known: true };
    const found = [...new Set((await allMembers(key)).filter((m) => sameName(name, m.nameEn)).map((m) => m.nameKo))];
    return found.length === 1 ? { word: found[0], known: true } : { word: name, known: false };
}
