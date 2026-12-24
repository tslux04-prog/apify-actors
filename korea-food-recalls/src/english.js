// English names for the Korean values in food safety data, and Korean search words for English input.

const table = (text) => Object.fromEntries(text.trim().split('\n').flatMap((l) => l.split(' ; ')).map((p) => p.split('|').map((s) => s.trim())));

const PRODUCTS = table(`
기타가공품|Other processed food ; 기타 수산물가공품|Other processed seafood ; 건강기능식품|Health functional food ; 액상차|Liquid tea ; 즉석조리식품|Ready-to-cook food ; 즉석섭취식품|Ready-to-eat food ; 과.채주스|Fruit or vegetable juice ; 목이버섯|Wood ear mushroom ; 고형차|Solid tea ; 과.채가공품|Processed fruit or vegetables ; 과.채가공품류|Processed fruit or vegetables ; 샤베트|Sherbet ; 빙과|Ice pop ; 빙과류|Ice products ; 양념젓갈|Seasoned salted seafood ; 젓갈|Salted fermented seafood ; 혼합간장|Mixed soy sauce ; 산분해간장|Acid-hydrolyzed soy sauce ; 한식간장|Korean soy sauce ; 양조간장|Brewed soy sauce ; 식육추출가공품|Processed meat extract ; 과실주|Fruit wine ; 일반증류주|Distilled spirit ; 천연향신료|Natural spice ; 리치|Lychee ; 벌집꿀|Honeycomb honey ; 벌꿀|Honey ; 체중조절용 조제식품|Weight-control formula ; 기구 및 용기포장|Utensils and containers ; 폴리염화비닐|Polyvinyl chloride (PVC) ; 폴리우레탄|Polyurethane ; 폴리에틸렌|Polyethylene (PE) ; 폴리프로필렌|Polypropylene (PP) ; 아크릴수지|Acrylic resin ; 금속제|Metal ware ; 목재류|Wooden ware ; 종이제|Paper ware ; 조미건어포|Seasoned dried fish ; 건어포류|Dried fish ; 과자|Snack or biscuit ; 식초류|Vinegar ; 발효식초|Fermented vinegar ; 기타식초|Other vinegar ; 리큐르|Liqueur ; 절임식품|Pickled food ; 양념육|Marinated meat ; 마그네슘|Magnesium ; 칼슘|Calcium ; 혼합음료|Mixed beverage ; 태움.용융소금|Roasted or melted salt ; 가공소금|Processed salt ; 추출가공식품|Processed extract ; 고춧가루|Red pepper powder ; 두류가공품|Processed beans ; 땅콩 또는 견과류가공품|Processed peanuts or nuts ; 복합조미식품|Mixed seasoning ; 아이스밀크|Ice milk ; 아이스크림|Ice cream ; 아이스크림류|Ice cream products ; 빵류|Bread ; 떡류|Rice cake ; 음료베이스|Beverage base ; 가르시니아캄보지아 추출물|Garcinia cambogia extract ; 두부|Tofu ; 들기름|Perilla oil ; 참기름|Sesame oil ; 향미유|Flavored oil ; 과.채음료|Fruit or vegetable drink ; 소스|Sauce ; 프로바이오틱스|Probiotics ; 곡류가공품|Processed grain ; 식용얼음|Edible ice ; 서류가공품|Processed potato or sweet potato ; 구기자건조|Dried goji berry ; 유산균발효다시마추출물(제2011-22호)|Fermented kelp extract ; 기타발효음료|Other fermented beverage ; 프로폴리스추출물|Propolis extract ; 기타기준규격외|Outside the standard categories ; 인스턴트커피|Instant coffee ; 볶은커피|Roasted coffee ; 된장|Soybean paste ; 고추장|Red pepper paste ; 농후발효유|Thick fermented milk ; 발효유|Fermented milk ; 두리안|Durian ; 무(뿌리)|Radish root ; 무(잎)|Radish leaves ; 무(잎)건조|Dried radish leaves ; 탁주|Makgeolli (rice wine) ; 한식메주|Korean fermented soybean block ; 상어냉동|Frozen shark ; 코코아분말|Cocoa powder ; 가공김(조미김 또는 구운김)|Seasoned or roasted laver ; 캐모마일|Chamomile ; 회화나무열매추출물|Sophora fruit extract ; 수수|Sorghum ; 가공식품|Processed food ; 엇갈이배추|Young cabbage (eotgari) ; 인삼.홍삼음료|Ginseng or red ginseng drink ; 겨우살이|Mistletoe ; 식육함유가공품|Processed food with meat ; 만두|Dumplings ; 만두피|Dumpling wrapper ; 레시틴|Lecithin ; 탄산음료|Carbonated drink ; 밀크씨슬(카르두스 마리아누스) 추출물|Milk thistle extract ; 국화|Chrysanthemum ; 기타엿|Other Korean taffy ; 당뇨환자용 영양조제식품|Nutrition formula for diabetics ; 갈비가공품|Processed ribs ; 패션프루트|Passion fruit ; 효소식품|Enzyme food ; 캔디류|Candy ; 땅콩버터|Peanut butter ; 땅콩|Peanut ; 람부탄|Rambutan ; 율무건조|Dried Job's tears ; 마건조|Dried yam ; 시금치|Spinach ; NAG(엔에이지, N-아세틸글루코사민, N-Acetylglucosamine)|N-acetylglucosamine (NAG) ; 조림류|Braised food ; 틸라피아|Tilapia ; 곤충가공식품|Processed insect food ; 당근|Carrot ; 두류|Beans ; 아욱|Curled mallow ; 포도|Grape ; 녹차추출물|Green tea extract ; 삽주(백출)|Atractylodes root ; 영지버섯|Reishi mushroom ; 홍국|Red yeast rice ; 주류|Alcoholic beverage ; 맥주|Beer ; 소주|Soju ; 약주|Yakju (clear rice wine) ; 침출차|Tea for infusion ; 김치|Kimchi ; 배추김치|Cabbage kimchi ; 어묵|Fish cake ; 유탕면|Fried noodles ; 건면|Dried noodles ; 숙면|Cooked noodles ; 생면|Fresh noodles ; 소시지|Sausage ; 햄|Ham ; 치즈|Cheese ; 자연치즈|Natural cheese ; 가공치즈|Processed cheese ; 버터|Butter ; 분쇄가공육제품|Ground meat product ; 신선편의식품|Fresh-cut food ; 시리얼류|Cereal ; 잼|Jam ; 전분가공품|Processed starch ; 카레(커리)|Curry
고수(잎)|Coriander leaves ; 상추|Lettuce ; 적로메인상추|Red romaine lettuce ; 들깻잎|Perilla leaves ; 고춧잎|Pepper leaves ; 바질(잎)|Basil leaves ; 쑥갓|Crown daisy ; 취나물|Chwinamul (aster greens) ; 당귀(잎)|Angelica leaves ; 부추|Garlic chives ; 미나리|Water parsley ; 갓|Leaf mustard ; 케일|Kale ; 열무|Young radish ; 근대|Chard ; 치커리(잎)|Chicory leaves ; 참나물|Chamnamul (Korean greens) ; 셀러리|Celery ; 배추|Napa cabbage ; 쌈배추|Mini napa cabbage ; 양배추|Cabbage ; 로즈마리|Rosemary ; 고추|Chili pepper ; 청경채|Bok choy ; 쪽파|Small green onion ; 파|Green onion ; 양파|Onion ; 마늘|Garlic ; 고구마줄기|Sweet potato stems ; 고구마|Sweet potato ; 감자|Potato ; 호박|Squash ; 단호박|Kabocha squash ; 루꼴라|Arugula ; 복숭아|Peach ; 서양자초(잎)|Dill leaves ; 소|Beef cattle ; 돼지|Pig ; 닭|Chicken ; 봄동|Spring cabbage (bomdong) ; 겨자채|Mustard greens ; 고들빼기|Korean lettuce (godeulppaegi) ; 넙치|Olive flounder ; 넙치활|Live olive flounder ; 방풍나물|Bangpung greens ; 우엉(잎)|Burdock leaves ; 오이|Cucumber ; 비름나물|Amaranth greens ; 달걀|Egg ; 강도다리|Starry flounder ; 강도다리활|Live starry flounder ; 타임|Thyme ; 사향초|Thyme ; 돌나물|Stonecrop ; 기타축산물고기|Other meat ; 대추|Jujube ; 수산물|Seafood ; 우유|Milk ; 굴|Oyster ; 쌈추|Ssamchu (wrap greens) ; 유채|Rapeseed greens ; 머위|Butterbur ; 브로콜리|Broccoli ; 가지|Eggplant ; 감|Persimmon ; 생강|Ginger ; 돼지근육|Pork muscle ; 간편조리세트|Meal kit ; 자두|Plum ; 농어|Sea bass ; 양송이버섯|Button mushroom ; 표고버섯|Shiitake mushroom ; 방울토마토|Cherry tomato ; 토마토|Tomato ; 딸기|Strawberry ; 사과|Apple ; 배|Pear ; 망고|Mango ; 바나나|Banana ; 파슬리|Parsley ; 조피볼락|Korean rockfish ; 메밀순|Buckwheat sprouts ; 장어활|Live eel ; 뱀장어|Eel ; 살구|Apricot ; 초콜릿|Chocolate ; 밀크초콜릿|Milk chocolate ; 콩나물|Soybean sprouts ; 쌀|Rice ; 오징어|Squid ; 새우|Shrimp ; 미꾸라지|Loach
`);

