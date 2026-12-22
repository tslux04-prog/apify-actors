import assert from 'node:assert/strict';
import test from 'node:test';
import { distance, judge, parseEmail, suggestDomain } from '../src/check.js';
import { parseMail } from '../src/dns.js';

const ok = { mailServers: ['mx.x.com'], refusesEmail: false, domainExists: true };
const v = (e, m = ok) => judge(parseEmail(e), m);
test('addresses', () => {
    assert.equal(parseEmail('Ann Lee <Ann@Example.COM>').email, 'Ann@example.com');
    for (const bad of ['a@b', 'a b@x.com', '.a@x.com', 'a..b@x.com', '@x.com', 'x.com', 'a@-x.com', 'a@x_y.com']) assert.equal(parseEmail(bad).valid, false, bad);
    assert.equal(parseEmail('a@münchen.de').domain, 'xn--mnchen-3ya.de');
});
test('typos', () => {
    assert.equal(distance('gmial.com', 'gmail.com'), 1);
    assert.equal(suggestDomain('gmial.com'), 'gmail.com');
    assert.equal(suggestDomain('ymail.com'), null);
    assert.equal(suggestDomain('apify.com'), null);
});
test('verdicts', () => {
    assert.equal(v('ann@acme.com').verdict, 'good');
    assert.deepEqual([v('ann@gmial.com').verdict, v('ann@gmial.com').suggestion], ['risky', 'ann@gmail.com']);
    assert.equal(v('x@mailinator.com').verdict, 'bad');
    assert.deepEqual(v('info@acme.com').reasons, ['shared_inbox']);
    assert.equal(v('ann@acme.com', { mailServers: [], refusesEmail: false, domainExists: false }).verdict, 'bad');
    assert.equal(v('ann@acme.com', { mailServers: [], refusesEmail: true, domainExists: true }).reasons[0], 'domain_refuses_email');
    assert.equal(judge(parseEmail('oops'), null).verdict, 'bad');
});
test('mail records', () => {
    const m = parseMail({ mx: [{ priority: 5, exchange: 'alt.aspmx.l.google.com' }, { priority: 1, exchange: 'ASPMX.L.GOOGLE.COM.' }], txt: [['v=spf1 include:x ', '~all']], dmarc: [['v=DMARC1; p=Reject; sp=none']] });
    assert.deepEqual([m.mailServers[0], m.provider, m.spfPolicy, m.dmarcPolicy], ['aspmx.l.google.com', 'Google', 'soft_fail', 'reject']);
    assert.equal(parseMail({ mx: [], txt: [['v=spf1 +all']], dmarc: [] }).spfPolicy, 'allow_all');
    assert.equal(parseMail({ mx: [{ priority: 0, exchange: '' }], txt: [], dmarc: [] }).refusesEmail, true);
});
