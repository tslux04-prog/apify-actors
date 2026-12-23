import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { classify, probe, refsIn } from '../src/links.js';

test('references', () => {
    const r = refsIn('<a href="/a#x">A</a><a href="#top">t</a><a href="mailto:a@b.c">m</a><a href="http://">bad</a><img src="i.png" alt="pic"><script src="//cdn.com/x.js"></script>', 'https://a.com/b/');
    assert.deepEqual(r.map((x) => [x.url, x.type]), [['https://a.com/a', 'link'], ['http://', 'link'], ['https://a.com/b/i.png', 'image'], ['https://cdn.com/x.js', 'script']]);
    assert.equal(r[1].invalid, true);
});
test('probing and classes', async () => {
    const s = http.createServer((q, a) => {
        const go = (c, h = {}) => { a.writeHead(c, h); a.end(); };
        if (q.url === '/ok') go(200); else if (q.url === '/nohead') go(q.method === 'HEAD' ? 404 : 200); else if (q.url === '/moved') go(301, { location: '/ok' }); else if (q.url === '/temp') go(302, { location: '/ok' }); else if (q.url === '/chain') go(301, { location: '/moved' });
        else if (q.url === '/home') go(302, { location: '/' }); else if (q.url === '/') go(200); else if (q.url === '/loop') go(302, { location: '/loop' }); else if (q.url === '/deny') go(403); else go(404);
    }).listen(0);
    await new Promise((r) => { s.once('listening', r); });
    const base = `http://127.0.0.1:${s.address().port}`;
    const c = async (p) => classify(await probe(base + p), base + p);
    try {
        for (const [p, want] of Object.entries({ '/ok': 'ok', '/nohead': 'ok', '/moved': 'moved_permanently', '/temp': 'ok', '/chain': 'redirect_chain', '/home': 'redirects_to_home', '/loop': 'broken', '/deny': 'unverified', '/none': 'broken' })) assert.equal(await c(p), want, p);
    } finally { s.close(); }
});