// Pesticides, veterinary drugs, microbes, metals and other tests.
const TESTS = table(`
터부포스|Terbufos ; 포레이트|Phorate ; 디니코나졸|Diniconazole ; 파클로부트라졸|Paclobutrazol ; 다이아지논|Diazinon ; 카벤다짐|Carbendazim ; 플루벤디아마이드|Flubendiamide ; 디노테퓨란|Dinotefuran ; 플룩사메타마이드|Fluxametamide ; 플루아지남|Fluazinam ; 메트코나졸|Metconazole ; 페니트로티온|Fenitrothion ; 뷰프로페진|Buprofezin ; 테부코나졸|Tebuconazole ; 에토프로포스|Ethoprophos ; 디페노코나졸|Difenoconazole ; 프로사이미돈|Procymidone ; 피리다벤|Pyridaben ; 이프로벤포스|Iprobenfos ; 이미시아포스|Imicyafos ; 메타플루미존|Metaflumizone ; 클로로탈로닐|Chlorothalonil ; 클로르페나피르|Chlorfenapyr ; 티아메톡삼|Thiamethoxam ; 테부피림포스|Tebupirimfos ; 플루오피람|Fluopyram ; 사이플루메토펜|Cyflumetofen ; 피플루뷰마이드|Pyflubumide ; 헥사코나졸|Hexaconazole ; 이프로디온|Iprodione ; 사이에노피라펜|Cyenopyrafen ; 노발루론|Novaluron ; 디메토에이트|Dimethoate ; 플로니카미드|Flonicamid ; 펜디메탈린|Pendimethalin ; 티아클로프리드|Thiacloprid ; 플루디옥소닐|Fludioxonil ; 에마멕틴 벤조에이트|Emamectin benzoate ; 펜피록시메이트|Fenpyroximate ; 카두사포스|Cadusafos ; 에톡사졸|Etoxazole ; 플루톨라닐|Flutolanil ; 오메토에이트|Omethoate ; 아세타미프리드|Acetamiprid ; 보스칼리드|Boscalid ; 아미설브롬|Amisulbrom ; 인독사카브|Indoxacarb ; 디메토모르프|Dimethomorph ; 메타벤즈티아주론|Methabenzthiazuron ; 플루페녹수론|Flufenoxuron ; 파목사돈|Famoxadone ; 리뉴론|Linuron ; 플루트리아폴|Flutriafol ; 페림존|Ferimzone ; 알라클로르|Alachlor ; 아족시스트로빈|Azoxystrobin ; 아이소피라잠|Isopyrazam ; 메토밀|Methomyl ; 오리사스트로빈|Orysastrobin ; 프로피코나졸|Propiconazole ; 에토펜프록스|Etofenprox ; 아이소프로티올레인|Isoprothiolane ; 프로파닐|Propanil ; 프로파모카브|Propamocarb ; 디클로르보스|Dichlorvos ; 펜토에이트|Phenthoate ; 유니코나졸|Uniconazole ; 피리플루퀴나존|Pyrifluquinazon ; 테트라코나졸|Tetraconazole ; 페나자퀸|Fenazaquin ; 엔도설판|Endosulfan ; 뷰타클로르|Butachlor ; 사이안트라닐리프롤|Cyantraniliprole ; 에폭시코나졸|Epoxiconazole ; 트리아조포스|Triazophos ; 프로페노포스|Profenofos ; 피리벤카브|Pyribencarb ; 테플루트린|Tefluthrin ; 메톨라클로르|Metolachlor ; 스피로디클로펜|Spirodiclofen ; 세톡시딤|Sethoxydim ; 피라클로스트로빈|Pyraclostrobin ; 디플루벤주론|Diflubenzuron ; 플루아크리피림|Fluacrypyrim ; 에티온|Ethion ; 티플루자마이드|Thifluzamide ; 에트리디아졸|Etridiazole ; 디에토펜카브|Diethofencarb ; 피페로닐부톡사이드|Piperonyl butoxide ; 피리달릴|Pyridalyl ; 카바릴|Carbaryl ; 티아디닐|Tiadinil ; 페노뷰카브|Fenobucarb ; 트리사이클라졸|Tricyclazole ; 포스티아제이트|Fosthiazate ; 플루퀸코나졸|Fluquinconazole ; 이프로발리카브|Iprovalicarb ; 펜티오피라드|Penthiopyrad ; 에타복삼|Ethaboxam ; 나프로파마이드|Napropamide ; 피카뷰트라족스|Picarbutrazox ; 플루피라디퓨론|Flupyradifurone ; 시마진|Simazine ; 클로르피리포스|Chlorpyrifos ; 비펜트린|Bifenthrin ; 이미다클로프리드|Imidacloprid ; 클로티아니딘|Clothianidin ; 사이퍼메트린|Cypermethrin ; 델타메트린|Deltamethrin ; 클로란트라닐리프롤|Chlorantraniliprole ; 루페뉴론|Lufenuron ; 사이프로디닐|Cyprodinil ; 메탈락실|Metalaxyl ; 카보퓨란|Carbofuran ; 스피로메시펜|Spiromesifen
플로르페니콜|Florfenicol ; 엔로플록사신과 시프로플록사신 합으로서|Enrofloxacin and ciprofloxacin (sum) ; 아목시실린|Amoxicillin ; 옥시테트라싸이클린/클로르테트라싸이클린/테트라싸이클린|Oxytetracycline, chlortetracycline and tetracycline ; 트리메토프림|Trimethoprim ; 옥솔린산|Oxolinic acid ; 니트로푸란계 대사물질(AOZ, AMOZ, SEM, AHD)|Nitrofuran metabolites (AOZ, AMOZ, SEM, AHD) ; 동물용의약품신속키트검사|Rapid kit test for veterinary drugs ; 동물용의약품|Veterinary drugs
대장균|E. coli ; 대장균군|Coliforms ; 세균수|Bacterial count ; 황색포도상구균|Staphylococcus aureus ; 살모넬라균|Salmonella ; 살모넬라|Salmonella ; 여시니아엔테로콜리티카|Yersinia enterocolitica ; 비브리오패혈증균|Vibrio vulnificus ; 장염비브리오|Vibrio parahaemolyticus ; 비브리오콜레라균|Vibrio cholerae ; 리스테리아모노사이토제네스|Listeria monocytogenes ; 리스테리아 모노사이토제네스|Listeria monocytogenes ; 바실루스세레우스|Bacillus cereus ; 바실루스 세레우스|Bacillus cereus ; 클로스트리디움 퍼프린젠스|Clostridium perfringens ; 세균발육|Bacterial growth ; 진균수|Fungal count ; 프로바이오틱스 수|Probiotic count ; 프로바이오틱스수|Probiotic count
금속성이물|Metallic foreign matter ; 금속성 이물|Metallic foreign matter ; 금속이물|Metallic foreign matter ; 이물|Foreign matter ; 카드뮴|Cadmium ; 납|Lead ; 비소|Arsenic ; 수은|Mercury ; 메틸수은|Methylmercury ; 니켈|Nickel ; 6가 크롬|Hexavalent chromium ; 중금속|Heavy metals ; 요오드|Iodine
파라옥시안식향산에틸|Ethyl p-hydroxybenzoate ; 파라옥시안식향산|p-Hydroxybenzoic acid ; 소브산|Sorbic acid ; 안식향산|Benzoic acid ; 데히드로초산나트륨|Sodium dehydroacetate ; 이산화황|Sulfur dioxide ; 타르색소|Tar colors ; 아조루빈|Azorubine ; 카복시메틸셀룰로스칼슘|Calcium carboxymethylcellulose ; 아셀렌산나트륨|Sodium selenite ; 보존료|Preservatives ; 총 아플라톡신(B1, B2, G1, G2의 합)|Total aflatoxins (B1, B2, G1, G2) ; 총 아플라톡신|Total aflatoxins ; 아플라톡신|Aflatoxins ; 제랄레논|Zearalenone ; 벤조피렌|Benzo(a)pyrene ; 3-MCPD|3-MCPD ; 메탄올|Methanol ; 초산에틸|Ethyl acetate ; 포름알데히드|Formaldehyde ; 디에틸렌글리콜|Diethylene glycol ; 디에틸헥실프탈레이트|DEHP ; 디부틸프탈레이트|DBP ; 이소시아네이트|Isocyanates ; 형광증백제|Fluorescent brighteners ; 총용출량|Overall migration ; 파라핀소초|Paraffin comb foundation ; 실데나필|Sildenafil ; 타다라필|Tadalafil ; 아미노타다라필|Aminotadalafil ; 피록시캄|Piroxicam ; 발기부전치료제 및 유사물질|Erectile dysfunction drugs and similar substances
비타민B6|Vitamin B6 ; 비타민D|Vitamin D ; 비타민K|Vitamin K ; 붕해시험|Disintegration test ; 내용량|Net contents ; 소포리코사이드|Sophoricoside ; 글루코사민|Glucosamine ; 실리마린|Silymarin ; 코엔자임Q10|Coenzyme Q10 ; 인지질|Phospholipids ; EPA와 DHA의 합|EPA and DHA (sum) ; 잔류농약|Pesticide residues ; 식품첨가물|Food additives ; 식품원료로 허용되지 않는 부위(껍질,쥬스,라텍스) 포함|Contains plant parts not permitted as food (skin, juice, latex)
`);

