import assert from 'node:assert/strict';
import test from 'node:test';
import { analyse, phrases, readPage } from '../src/gap.js';

const page = (title, body, url = 'https://a.com/') => readPage(`<html><head><title>${title}</title></head><body><nav>Email marketing menu</nav><main>${body}</main></body></html>`, url);
test('phrases', () => {
    const p = phrases('The best email marketing tools. Tools for you');
    assert.equal(p.get('email marketing tool'), 1);
    assert.equal(p.get('tool'), undefined);
    const q = phrases('privacy-focused web analytics');
    assert.equal(q.get('focused web analytic'), undefined);
    assert.equal(q.get('web analytic'), 1);
    assert.deepEqual([...phrases("You don't, you’ll, cannot join").keys()], []);
    assert.equal(p.get('the best'), undefined);
    assert.equal(phrases('open-source code').get('open source'), 1);
});
test('gaps', () => {
    const c = '<h1>Email guide</h1><h2>How much does drip automation cost?</h2><h2>Segment your list</h2><p>Drip automation saves time. Good drip automation needs a list.</p>';
    const r = analyse(page('Mine', '<h1>Email guide</h1><h2>Segment your list</h2><p>We send email.</p>'), [page('One', c, 'https://b.com/'), page('Two', c, 'https://c.com/')], { keyword: 'Drip automation' });
    assert.equal(r.missingPhrases[0].phrase, 'drip automation');
    assert.ok(!r.missingPhrases.some((p) => p.phrase === 'drip'));
    assert.deepEqual(r.missingQuestions.map((q) => q.heading), ['How much does drip automation cost?']);
    assert.deepEqual(r.missingSections, []);
    assert.deepEqual([r.keyword.yourUses, r.keyword.competitorAverageUses, r.keyword.inYourTitle], [0, 3, false]);
});
