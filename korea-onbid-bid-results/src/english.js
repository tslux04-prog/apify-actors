// English names for the Korean values in Onbid data, and Korean search words for English input.
import { romanize, romanizePlace } from './romanize.js';

export const isKorean = (s) => /[가-힣]/.test(String(s ?? ''));
const lookup = (map) => (v) => (v ? map[String(v).trim()] ?? null : null);

const PROVINCES = {
    서울특별시: 'Seoul', 부산광역시: 'Busan', 대구광역시: 'Daegu', 인천광역시: 'Incheon', 대전광역시: 'Daejeon', 울산광역시: 'Ulsan', 세종특별자치시: 'Sejong',
    경기도: 'Gyeonggi-do', 강원특별자치도: 'Gangwon-do', 강원도: 'Gangwon-do', 충청북도: 'Chungcheongbuk-do', 충청남도: 'Chungcheongnam-do',
    전북특별자치도: 'Jeonbuk-do', 전라북도: 'Jeonbuk-do', 전남광주통합특별시: 'Jeonnam-Gwangju', 전라남도: 'Jeollanam-do', 광주광역시: 'Gwangju',
    경상북도: 'Gyeongsangbuk-do', 경상남도: 'Gyeongsangnam-do', 제주특별자치도: 'Jeju-do',
};
export const provinceEn = lookup(PROVINCES);
export const placeEn = (v) => (v && isKorean(v) ? romanizePlace(v) : v || null);

/** Province and city from the start of an address such as "경기도 가평군 가평읍 경반리 9-12". */
export function placeFromAddress(address) {
    const [first, second, third] = String(address ?? '').replace(/^\[[^\]]*\]\s*/, '').split(/\s+/);
    if (!PROVINCES[first]) return { provinceEn: null, cityEn: null };
    const city = /^[가-힣]+(시|군|구)$/.test(second ?? '') ? (/시$/.test(second) && /^[가-힣]+구$/.test(third ?? '') ? `${second} ${third}` : second) : null;
    return { provinceEn: PROVINCES[first], cityEn: placeEn(city) };
}

