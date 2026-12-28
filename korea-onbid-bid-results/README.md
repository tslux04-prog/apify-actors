# Korea Public Auctions: Onbid (KAMCO) Property, Cars & Sold Prices

All data of **Onbid**, the official public auction site of South Korea, in one place. Government agencies, tax offices, banks and trust companies sell real estate, vehicles and equipment there. The data comes from the official open APIs on data.go.kr.

**$5 per 1,000 rows. No API key or Korean account needed. English or Korean search.**

## Choose what you need

| Setting | What you get | One row is |
| --- | --- | --- |
| Auction results by notice (default) | Appraisal value, minimum bid, winning bid, bidders, sold or not | One auctioned property |
| Items on offer now | Address or item, appraisal, minimum bid, failed rounds, bid dates, photo | One item |
| Sold prices by item | Winning bid, share of the appraisal, bidders. For vehicles also model year and mileage | One item |
| Upcoming auction notices | Agency, sale or lease, bid period, opening date | One notice |
| Rankings | Biggest price drops, most watched, most viewed | One item |

Each setting works for real estate, vehicles, and equipment and goods.

## What did similar items sell for?

Turn on **Add what similar items sold for** to add past sales to every property or vehicle on offer: how many were sold in the last 90 days, the median price, the median share of the appraisal, the number of bidders and three examples.

- Real estate is compared with the same use in the same city or district, or else in the same province. You also get the median price per square meter.
- Vehicles are compared with the same model of a similar age. When the listing has no model year, all years are used.
- `basis` tells you which comparison was used. With fewer than three such sales `similarSales` stays empty.

`middleHalfOfAppraisalPct` shows how far the sales are apart. `roughPriceKrw` is the appraisal multiplied by the median share, and stays empty when the sales differ too much, as they often do for land. It is a quick orientation, not a valuation. Condition, tenants and partial ownership are not considered.

## Only new and changed items

Turn on **Only new and changed** (`onlyNew`) and put the Actor on a schedule. The first run returns the current results up to `maxItems` and remembers everything that matches. Every later run with the same filters returns, and charges, only what is new or changed: new items and bidding rounds, changed minimum bids or dates, new results.

```json
{"dataType": "listings", "region": "Seoul", "keyword": "apartment", "onlyNew": true}
```

`changeType` is `first_run`, `new` or `updated`, and `changes` shows the old and the new value:

```json
{"changeType": "updated", "changes": [{"field": "minimumBidKrw", "before": 900000, "after": 700000}]}
```

Two schedules with the same filters share one memory. Give each its own `trackerName` to keep them apart.

## For AI agents

| Question | Input |
| --- | --- |
| What is on offer in Seoul? | `{"dataType": "listings", "region": "Seoul", "maxItems": 20}` |
| What did Hyundai vehicles sell for? | `{"dataType": "soldPrices", "propertyType": "vehicle", "keyword": "Hyundai", "maxItems": 50}` |
| Which auctions open next? | `{"dataType": "notices", "maxItems": 20}` |

A row for an item on offer, shortened:

```json
{
  "propertyName": "경기도 평택시 장당동 483-6 201호 근린생활시설",
  "usageCategory": "Real estate > Commercial and office building > Neighborhood shops and services",
  "provinceEn": "Gyeonggi-do", "cityEn": "Pyeongtaek-si", "townEn": "Jangdang-dong",
  "status": "upcoming",
  "appraisalKrw": 256000000, "minimumBidKrw": 373248000, "failedRounds": 1,
  "buildingAreaSqm": 94.113, "disposalMethod": "sale", "bidMethod": "internet"
}
```

## Use cases

- Investors: find properties whose minimum bid has dropped and see what similar ones went for
- Car and equipment dealers: follow a model and its real auction prices
- Market research and AI agents: "what did apartments in Gyeonggi sell for last month, as a share of the appraisal?"

## Good to know

- Prices are in Korean won (KRW), times are Korea time.
- Search in English or Korean: `Seoul`, `Gangnam-gu, Seoul`, `apartment`, `Hyundai` and `forest land` all work, and so do 서울 and 현대. If no Korean word is known for yours, the run says so.
- Uses, places, status, bidding method, fuel and car makers come in English next to the Korean original. Original text is in fields that end in `Ko`; for places and makers the English is in `provinceEn`, `cityEn`, `townEn` and `makerEn`. Item names and notice titles stay Korean.
- Many vehicles and goods have no published appraisal or minimum bid.
- Up to 6,000 past sales are read. In busy periods they can cover less than 90 days.
- Not affiliated with KAMCO.

## Pricing

**$5.00 per 1,000 rows** ($0.005 per row), less with a paid Apify plan: $4.50 (Bronze), $4.00 (Silver), $3.50 (Gold). Nothing found costs nothing, apart from the start fee of $0.00005 per GB of memory.

Example: a daily run with `onlyNew` that finds 10 new items costs about $0.05.

## Source

한국자산관리공사 온비드 open APIs, data.go.kr (free public data).
