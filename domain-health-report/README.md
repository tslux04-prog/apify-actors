# Domain Health Report: Expiry, SSL, DNS & Email Security

One row per domain with a grade from A to F and what to fix, worst first:

- **Registration:** registrar, age, days until expiry, status, DNSSEC (from the official RDAP registries)
- **SSL certificate:** trusted or not, issuer, days left, host names
- **Email security:** mail provider, SPF, DMARC policy
- **Website:** HTTPS, redirect from http, HSTS and Content-Security-Policy
- **DNS:** addresses, name servers, allowed certificate issuers

## Use cases

- Agencies and IT teams: watch client domains and certificates before they expire. Schedule it weekly.
- Email marketers: find missing SPF and DMARC records
- Buyers and fraud checks: how old is this domain?

## Good to know

- Only public records are read. Nothing is attacked or tested for weaknesses.
- Names and contact data of domain owners are not collected.
- Some endings, for example .io, have no public registration lookup. `registrationNote` then says why the data is missing. Some registries, for example .kr, leave out the registrar.
- The grade is a to-do aid, not a security audit.

## Pricing

Pay per result.
