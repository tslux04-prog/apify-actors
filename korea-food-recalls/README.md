# Korea Food Recalls & Failed Safety Inspections (MFDS / 식품안전나라)

Unsafe food products in South Korea in one search: official recalls, sales stops and products that failed a safety test. The data comes from the open API of the Ministry of Food and Drug Safety (Food Safety Korea), not scraping.

**$3 per 1,000 records. No API key needed. English or Korean search.**

## Choose what you need

| Setting | What you get |
| --- | --- |
| Recalls and sales stops (default) | Product, reason, recall grade (1 is the most serious), manufacturer and address, barcode, pack size, dates, product photos |
| Failed inspections | Product, failed test, legal limit, measured result, barcode, expiry date |
| Both, newest first | One list. `recordType` says `recall` or `inspection_failure` |

One row per record. Add a keyword in English or Korean to follow a product, company, ingredient or problem, for example `kimchi`, `E. coli`, `peanut` or 김치.

## Alerts: only new and changed records

Turn on **Only new and changed** (`onlyNew`) and put the Actor on a schedule. The first run returns the newest records up to `maxItems` and remembers everything that matches. Every later run with the same filters returns, and charges, only new records and recalls whose grade or reason changed. An empty result means nothing happened.

```json
{"dataType": "both", "keyword": "kimchi", "onlyNew": true}
```

`changeType` is `first_run`, `new` or `updated`, and `changes` shows the old and the new value.

Two schedules with the same filters share one memory. Give each its own `trackerName` to keep them apart.

## For AI agents

| Question | Input |
| --- | --- |
| What was recalled lately in Korea? | `{"dataType": "recalls", "maxItems": 20}` |
| Which products failed a pesticide test? | `{"dataType": "inspectionFailures", "keyword": "pesticide", "maxItems": 50}` |
| Is this barcode affected? | `{"dataType": "both", "keyword": "8801234567890"}` |

A failed inspection, shortened:

```json
{
  "recordType": "inspection_failure",
  "productTypeKo": "상추", "productType": "Lettuce",
  "failedTestItemKo": "터부포스", "failedTest": "Terbufos",
  "problemType": "pesticide_residue",
  "standardKo": "0.01 mg/kg 이하", "limit": "≤ 0.01 mg/kg"
}
```

## Use cases

- Food exporters and importers: watch your own products and those of your suppliers
- Retailers and marketplaces: check barcodes against recalls and failed tests
- AI agents: "has any Korean instant noodle been recalled this month, and why?"

## Good to know

- A product can be in both lists.
- Failed inspections cover products made in South Korea, not imports.
- Product type, failed test, legal limit, result and recall reason come in English. `problemType` groups them, for example `pesticide_residue`. Original text is in fields that end in `Ko`. Product and company names stay Korean.

## Pricing

**$3.00 per 1,000 records** ($0.003 per record), less with a paid Apify plan: $2.70 (Bronze), $2.40 (Silver), $2.10 (Gold). Nothing found costs nothing, apart from the start fee of $0.00005 per GB of memory.

Example: the 100 newest recalls cost about $0.30. A daily alert with `onlyNew` costs only for new records.

## Source

식품의약품안전처 식품안전나라 OpenAPI: 회수·판매중지 정보 (I0490), 검사부적합 국내 (I2620). Not affiliated with the ministry.
