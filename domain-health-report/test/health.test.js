import assert from 'node:assert/strict';
import test from 'node:test';
import { assess, readCertificate, readRdap } from '../src/health.js';

const now = Date.parse('2026-12-22T00:00:00Z');
test('registration', () => {
    const r = readRdap({ events: [{ eventAction: 'registration', eventDate: '2016-12-22T00:00:00Z' }, { eventAction: 'expiration', eventDate: '2027-01-01T00:00:00Z' }], entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['version', {}, 'text', '4.0'], ['fn', {}, 'text', 'Reg Inc']]] }], secureDNS: { delegationSigned: true } }, now);
    assert.deepEqual([r.registrar, r.ageYears, r.daysUntilExpiry, r.dnssec], ['Reg Inc', 10, 10, true]);
});
test('certificate', () => {
    const c = readCertificate({ valid_from: 'Dec 1 00:00:00 2026 GMT', valid_to: 'Jan 1 00:00:00 2027 GMT', issuer: { O: 'LE' }, subjectaltname: 'DNS:a.com, DNS:b.com' }, 'TLSv1.3', true, null, now);
    assert.deepEqual([c.daysLeft, c.issuer, c.hostnames], [10, 'LE', ['a.com', 'b.com']]);
    assert.equal(readCertificate({}, null, false, null), null);
});
test('grade', () => {
    const mail = { mailServers: ['mx'], spf: 'v=spf1 -all', spfRecords: 1, spfPolicy: 'reject', dmarc: 'x', dmarcPolicy: 'reject' };
    const web = { httpsReached: true, httpReached: true, httpRedirectsToHttps: true, headers: { 'strict-transport-security': 'x', 'content-security-policy': 'x', 'x-content-type-options': 'nosniff' } };
    assert.deepEqual(assess({ registration: { ageYears: 9, daysUntilExpiry: 300 }, certificate: { trusted: true, daysLeft: 60 }, mail, web }), { score: 100, grade: 'A', issues: [] });
    const bad = assess({ registration: null, certificate: { trusted: false, problem: 'CERT_HAS_EXPIRED' }, mail: { ...mail, spf: null, spfRecords: 0, dmarc: null }, web: { ...web, httpsReached: false } });
    assert.deepEqual(bad.issues.map((i) => i.code), ['certificate_not_trusted', 'spf_missing', 'dmarc_missing']);
});