const USES = {
    부동산: 'Real estate', 토지: 'Land', 임야: 'Forest land', 전: 'Dry field', 답: 'Rice paddy', 대지: 'Building land', 잡종지: 'Miscellaneous land', 도로: 'Road', 기타토지: 'Other land', 공장용지: 'Factory land', 과수원: 'Orchard', 목장용지: 'Pasture', 창고용지: 'Warehouse land', 주차장: 'Parking lot', 하천: 'Stream land', 구거: 'Ditch land', 유지: 'Reservoir land', 묘지: 'Cemetery land', 학교용지: 'School land', 종교용지: 'Religious land', 체육용지: 'Sports land', 주유소용지: 'Gas station land', 공원: 'Park land', 염전: 'Salt field', 양어장: 'Fish farm land', 광천지: 'Mineral spring land', 철도용지: 'Railway land', 제방: 'Embankment', 수도용지: 'Water supply land', 유원지: 'Recreation area', 사적지: 'Historic site',
    주거용건물: 'Residential building', 아파트: 'Apartment', 다세대주택: 'Multi-household house', 연립주택: 'Row house', 단독주택: 'Detached house', 다가구주택: 'Multi-family house', 도시형생활주택: 'Urban small housing', 기타주거용건물: 'Other residential building', 다중주택: 'Shared house', 기숙사: 'Dormitory',
    상가용및업무용건물: 'Commercial and office building', 근린생활시설: 'Neighborhood shops and services', 기타근린생활시설: 'Other neighborhood facility', 판매시설: 'Retail facility', 업무시설: 'Office facility', 사무실: 'Office', 숙박시설: 'Lodging', 문화및집회시설: 'Cultural and assembly facility', 종교시설: 'Religious facility', 운동시설: 'Sports facility', 교육연구시설: 'Education and research facility', 의료시설: 'Medical facility', 노유자시설: 'Childcare and senior facility', 위락시설: 'Entertainment facility', 수련시설: 'Training facility', 관광휴게시설: 'Tourist and rest facility', 상가: 'Shop', 운수시설: 'Transport facility', 장례시설: 'Funeral facility', 기타상가용및업무용건물: 'Other commercial building',
    용도복합용건물: 'Mixed-use building', 오피스텔: 'Officetel (studio office)', 주상복합: 'Residential-commercial complex', 산업용및기타특수용건물: 'Industrial and special-purpose building', 공장시설: 'Factory', 공장: 'Factory', 창고시설: 'Warehouse', 지식산업센터: 'Knowledge industry center', 위험물저장및처리시설: 'Hazardous materials facility', 자동차관련시설: 'Vehicle facility', 동식물관련시설: 'Animal and plant facility', 자원순환관련시설: 'Recycling facility', 발전시설: 'Power plant', 묘지관련시설: 'Cemetery facility', 기타산업용및기타특수용건물: 'Other industrial building',
    자동차: 'Vehicles', 승용차: 'Passenger car', 화물차: 'Truck', 기타차량: 'Other vehicle', 특수자동차: 'Special vehicle', 소방및안전및인명구조차: 'Fire and rescue vehicle', 승합차: 'Van', 버스: 'Bus', 차량: 'Vehicle', SUV: 'SUV', 중기: 'Heavy equipment', 덤프트럭: 'Dump truck', 굴삭기: 'Excavator', 지게차: 'Forklift', 로더: 'Loader', 기중기: 'Crane', 이륜차: 'Two-wheeler', 오토바이: 'Motorcycle', 캠핑카: 'Camper',
    동산: 'Goods', '권리/증권': 'Rights and securities', 유가증권: 'Securities', '유가증권(주식, 채권 등)': 'Securities (shares, bonds)', '상품증권(선하증권, 창고증권 등)': 'Commodity securities (bills of lading, warehouse receipts)', 기타권리및증권: 'Other rights and securities', 무형자산: 'Intangible assets', 특허권: 'Patent', 상표권: 'Trademark', 저작권: 'Copyright', 실용신안권: 'Utility model right', 디자인권: 'Design right', 어업권: 'Fishing right', 광업권: 'Mining right', 회원권: 'Membership', 골프회원권: 'Golf membership', 콘도미니엄회원권: 'Condominium membership', 헬스회원권: 'Fitness membership', NPL: 'Non-performing loan', 판매권및광고권: 'Sales and advertising rights', 광고권: 'Advertising right', 판매권: 'Sales right',
    '재활용/폐기': 'Recycling and scrap', 재활용품: 'Recyclables', 폐기물: 'Waste', 기타폐기물: 'Other waste', 고철및금속폐기물: 'Scrap metal', 폐기계및장비: 'Scrap machinery',
    정보통신: 'IT and communications', '컴퓨터/전기/통신기계': 'Computers, electrical and telecom equipment', 컴퓨터및주변기기: 'Computers and peripherals', 방송및영상장비: 'Broadcast and video equipment', 소프트웨어: 'Software', 통신장비: 'Telecom equipment', 서버및하드웨어: 'Servers and hardware',
    제조업: 'Manufacturing', '사무/가구/가전': 'Office equipment, furniture and appliances', 상업용주방용품및급식자재: 'Commercial kitchen and catering supplies', 가전제품및디지털제품: 'Appliances and digital products', 사무용기기: 'Office machines', 가구: 'Furniture', 사무용품: 'Office supplies', '공구/제조부품/물품취급장비': 'Tools, parts and handling equipment', 운반하역기계: 'Material handling machinery', 철물: 'Hardware', 컨테이너및저장소: 'Containers and storage', 기계설비: 'Mechanical equipment', 냉난방기: 'Heating and cooling equipment', 회전기기및경전기: 'Rotating and light electrical equipment', 전지및발전기: 'Batteries and generators',
    '측정/실험/의료': 'Measuring, laboratory and medical', '측정/실험및의료장비': 'Measuring, laboratory and medical equipment', 의료장비및용품: 'Medical equipment and supplies', 측정및분석및시험장비: 'Measuring and testing equipment', 실험실습기자재: 'Laboratory training equipment', 실험기기: 'Laboratory instruments',
    '농/임/축산업': 'Agriculture, forestry and livestock', '농/임/축산용기계': 'Agricultural and forestry machinery', 농업용기계: 'Farm machinery', 농수축산물: 'Farm, fishery and livestock products', 사료: 'Animal feed', 동물: 'Animals', 농산물: 'Farm products', 축산물: 'Livestock products', 수산물: 'Fishery products', 임산물: 'Forest products', 입목: 'Standing timber', 원목: 'Logs',
    일반산업: 'General industry', 산업기계: 'Industrial machinery', 특수산업기기및장비: 'Special industrial equipment', 원료가공기계: 'Material processing machinery', 기타설비: 'Other equipment', 산업용가공기기및부품: 'Industrial processing machines and parts', 산업용음식료품장비: 'Industrial food equipment', 변전설비: 'Substation equipment', 전자제조기계및장비및악세사리: 'Electronics manufacturing equipment', 금속가공기기및부품: 'Metalworking machines and parts',
    서비스: 'Services', '기타서비스기계/물품': 'Other service equipment', 주방기기: 'Kitchen equipment', 산업위생: 'Industrial hygiene', 산업용청소장비: 'Industrial cleaning equipment', 교육: 'Education', '교육시설/용품': 'School facilities and supplies', 학생용책상및의자: 'School desks and chairs', 교육용품및교구등: 'Teaching materials', 보드및칠판: 'Boards', 운동장및놀이터시설물: 'Playground equipment', 사물함: 'Lockers', '스포츠/레저': 'Sports and leisure', 운동용품: 'Sporting goods', 헬스기구: 'Fitness equipment',
    정밀가공: 'Precision goods', '시계/귀금속': 'Watches and precious metals', 귀금속: 'Precious metals', 시계: 'Watches', 기타: 'Other', 미분류기타: 'Unclassified', 기타기계기구: 'Other machinery', 명품잡화: 'Luxury goods', '섬유/직물': 'Textiles', '의류/가방/개인용품': 'Clothing, bags and personal items', '피혁/섬유/직물': 'Leather and textiles', 섬유제품: 'Textile products', 신발: 'Shoes', 의류: 'Clothing', 가방및핸드백: 'Bags and handbags',
    '인쇄/출판': 'Printing and publishing', '인쇄,사진및시청각기기': 'Printing, photo and audiovisual equipment', 인쇄출판장비: 'Printing equipment', '건축/건설': 'Construction', 건축자재및기계: 'Building materials and machinery', 건설기계: 'Construction machinery', 조립식건물: 'Prefabricated building', 건축자재: 'Building materials', 식음료: 'Food and beverages', '식료품/의약품': 'Food and medicine', 식료품: 'Food', '안전/치안': 'Safety and security', '공공안전/치안장비': 'Public safety equipment', 교통통제및안전장비: 'Traffic control and safety equipment', 어업: 'Fishing', 어업용기계: 'Fishing machinery', 어업장비: 'Fishing equipment', '예술품/악기': 'Art and musical instruments', 악기: 'Musical instruments', 예술품: 'Art', 선박: 'Ships', 항공기: 'Aircraft',
};
/** "부동산 > 토지 > 임야" -> "Real estate > Land > Forest land". A part without a translation stays Korean. */
export const useEn = (path) => (path ? String(path).split(' > ').map((p) => USES[p] ?? p).join(' > ') : null);

