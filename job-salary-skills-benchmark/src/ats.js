// Readers for the public job board APIs of Greenhouse, Lever and Ashby.
// These endpoints need no login and exist so that published jobs can be shown on other sites.
// This file is copied into every actor that needs it, because each folder is built on its own.
const UA = 'job-board-reader/1.0 (Apify Actor)';
export const SOURCES = ['greenhouse', 'lever', 'ashby'];

const API = {
    greenhouse: (s) => `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(s)}/jobs`,
    lever: (s) => `https://api.lever.co/v0/postings/${encodeURIComponent(s)}?mode=json`,
    ashby: (s) => `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(s)}?includeCompensation=true`,
};

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** GET JSON. Returns null on 404, throws on other failures after 3 tries. */
export async function getJson(url) {
    let last;
    for (let i = 0; i < 3; i++) {
        if (i) await sleep(1000 * 2 ** i);
        try {
            const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(60000) });
            if (res.status === 404) return null;
            if (res.ok) return await res.json();
            last = new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
            if (res.status < 500 && res.status !== 429) break;
        } catch (e) { last = e; }
    }
    throw last;
}

export function decodeEntities(s) {
    const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', pound: '£', euro: '€' };
    return String(s ?? '').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => {
        if (e[0] === '#') {
            const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
            return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
        }
        return named[e.toLowerCase()] ?? m;
    });
}

export function htmlToText(html) {
    return decodeEntities(String(html ?? '').replace(/<(br|\/p|\/li|\/div|\/h\d)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' '))
        .replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
}

const PER = { year: 1, month: 12, week: 52, day: 260, hour: 2080 };
export function toSalary(min, max, currency, interval) {
    if (!(min > 0) || !(max >= min) || !currency) return null;
    const per = Object.keys(PER).find((p) => String(interval).toLowerCase().includes(p));
    if (!per) return null;
    return { min, max, currency, interval: per, annualMin: Math.round(min * PER[per]), annualMax: Math.round(max * PER[per]) };
}

/** Salary range in job text such as "$140,000—$348,000 USD". A bare "$" without a currency code is only read as USD for US jobs. */
export function salaryFromText(text, location) {
    const re = /(US\$|CA\$|C\$|A\$|\$|£|€)\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?([kK])?\s*(?:-|–|—|to)\s*(?:US\$|CA\$|C\$|A\$|\$|£|€)?\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?([kK])?\s*(USD|CAD|AUD|SGD|NZD|GBP|EUR)?/g;
    for (const m of String(text).matchAll(re)) {
        const num = (s) => Number(s.replaceAll(',', ''));
        const k = m[3] || m[5];
        const min = num(m[2]) * (k ? 1000 : 1);
        const max = num(m[4]) * (k ? 1000 : 1);
        const symbol = { 'US$': 'USD', 'CA$': 'CAD', C$: 'CAD', A$: 'AUD', '£': 'GBP', '€': 'EUR' }[m[1]];
        const currency = m[6] ?? symbol ?? (isUs(location) ? 'USD' : null);
        if (max > min * 4) continue;
        const near = text.slice(m.index, m.index + m[0].length + 40).toLowerCase();
        if (min >= 20000 && max <= 2000000) return toSalary(min, max, currency, 'year');
        if (min >= 7 && max <= 500 && /hour|\/ ?hr/.test(near)) return toSalary(min, max, currency, 'hour');
    }
    return null;
}

const STATES = 'AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY';
const US_RE = new RegExp(`\\b(United States|USA|U\\.S\\.|US)\\b|, ?(${STATES})\\b|\\b(San Francisco|New York|Seattle|Chicago|Boston|Austin|Los Angeles)\\b`);
export const isUs = (loc) => US_RE.test(String(loc ?? ''));

export function seniority(title) {
    const t = String(title).toLowerCase();
    if (/\b(intern|internship|apprentice|working student)\b/.test(t)) return 'intern';
    if (/\b(chief|c[etfo]o|vp|vice president|head of|director)\b/.test(t)) return 'director_plus';
    if (/\b(staff|principal|distinguished|lead)\b/.test(t)) return 'staff_lead';
    if (/\b(manager|mgr)\b/.test(t)) return 'manager';
    if (/\b(senior|sr\.?|iii|iv)(?=\W|$)/.test(t)) return 'senior';
    if (/\b(junior|jr\.?|graduate|new grad|entry|associate)(?=\W|$)/.test(t)) return 'junior';
    return 'not_stated';
}

// Lever and Ashby give no company name, only the address part. Names that plain capitals get wrong are listed.
const NAMES = { openai: 'OpenAI', elevenlabs: 'ElevenLabs', langchain: 'LangChain', posthog: 'PostHog', deepl: 'DeepL', livekit: 'LiveKit', blablacar: 'BlaBlaCar', matchgroup: 'Match Group', theathletic: 'The Athletic', eightsleep: 'Eight Sleep', octoenergy: 'Octopus Energy', crypto: 'Crypto.com', 'trm-labs': 'TRM Labs' };
export const companyName = (slug) => NAMES[slug.toLowerCase()] ?? (/[A-Z]/.test(slug) ? slug : slug.split(/[-_]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' '));

const iso = (d) => { const t = new Date(d); return d && !Number.isNaN(t.getTime()) ? t.toISOString() : null; };
const centsRange = (r) => (r ? toSalary(r.min_cents / 100, r.max_cents / 100, r.currency_type, /hour/i.test(r.title ?? '') || r.max_cents < 100000 ? 'hour' : 'year') : null);

