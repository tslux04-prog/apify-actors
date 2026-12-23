# Website Audit: SEO, Broken Links & AI Search Visibility

One check for the three questions site owners usually need three tools for. Every page gets two scores and a list of what to fix, worst first.

- **SEO:** title, description, headings, canonical, noindex, sitemap, mobile, images, HTTPS, server speed, titles used twice
- **Links:** broken links, images, scripts and styles, redirect chains, and links whose target is gone and that end on a start page
- **AI search:** can ChatGPT, Claude and Perplexity read the page? Checks robots.txt for 15 crawlers, text that only appears with JavaScript, structured data, snippet rules and llms.txt
- **Google speed data (optional):** Lighthouse scores and real-visitor Core Web Vitals, with your own free PageSpeed API key

AI search bots and AI training bots are reported separately. You can block training and still be cited in AI answers.

## Two reports

| Report | One row is | Good for |
| --- | --- | --- |
| Full check (default) | One page with scores, issues and its link problems | An audit of the main pages |
| Only link problems | One problem with all pages it is on, plus one summary per website | Large websites and monthly checks. One fix in a template can solve hundreds of links |

## Use cases

- Agencies: audit a list of client or prospect websites in one run
- Site owners: a scheduled monthly check, or a check after a relaunch
- Content teams: find out why an AI assistant never mentions you
- AI agents: check a page and get a fix list as JSON

## Good to know

- The scores start at 100 and drop per issue. They are a to-do aid, not a Google ranking.
- Some websites refuse programs although a link works in a browser. Such links are not called broken. The link report lists them under `couldNotVerify`.
- Pages are read as plain HTML. Links that appear only with JavaScript are not found.
- Crawler access is read from robots.txt. A firewall may still block a bot that robots.txt allows.
- llms.txt is reported but does not change the score, because its effect is not proven.
- The Actor follows robots.txt and tests each host slowly. Websites that cannot be read are listed in the `FAILED` record and are not charged.

## Pricing

Pay per result.