const FOODS = { 닭고기: 'chicken', 돼지고기: 'pork', 쇠고기: 'beef', 소고기: 'beef', 우유: 'milk', 대두: 'soybean', 밀: 'wheat', 땅콩: 'peanut', 달걀: 'egg', 난류: 'egg', 토마토: 'tomato', 새우: 'shrimp', 게: 'crab', 잣: 'pine nut', 호두: 'walnut', 메밀: 'buckwheat', 복숭아: 'peach', 고등어: 'mackerel', 오징어: 'squid', 굴: 'oyster', 조개류: 'shellfish', 전복: 'abalone', 홍합: 'mussel', 이산화황: 'sulfur dioxide', 아황산류: 'sulfites' };
const KOREAN = /[가-힣]/;
const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export const productTypeEn = (ko) => (ko ? PRODUCTS[tidy(ko)] ?? null : null);

/** English name of a test. "중금속(카드뮴)" gives "Cadmium". */
export function testEn(ko) {
    const s = tidy(ko);
    if (!s) return null;
    if (TESTS[s]) return TESTS[s];
    if (!KOREAN.test(s)) return s;
    const inside = s.match(/^(.+?) ?\((.+)\)$/);
    if (inside) {
        const parts = inside[2].split(/[,·] ?/).map((p) => TESTS[p.trim()] ?? (KOREAN.test(p) ? null : p.trim()));
        if (parts.every(Boolean)) return parts.join(', ');
        if (TESTS[inside[1]]) return TESTS[inside[1]];
    }
    const parts = s.split(/, ?| 및 /).map((p) => TESTS[p.trim()]);
    return parts.length > 1 && parts.every(Boolean) ? parts.join(', ') : null;
}

