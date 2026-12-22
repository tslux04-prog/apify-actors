import * as cheerio from 'cheerio';
import { UA } from './web.js';

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
// Sites answer these to programs although the page works in a browser.
const UNSURE = new Set([401, 403, 405, 406, 408, 425, 429, 451, 503, 999]);

export function refsIn(html, base) {
    const $ = cheerio.load(html);
    const b = $('base[href]').attr('href');
    let root = base;
    try { if (b) root = new URL(b, base).href; } catch { /* ignore */ }
    const out = [];
    const add = (raw, type, text) => {
        const v = raw?.trim();
        if (!v || /^(mailto|tel|javascript|data|blob|sms|about):/i.test(v) || v.startsWith('#')) return;
        try { const u = new URL(v, root); u.hash = ''; if (/^https?:$/.test(u.protocol)) out.push({ url: u.href, type, text: text?.replace(/\s+/g, ' ').trim().slice(0, 100) || null }); } catch { out.push({ url: v, type, text: null, invalid: true }); }
    };
    $('a[href]').each((_, e) => add($(e).attr('href'), 'link', $(e).text() || $(e).find('img').attr('alt')));
    $('img[src]').each((_, e) => add($(e).attr('src'), 'image', $(e).attr('alt')));
    $('script[src]').each((_, e) => add($(e).attr('src'), 'script'));
    $('link[rel="stylesheet"][href]').each((_, e) => add($(e).attr('href'), 'stylesheet'));
    return out;
}

export function classify({ status, error, hops, finalUrl }, url) {
    if (error) return /ENOTFOUND|EAI_AGAIN/.test(error) ? 'broken' : error === 'too many redirects' ? 'broken' : 'unverified';
    if (UNSURE.has(status)) return 'unverified';
    if (status >= 400) return 'broken';
    if (hops.length) {
        const from = new URL(url);
        const to = new URL(finalUrl);
        // A deep link that lands on the start page has usually lost its target.
        if (from.pathname.length > 1 && to.pathname === '/' && from.hostname.replace(/^www\./, '') === to.hostname.replace(/^www\./, '')) return 'redirects_to_home';
        return hops.length > 1 ? 'redirect_chain' : hops[0].status === 301 || hops[0].status === 308 ? 'moved_permanently' : 'ok';
    }
    return 'ok';
}

/** Follows redirects one by one. HEAD first, GET when the server does not support HEAD. */
export async function probe(url) {
    const hops = [];
    let at = url;
    try {
        for (;;) {
            let res = await fetch(at, { method: 'HEAD', redirect: 'manual', headers: { 'user-agent': UA, accept: '*/*' }, signal: AbortSignal.timeout(15000) });
            if (res.status >= 400) {
                res = await fetch(at, { redirect: 'manual', headers: { 'user-agent': UA, accept: '*/*' }, signal: AbortSignal.timeout(20000) });
                await res.body?.cancel();
            }
            const next = res.headers.get('location');
            if (res.status < 300 || res.status >= 400 || !next) return { status: res.status, hops, finalUrl: at };
            hops.push({ url: at, status: res.status });
            if (hops.length > 10) return { status: res.status, hops, finalUrl: at, error: 'too many redirects' };
            at = new URL(next, at).href;
        }
    } catch (e) { return { status: 0, hops, finalUrl: at, error: e.cause?.code || (e.name === 'TimeoutError' ? 'timeout' : e.cause?.message || e.message) }; }
}

/** Checks many addresses, at most two at a time per host and with a short pause. */
export async function probeAll(urls, { total = 20, perHost = 2 } = {}) {
    const hosts = new Map();
    for (const u of urls) { const h = new URL(u).host; if (!hosts.has(h)) hosts.set(h, []); hosts.get(h).push(u); }
    const lanes = [...hosts.values()].flatMap((list) => { const q = [...list]; return Array.from({ length: Math.min(perHost, q.length) }, () => q); });
    const out = new Map();
    await Promise.all(Array.from({ length: Math.min(total, lanes.length) }, async () => {
        for (let q = lanes.shift(); q; q = lanes.shift()) for (let u = q.shift(); u; u = q.shift()) { out.set(u, await probe(u)); await sleep(100); }
    }));
    return out;
}
