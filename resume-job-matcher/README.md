# Resume to Job Matcher with Skill Gaps

One row per matching job, best match first: score from 0 to 100, matched skills, missing skills, years asked, pay, place and link.

The `SKILL_GAPS` record in the key-value store lists the skills that your matching jobs ask for most often and the resume does not name.

## How the score works

- Up to 75 points: share of the skills named in the ad that the resume has. Ads that name fewer than four skills get fewer points.
- Up to 25 points: how close the level in the title is to the years of experience.

The rules are fixed. No AI model reads the resume, and the same input gives the same score.

## Use cases

- Job seekers: apply to the ten best fits first
- Career coaches and bootcamps: see which skills open more jobs
- AI agents: match a profile with live jobs in one call

## Good to know

- Jobs come from the public job board APIs of Greenhouse, Lever and Ashby, read live from 185 built-in companies, mostly in technology, plus any boards you add. No login.
- The resume is used only in your own run and is sent to no other service. It stays in your Apify run input until you delete the run.
- The score compares named tools and languages. It cannot judge the quality of the experience.

## Pricing

Pay per result.