export function listingStatusEn(ko) {
    const s = String(ko ?? '');
    if (!s) return null;
    if (/취소/.test(s)) return 'cancelled';
    if (/수의계약/.test(s)) return 'private_sale_available';
    if (/준비/.test(s)) return 'upcoming';
    if (/진행/.test(s)) return 'open';
    if (/마감|종료|완료/.test(s)) return 'closed';
    if (/낙찰/.test(s)) return 'sold';
    return /유찰/.test(s) ? 'no_sale' : null;
}
export const noticeTypeEn = lookup({ 일반공고: 'regular', 재공고: 'repeated', 정정공고: 'corrected', 취소공고: 'cancelled', 연기공고: 'postponed', 긴급공고: 'urgent' });
export const pricingEn = lookup({ 최고가방식: 'highest_bid', 적정최고가방식: 'highest_reasonable_bid', 최저가방식: 'lowest_bid' });
export const competitionEn = lookup({ 일반경쟁: 'open', 제한경쟁: 'restricted', 지명경쟁: 'invited', 수의계약: 'private_contract' });
export const priceBasisEn = lookup({ 총액: 'total_price', 단가: 'unit_price' });
export const evictionEn = (v) => (v ? (/매수|낙찰/.test(v) ? 'buyer' : /매도|공사|위임/.test(v) ? 'seller' : null) : null);

