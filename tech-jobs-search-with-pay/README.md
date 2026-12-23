# Tech Job Search with Resume Match, Pay & Skill Gaps

Open jobs read live from the companies' own career pages, one row per job: title, company, place, remote flag, level, pay, skills, posting date and the original link.

## What is different here

- **From the employer, not from a portal.** Jobs are read from company job boards at run time. No reposts and no closed jobs.
- **Pay you can compare.** Hourly, monthly and yearly ranges are also given per year (`annualMin`, `annualMax`), and you can filter by them.
- **Skills as data.** More than 100 tools and languages are read from the text of each ad.
- **Ranked for your resume.** Paste a resume and every job gets a score with matched and missing skills.

## Search or match

- **Without a resume:** newest jobs first.
- **With a resume:** best match first, from 0 to 100. The `SKILL_GAPS` record in the key-value store lists the skills that your matching jobs ask for most often and the resume does not name.

How the score works: up to 75 points for the share of the skills named in the ad that the resume has, and up to 25 points for how close the level is to the years of experience. Ads that name fewer than four skills get fewer points. The rules are fixed, no AI model reads the resume, and the same input gives the same score.

## Use cases

- Job seekers: apply to the ten best fits first
- Career coaches and bootcamps: see which skills open more jobs
- Recruiters: who else is hiring for this role, and at what pay
- AI agents: "remote senior Python jobs above 180,000 dollars posted this week"

## Good to know

- Jobs come from the public job board APIs of Greenhouse, Lever and Ashby: 185 built-in companies, mostly in technology, plus any boards you add. No login.
- Pay is what the company publishes. Many ads outside the US have none. A dollar sign without a currency code is read as US dollars only for US jobs.
- With a resume, up to 800 of the newest jobs that pass your filters are compared.
- The resume is used only in your own run and is sent to no other service. It stays in your Apify run input until you delete the run.
- The score compares named tools and languages. It cannot judge the quality of the experience.

## Pricing

Pay per result.
