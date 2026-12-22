import assert from 'node:assert/strict';
import test from 'node:test';
import { benchmark, levelOf, locationMatches, quantile, titleMatches } from '../src/benchmark.js';

test('matching', () => {
    assert.ok(titleMatches('Senior Data Engineer, Ads', 'data engineer'));
    assert.ok(!titleMatches('Program Manager, Product', 'product manager'));
    assert.ok(!titleMatches('Data Engineering Manager', 'data engineer'));
    assert.equal(levelOf('Senior Product Manager', 'product manager'), 'senior');
    assert.equal(levelOf('Product Manager', 'product manager'), 'not_stated');
    assert.ok(locationMatches('Austin, TX', 'US'));
    assert.ok(!locationMatches('London', 'US'));
});
test('statistics', () => {
    assert.equal(quantile([100, 200, 300, 400], 0.5), 250);
    const j = (company, pay, currency = 'USD') => ({ title: 'Data Engineer', company, text: 'SQL', remote: company === 'A', salary: pay && { annualMin: pay, annualMax: pay, currency } });
    const r = benchmark('data engineer', [j('A', 100), j('A', 100), j('A', 100), j('B', 300), j('C', 999, 'GBP'), j('C', null)], { currency: 'USD', countTools: () => [{ name: 'SQL', jobCount: 6 }] });
    assert.deepEqual([r.annualPay.jobs, r.annualPay.median, r.annualPay.medianOfCompanies, r.companies, r.reliability], [4, 100, 200, 3, 'low']);
    assert.equal(r.skills[0].sharePercent, 100);
    assert.equal(r.remoteSharePercent, 50);
});
