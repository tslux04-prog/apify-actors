# Company Profile: Contacts, Tech Stack & Hiring Signals

One row per company. The row joins four public sources that are usually sold separately:

- **Company website:** shared inboxes (info@, sales@, support@), phones, address, social profiles
- **Page code:** CMS, shop system, analytics, ad pixels, chat, hosting
- **DNS records:** email provider (Google Workspace, Microsoft 365) and services such as Salesforce, HubSpot or Atlassian that the company has set up
- **Public job board:** open jobs, jobs posted in the last 30 days, hiring departments and places, and the software named in the job ads

The job ads show tools you cannot see on a website, for example that a company runs on Snowflake or NetSuite.

## Use cases

- Sales teams: find companies that hire for a team you sell to, or that use a tool you work with
- Recruiters and investors: see which departments grow
- AI agents: "What does this company use, and is it hiring?" in one call

## Good to know

- Large companies often publish only a contact form. `emails` and `phones` are then empty.
- Social profiles are only returned when their name contains the company's domain name.
- Personal email addresses are left out on purpose. `personalEmailsOmitted` tells you how many were seen.
- Hiring data covers companies on Greenhouse, Lever and Ashby. `hiring` is null when no such board is found, which does not mean the company is not hiring. `hiring.match` says how the board was found.
- The Actor follows robots.txt and reads at most five pages per website.
- Websites that cannot be read are listed in the `FAILED` record and are not charged.

## Pricing

Pay per result.