const TYPES = [
    ['undeclared_allergen', /알레르기/], ['drug_substance', /실데나필|타다라필|피록시캄|발기부전|시부트라민/],
    ['microbial', /대장균|세균|살모넬라|리스테리아|포도상구균|바실루스|비브리오|클로스트리디움|여시니아|진균|노로바이러스|곰팡이$/],
    ['pesticide_residue', /잔류농약|농약|카벤다짐|클로르피리포스/], ['veterinary_drug', /동물용 ?의약품|니트로푸란/], ['heavy_metal', /중금속|카드뮴|메틸수은|수은|비소|(^|[^가-힣])납($|[^가-힣])/],
    ['packaging_migration', /용출|프탈레이트|DEHP|DBP|이소시아네이트|형광증백|니켈/], ['foreign_matter', /이물|파라핀소초/],
    ['contaminant', /아플라톡신|제랄레논|벤조피렌|3-MCPD|메탄올|초산에틸|포름알데히드|디에틸렌글리콜/],
    ['additive', /보존료|첨가물|타르색소|이산화황|안식향산|소브산/], ['content_or_quality', /함량|붕해|프로바이오틱스|비타민|내용량|요오드/],
    ['unregistered_business_or_import', /무등록|무신고|영업등록|수입신고/], ['unapproved_ingredient', /원료/], ['labeling_or_date', /표시|기한|제조일자|무표시/],
];
// Endings of pesticide names that are not in the list.
const PESTICIDE = /(졸|포스|아마이드|티온|프리드|로닐|스트로빈|카브|트린|메이트)$/;

