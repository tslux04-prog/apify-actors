import { Actor, log } from 'apify';
import { judge, parseEmail } from './check.js';
import { lookup, mailSetup } from './dns.js';

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const seen = new Set();
const list = (input.emails ?? []).flatMap((e) => String(e).split(/[\n;]+|,(?![^<]*>)/)).map((s) => s.trim()).filter(Boolean).map((raw) => ({ raw, ...parseEmail(raw) })).filter((p) => { const k = p.email.toLowerCase(); return !seen.has(k) && seen.add(k); });
if (!list.length) throw new Error('Add at least one email address.');

const domains = [...new Set(list.map((p) => p.domain).filter(Boolean))];
const setups = new Map();
const queue = [...domains];
await Promise.all(Array.from({ length: Math.min(20, domains.length) }, async () => {
    for (let d = queue.shift(); d; d = queue.shift()) {
        try {
            const m = await mailSetup(d);
            m.domainExists = m.mailServers.length > 0 || m.refusesEmail || (await lookup('A', d)).length > 0 || (await lookup('NS', d)).length > 0;
            setups.set(d, m);
        } catch (e) { log.warning(e.message); }
    }
}));
const failed = [];
const rows = [];
for (const p of list) {
    const mail = p.valid ? setups.get(p.domain) : null;
    if (p.valid && !mail) { failed.push({ email: p.email, reason: 'DNS did not answer' }); continue; }
    rows.push({ email: p.email, ...judge(p, mail), domain: p.domain, mailProvider: mail?.provider ?? null, mailServer: mail?.mailServers[0] ?? null, domainHasSpf: mail ? Boolean(mail.spf) : null, domainDmarcPolicy: mail?.dmarcPolicy ?? null });
}
for (let i = 0; i < rows.length; i += 500) await Actor.pushData(rows.slice(i, i + 500));
const count = (v) => rows.filter((r) => r.verdict === v).length;
await Actor.setValue('FAILED', failed);
const summary = `${rows.length} addresses checked: ${count('good')} good, ${count('risky')} risky, ${count('bad')} bad. ${failed.length} not checked (not charged).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
