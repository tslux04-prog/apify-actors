# Korea Food Safety: Recalls & Failed Inspections (MFDS / 식품안전나라)

Unsafe food products in South Korea in one search: official recalls, sales stops and products that failed a safety test. The data comes from the open API of the Ministry of Food and Drug Safety (Food Safety Korea), not scraping.

## Choose what you need

| Setting | What you get |
| --- | --- |
| Recalls and sales stops (default) | Product, reason, recall grade (1 is the most serious), manufacturer and address, barcode, pack size, dates, product photos |
| Failed inspections | Product, failed test, legal limit, measured result, barcode, expiry date |
| Both, newest first | One list. `recordType` says `recall` or `inspection_failure` |

One row per record. Add a Korean keyword to follow a product, company, ingredient or problem, for example 김치 (kimchi) or 대장균 (E. coli).

## Use cases

- Food exporters and importers: watch your own products and those of your suppliers
- Retailers and marketplaces: check barcodes against recalls and failed tests
- AI agents: "has any Korean instant noodle been recalled this month, and why?"

## Good to know

- A product can be in both lists.
- Failed inspections cover products made in South Korea, not imports.
- Field names are English. Korean text is kept in fields that end in `Ko`.

## Pricing

Pay per result.

## Source

식품의약품안전처 식품안전나라 OpenAPI: 회수·판매중지 정보 (I0490), 검사부적합 국내 (I2620). Not affiliated with the ministry.