/** Kind of problem, for filtering. */
export function problemType(ko) {
    const s = tidy(ko);
    if (!s) return null;
    return TYPES.find(([, re]) => re.test(s))?.[0] ?? null;
}
const NOT_PESTICIDES = /^(Florfenicol|Enrofloxacin|Amoxicillin|Oxytetracycline|Trimethoprim|Oxolinic|Nitrofuran|Rapid kit|Veterinary)/;
const DRUG_LINES = new Set(['플로르페니콜', '엔로플록사신과 시프로플록사신 합으로서', '아목시실린', '옥시테트라싸이클린/클로르테트라싸이클린/테트라싸이클린', '트리메토프림', '옥솔린산']);
const PESTICIDES = new Set(Object.keys(TESTS).slice(0, Object.keys(TESTS).indexOf('플로르페니콜')));
export function testType(ko) {
    const s = tidy(ko);
    if (!s) return null;
    if (DRUG_LINES.has(s) || NOT_PESTICIDES.test(TESTS[s] ?? '')) return 'veterinary_drug';
    if (PESTICIDES.has(s)) return 'pesticide_residue';
    return problemType(s) ?? (PESTICIDE.test(s) ? 'pesticide_residue' : null);
}

const allergens = (list) => list.split(/,\s*/).map((a) => a.replace(/\(.*$|\)$/g, '').replace(/ 함유$/, '').trim()).filter(Boolean).map((a) => FOODS[a]);
const PHRASES = [
    [/^무등록 제조업체가 제조\/(유통기한|제조일자) 등 (한글표시사항 )?미표시$/, 'Made by an unregistered manufacturer; label information such as dates is missing'],
    [/^무등록 (식품)? ?(제조업체|식품제조가공업자)가? ?제조$|^무등록 (식품 )?제조(\.판매)?$|^무등록 식품제조가공업$|^무등록 식품제조가공업자가 제조$/, 'Made by an unregistered manufacturer'],
    [/^영업등록을 하지 않고 식품을 제조$/, 'Made without a business registration'], [/^무신고 ?소분 ?판매$/, 'Repacked and sold without notification'],
    [/수입신고하지 아니한 식품용 기구 및 용기포장/, 'Food utensils or containers imported and sold without an import declaration'], [/수입신고하지 아니한 식품|^무신고 ?수입 ?제품$|무신고 제품 수입/, 'Imported without an import declaration'],
    [/^제조일자 미표시$/, 'Manufacturing date not on the label'], [/^(소비|유통)기한 (미표시|무표시 제품)$/, 'Expiry date not on the label'], [/^무표시 제품$/, 'Product without a label'],
    [/^(소비기한)을? ?사실과 다르게( 연장)? 표시$/, 'False expiry date on the label'], [/^제조일자를? ?사실과 다르게( 연장)? 표시$/, 'False manufacturing date on the label'], [/^소비기한 이중표시/, 'Two different expiry dates on the label'],
    [/^식품원료로 허용되지 않는 부위/, 'Contains plant parts not permitted as food'], [/원료의 목록에서 정한 것 이외의 원료|식품원료로 사용 ?(불가|할 ?수 없는)/, 'Contains an ingredient not permitted in food'],
    [/^허용되지 않은 식품첨가물 사용$|^한시적 기준 및 규격이 정하지 아니한 식품첨가물/, 'Contains a food additive that is not permitted'], [/^이물\(유리조각\) 혼입$/, 'Contains glass fragments'], [/^금속이물 혼입가능성/, 'May contain metal fragments'],
    [/^파라핀소초 함유/, 'Contains paraffin comb foundation'], [/이상사례.*인과관계/, 'Adverse events very likely caused by the product'],
];

