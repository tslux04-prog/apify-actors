# Website SEO & AI Search Visibility Audit

One row per page with two scores and a list of what to fix, worst first:

- **SEO:** title, description, headings, canonical, noindex, sitemap, mobile, images, HTTPS, server speed
- **AI search:** can ChatGPT, Claude and Perplexity read the page? Checks robots.txt for 15 crawlers, text that only appears with JavaScript, structured data, snippet rules and llms.txt
- **Google speed data (optional):** Lighthouse scores and real-visitor Core Web Vitals, with your own free PageSpeed API key

AI search bots and AI training bots are reported separately. You can block training and still be cited in AI answers.

## Use cases

- Agencies: audit a list of client or prospect websites in one run
- Site owners: find out why an AI assistant never mentions you
- AI agents: check a page and get a fix list as JSON

## Good to know

- The scores start at 100 and drop per issue. They are a to-do aid, not a Google ranking.
- Crawler access is read from robots.txt. A firewall may still block a bot that robots.txt allows.
- llms.txt is reported but does not change the score, because its effect is not proven.
- The Actor follows robots.txt. Websites that cannot be read are listed in the `FAILED` record and are not charged.

## Pricing

Pay per result.
