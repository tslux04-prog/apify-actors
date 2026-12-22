# Apify actors

Each folder is one Apify actor. In Apify, link the actor to this repository with the folder after the branch:
`<repo URL>#main:<folder>`

- `korea-onbid-public-auctions` – Onbid public auction notices
- `korea-onbid-bid-results` – Onbid public auction results
- `korea-onbid-property-listings` – Onbid real estate currently for sale
- `korea-onbid-vehicles-equipment` – Onbid equipment, goods and memberships for sale
- `korea-onbid-vehicles` – Onbid cars and vehicles for sale
- `korea-onbid-sold-prices` – Onbid sold prices for vehicles, equipment and property
- `korea-onbid-bargains` – Onbid biggest price drops, most watched, most viewed
- `korea-energy-efficiency` – Korea Energy Agency efficiency grades by model
- `korea-building-register` – MOLIT building register by lot
- `korea-food-recalls` – MFDS food recalls (식품안전나라)
- `korea-assembly-bills` – National Assembly bills (열린국회정보)
- `seoul-realtime-city-data` – Seoul real-time crowds, weather, traffic
- `korean-document-to-markdown` – Korean HWP / HWPX documents to Markdown or RAG chunks
- `pptx-translation-fitter` – Put translations back into a PowerPoint deck, fit overflowing text and tables, list slides to review
- `company-profile-hiring-signals` – Company website to contacts, tech stack, email provider and hiring data
- `company-hiring-tracker` – New, closed and changed jobs per company between runs
- `job-salary-skills-benchmark` – Pay percentiles and skills per job title from live job ads
- `website-seo-ai-visibility-audit` – SEO checks and AI crawler access per page
- `tech-jobs-search-with-pay` – Live job ads across 185 company boards, with pay and skills
- `companies-using-software-finder` – Companies whose job ads name a given software product
- `resume-job-matcher` – Live jobs ranked against a resume, with skill gaps
- `email-list-quality-checker` – Email list checks from syntax and DNS, no mailbox probing
- `domain-health-report` – Registration, TLS, DNS, email security and headers per domain
- `website-to-markdown-llms-txt` – Website pages to Markdown, plus an llms.txt file
- `seo-content-gap-analyzer` – Topics and questions competitor pages cover and yours does not
- `website-screenshots-page-data` – Desktop and mobile screenshots with page data
- `broken-link-checker-site-audit` – Broken links and redirects, with the pages they are on
- `news-feed-monitor-story-groups` – RSS and Atom items grouped by story, new items only if wanted

Apify builds each folder on its own, so shared files are copied. Change the first copy, then copy it to the other folders that have the file:
- `src/ats.js`, `src/tools.js`, `src/web.js` – `company-profile-hiring-signals`
- `src/boards.json` – `job-salary-skills-benchmark`
- `src/search.js` – `tech-jobs-search-with-pay`
- `src/dns.js` – `email-list-quality-checker`
- `src/crawl.js` – `website-to-markdown-llms-txt`
