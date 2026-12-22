import assert from 'node:assert/strict';
import test from 'node:test';
import { basicFilter, boardList, locationMatches, titleMatches } from '../src/search.js';

test('filters', () => {
    const now = Date.parse('2026-12-22T00:00:00Z');
    const j = { title: 'Senior Software Engineer, Ads', location: 'Austin, TX', remote: false, publishedAt: '2026-12-20T00:00:00Z' };
    assert.ok(basicFilter(j, {}, now));
    assert.ok(basicFilter(j, { titles: ['software engineer'], location: 'US', postedWithinDays: 7, levels: ['senior'] }, now));
    assert.ok(!basicFilter(j, { titles: ['data engineer'] }, now));
    assert.ok(!basicFilter(j, { remoteOnly: true }, now));
    assert.ok(!basicFilter(j, { postedWithinDays: 1 }, now));
    assert.ok(!basicFilter({ ...j, publishedAt: null }, { postedWithinDays: 7 }, now));
    assert.ok(!titleMatches('Program Manager, Product', 'product manager'));
    assert.ok(!locationMatches(null, 'London'));
});
test('boards', () => {
    assert.ok(boardList({}).length > 150);
    assert.deepEqual(boardList({ companyBoards: ['greenhouse:gitlab', 'https://boards.greenhouse.io/gitlab'], onlyMyBoards: true }), [{ source: 'greenhouse', slug: 'gitlab' }]);
});
