// English names of often amended Korean laws. Unofficial: for reading and searching, not for citation.
const LIST = `
형사소송법|Criminal Procedure Act
형법|Criminal Act
민법|Civil Act
민사소송법|Civil Procedure Act
상법|Commercial Act
소년법|Juvenile Act
군형법|Military Criminal Act
군사법원법|Military Court Act
헌법재판소법|Constitutional Court Act
법원조직법|Court Organization Act
가사소송법|Family Litigation Act
소액사건심판법|Trial of Small Claims Act
변호사시험법|National Bar Examination Act
법무사법|Certified Judicial Scriveners Act
행정사법|Licensed Administrative Agents Act
행정심판법|Administrative Appeals Act
부동산등기법|Registration of Real Estate Act
출입국관리법|Immigration Act
공소청법|Public Prosecution Office Act
중대범죄수사청 조직 및 운영에 관한 법률|Act on the Serious Crimes Investigation Agency
고위공직자범죄수사처 설치 및 운영에 관한 법률|Act on the Corruption Investigation Office for High-ranking Officials
국회법|National Assembly Act
인사청문회법|Confirmation Hearings Act
공직선거법|Public Official Election Act
정치자금법|Political Funds Act
정부조직법|Government Organization Act
감사원법|Board of Audit and Inspection Act
계엄법|Martial Law Act
국가정보원법|National Intelligence Service Korea Act
특별감찰관법|Special Inspector Act
검사징계법|Discipline of Prosecutors Act
특별검사의 임명 등에 관한 법률|Act on the Appointment of Special Prosecutors
통신비밀보호법|Protection of Communications Secrets Act
집회 및 시위에 관한 법률|Assembly and Demonstration Act
부정청탁 및 금품등 수수의 금지에 관한 법률|Improper Solicitation and Graft Act
공직자의 이해충돌 방지법|Act on the Prevention of Conflict of Interest of Public Servants
공직자윤리법|Public Service Ethics Act
공익신고자 보호법|Public Interest Whistleblower Protection Act
부패방지 및 국민권익위원회의 설치와 운영에 관한 법률|Anti-Corruption and Civil Rights Commission Act
스토킹범죄의 처벌 등에 관한 법률|Act on Punishment of Stalking Crimes
스토킹방지 및 피해자보호 등에 관한 법률|Act on Prevention of Stalking and Protection of Victims
성폭력범죄의 처벌 등에 관한 특례법|Act on Special Cases concerning the Punishment of Sexual Crimes
성폭력방지 및 피해자보호 등에 관한 법률|Sexual Violence Prevention and Victims Protection Act
성매매방지 및 피해자보호 등에 관한 법률|Act on the Prevention of Commercial Sex Acts and Protection of Victims
성매매알선 등 행위의 처벌에 관한 법률|Act on the Punishment of Arrangement of Commercial Sex Acts
아동·청소년의 성보호에 관한 법률|Act on the Protection of Children and Youth against Sex Offenses
아동학대범죄의 처벌 등에 관한 특례법|Act on Special Cases concerning the Punishment of Child Abuse Crimes
가정폭력범죄의 처벌 등에 관한 특례법|Act on Special Cases concerning the Punishment of Domestic Violence Crimes
가정폭력방지 및 피해자보호 등에 관한 법률|Act on the Prevention of Domestic Violence and Protection of Victims
전자장치 부착 등에 관한 법률|Act on Electronic Monitoring
범죄피해자 보호법|Crime Victim Protection Act
마약류 관리에 관한 법률|Narcotics Control Act
교통사고처리 특례법|Act on Special Cases concerning the Settlement of Traffic Accidents
도로교통법|Road Traffic Act
도로법|Road Act
유료도로법|Toll Road Act
자동차관리법|Motor Vehicle Management Act
여객자동차 운수사업법|Passenger Transport Service Act
화물자동차 운수사업법|Trucking Transport Business Act
철도안전법|Railroad Safety Act
철도사업법|Railroad Enterprise Act
도시철도법|Urban Railroad Act
항공안전법|Aviation Safety Act
항공보안법|Aviation Security Act
공항시설법|Airport Facilities Act
항만법|Harbor Act
항만공사법|Port Authority Act
해운법|Marine Transportation Act
선박안전법|Ship Safety Act
선원법|Seafarers' Act
어선법|Fishing Vessels Act
해상교통안전법|Maritime Traffic Safety Act
수상레저안전법|Water-related Leisure Activities Safety Act
물류정책기본법|Framework Act on Logistics Policies
물류시설의 개발 및 운영에 관한 법률|Act on the Development and Management of Logistics Facilities
생활물류서비스산업발전법|Consumer Logistics Service Industry Development Act
자율주행자동차 상용화 촉진 및 지원에 관한 법률|Act on the Promotion of and Support for Commercialization of Autonomous Vehicles
도심항공교통 활용 촉진 및 지원에 관한 법률|Urban Air Mobility Promotion and Support Act
우주개발 진흥법|Space Development Promotion Act
항공우주산업개발 촉진법|Aerospace Industry Development Promotion Act
조세특례제한법|Restriction of Special Taxation Act
지방세특례제한법|Restriction of Special Local Taxation Act
지방세법|Local Tax Act
지방세기본법|Framework Act on Local Taxes
국세기본법|Framework Act on National Taxes
국세징수법|National Tax Collection Act
소득세법|Income Tax Act
법인세법|Corporate Tax Act
부가가치세법|Value-Added Tax Act
상속세 및 증여세법|Inheritance Tax and Gift Tax Act
종합부동산세법|Comprehensive Real Estate Holding Tax Act
개별소비세법|Individual Consumption Tax Act
국제조세조정에 관한 법률|International Tax Adjustment Act
농어촌특별세법|Special Rural Development Tax Act
관세법|Customs Act
관세사법|Licensed Customs Brokers Act
세무사법|Certified Tax Accountant Act
공인회계사법|Certified Public Accountant Act
변리사법|Patent Attorney Act
공인노무사법|Certified Public Labor Attorney Act
공인중개사법|Licensed Real Estate Agents Act
건축사법|Certified Architects Act
감정평가 및 감정평가사에 관한 법률|Act on Appraisal and Certified Appraisers
국가재정법|National Finance Act
지방재정법|Local Finance Act
지방교부세법|Local Subsidy Act
지방교육재정교부금법|Local Education Subsidy Act
지방자치법|Local Autonomy Act
지방공무원법|Local Public Officials Act
지방공기업법|Local Public Enterprises Act
국가공무원법|State Public Officials Act
경찰공무원법|Police Officials Act
소방공무원법|Fire Officials Act
교육공무원법|Educational Officials Act
공무원 재해보상법|Public Officials' Accident Compensation Act
공공기관의 운영에 관한 법률|Act on the Management of Public Institutions
국가를 당사자로 하는 계약에 관한 법률|Act on Contracts to which the State Is a Party
지방자치단체를 당사자로 하는 계약에 관한 법률|Act on Contracts to which a Local Government Is a Party
공유재산 및 물품 관리법|Public Property and Commodity Management Act
국유재산특례제한법|Restriction of Special Cases concerning State Property Act
주민등록법|Resident Registration Act
가족관계의 등록 등에 관한 법률|Act on Registration of Family Relations
경찰관 직무집행법|Act on the Performance of Duties by Police Officers
국가경찰과 자치경찰의 조직 및 운영에 관한 법률|Act on the Organization and Operation of National and Autonomous Police
경비업법|Security Services Industry Act
재난 및 안전관리 기본법|Framework Act on the Management of Disasters and Safety
자연재해대책법|Countermeasures against Natural Disasters Act
소방기본법|Framework Act on Fire Services
소방시설 설치 및 관리에 관한 법률|Act on Installation and Management of Firefighting Systems
화재의 예방 및 안전관리에 관한 법률|Fire Prevention and Safety Control Act
자본시장과 금융투자업에 관한 법률|Financial Investment Services and Capital Markets Act
은행법|Banking Act
보험업법|Insurance Business Act
상호저축은행법|Mutual Savings Banks Act
신용협동조합법|Credit Unions Act
새마을금고법|Community Credit Cooperatives Act
예금자보호법|Depositor Protection Act
전자금융거래법|Electronic Financial Transactions Act
여신전문금융업법|Specialized Credit Finance Business Act
가상자산 이용자 보호 등에 관한 법률|Act on the Protection of Virtual Asset Users
금융회사의 지배구조에 관한 법률|Act on Corporate Governance of Financial Companies
금융실명거래 및 비밀보장에 관한 법률|Act on Real Name Financial Transactions and Confidentiality
금융소비자 보호에 관한 법률|Financial Consumer Protection Act
금융위원회의 설치 등에 관한 법률|Act on the Establishment of the Financial Services Commission
특정 금융거래정보의 보고 및 이용 등에 관한 법률|Act on Reporting and Using Specified Financial Transaction Information
전기통신금융사기 피해 방지 및 피해금 환급에 관한 특별법|Special Act on the Prevention of Telecommunications Financial Fraud and Refund for Loss
대부업 등의 등록 및 금융이용자 보호에 관한 법률|Act on Registration of Credit Business and Protection of Finance Users
서민의 금융생활 지원에 관한 법률|Microfinance Support Act
채무자 회생 및 파산에 관한 법률|Debtor Rehabilitation and Bankruptcy Act
독점규제 및 공정거래에 관한 법률|Monopoly Regulation and Fair Trade Act
하도급거래 공정화에 관한 법률|Fair Transactions in Subcontracting Act
가맹사업거래의 공정화에 관한 법률|Fair Transactions in Franchise Business Act
대리점거래의 공정화에 관한 법률|Fair Transactions in Agency Business Act
대규모유통업에서의 거래 공정화에 관한 법률|Act on Fair Transactions in Large Retail Business
방문판매 등에 관한 법률|Door-to-Door Sales Act
할부거래에 관한 법률|Installment Transactions Act
전자상거래 등에서의 소비자보호에 관한 법률|Act on Consumer Protection in Electronic Commerce
소비자기본법|Framework Act on Consumers
유통산업발전법|Distribution Industry Development Act
개인정보 보호법|Personal Information Protection Act
정보통신망 이용촉진 및 정보보호 등에 관한 법률|Act on Promotion of Information and Communications Network Utilization and Information Protection
전기통신사업법|Telecommunications Business Act
전파법|Radio Waves Act
방송법|Broadcasting Act
방송미디어통신위원회의 설치 및 운영에 관한 법률|Act on the Establishment of the Broadcasting, Media and Communications Commission
위치정보의 보호 및 이용 등에 관한 법률|Act on the Protection and Use of Location Information
정보통신기반 보호법|Act on the Protection of Information and Communications Infrastructure
전자문서 및 전자거래 기본법|Framework Act on Electronic Documents and Transactions
인공지능 발전과 신뢰 기반 조성 등에 관한 기본법|Framework Act on the Development of Artificial Intelligence and Establishment of Trust
산업 디지털 전환 및 인공지능 활용 촉진법|Act on the Promotion of Industrial Digital Transformation and Use of Artificial Intelligence
데이터 산업진흥 및 이용촉진에 관한 기본법|Framework Act on Promotion of Data Industry and Data Use
소프트웨어 진흥법|Software Promotion Act
과학기술기본법|Framework Act on Science and Technology
국가연구개발혁신법|National Research and Development Innovation Act
연구실 안전환경 조성에 관한 법률|Act on the Establishment of Safe Laboratory Environment
원자력안전법|Nuclear Safety Act
원자력 진흥법|Nuclear Energy Promotion Act
원자력안전위원회의 설치 및 운영에 관한 법률|Act on the Establishment of the Nuclear Safety and Security Commission
언론중재 및 피해구제 등에 관한 법률|Act on Press Arbitration and Remedies for Damage Caused by Press Reports
저작권법|Copyright Act
특허법|Patent Act
상표법|Trademark Act
디자인보호법|Design Protection Act
실용신안법|Utility Model Act
발명진흥법|Invention Promotion Act
부정경쟁방지 및 영업비밀보호에 관한 법률|Unfair Competition Prevention and Trade Secret Protection Act
산업기술의 유출방지 및 보호에 관한 법률|Act on Prevention of Divulgence and Protection of Industrial Technology
지식재산 기본법|Framework Act on Intellectual Property
게임산업진흥에 관한 법률|Game Industry Promotion Act
영화 및 비디오물의 진흥에 관한 법률|Promotion of the Motion Pictures and Video Products Act
음악산업진흥에 관한 법률|Music Industry Promotion Act
공연법|Public Performance Act
출판문화산업 진흥법|Publishing Industry Promotion Act
문화예술진흥법|Culture and Arts Promotion Act
예술인 복지법|Artist Welfare Act
예술인의 지위와 권리의 보장에 관한 법률|Act on Guarantee of the Status and Rights of Artists
이스포츠(전자스포츠) 진흥에 관한 법률|Act on Promotion of E-sports
국민체육진흥법|National Sports Promotion Act
학교체육 진흥법|School Sports Promotion Act
체육시설의 설치·이용에 관한 법률|Installation and Utilization of Sports Facilities Act
관광진흥법|Tourism Promotion Act
관광진흥개발기금법|Tourism Promotion and Development Fund Act
문화유산의 보존 및 활용에 관한 법률|Cultural Heritage Conservation and Use Act
자연유산의 보존 및 활용에 관한 법률|Natural Heritage Conservation and Use Act
도서관법|Libraries Act
국어기본법|Framework Act on Korean Language
고등교육법|Higher Education Act
초·중등교육법|Elementary and Secondary Education Act
유아교육법|Early Childhood Education Act
교육기본법|Framework Act on Education
평생교육법|Lifelong Education Act
사립학교법|Private School Act
사립학교교직원 연금법|Pension for Private School Teachers and Staff Act
학교폭력예방 및 대책에 관한 법률|Act on the Prevention of and Countermeasures against Violence in Schools
교육환경 보호에 관한 법률|Educational Environment Protection Act
장애인 등에 대한 특수교육법|Act on Special Education for Persons with Disabilities
학교 밖 청소년 지원에 관한 법률|Act on Support for Out-of-School Youth
한국장학재단 설립 등에 관한 법률|Act on the Establishment of the Korea Student Aid Foundation
법학전문대학원 설치·운영에 관한 법률|Act on the Establishment and Management of Law Schools
교원의 지위 향상 및 교육활동 보호를 위한 특별법|Special Act on the Improvement of Teachers' Status and Protection of Educational Activities
자격기본법|Framework Act on Qualifications
국가기술자격법|National Technical Qualifications Act
약사법|Pharmaceutical Affairs Act
의료법|Medical Service Act
간호법|Nursing Act
의료기기법|Medical Devices Act
의료급여법|Medical Care Assistance Act
국민건강보험법|National Health Insurance Act
국민건강증진법|National Health Promotion Act
노인장기요양보험법|Long-Term Care Insurance Act
응급의료에 관한 법률|Emergency Medical Service Act
공공보건의료에 관한 법률|Public Health and Medical Services Act
보건의료기본법|Framework Act on Health and Medical Services
보건의료기술 진흥법|Health and Medical Service Technology Promotion Act
감염병의 예방 및 관리에 관한 법률|Infectious Disease Control and Prevention Act
검역법|Quarantine Act
결핵예방법|Tuberculosis Prevention Act
후천성면역결핍증 예방법|Prevention of Acquired Immunodeficiency Syndrome Act
장기등 이식에 관한 법률|Organ Transplantation Act
모자보건법|Mother and Child Health Act
첨단재생의료 및 첨단바이오의약품 안전 및 지원에 관한 법률|Act on the Safety of and Support for Advanced Regenerative Medicine and Advanced Biological Products
정신건강증진 및 정신질환자 복지서비스 지원에 관한 법률|Act on the Improvement of Mental Health and Support for Welfare Services for Mental Patients
의료사고 피해구제 및 의료분쟁 조정 등에 관한 법률|Act on Remedies for Injuries from Medical Malpractice and Mediation of Medical Disputes
화장품법|Cosmetics Act
식품위생법|Food Sanitation Act
식품안전기본법|Framework Act on Food Safety
건강기능식품에 관한 법률|Health Functional Foods Act
수입식품안전관리 특별법|Special Act on Imported Food Safety Control
어린이 식생활안전관리 특별법|Special Act on Safety Management of Children's Dietary Life
어린이제품 안전 특별법|Special Act on the Safety of Children's Products
자살예방 및 생명존중문화 조성을 위한 법률|Act on the Prevention of Suicide and the Creation of Culture of Respect for Life
고독사 예방 및 관리에 관한 법률|Act on the Prevention and Management of Lonely Deaths
국민연금법|National Pension Act
기초연금법|Basic Pension Act
장애인연금법|Act on Pensions for Persons with Disabilities
국민기초생활 보장법|National Basic Living Security Act
사회보장기본법|Framework Act on Social Security
사회복지사업법|Social Welfare Services Act
긴급복지지원법|Emergency Aid and Support Act
노인복지법|Welfare of Older Persons Act
장애인복지법|Act on Welfare of Persons with Disabilities
장애인고용촉진 및 직업재활법|Act on the Employment Promotion and Vocational Rehabilitation of Persons with Disabilities
아동복지법|Child Welfare Act
아동수당법|Child Allowance Act
영유아보육법|Child Care Act
아이돌봄 지원법|Child Care Support Act
한부모가족지원법|Single-Parent Family Support Act
건강가정기본법|Framework Act on Healthy Families
양성평등기본법|Framework Act on Gender Equality
청소년 보호법|Youth Protection Act
청소년 기본법|Framework Act on Juveniles
청소년복지 지원법|Youth Welfare Support Act
청년기본법|Framework Act on Youth
청년고용촉진 특별법|Special Act on the Promotion of Youth Employment
장사 등에 관한 법률|Act on Funeral Services
근로기준법|Labor Standards Act
최저임금법|Minimum Wage Act
노동조합 및 노동관계조정법|Trade Union and Labor Relations Adjustment Act
산업안전보건법|Occupational Safety and Health Act
중대재해 처벌 등에 관한 법률|Serious Accidents Punishment Act
산업재해보상보험법|Industrial Accident Compensation Insurance Act
고용보험법|Employment Insurance Act
근로자퇴직급여 보장법|Act on the Guarantee of Employees' Retirement Benefits
남녀고용평등과 일·가정 양립 지원에 관한 법률|Equal Employment Opportunity and Work-Family Balance Assistance Act
고용상 연령차별금지 및 고령자고용촉진에 관한 법률|Act on Prohibition of Age Discrimination in Employment and Elderly Employment Promotion
외국인근로자의 고용 등에 관한 법률|Act on the Employment of Foreign Workers
대기환경보전법|Clean Air Conservation Act
물환경보전법|Water Environment Conservation Act
물관리기본법|Framework Act on Water Management
하천법|River Act
하수도법|Sewerage Act
수도법|Water Supply and Waterworks Installation Act
폐기물관리법|Wastes Control Act
자원의 절약과 재활용촉진에 관한 법률|Act on the Promotion of Saving and Recycling of Resources
기후위기 대응을 위한 탄소중립·녹색성장 기본법|Framework Act on Carbon Neutrality and Green Growth for Coping with Climate Crisis
신에너지 및 재생에너지 개발·이용·보급 촉진법|Act on the Promotion of the Development, Use and Diffusion of New and Renewable Energy
재생에너지 개발·이용·보급 촉진법|Act on the Promotion of the Development, Use and Diffusion of Renewable Energy
전기사업법|Electric Utility Act
분산에너지 활성화 특별법|Special Act on Promotion of Distributed Energy
국가기간 전력망 확충 특별법|Special Act on the Expansion of the National Power Grid
수소경제 육성 및 수소 안전관리에 관한 법률|Hydrogen Economy Promotion and Hydrogen Safety Management Act
도시가스사업법|Urban Gas Business Act
석유 및 석유대체연료 사업법|Petroleum and Alternative Fuel Business Act
자연공원법|Natural Parks Act
동물보호법|Animal Protection Act
동물복지기본법|Framework Act on Animal Welfare
동물원 및 수족관의 관리에 관한 법률|Act on the Management of Zoos and Aquariums
수의사법|Veterinarians Act
가축전염병 예방법|Act on the Prevention of Contagious Animal Diseases
축산법|Livestock Industry Act
농지법|Farmland Act
농업·농촌 및 식품산업 기본법|Framework Act on Agriculture, Rural Community and Food Industry
농약관리법|Pesticide Control Act
농수산물의 원산지 표시 등에 관한 법률|Act on Origin Labeling of Agricultural and Fishery Products
농어업재해보험법|Agricultural and Fishery Disaster Insurance Act
식물방역법|Plant Protection Act
수산업법|Fisheries Act
수산자원관리법|Fishery Resources Management Act
수산업협동조합법|Fisheries Cooperatives Act
산지관리법|Mountainous Districts Management Act
산림조합법|Forestry Cooperatives Act
국토의 계획 및 이용에 관한 법률|National Land Planning and Utilization Act
도시 및 주거환경정비법|Act on the Improvement of Urban Areas and Residential Environments
빈집 및 소규모주택 정비에 관한 특례법|Act on Special Cases concerning Unoccupied House or Small-Scale Housing Improvement
건축법|Building Act
건축물관리법|Building Management Act
주택법|Housing Act
주택임대차보호법|Housing Lease Protection Act
상가건물 임대차보호법|Commercial Building Lease Protection Act
공동주택관리법|Multi-Family Housing Management Act
공공주택 특별법|Special Act on Public Housing
민간임대주택에 관한 특별법|Special Act on Private Rental Housing
주택도시기금법|Housing and Urban Fund Act
주거급여법|Housing Benefit Act
부동산 거래신고 등에 관한 법률|Act on Report on Real Estate Transactions
개발이익 환수에 관한 법률|Restitution of Development Gains Act
건설산업기본법|Framework Act on the Construction Industry
건설기술 진흥법|Construction Technology Promotion Act
녹색건축물 조성 지원법|Green Buildings Construction Support Act
지하안전관리에 관한 특별법|Special Act on Underground Safety Management
산업집적활성화 및 공장설립에 관한 법률|Industrial Cluster Development and Factory Establishment Act
대외무역법|Foreign Trade Act
무역보험법|Trade Insurance Act
중소기업기본법|Framework Act on Small and Medium Enterprises
중소기업 기술혁신 촉진법|Act on the Promotion of Technology Innovation of Small and Medium Enterprises
대·중소기업 상생협력 촉진에 관한 법률|Act on the Promotion of Mutually Beneficial Cooperation between Large and Small Enterprises
소상공인 보호 및 지원에 관한 법률|Act on the Protection of and Support for Micro Enterprises
소상공인기본법|Framework Act on Micro Enterprises
전통시장 및 상점가 육성을 위한 특별법|Special Act on the Development of Traditional Markets and Shopping Districts
벤처기업육성에 관한 특별법|Special Act on the Promotion of Venture Businesses
벤처투자 촉진에 관한 법률|Venture Investment Promotion Act
산업기술혁신 촉진법|Industrial Technology Innovation Promotion Act
철강산업 경쟁력 강화 및 탄소중립 전환을 위한 특별법|Special Act on Strengthening Steel Industry Competitiveness and Carbon Neutral Transition
국가자원안보 특별법|Special Act on National Resource Security
경제안보를 위한 공급망 안정화 지원 기본법|Framework Act on Supporting Supply Chain Stabilization for Economic Security
대한민국과 미합중국 간 전략적투자의 운영 및 관리를 위한 특별법|Special Act on the Operation and Management of Strategic Investment between Korea and the United States
병역법|Military Service Act
군인사법|Military Personnel Management Act
군인연금법|Military Pension Act
방위사업법|Defense Acquisition Program Act
군사기밀 보호법|Military Secret Protection Act
제대군인지원에 관한 법률|Support for Discharged Soldiers Act
국가유공자 등 예우 및 지원에 관한 법률|Act on the Honorable Treatment of and Support for Persons of Distinguished Service to the State
독립유공자예우에 관한 법률|Act on the Honorable Treatment of Persons of Distinguished Service to Independence
국가보훈 기본법|Framework Act on Veterans Affairs
국립묘지의 설치 및 운영에 관한 법률|Act on the Establishment and Management of National Cemeteries
남북교류협력에 관한 법률|Inter-Korean Exchange and Cooperation Act
남북협력기금법|Inter-Korean Cooperation Fund Act
재외동포기본법|Framework Act on Overseas Koreans
공공외교법|Public Diplomacy Act
공휴일에 관한 법률|Act on Public Holidays
디지털 헬스케어법|Digital Healthcare Act
온라인 동영상 서비스 진흥에 관한 법률|Act on the Promotion of Online Video Services
식량안보법|Food Security Act
지방자치분권 및 균형성장에 관한 특별법|Special Act on Local Autonomy, Decentralization and Balanced Growth
진실·화해를 위한 과거사정리 기본법|Framework Act on Settling the Past for Truth and Reconciliation
혁신도시 조성 및 발전에 관한 특별법|Special Act on the Construction and Development of Innovation Cities
강원특별자치도 설치 및 미래산업글로벌도시 조성을 위한 특별법|Special Act on the Establishment of Gangwon State and Creation of a Global City of Future Industries
`;
// The data writes the middle dot in several ways.
const plain = (s) => String(s).replace(/[ㆍ‧・･]/g, '·').replace(/\s+/g, ' ').trim();
const LAWS = new Map(LIST.trim().split('\n').map((l) => l.split('|')).map(([ko, en]) => [plain(ko), en]));

