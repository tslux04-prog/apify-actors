import assert from 'node:assert/strict';
import test from 'node:test';
import { discover, group, keywordHits, parseFeed } from '../src/feeds.js';

test('RSS and Atom', () => {
    const r = parseFeed('<?xml version="1.0"?><rss version="2.0"><channel><title>N</title><item><title><![CDATA[A &amp; B]]></title><link>/x</link><pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate><description>&lt;p&gt;Hello&lt;/p&gt;</description><category>c</category></item></channel></rss>', 'https://n.com/feed');
    assert.deepEqual(r, { title: 'N', items: [{ title: 'A & B', url: 'https://n.com/x', publishedAt: '2026-12-21T10:00:00.000Z', summary: 'Hello', categories: ['c'] }] });
    const a = parseFeed('<feed xmlns="http://www.w3.org/2005/Atom"><title type="text">F</title><entry><title type="html">T</title><link rel="self" href="s"/><link rel="alternate" href="https://f.com/1"/><updated>2026-12-21T10:00:00Z</updated><category term="k"/></entry></feed>', 'https://f.com/');
    assert.deepEqual([a.title, a.items[0].title, a.items[0].url, a.items[0].categories], ['F', 'T', 'https://f.com/1', ['k']]);
    assert.equal(parseFeed('<html><body>x</body></html>', 'https://n.com'), null);
    assert.equal(discover('<link rel="alternate" type="application/rss+xml" href="/feed?a=1&amp;b=2">', 'https://n.com/'), 'https://n.com/feed?a=1&b=2');
});
test('stories and keywords', () => {
    const at = '2026-12-21T10:00:00Z';
    const items = ['Acme buys Globex for 3 billion dollars', 'Globex bought: Acme pays 3 billion dollars', 'New phone from Initech has better camera', 'Acme opens office in Oslo'].map((title) => ({ title, publishedAt: at }));
    assert.deepEqual(group(items), [[0, 1], [2], [3]]);
    assert.deepEqual(keywordHits({ title: 'The AI act', summary: 'said' }, ['ai', 'act now']), ['ai']);
    assert.deepEqual(keywordHits({ title: 'We said it', summary: null }, ['AI']), []);
    assert.deepEqual(keywordHits({ title: '삼성전자가 발표했다', summary: null }, ['삼성전자']), ['삼성전자']);
});
