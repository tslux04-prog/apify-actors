import assert from 'node:assert/strict';
import test from 'node:test';
import { compare, toState } from '../src/tracker.js';

const now = new Date('2026-12-22T00:00:00Z');
const job = (id, days, extra = {}) => ({ source: 'lever', id, title: `Engineer ${id}`, department: 'Eng', location: 'Remote', remote: true, publishedAt: new Date(now - days * 864e5).toISOString(), url: `u/${id}`, salary: null, ...extra });
const pay = (a, b) => ({ min: a, max: b, currency: 'USD', interval: 'year', annualMin: a, annualMax: b });

test('first check uses posting dates', () => {
    const r = compare([job('a', 0), job('b', 20), job('c', 100)], null, now);
    assert.equal(r.isFirstCheck, true);
    assert.deepEqual([r.newJobsCount, r.postedLast30Days, r.openOver90Days, r.closedJobsCount, r.trend], [1, 2, 1, null, null]);
});
test('second check finds new, closed and changed jobs', () => {
    const before = toState([job('a', 5, { salary: pay(100, 200) }), job('b', 10), job('x', 30, { department: 'Sales' })], '2026-12-15T00:00:00Z');
    const r = compare([job('a', 5, { salary: pay(120, 200) }), job('b', 10), job('n', 1), job('m', 1)], JSON.parse(JSON.stringify(before)), now);
    assert.deepEqual(r.newJobs.map((j) => j.id).sort(), ['m', 'n']);
    assert.deepEqual(r.closedJobs.map((j) => [j.id, j.daysOpen]), [['x', 30]]);
    assert.deepEqual(r.payChanges.map((p) => [p.before, p.after]), [[[100, 200], [120, 200]]]);
    assert.deepEqual([r.openJobsChange, r.trend], [1, 'growing']);
    assert.deepEqual(r.departments, [{ name: 'Eng', openJobs: 4, change: 2 }, { name: 'Sales', openJobs: 0, change: -1 }]);
});
