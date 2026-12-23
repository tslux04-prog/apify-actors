import assert from 'node:assert/strict';
import test from 'node:test';
import { addSiteFindings, auditPage, readPageSpeed } from '../src/audit.js';
import { parseRobots } from '../src/web.js';

const page = (body, extra = {}) => ({ url: 'https://acme.com/', status: 200, headers: {}, responseMs: 100, bytes: body.length, body, ...extra });
const site = (robots = '') => ({ robots: parseRobots(robots), sitemapFound: true, llmsTxtFound: false });
const codes = (r) => r.issues.map((i) => i.code);

test('a good page has no issues', () => {
    const body = `<html lang="en"><head><title>Acme makes good anvils for you</title><meta name="description" content="Anvils."><meta name="viewport" content="x"><link rel="canonical" href="/"><meta property="og:title" content="a"><meta property="og:image" content="b"><script type="application/ld+json">{"@type":"Organization"}</script></head><body><h1>Anvils</h1><h2>More</h2><p>${'word '.repeat(400)}</p></body></html>`;
    const r = auditPage(page(body), site());
    assert.deepEqual(codes(r), []);
    assert.deepEqual([r.seoScore, r.aiVisibilityScore, r.indexable, r.canonical], [100, 100, true, 'https://acme.com/']);
});
test('blocked AI bots, noindex and script-only pages are found', () => {
    const r = auditPage(page('<html><head><meta name="robots" content="noindex"><script type="application/ld+json">{bad}</script></head><body><div id="root"></div><script src="/a.js"></script></body></html>'), site('User-agent: GPTBot\nUser-agent: PerplexityBot\nDisallow: /'));
    for (const c of ['noindex', 'ai_search_blocked', 'content_needs_javascript', 'structured_data_invalid', 'title_missing']) assert.ok(codes(r).includes(c), c);
    assert.equal(r.crawlerAccess.PerplexityBot, false);
    assert.equal(r.crawlerAccess['OAI-SearchBot'], true);
    assert.deepEqual(r.aiTrainingBotsBlocked, ['GPTBot']);
    assert.equal(r.indexable, false);
});
test('PageSpeed answer', () => {
    assert.deepEqual(readPageSpeed({ lighthouseResult: { categories: { performance: { score: 0.87 } } }, loadingExperience: { overall_category: 'FAST', metrics: { CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 5 } } } }), { lighthouse: { performance: 87, accessibility: null, bestPractices: null, seo: null }, realVisitors: { overall: 'FAST', scope: 'this_page', lcpMs: null, inpMs: null, cls: 0.05 } });
});
test('broken links and shared titles change the SEO score', () => {
    const row = { url: 'https://acme.com/', seoScore: 100, aiVisibilityScore: 100, issues: [{ area: 'seo', severity: 'low', code: 'canonical_missing', message: '' }] };
    const r = addSiteFindings(row, [{ problem: 'broken' }, { problem: 'moved_permanently' }], 3);
    assert.deepEqual(codes(r), ['broken_links', 'canonical_missing', 'links_redirected', 'title_duplicate']);
    assert.deepEqual([r.seoScore, r.aiVisibilityScore, r.brokenLinks], [64, 100, 1]);
    assert.equal(addSiteFindings(row, [], 1).seoScore, 98);
});
