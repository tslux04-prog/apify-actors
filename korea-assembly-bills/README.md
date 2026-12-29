# South Korea Parliament: Bills, Votes & Lawmakers (National Assembly, 열린국회정보)

Follow a bill in the parliament of South Korea from its proposal to the vote. The data comes from the National Assembly's official open API, not scraping.

**$3 per 1,000 rows. No API key needed. English or Korean search.**

## Choose what you need

| Setting | What you get | One row is |
| --- | --- | --- |
| Bills (default) | Name, proposers, proposal date, committee, status, result, link | One bill |
| Vote results by bill | Yes, no, abstentions, absences, share of yes votes, result | One plenary vote |
| Votes by lawmaker | Name, party, constituency, vote | One lawmaker and bill |
| Lawmakers | Names in English and Korean, party, constituency, terms, committees, office contact | One current member |

## Bills, parties and votes together

Turn on **Add party and vote details**:

- Bills also get the party of the lead proposer, the number of co-proposers per party and, once there was a vote, the count and how each party voted
- Vote results also get the votes per party

## Only new and changed bills

Turn on **Only new and changed** (`onlyNew`) and put the Actor on a schedule. The first run returns the newest results up to `maxItems` and remembers everything that matches. Every later run with the same filters returns, and charges, only new bills and bills that moved: committee, committee decision, result or plenary date. It works for votes and lawmakers too.

```json
{"dataType": "bills", "billName": "artificial intelligence", "onlyNew": true}
```

`changeType` is `first_run`, `new` or `updated`, and `changes` shows the old and the new value:

```json
{"changeType": "updated", "changes": [{"field": "status", "before": "proposed", "after": "decided"}]}
```

Two schedules with the same filters share one memory. Give each its own `trackerName` to keep them apart.

## For AI agents

| Question | Input |
| --- | --- |
| Which AI bills were proposed lately? | `{"dataType": "bills", "billName": "artificial intelligence", "maxItems": 20}` |
| Which bills passed lately? | `{"dataType": "voteResults", "maxItems": 20}` |
| How did each lawmaker vote on a bill? | `{"dataType": "memberVotes", "billIds": ["PRC_…"], "maxItems": 300}` with the `billId` of a vote result |
| Who sits for a party? | `{"dataType": "members", "party": "People Power Party"}` |

A bill, shortened:

```json
{
  "billNameKo": "소득세법 일부개정법률안",
  "billNameEn": "Income Tax Act (Partial Amendment)",
  "billType": "partial_amendment",
  "proposedDate": "2026-12-01",
  "status": "proposed",
  "coProposerCount": 9
}
```

## Use cases

- Companies and law firms: new Korean bills on AI, privacy, e-commerce or crypto, and who is behind them
- Research and media: which parties supported a law, and who voted against their own party
- AI agents: "which AI bills were proposed in Korea this month, and where are they now?"

## Good to know

- The bill list holds bills proposed by lawmakers. Government bills and committee alternatives are not in it, but they are in the vote results.
- Many bills are merged into a committee alternative (`merged_into_alternative`). They then have no vote of their own.
- Search in English or Korean: bill topics (`artificial intelligence`, `crypto`), law names (`Income Tax Act`), committees, parties and lawmakers (`Kang Kyungsook`).
- Results, committees, parties and constituencies come in English. Original text is in fields that end in `Ko`.
- `billNameEn` is an unofficial translation of the law name. It covers most bills, and stays empty when the law is not known to this Actor.
- Party names of the proposers come from the current member list, so former lawmakers have none.

## Pricing

**$3.00 per 1,000 rows** ($0.003 per row), less with a paid Apify plan: $2.70 (Bronze), $2.40 (Silver), $2.10 (Gold). Nothing found costs nothing, apart from the start fee of $0.00005 per GB of memory.

Example: the 50 newest AI bills cost about $0.15. All votes on one bill, about 300 rows, cost about $0.90.

## Source

열린국회정보 OpenAPI (open.assembly.go.kr). Not affiliated with the National Assembly.