/** Short English reason. Null when a part of the text is not understood, because a half translation could mislead. */
export function reasonEn(ko) {
    const s = tidy(ko).replace(/）/g, ')');
    if (!s) return null;
    if (/알레르기/.test(s)) {
        const list = s.match(/\((?:미표시 내용 ?: ?)?([^()]*(?:\([^()]*\))?[^()]*)\)/)?.[1];
        const names = list ? allergens(list) : [];
        return names.length && names.every(Boolean) ? `Undeclared allergen: ${names.join(', ')}` : 'Undeclared allergen';
    }
    const phrase = PHRASES.find(([re]) => re.test(s));
    if (phrase) return phrase[1];
    const core = s.replace(/^(자가품질(위탁)?검사(결과)?|정부수거검사|원재료\([^)]*\) 자가품질검사 결과)( 부적합)? ?/, '').replace(/^\((.*)\)$/, '$1').replace(/^허용 외 /, '').replace(/\((기준 초과 검출|뚜껑부분|n-헵탄(용매)?|μg\/g|기준: 음성)\)/g, '').trim();
    const m = core.match(/^(.+?\)?) ?(?:함량 ?(부족|미달|초과|부적합)|(?:용출 ?)?(?:사용 ?|한시적 ?)?(?:기준치?|규격|검사|기준 및 규격)?(?:[ ,]*(?:기준|규격))*[ ,·]*(부적합|초과|위반|검출|양성|혼입|기준초과)(?:[ ·]*(?:부적합|검출|사용))*)$/);
    const name = m ? testEn(m[1].replace(/ ?(기준|규격|사용|용출|등)$/g, '').trim()) : testEn(core.replace(/ ?(부적합|검출|초과)$/, ''));
    if (!name) return null;
    if (/함량 ?(부족|미달)/.test(s)) return `${name}: less than declared`;
    if (/함량 ?초과/.test(s)) return `${name}: more than allowed`;
    if (/초과/.test(s)) return `${name}: over the limit`;
    if (/검출|양성/.test(s)) return `${name}: detected`;
    return `${name}: does not meet the standard`;
}

