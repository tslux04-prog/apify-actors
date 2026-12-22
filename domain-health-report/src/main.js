import tls from 'node:tls';
import { Actor, log } from 'apify';
import { lookup, mailSetup } from './dns.js';
import { assess, readCertificate, readRdap } from './health.js';
import { getPage, normalizeUrl } from './web.js';

const TWO_LEVEL = /\.(co|com|org|net|ac|gov|or|ne|go)\.[a-z]{2}$/;
const registered = (host) => host.split('.').slice(TWO_LEVEL.test(host) ? -3 : -2).join('.');
let bootstrap;
/** Official lookup: IANA says which registry answers for each ending. */
async function rdap(domain) {
    bootstrap ??= fetch('https://data.iana.org/rdap/dns.json', { signal: AbortSignal.timeout(20000) }).then((r) => r.json());
    const base = (await bootstrap).services.find(([tlds]) => tlds.includes(domain.split('.').pop()))?.[1].find((u) => u.startsWith('https'));
    if (!base) return { data: null, note: 'the registry of this ending offers no public lookup' };
    const res = await fetch(`${base.replace(/\/?$/, '/')}domain/${domain}`, { headers: { accept: 'application/rdap+json' }, signal: AbortSignal.timeout(20000) });
    if (res.status === 404) return { data: null, note: 'not registered or not found at the registry' };
    if (!res.ok) return { data: null, note: `registry answered HTTP ${res.status}` };
    return { data: readRdap(await res.json()), note: null };
}
const certificate = (host) => new Promise((resolve) => {
    const s = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: false, timeout: 10000 }, () => { resolve(readCertificate(s.getPeerCertificate(), s.getProtocol(), s.authorized, s.authorizationError)); s.end(); });
    s.on('error', () => resolve(null));
    s.on('timeout', () => { s.destroy(); resolve(null); });
});

async function report(input) {
    const url = normalizeUrl(input);
    if (!url) throw new Error('not a valid domain');
    const host = new URL(url).hostname;
    const domain = registered(host);
    const [a, aaaa, ns, caa, mail] = await Promise.all([lookup('A', host), lookup('AAAA', host), lookup('NS', domain), lookup('CAA', domain).catch(() => []), mailSetup(domain)]);
    const reg = await rdap(domain).catch((e) => ({ data: null, note: e.message }));
    if (!ns.length && !a.length && !aaaa.length && !reg.data) throw new Error('the domain does not exist');
    const [cert, https, http] = await Promise.all([certificate(host), getPage(`https://${host}/`), getPage(`http://${host}/`)]);
    const web = { httpsReached: https.status > 0, httpReached: http.status > 0, httpRedirectsToHttps: http.status > 0 ? http.url.startsWith('https:') : null, headers: https.headers };
    const { spf, dmarc, ...mailRest } = mail;
    return {
        input, domain, host, ...assess({ registration: reg.data, certificate: cert, mail, web }),
        registration: reg.data, registrationNote: reg.note, certificate: cert,
        email: { ...mailRest, spfRecord: spf, dmarcRecord: dmarc },
        website: { status: https.status || http.status || null, finalUrl: https.status ? https.url : http.status ? http.url : null, https: web.httpsReached, httpRedirectsToHttps: web.httpRedirectsToHttps, responseMs: https.status ? https.responseMs : null, server: https.headers.server ?? null, hasHsts: Boolean(https.headers['strict-transport-security']), hasContentSecurityPolicy: Boolean(https.headers['content-security-policy']) },
        dns: { ipv4: a, ipv6: aaaa, nameservers: ns.sort(), allowedCertificateIssuers: caa.map((c) => c.issue).filter(Boolean) }, checkedAt: new Date().toISOString(),
    };
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const queue = [...new Set((input.domains ?? []).map((d) => String(d).trim()).filter(Boolean))];
if (!queue.length) throw new Error('Add at least one domain, for example "apify.com".');
const failed = [];
let saved = 0;
await Promise.all(Array.from({ length: Math.min(5, queue.length) }, async () => {
    for (let d = queue.shift(); d; d = queue.shift()) {
        try { await Actor.pushData(await report(d)); saved++; } catch (e) { failed.push({ domain: d, reason: e.message }); log.warning(`${d}: ${e.message} (not charged)`); }
    }
}));
await Actor.setValue('FAILED', failed);
const summary = `${saved} domains checked, ${failed.length} failed (listed in the FAILED record, not charged).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
