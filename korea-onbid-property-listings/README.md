# Korea Public Auction Properties for Sale (Onbid / KAMCO)

Real estate currently offered at official South Korean government and trust public auctions on **Onbid**, run by KAMCO (Korea Asset Management Corporation). Data comes from the official open API on data.go.kr.

## What you get

One row per property: name and address (province, city, town), usage category, appraisal value, current minimum bid, number of failed rounds, bid start and end, land and building area, agency, eviction responsibility, private-sale availability and a thumbnail image URL. About 27,000 listings are on Onbid at any time.

## Use cases

- Investors looking for Korean properties at public auction, including ones now open to private sale after failed rounds
- AI agents answering "which seized properties in Seoul are up for auction now?"

## Input

Region (Korean, e.g. 서울, 강남구), asset categories, private-sale-only switch, upcoming-only filter (default on), max results.

## Pricing

Pay per result.

## Source

한국자산관리공사_차세대 온비드 부동산 물건목록 조회서비스, data.go.kr (free public data, no usage restrictions).
