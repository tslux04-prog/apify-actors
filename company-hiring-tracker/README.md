# Company Hiring Tracker: New, Closed & Changed Jobs

One report per company, compared with your previous run:

- New jobs, closed jobs and how long the closed jobs were open
- Changed pay ranges, before and after
- Open jobs per department, with the change
- Jobs posted in the last 7 and 30 days, jobs open for more than 90 days, seniority mix
- Software named in the job ads

The first run already gives a full picture from the posting dates. From the second run on, you also get closed jobs, pay changes and department growth. Schedule it daily or weekly to follow competitors, clients or a portfolio.

## Use cases

- Competitor watch: a new team appears in the job list long before the product does
- Sales triggers: contact a company in the week it starts to build a team
- Investors: headcount plans by department, week by week

## Good to know

- Works for companies with a public Greenhouse, Lever or Ashby board. The Actor uses their public job board APIs, no login.
- A closed job may be filled or cancelled. The boards do not say which.
- Greenhouse pay is read from the ad text, so it is missing when the ad has no pay range.
- The job list of the last run is kept in a key-value store named `hiring-tracker-<name>` in your account.

## Pricing

Pay per result.