const MAKERS = [[/현대/, 'Hyundai'], [/기아/, 'Kia'], [/쉐보레|GM ?대우|지엠/i, 'Chevrolet (GM Korea)'], [/벤츠/, 'Mercedes-Benz'], [/쌍용|KG ?모빌리티/i, 'SsangYong (KG Mobility)'], [/아우디/, 'Audi'], [/르노/, 'Renault Korea'], [/BMW|비엠더블유/i, 'BMW'], [/폭스바겐/, 'Volkswagen'], [/마세라티/, 'Maserati'], [/볼보/, 'Volvo'], [/타타/, 'Tata Daewoo'], [/대우/, 'Daewoo'], [/대림/, 'Daelim'], [/토요타|도요타/, 'Toyota'], [/렉서스/, 'Lexus'], [/혼다/, 'Honda'], [/포드/, 'Ford'], [/테슬라/, 'Tesla'], [/포르[쉐셰]/, 'Porsche'], [/랜드로버/, 'Land Rover'], [/재규어/, 'Jaguar'], [/푸조/, 'Peugeot'], [/닛산/, 'Nissan'], [/지프/, 'Jeep'], [/스카니아/, 'Scania'], [/두산/, 'Doosan'], [/이스즈/, 'Isuzu'], [/삼성/, 'Samsung'], [/LG|엘지/i, 'LG'], [/애플|Apple/i, 'Apple']];
/** Only for a single known maker. "Samsung and others" would be a wrong answer for a mixed lot. */
export function makerEn(ko) {
    const s = String(ko ?? '').trim();
    if (!s || /[,、]| 및 | 외| 등/.test(s)) return null;
    if (!isKorean(s)) return s;
    return MAKERS.find(([re]) => re.test(s))?.[1] ?? null;
}

const FUEL = { 가솔린: 'gasoline', 휘발유: 'gasoline', '휘발유(무연)': 'gasoline', 디젤: 'diesel', 경유: 'diesel', lpg: 'lpg', 전기: 'electric', 하이브리드: 'hybrid', 수소: 'hydrogen', cng: 'cng' };
export function fuelEn(ko) {
    const s = String(ko ?? '').trim().toLowerCase();
    if (/\+ ?전기|하이브리드/.test(s)) return 'hybrid';
    return FUEL[s] ?? FUEL[s.replace(/\(.*\)$| 등$/, '').trim()] ?? null;
}

// ---- English search words ----
const WORDS = {
    apartment: '아파트', flat: '아파트', officetel: '오피스텔', studio: '오피스텔', house: '주택', 'detached house': '단독주택', 'row house': '연립주택', villa: '다세대주택', 'multi-household house': '다세대주택', land: '토지', 'forest land': '임야', forest: '임야', shop: '상가', store: '상가', 'commercial building': '상가', 'neighborhood facility': '근린생활시설', office: '사무실', factory: '공장', warehouse: '창고', hotel: '호텔', building: '건물', 'gas station': '주유소', 'parking lot': '주차장', farmland: '농지', church: '교회', hospital: '병원', school: '학교', cafe: '카페', 'vending machine': '자판기',
    hyundai: '현대', kia: '기아', chevrolet: '쉐보레', genesis: '제네시스', renault: '르노', ssangyong: '쌍용', 'mercedes-benz': '벤츠', mercedes: '벤츠', benz: '벤츠', audi: '아우디', volkswagen: '폭스바겐', volvo: '볼보', maserati: '마세라티', toyota: '토요타', lexus: '렉서스', honda: '혼다', ford: '포드', tesla: '테슬라', porsche: '포르쉐', 'land rover': '랜드로버', daewoo: '대우',
    porter: '포터', bongo: '봉고', sonata: '쏘나타', avante: '아반떼', elantra: '아반떼', grandeur: '그랜저', azera: '그랜저', 'santa fe': '싼타페', santafe: '싼타페', tucson: '투싼', sorento: '쏘렌토', sportage: '스포티지', carnival: '카니발', starex: '스타렉스', ioniq: '아이오닉', morning: '모닝', ray: '레이', palisade: '팰리세이드', kona: '코나', niro: '니로', county: '카운티', nexo: '넥쏘', rexton: '렉스턴', korando: '코란도',
    car: '승용', truck: '화물', bus: '버스', van: '승합', 'dump truck': '덤프', 'fire truck': '소방', ambulance: '구급', motorcycle: '이륜', 'electric car': '전기', trailer: '트레일러', camper: '캠핑카', excavator: '굴삭기', forklift: '지게차', loader: '로더', crane: '크레인', tractor: '트랙터', generator: '발전기', computer: '컴퓨터', laptop: '노트북', server: '서버', printer: '프린터', monitor: '모니터', furniture: '가구', 'air conditioner': '에어컨', refrigerator: '냉장고', 'medical equipment': '의료', piano: '피아노', gold: '금', 'scrap metal': '고철', patent: '특허', trademark: '상표', shares: '주식', stock: '주식', ship: '선박', boat: '보트', drone: '드론', camera: '카메라', 'golf membership': '골프', timber: '입목', samsung: '삼성', container: '컨테이너', bicycle: '자전거', copyright: '저작권', bond: '채권',
};
const bare = (s) => String(s).toLowerCase().replace(/[^a-z0-9가-힣]/g, '');

