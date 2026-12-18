# Korea Public Auctions (Onbid / KAMCO)

Search official South Korean government public auction notices from **Onbid**, the national e-auction system run by KAMCO (Korea Asset Management Corporation). Data comes from the official open API on data.go.kr, so it is legal to use and does not break when a website changes.

## What you get

One row per auction notice: notice number and name, posting agency, notice date, auction round, asset category, and bid-opening dates. Korean field values are kept as published; codes are also given in English.

## Use cases

- Real estate investors tracking seized and national property auctions in Korea
- AI agents answering "what government auctions open in Seoul next month?"
- Vehicle and equipment buyers watching surplus-goods auctions

## Input

| Field | Example |
| --- | --- |
| Property type | Real estate, Vehicle, Movable property |
| Asset categories | Seized for tax, National property, ... (empty = all) |
| Bid opening dates | 2026-12-18 to 2027-01-17 (default: next 30 days) |
| Keyword | 아파트 |
| Max results | 100 |

## Pricing

Pay per result. You only pay for the notices returned.

## Source

한국자산관리공사_온비드 공고목록 조회서비스, data.go.kr (free public data, no usage restrictions).
