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

`src/ats.js`, `src/tools.js` and `src/web.js` are copied between the last four, because Apify builds each folder on its own. Change them in `company-profile-hiring-signals` first, then copy.
