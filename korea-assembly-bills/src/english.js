// English names for the Korean values in National Assembly data, and Korean filter values for English input.
import { PARTY_EN } from './lib.js';
import { romanizePlace } from './romanize.js';

const COMMITTEES = {
    법제사법위원회: 'Legislation and Judiciary Committee', 행정안전위원회: 'Public Administration and Security Committee', 보건복지위원회: 'Health and Welfare Committee', 기후에너지환경노동위원회: 'Climate, Energy, Environment and Labor Committee', 환경노동위원회: 'Environment and Labor Committee', 정무위원회: 'National Policy Committee', 국토교통위원회: 'Land, Infrastructure and Transport Committee', 산업통상자원중소벤처기업위원회: 'Trade, Industry, Energy, SMEs and Startups Committee', 문화체육관광위원회: 'Culture, Sports and Tourism Committee', 교육위원회: 'Education Committee', 재정경제기획위원회: 'Finance, Economy and Planning Committee', 기획재정위원회: 'Strategy and Finance Committee', 과학기술정보방송통신위원회: 'Science, ICT, Broadcasting and Communications Committee', 농림축산식품해양수산위원회: 'Agriculture, Food, Rural Affairs, Oceans and Fisheries Committee', 성평등가족위원회: 'Gender Equality and Family Committee', 여성가족위원회: 'Gender Equality and Family Committee', 외교통일위원회: 'Foreign Affairs and Unification Committee', 국방위원회: 'National Defense Committee', 국회운영위원회: 'House Steering Committee', 정보위원회: 'Intelligence Committee', 예산결산특별위원회: 'Special Committee on Budget and Accounts', 정치개혁특별위원회: 'Special Committee on Political Reform', '연금개혁 특별위원회': 'Special Committee on Pension Reform', '기후위기 특별위원회': 'Special Committee on Climate Crisis', 윤리특별위원회: 'Special Committee on Ethics', 본회의: 'Plenary session',
};
export const committeeEn = (ko) => (ko ? COMMITTEES[String(ko).trim()] ?? null : null);

const plain = (s) => String(s ?? '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9가-힣]/g, '');
const isKorean = (s) => /[가-힣]/.test(String(s ?? ''));
const find = (map, text) => {
    const wanted = plain(text).replace(/committee|party$/g, '');
    if (!wanted) return null;
    const list = Object.entries(map).map(([ko, en]) => [ko, plain(en).replace(/committee|party$/g, '')]);
    return (list.find(([, en]) => en === wanted) ?? list.find(([, en]) => en.startsWith(wanted)) ?? list.find(([, en]) => en.includes(wanted)))?.[0] ?? null;
};

const RESULT_KO = { passed: '원안가결', passed_amended: '수정가결', merged_into_alternative: '대안반영폐기', merged_into_amendment: '수정안반영폐기', discarded: '폐기', withdrawn: '철회', rejected: '부결', expired: '임기만료폐기' };
const translate = (from) => (v) => {
    const s = String(v ?? '').trim();
    return !s || isKorean(s) ? { word: s, known: true } : { word: from(s) ?? s, known: Boolean(from(s)) };
};
export const committeeKo = translate((s) => find(COMMITTEES, s));
export const partyKo = translate((s) => ({ dpk: '더불어민주당', dp: '더불어민주당', ppp: '국민의힘' }[s.toLowerCase()] ?? find(PARTY_EN, s)));
export const resultKo = translate((s) => RESULT_KO[s.toLowerCase().replace(/[\s-]+/g, '_')]);

/** Lawmakers write their names in many ways: "Lee Hae-min", "LEE HAEMIN", "Haemin Lee". */
export function sameName(a, b) {
    const parts = (s) => String(s ?? '').toLowerCase().replace(/[-']/g, '').split(/[\s,]+/).filter(Boolean);
    const [x, y] = [parts(a), parts(b)];
    if (!x.length || !y.length) return false;
    const joined = y.join('');
    return x.join('') === joined || [...x.slice(1), x[0]].join('') === joined || [x.at(-1), ...x.slice(0, -1)].join('') === joined || (x.length === 1 && y.includes(x[0]));
}

const AREAS = { 서울: 'Seoul', 부산: 'Busan', 대구: 'Daegu', 인천: 'Incheon', 광주: 'Gwangju', 대전: 'Daejeon', 울산: 'Ulsan', 경기: 'Gyeonggi', 강원: 'Gangwon', 충북: 'Chungbuk', 충남: 'Chungnam', 전북: 'Jeonbuk', 전남: 'Jeonnam', 전남광주통합특별시: 'Jeonnam-Gwangju', 경북: 'Gyeongbuk', 경남: 'Gyeongnam', 제주: 'Jeju' };
const SEAT = { 갑: 'A', 을: 'B', 병: 'C', 정: 'D', 무: 'E' };
/** "서울 강남구갑" -> "Seoul Gangnam-gu A" */
export function constituencyEn(ko) {
    const s = String(ko ?? '').trim();
    if (!s) return null;
    if (s === '비례대표') return 'Proportional representation';
    const sejong = s.match(/^세종특별자치시\s*([갑을])?$/);
    if (sejong) return ['Sejong', SEAT[sejong[1]]].filter(Boolean).join(' ');
    const [area, ...rest] = s.split(/\s+/);
    const m = rest.join('').match(/^((?:[가-힣]+?[시군구])+)([갑을병정무])?$/);
    if (!AREAS[area] || !m) return null;
    const places = m[1].match(/[가-힣]{1,}?[시군구](?=[가-힣]{1,}[시군구]|$)/g) ?? [m[1]];
    return [AREAS[area], ...places.map(romanizePlace), SEAT[m[2]]].filter(Boolean).join(' ');
}

export const billKindEn = (ko) => ({ 법률안: 'law', 동의안: 'consent', 예산안: 'budget', 결의안: 'resolution', 중요동의: 'motion', 승인안: 'approval', 결산: 'settlement_of_accounts', 규칙안: 'assembly_rule' }[String(ko ?? '').trim()] ?? null);
export const positionEn = (ko) => ({ 위원: 'member', 간사: 'party_whip', 위원장: 'chair' }[String(ko ?? '').trim()] ?? null);
