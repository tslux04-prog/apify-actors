# Job Salary & Skills Benchmark from Live Job Ads

One row per job title, computed at run time from the open jobs of 185 companies on Greenhouse, Lever and Ashby:

- Annual pay: 25th percentile, median, 75th percentile, lowest and highest offer
- Pay by level: junior, senior, staff, manager, director, when at least 5 ads show pay. `not_stated` means the title names no level.
- Skills and software named in the ads, with their share
- Remote share, employers with the most openings, their median pay
- Ten example jobs with links, so every number can be checked

## Use cases

- HR and founders: set a pay range that matches the market this week
- Job seekers and career sites: know the going rate and the skills that are asked for
- AI agents: answer "what does a senior data engineer earn in London?" with sources

## Good to know

- The built-in companies are mostly technology companies, many in the US, so pay is higher than the market as a whole. Add your own boards to change the mix.
- The numbers are advertised base pay ranges (middle of the range), not actual salaries. Ads without pay count for skills but not for pay.
- `reliability` is `good` from 15 companies and 30 ads with pay, and `low` below 5 companies or 10 ads.
- A title listed several times by one company is counted once.
- Levels come from different companies, so with few ads a lower level can show higher pay. Check `jobs` next to each number.
- Titles with no open jobs are not charged.

## Pricing

Pay per result.