/** "n=5, c=1, m=0, M=10" is a sampling plan and stays as it is. */
export function limitEn(ko) {
    const s = tidy(ko).replace(/ ?\((?!기준 규격 없음|PLS)[^()]*[가-힣][^()]*\)$/, '');
    if (!s) return null;
    if (!KOREAN.test(s)) return s;
    if (/^불검출$/.test(s)) return 'not detected';
    if (/^음성$/.test(s)) return 'negative';
    if (/^적합$/.test(s)) return 'must pass';
    const m = s.replace(/mg\.kg/, 'mg/kg').match(/^([\d.,]+) ?(미만)? ?([a-zA-Zμ/%]*) ?(이하|미만|이상)? ?(?:\((기준 규격 없음|PLS|PLS 기준)\))?$/);
    if (!m) return null;
    const sign = m[2] || m[4] === '미만' ? '<' : m[4] === '이상' ? '≥' : '≤';
    return `${sign} ${m[1]}${m[3] ? ` ${m[3]}` : ''}${m[5] ? ' (default limit, no specific standard)' : ''}`;
}
export const resultEn = (ko) => { const s = tidy(ko); return !s ? null : { 검출: 'detected', 부적합: 'failed', 양성: 'positive', 불검출: 'not detected' }[s] ?? (KOREAN.test(s) ? null : s); };

