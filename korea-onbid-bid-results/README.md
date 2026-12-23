# Korea Public Auctions: Listings, Results & Sold Prices (Onbid / KAMCO)

All data of **Onbid**, the official public auction site of South Korea, in one place. Government agencies, tax offices, banks and trust companies sell real estate, vehicles and equipment there. The data comes from the official open APIs on data.go.kr.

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

## Use cases

- Investors: find properties whose minimum bid has dropped and see what similar ones went for
- Car and equipment dealers: follow a model and its real auction prices
- Market research and AI agents: "what did apartments in Gyeonggi sell for last month, as a share of the appraisal?"

## Good to know

- Prices are in Korean won (KRW), times are Korea time.
- Field names are English. Korean text is kept in fields that end in `Ko`. Names, places and keywords are written in Korean, for example 서울 (Seoul) or 현대 (Hyundai).
- Many vehicles and goods have no published appraisal or minimum bid.
- Up to 6,000 past sales are read. In busy periods they can cover less than 90 days.
- Not affiliated with KAMCO.

## Pricing

Pay per row.

## Source

한국자산관리공사 온비드 open APIs, data.go.kr (free public data).
