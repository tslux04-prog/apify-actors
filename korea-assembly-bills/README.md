# Korea National Assembly: Bills, Votes & Lawmakers (열린국회정보)

Follow a bill in the parliament of South Korea from its proposal to the vote. The data comes from the National Assembly's official open API, not scraping.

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

## Use cases

- Companies and law firms: new Korean bills on AI, privacy, e-commerce or crypto, and who is behind them
- Research and media: which parties supported a law, and who voted against their own party
- AI agents: "which AI bills were proposed in Korea this month, and where are they now?"

## Good to know

- The bill list holds bills proposed by lawmakers. Government bills and committee alternatives are not in it, but they are in the vote results.
- Many bills are merged into a committee alternative (`merged_into_alternative`). They then have no vote of their own.
- Field names are English. Korean text is kept in fields that end in `Ko`. Search words are written in Korean.
- Party names of the proposers come from the current member list, so former lawmakers have none.

## Pricing

Pay per result.

## Source

열린국회정보 OpenAPI (open.assembly.go.kr). Not affiliated with the National Assembly.