/** Korean word for a common English one. Other words are used as they are, because names like "BMW 528i" are written in Latin letters. */
export function keywordKo(word) {
    const w = String(word ?? '').trim();
    if (!w || isKorean(w)) return { word: w, known: true };
    const k = w.toLowerCase().replace(/\s+/g, ' ');
    const found = WORDS[k] ?? WORDS[k.replace(/ies$/, 'y')] ?? WORDS[k.replace(/(ch|sh|s|x)es$/, '$1')] ?? WORDS[k.replace(/s$/, '')];
    return { word: found ?? w, known: Boolean(found) };
}

const SHORT = { seoul: '서울', busan: '부산', daegu: '대구', incheon: '인천', daejeon: '대전', ulsan: '울산', sejong: '세종', gyeonggi: '경기', gangwon: '강원', chungcheongbuk: '충청북', chungbuk: '충청북', chungcheongnam: '충청남', chungnam: '충청남', jeonbuk: '전북', jeollabuk: '전북', jeonnam: '전남', jeollanam: '전남', jeonnamgwangju: '전남광주', gyeongsangbuk: '경상북', gyeongbuk: '경상북', gyeongsangnam: '경상남', gyeongnam: '경상남', jeju: '제주' };
const CITIES = `강남 강동 강북 강서 관악 광진 구로 금천 노원 도봉 동대문 동작 마포 서대문 서초 성동 성북 송파 양천 영등포 용산 은평 종로 중랑 금정 기장 동래 부산진 사상 사하 수영 연제 영도 해운대 달서 달성 수성 군위 계양 남동 미추홀 부평 연수 강화 옹진 영종 제물포 검단 서해 유성 대덕 울주 광산 덕진 완산 덕양 일산동 일산서 분당 수정 중원 권선 영통 장안 팔달 단원 상록 동안 만안 기흥 수지 처인 원미 소사 오정 동남 서북 상당 서원 청원 흥덕 마산합포 마산회원 성산 의창 진해 동탄 만세 병점 효행
수원 성남 의정부 안양 부천 광명 평택 동두천 안산 고양 과천 구리 남양주 오산 시흥 군포 의왕 하남 용인 파주 이천 안성 김포 화성 광주 양주 포천 여주 연천 가평 양평 춘천 원주 강릉 동해 태백 속초 삼척 홍천 횡성 영월 평창 정선 철원 화천 양구 인제 고성 양양 청주 충주 제천 보은 옥천 영동 증평 진천 괴산 음성 단양 천안 공주 보령 아산 서산 논산 계룡 당진 금산 부여 서천 청양 홍성 예산 태안 전주 군산 익산 정읍 남원 김제 완주 진안 무주 장수 임실 순창 고창 부안 목포 여수 순천 나주 광양 담양 곡성 구례 고흥 보성 화순 장흥 강진 해남 영암 무안 함평 영광 장성 완도 진도 신안 포항 경주 김천 안동 구미 영주 영천 상주 문경 경산 의성 청송 영양 영덕 청도 고령 성주 칠곡 예천 봉화 울진 울릉 창원 진주 통영 사천 김해 밀양 거제 양산 의령 함안 창녕 남해 하동 산청 함양 거창 합천 서귀포`.split(/\s+/);
const CITY_KO = Object.fromEntries(CITIES.map((c) => [bare(romanize(c)), c]));
const DISTRICT = { junggu: '중구', donggu: '동구', seogu: '서구', namgu: '남구', bukgu: '북구' };

/** "Gangnam-gu, Seoul" -> ["강남", "서울"]. Every part has to match. Returns the parts that are not known separately. */
export function regionKo(region) {
    const unknown = [];
    const words = String(region ?? '').replace(/(south\s+)?korea\b/i, '').split(isKorean(region) ? /[,\s]+/ : /,|\s+(?=[A-Z])/).map((s) => s.trim()).filter(Boolean).map((part) => {
        if (isKorean(part)) return part;
        const k = bare(part);
        const stem = bare(part.replace(/[-\s](do|si|gun|gu|city|province)$/i, ''));
        const ko = DISTRICT[k] ?? (/[-\s](gu|gun|si)$/i.test(part) ? CITY_KO[stem] : null) ?? SHORT[stem] ?? SHORT[k] ?? CITY_KO[stem] ?? CITY_KO[k.replace(/(si|gun|gu|do)$/, '')];
        if (!ko) unknown.push(part);
        return ko ?? part;
    });
    return { words, unknown };
}
