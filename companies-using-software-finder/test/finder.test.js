import assert from 'node:assert/strict';
import test from 'node:test';
import { companyUse, patternFor, snippet } from '../src/finder.js';

const job = (id, text, extra = {}) => ({ id, title: `Job ${id}`, company: 'Acme', department: 'Data', location: 'Oslo', url: `u/${id}`, publishedAt: '2026-12-10T00:00:00Z', text, ...extra });
const now = Date.parse('2026-12-22T00:00:00Z');
test('finds use with proof', () => {
    const r = companyUse([job(1, 'We run Snowflake and dbt.'), job(2, 'Nothing here'), job(3, 'Snowflake', { publishedAt: '2026-01-01T00:00:00Z' })], patternFor('snowflake'), { board: 'acme', now });
    assert.deepEqual([r.software, r.jobsNamingIt, r.openJobs, r.sharePercent, r.newAdsLast30Days], ['Snowflake', 2, 3, 66.7, 1]);
    assert.equal(r.evidence[0].quote, 'We run Snowflake and dbt.');
});
test('leaves out the maker and near names', () => {
    assert.equal(companyUse([job(1, 'Snowflake')], patternFor('Snowflake'), { board: 'snowflake', now }), null);
    assert.equal(companyUse([job(1, 'Coupang and coupa')], patternFor('Coupa'), { board: 'acme', now }), null);
    assert.ok(patternFor('Acme (Cloud)').re.test('uses Acme (Cloud) daily'));
    assert.equal(snippet(`${'a '.repeat(200)}Java`, /Java/).startsWith('…'), true);
});
