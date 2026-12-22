# Email List Checker: Typos, Disposable & Dead Domains

One row per address with a verdict and the reasons:

- `good`: well-formed, and the domain can receive email
- `risky`: probable typo with a suggested correction, shared inbox such as info@, or no mail server
- `bad`: malformed, disposable, or the domain does not exist or refuses email

Each row also names the mail provider (Google, Microsoft and others) and the SPF and DMARC setup of the domain.

## Use cases

- Before a mailing: remove addresses that will bounce
- Signup forms and CRMs: catch typos and throwaway addresses
- Sales teams: split a list by Google and Microsoft users

## Good to know

- **The mailbox itself is not tested.** No mail server is contacted, so the check cannot say whether a certain person's mailbox exists. In return nothing is sent and no server can block you.
- Disposable providers come from a built-in list of well-known services. New ones can be missing.
- Addresses whose DNS did not answer are listed in the `FAILED` record and are not charged.

## Pricing

Pay per result.