/** First number of a result with its unit. Several numbers, such as "120, 45, 50, 20, 20", are the counts of several samples. */
export function measured(ko) {
    let s = tidy(ko).replace(/n\(?\d\)? ?= ?/g, '');
    // "72,000, 120,000": a comma with three digits belongs to the number only when the list itself uses ", ".
    if (/^\d{1,3}(,\d{3})+$/.test(s) || /, /.test(s)) s = s.replace(/(\d),(?=\d{3}(\D|$))/g, '$1');
    const m = s.match(/^[^\d-]*(-?\d+(?:\.\d+)?)\s*([a-zA-Zμ㎍%][a-zA-Zμ㎍/%]*(?:\/\d+ ?[a-zA-Z]+)?)?/);
    return { resultValue: m ? Number(m[1]) : null, resultUnit: m?.[2] ?? null };
}

// ---- English search words ----
const SEARCH = { kimchi: '김치', 'e. coli': '대장균', 'e.coli': '대장균', 'e coli': '대장균', coliform: '대장균군', bacteria: '세균', listeria: '리스테리아', salmonella: '살모넬라', norovirus: '노로바이러스', staphylococcus: '포도상구균', pesticide: '농약', 'heavy metal': '중금속', 'foreign matter': '이물', metal: '금속', glass: '유리', allergen: '알레르기', allergy: '알레르기', preservative: '보존료', 'expiry date': '기한', 'instant noodle': '유탕면', 'seasoned laver': '조미김', ramen: '라면', ramyeon: '라면', coffee: '커피', honey: '꿀', snack: '과자', cookie: '과자', bread: '빵', 'soy sauce': '간장', sauce: '소스', 'red pepper powder': '고춧가루', juice: '주스', 'ice cream': '아이스크림', beef: '쇠고기', pork: '돼지', chicken: '닭', ginseng: '인삼', 'red ginseng': '홍삼', supplement: '건강기능식품', 'health supplement': '건강기능식품', vitamin: '비타민', milk: '우유', yogurt: '발효유', cheese: '치즈', nut: '견과', 'baby food': '이유식', wine: '과실주', mushroom: '버섯', sesame: '참깨', nongshim: '농심', ottogi: '오뚜기', samyang: '삼양', lotte: '롯데', cj: '씨제이', daesang: '대상', pulmuone: '풀무원', dongwon: '동원', orion: '오리온', binggrae: '빙그레', haitai: '해태', coupang: '쿠팡' };
const reverse = new Map([...Object.entries(PRODUCTS), ...Object.entries(TESTS)].reverse().flatMap(([ko, en]) => [en, en.replace(/ ?\(.*\)$/, '')].map((e) => [e.toLowerCase(), ko.replace(/\(.*$/, '')])));

const ENGLISH = [...Object.values(PRODUCTS), ...Object.values(TESTS), ...Object.values(FOODS)].join('\n');
const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const singular = (w) => w.replace(/ies$/, 'y').replace(/([^s])s$/, '$1');

/**
 * Search for a Korean or English word in the values of a row. English words are looked up in the English values and, when a
 * Korean word is known, in the Korean ones. Korean words of one syllable are left out: 배 (pear) is also a part of 배추 and 배송.
 */
export function searcher(word) {
    const w = tidy(word);
    if (!w) return { matches: () => true, known: true, korean: null };
    const text = (r) => Object.values(r).flat().filter((v) => v !== null && typeof v !== 'object').join('\n');
    if (KOREAN.test(w) || !/[a-z]/i.test(w)) return { matches: (r) => text(r).includes(w), known: true, korean: null };
    const k = w.toLowerCase();
    const found = [k, singular(k), k.replace(/oes$/, 'o')].map((x) => SEARCH[x] ?? reverse.get(x)).find(Boolean);
    const korean = found?.length > 1 ? found : null;
    const english = new RegExp(`(^|[^a-z])${escape(singular(k))}(s|es|ies)?($|[^a-z])`, 'i');
    return { matches: (r) => { const t = text(r); return english.test(t) || Boolean(korean && t.includes(korean)); }, known: Boolean(korean) || english.test(ENGLISH), korean };
}