const TYPES = [
    [/일부개정법률안$/, 'partial_amendment', 'Partial Amendment'], [/전부개정법률안$/, 'full_amendment', 'Full Amendment'], [/폐지법률안$/, 'repeal', 'Repeal'],
    [/(특별조치)?법(률)?안$/, 'new_law', 'New Bill'], [/규칙안$/, 'assembly_rule'], [/결의안$/, 'resolution'], [/예산안|기금운용계획안|한도액안/, 'budget'], [/동의안$|승인안$|승인의 건$/, 'consent'], [/결산$/, 'settlement_of_accounts'],
];

/** "소득세법 일부개정법률안(대안)(재정경제기획위원장)" -> the kind of bill, the Korean name of the law, and an English name when the law is in the list above. */
export function describeBill(name) {
    let base = plain(name ?? '');
    while (/\([^()]*\)$/.test(base) && !/\(전자스포츠\)$/.test(base)) base = base.replace(/\s*\([^()]*\)$/, '');
    const [re, billType, label] = TYPES.find(([r]) => r.test(base)) ?? [];
    if (!re) return { billType: base ? 'other' : null, lawNameKo: null, billNameEn: null };
    if (!label) return { billType, lawNameKo: null, billNameEn: null };
    const lawNameKo = billType === 'new_law' ? base.replace(/안$/, '') : base.replace(re, '').trim();
    const law = LAWS.get(lawNameKo);
    return { billType, lawNameKo, billNameEn: law ? `${law} (${label})` : null };
}

