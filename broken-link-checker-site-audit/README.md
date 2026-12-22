# Broken Link Checker with Redirect & Image Audit

One summary row per website and one row per problem, worst first:

- `broken`: the target does not exist
- `redirects_to_home`: the page is gone and visitors land on the start page
- `redirect_chain` and `moved_permanently`: links to update
- `invalid`: addresses with a typo

Every problem tells you on how many pages it appears, with examples and link texts, so one fix in a template can solve hundreds.

## Use cases

- Website owners: a monthly check. Schedule it and get only real problems.
- SEO agencies: a quick audit for a client or prospect
- After a relaunch: find links that still point to old addresses

## Good to know

- Some websites refuse programs although the link works in a browser. These are listed under `couldNotVerify` in the summary and not as broken.
- Links are read from plain HTML. Links that appear only with JavaScript are not found.
- The Actor follows robots.txt and checks each host slowly.
- You pay per row: one summary per website and one per problem.

## Pricing

Pay per result.
