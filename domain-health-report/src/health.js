const DAY = 864e5;

/** Registration data from an RDAP answer. Names and addresses of owners are never read. */
export function readRdap(d, now = Date.now()) {
    const date = (a) => d.events?.find((e) => e.eventAction === a)?.eventDate ?? null;
    const registrar = d.entities?.find((e) => e.roles?.includes('registrar'));
    const created = date('registration');
    const expires = date('expiration');
    return {
        registrar: registrar?.vcardArray?.[1]?.find((v) => v[0] === 'fn')?.[3] ?? null, createdAt: created, updatedAt: date('last changed'), expiresAt: expires,
        ageYears: created ? Math.round(((now - new Date(created)) / DAY / 365.25) * 10) / 10 : null, daysUntilExpiry: expires ? Math.floor((new Date(expires) - now) / DAY) : null,
        status: d.status ?? [], dnssec: d.secureDNS?.delegationSigned ?? null,
    };
}
export function readCertificate(c, protocol, authorized, error, now = Date.now()) {
    if (!c?.valid_to) return null;
    return { trusted: authorized, problem: authorized ? null : String(error ?? 'not trusted'), issuer: c.issuer?.O ?? c.issuer?.CN ?? null, validFrom: new Date(c.valid_from).toISOString(), validTo: new Date(c.valid_to).toISOString(), daysLeft: Math.floor((new Date(c.valid_to) - now) / DAY), protocol, hostnames: (c.subjectaltname ?? '').split(', ').filter((s) => s.startsWith('DNS:')).map((s) => s.slice(4)).slice(0, 20) };
}

const WEIGHT = { high: 25, medium: 10, low: 4 };
export function assess({ registration, certificate, mail, web }) {
    const issues = [];
    const add = (area, severity, code, message) => issues.push({ area, severity, code, message });
    const left = registration?.daysUntilExpiry;
    if (typeof left === 'number' && left < 30) add('registration', 'high', 'domain_expires_soon', left < 0 ? 'The domain registration has expired.' : `The domain registration ends in ${left} days.`);
    if (registration?.ageYears !== null && registration?.ageYears < 0.5) add('registration', 'medium', 'new_domain', 'The domain is less than six months old. New domains are often treated with caution.');
    if (web.httpsReached) {
        if (certificate && !certificate.trusted) add('certificate', 'high', 'certificate_not_trusted', `Browsers will warn visitors: ${certificate.problem}.`);
        else if (certificate && certificate.daysLeft < 14) add('certificate', 'high', 'certificate_expires_soon', `The HTTPS certificate ends in ${certificate.daysLeft} days.`);
        if (web.httpRedirectsToHttps === false) add('website', 'medium', 'http_not_redirected', 'The http:// address does not lead to https://.');
        if (!web.headers['strict-transport-security']) add('website', 'low', 'hsts_missing', 'No Strict-Transport-Security header.');
        if (!web.headers['content-security-policy']) add('website', 'low', 'csp_missing', 'No Content-Security-Policy header.');
        if (web.headers['x-content-type-options']?.toLowerCase() !== 'nosniff') add('website', 'low', 'nosniff_missing', 'No X-Content-Type-Options: nosniff header.');
    } else if (certificate && !certificate.trusted) add('certificate', 'high', 'certificate_not_trusted', `Browsers will warn visitors: ${certificate.problem}.`);
    else if (web.httpReached) add('website', 'high', 'no_https', 'The website works only without encryption (http).');
    const sends = mail.mailServers.length > 0;
    if (mail.spfRecords > 1) add('email', 'high', 'spf_duplicate', `${mail.spfRecords} SPF records exist. Mail servers then ignore all of them.`);
    else if (!mail.spf) add('email', sends ? 'high' : 'medium', 'spf_missing', 'No SPF record, so others can send email in this name more easily.');
    else if (mail.spfPolicy === 'allow_all') add('email', 'high', 'spf_allows_everyone', 'The SPF record allows every server to send email for the domain.');
    if (!mail.dmarc) add('email', sends ? 'high' : 'medium', 'dmarc_missing', 'No DMARC record. Gmail and Yahoo require one from bulk senders.');
    else if (mail.dmarcPolicy === 'none') add('email', 'medium', 'dmarc_only_monitors', 'DMARC is set to p=none, so forged emails are reported but still delivered.');
    const score = Math.max(0, 100 - issues.reduce((n, i) => n + WEIGHT[i.severity], 0));
    const order = ['high', 'medium', 'low'];
    return { score, grade: score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F', issues: issues.sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity)) };
}