const TOPICS = { ai: '인공지능', 'artificial intelligence': '인공지능', privacy: '개인정보', 'personal information': '개인정보', 'data protection': '개인정보', 'e-commerce': '전자상거래', ecommerce: '전자상거래', 'electronic commerce': '전자상거래', crypto: '가상자산', cryptocurrency: '가상자산', 'virtual asset': '가상자산', 'digital asset': '디지털자산', stablecoin: '스테이블코인', semiconductor: '반도체', chip: '반도체', 'climate': '기후', 'carbon neutrality': '탄소중립', 'renewable energy': '재생에너지', hydrogen: '수소', nuclear: '원자력', energy: '에너지', battery: '배터리', tax: '세법', 'income tax': '소득세법', 'corporate tax': '법인세법', 'inheritance tax': '상속세', labor: '근로', labour: '근로', 'minimum wage': '최저임금', employment: '고용', pension: '연금', 'national pension': '국민연금', 'health insurance': '국민건강보험', medical: '의료', 'medical device': '의료기기', pharmaceutical: '약사법', drug: '약사법', narcotics: '마약', food: '식품', cosmetics: '화장품', housing: '주택', 'real estate': '부동산', rent: '임대차', education: '교육', 'child care': '보육', copyright: '저작권', patent: '특허', trademark: '상표', 'trade secret': '영업비밀', game: '게임', gaming: '게임', platform: '플랫폼', broadcasting: '방송', telecommunications: '전기통신', telecom: '전기통신', cybersecurity: '정보보호', cloud: '클라우드', data: '데이터', software: '소프트웨어', startup: '벤처', venture: '벤처', 'fair trade': '공정거래', antitrust: '공정거래', competition: '공정거래', banking: '은행', bank: '은행', insurance: '보험', 'capital market': '자본시장', securities: '자본시장', immigration: '출입국', military: '군', defense: '방위', election: '선거', 'autonomous vehicle': '자율주행', 'self-driving': '자율주행', drone: '드론', robot: '로봇', space: '우주', shipping: '해운', shipbuilding: '조선', steel: '철강', aviation: '항공', customs: '관세', trade: '무역', animal: '동물', environment: '환경', water: '물', waste: '폐기물', plastic: '플라스틱', stalking: '스토킹', 'domestic violence': '가정폭력', 'child abuse': '아동학대', disability: '장애인', youth: '청년', tourism: '관광', sports: '체육', biotechnology: '바이오', biotech: '바이오', 'special prosecutor': '특별검사', franchise: '가맹', 'small business': '소상공인', sme: '중소기업', consumer: '소비자' };
const LAW_KO = new Map([...LAWS].map(([ko, en]) => [en.toLowerCase(), ko]));

/** Korean search word for an English topic ("artificial intelligence") or law ("Income Tax Act"). */
export function topicKo(word) {
    const w = String(word ?? '').trim();
    if (!w || /[가-힣]/.test(w)) return { word: w, known: true };
    const k = w.toLowerCase().replace(/\s+/g, ' ');
    const found = TOPICS[k] ?? TOPICS[k.replace(/ies$/, 'y')] ?? TOPICS[k.replace(/s$/, '')] ?? LAW_KO.get(k);
    return { word: found ?? w, known: Boolean(found) };
}
