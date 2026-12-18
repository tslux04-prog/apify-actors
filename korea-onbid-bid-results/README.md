# Korea Public Auction Results with Prices (Onbid / KAMCO)

Results of official South Korean government and trust public auctions from **Onbid**, run by KAMCO (Korea Asset Management Corporation). One row per auctioned property, with appraisal value, minimum bid, winning bid and number of bidders. Data comes from the official open APIs on data.go.kr.

## What you get

| Field | Example |
| --- | --- |
| propertyName | 경기도 고양시 일산동구 중산동 ... 다세대주택 |
| usageCategoryKo | 부동산 > 주거용건물 > 다세대주택 |
| resultStatus | sold, no_sale, private_sale_available |
| appraisalKrw | 443430000 |
| minimumBidKrw | 104100000 |
| winningBidKrw | 105389000 |
| winningBidToAppraisalPct | 9.3 |
| validBidders | 1 |
| landAreaSqm, buildingAreaSqm | 151, 105.11 |
| bidOpening | 2026-11-12T08:30:00+09:00 |

Vehicles also get year, mileage, fuel and engine size. Notice details (agency, notice number, dates) are on every row.

## Use cases

- Real estate investors checking what Korean public auction properties actually sold for
- AI agents answering "what did seized apartments in Gyeonggi sell for last month, as a % of appraisal?"
- Tracking unsold (no_sale) properties that return at a lower minimum bid

## Input

Property type, asset categories, bid opening date range (default: last 30 days), keyword, include prices (default on), max rows.

## Pricing

Pay per row (one row per property).

## Source

한국자산관리공사_차세대 온비드 공고 입찰결과목록 / 입찰결과상세 조회서비스, data.go.kr (free public data, no usage restrictions).