const MAP = {
    greenhouse: (j, slug) => {
        const text = htmlToText(decodeEntities(j.content));
        const location = j.location?.name ?? null;
        return {
            id: String(j.id), title: j.title?.trim(), department: j.departments?.[0]?.name?.trim() || null, location,
            remote: /remote/i.test(location ?? ''), publishedAt: iso(j.first_published ?? j.updated_at), url: j.absolute_url,
            company: j.company_name?.replace(/ (job board|careers)$/i, '').trim() || companyName(slug), salary: centsRange(j.pay_input_ranges?.[0]) ?? salaryFromText(text, location), text,
        };
    },
    lever: (j, slug) => {
        const text = [j.descriptionPlain, ...(j.lists ?? []).map((l) => `${l.text}\n${htmlToText(l.content)}`), j.additionalPlain, j.salaryDescriptionPlain].filter(Boolean).join('\n');
        const location = j.categories?.allLocations?.join(' • ') || j.categories?.location || null;
        const r = j.salaryRange;
        return {
            id: j.id, title: j.text?.trim(), department: (j.categories?.department ?? j.categories?.team)?.trim() || null, location,
            remote: j.workplaceType === 'remote' || /remote/i.test(location ?? ''), publishedAt: iso(j.createdAt), url: j.hostedUrl,
            company: companyName(slug), salary: (r && toSalary(r.min, r.max, r.currency, r.interval)) || salaryFromText(text, j.country === 'US' ? 'US' : location), text,
        };
    },
    ashby: (j, slug) => {
        const text = j.descriptionPlain ?? htmlToText(j.descriptionHtml);
        const country = j.address?.postalAddress?.addressCountry;
        const location = [j.location, ...(j.secondaryLocations ?? []).map((l) => l.location)].filter(Boolean).join(' • ') || null;
        const s = j.compensation?.summaryComponents?.find((c) => c.compensationType === 'Salary');
        return {
            id: j.id, title: j.title?.trim(), department: (j.department ?? j.team)?.trim() || null, location,
            remote: j.isRemote === true || j.workplaceType === 'Remote', publishedAt: iso(j.publishedAt), url: j.jobUrl,
            company: companyName(slug), salary: (s && toSalary(s.minValue, s.maxValue, s.currencyCode, s.interval)) || salaryFromText(text, `${location} ${country ?? ''}`), text,
        };
    },
};

/** All open jobs of one board. Returns null when the board does not exist. */
export async function fetchBoard(source, slug, { content = true } = {}) {
    const data = await getJson(API[source](slug) + (source === 'greenhouse' && content ? '?content=true' : ''));
    if (!data) return null;
    const jobs = (source === 'lever' ? data : data.jobs) ?? [];
    return jobs.filter((j) => j.isListed !== false).map((j) => ({ source, board: slug, ...MAP[source](j, slug) }));
}

/** One Greenhouse job with its structured pay range. */
export async function fetchGreenhouseJob(slug, id) {
    const j = await getJson(`${API.greenhouse(slug)}/${encodeURIComponent(id)}?pay_transparency=true`);
    return j && { source: 'greenhouse', board: slug, ...MAP.greenhouse(j, slug) };
}

/** Finds job board links in a page or a URL. */
export function findBoards(html) {
    const s = decodeEntities(html).replaceAll('\\/', '/');
    const found = new Map();
    const add = (source, slug) => {
        const v = decodeURIComponent(slug).toLowerCase();
        if (!['embed', 'v1', 'boards', 'job_board', 'jobs', 'api'].includes(v)) found.set(`${source}:${v}`, { source, slug: v });
    };
    for (const m of s.matchAll(/(?:job-)?boards\.greenhouse\.io\/embed\/job_board(?:\/js)?\?for=([\w-]+)/gi)) add('greenhouse', m[1]);
    for (const m of s.matchAll(/(?:job-)?boards\.greenhouse\.io\/([\w-]+)/gi)) add('greenhouse', m[1]);
    for (const m of s.matchAll(/boards-api\.greenhouse\.io\/v1\/boards\/([\w-]+)/gi)) add('greenhouse', m[1]);
    for (const m of s.matchAll(/(?:jobs|api)\.lever\.co\/(?:v0\/postings\/)?([\w-]+)/gi)) add('lever', m[1]);
    for (const m of s.matchAll(/(?:jobs\.ashbyhq\.com|api\.ashbyhq\.com\/posting-api\/job-board)\/([\w.%-]+)/gi)) add('ashby', m[1]);
    return [...found.values()];
}

/** Reads "https://jobs.lever.co/acme", "lever:acme" or plain "acme" (tried on all three systems). */
export function parseBoardInput(value) {
    const v = String(value).trim();
    const p = v.match(/^(greenhouse|lever|ashby):([\w.-]+)$/i);
    if (p) return [{ source: p[1].toLowerCase(), slug: p[2] }];
    const linked = findBoards(v);
    if (linked.length) return linked;
    return /^[\w.-]+$/.test(v) ? SOURCES.map((source) => ({ source, slug: v })) : [];
}

/** Runs fn over items with limited parallelism. */
export async function pool(items, size, fn) {
    const queue = [...items.entries()];
    const out = new Array(items.length);
    await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
        for (let e = queue.shift(); e; e = queue.shift()) out[e[0]] = await fn(e[1], e[0]);
    }));
    return out;
}
