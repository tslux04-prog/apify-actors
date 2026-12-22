import assert from 'node:assert/strict';
import test from 'node:test';
import { chunk, convert, llmsTxt } from '../src/convert.js';

test('markdown', () => {
    const r = convert('<html lang="en"><head><title>T</title></head><body><header><nav><a href="/x">Menu</a></nav></header><main><h1><a href="#hi">Hi</a></h1><p>See <a href="/docs">docs</a>.</p><pre><code class="language-js"># no heading\nlet <button>a</button>;</code></pre><button>Copy</button><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table><div class="cookie-banner">Accept</div></main><footer>Foot</footer></body></html>', 'https://a.com/p');
    assert.match(r.markdown, /^# Hi\n\nSee \[docs\]\(https:\/\/a\.com\/docs\)\./);
    assert.match(r.markdown, /\| A \| B \|/);
    assert.match(r.markdown, /```js\n# no heading\nlet a;/);
    assert.doesNotMatch(r.markdown, /Menu|Accept|Foot|Copy/);
});
test('chunks', () => {
    const c = chunk('# A\n\nintro\n\n## B\n\n```\n# code\n```\n\n### C\n\ntext\n\n## D\n\nlast', 500);
    assert.deepEqual(c.map((x) => x.headings), [['A'], ['A', 'B'], ['A', 'B', 'C'], ['A', 'D']]);
    assert.ok(chunk(Array(10).fill('word '.repeat(80)).join('\n\n'), 200).length >= 5);
});
test('llms.txt', () => {
    assert.equal(llmsTxt([{ url: 'https://a.com/en/docs/x', title: 'X', description: 'd' }, { url: 'https://a.com/', title: 'Home', description: 'We' }], 'https://a.com'), '# Home\n\n> We\n\n## Main pages\n\n- [Home](https://a.com/): We\n\n## Docs\n\n- [X](https://a.com/en/docs/x): d\n');
});
