// Polite page loading: obeys robots.txt, limits size and time.
export const UA = 'Mozilla/5.0 (compatible; SiteProfileBot/1.0; Apify Actor)';
export const BOT = 'SiteProfileBot';
const MAX_BYTES = 5_000_000;

export function normalizeUrl(input) {
    const s = String(input ?? '').trim();
    if (!s) return null;
    try {
        const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
        if (!u.hostname.includes('.') && u.hostname !== 'localhost') return null;
        u.hash = '';
        return u.href;
    } catch { return null; }
}

/** GET a page. Never throws: failures come back in `error`. */
export async function getPage(url, { accept = 'text/html,*/*;q=0.5', timeout = 20000 } = {}) {
    const t0 = Date.now();
    try {
        const res = await fetch(url, { headers: { 'user-agent': UA, accept, 'accept-language': 'en;q=0.9,*;q=0.5' }, redirect: 'follow', signal: AbortSignal.timeout(timeout) });
        const responseMs = Date.now() - t0;
        const chunks = [];
        let bytes = 0;
        for await (const c of res.body ?? []) {
            chunks.push(c);
            bytes += c.length;
            if (bytes > MAX_BYTES) break;
        }
        return { url: res.url || url, status: res.status, ok: res.ok, headers: Object.fromEntries(res.headers), responseMs, bytes, redirected: res.redirected, body: Buffer.concat(chunks).toString('utf8') };
    } catch (e) {
        return { url, status: 0, ok: false, headers: {}, responseMs: Date.now() - t0, bytes: 0, body: '', error: e.cause?.code || (e.name === 'TimeoutError' ? 'timeout' : e.cause?.message || e.message) };
    }
}

export function parseRobots(text) {
    const groups = [];
    const sitemaps = [];
    let cur = null;
    let lastWasAgent = false;
    for (const raw of String(text ?? '').split(/\r?\n/)) {
        const m = raw.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
        if (!m) continue;
        const k = m[1].toLowerCase();
        if (k === 'sitemap') { sitemaps.push(m[2]); continue; }
        if (k === 'user-agent') {
            if (!lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
            cur.agents.push(m[2].toLowerCase());
            lastWasAgent = true;
            continue;
        }
        lastWasAgent = false;
        if (cur && (k === 'allow' || k === 'disallow') && m[2]) cur.rules.push({ allow: k === 'allow', path: m[2] });
    }
    return { groups, sitemaps };
}

/** RFC 9309: groups naming the bot win over "*", the longest matching rule wins, allow wins ties. */
export function isAllowed(robots, bot, path) {
    const name = bot.toLowerCase();
    let groups = robots.groups.filter((g) => g.agents.includes(name));
    if (!groups.length) groups = robots.groups.filter((g) => g.agents.includes('*'));
    let best = null;
    for (const r of groups.flatMap((g) => g.rules)) {
        const re = new RegExp(`^${r.path.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replace(/\$(?!$)/g, '\\$')}`);
        if (re.test(path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
    }
    return best ? best.allow : true;
}

export async function loadRobots(origin) {
    const r = await getPage(`${origin}/robots.txt`, { accept: 'text/plain', timeout: 10000 });
    const isText = r.ok && !/^\s*</.test(r.body);
    return { found: isText, unreachable: r.status === 0 || r.status >= 500, ...parseRobots(isText ? r.body : '') };
}
