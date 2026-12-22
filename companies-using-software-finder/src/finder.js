import { TOOLS } from './tools.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const flat = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Known names use the tested pattern. Others are matched as a whole word with the same upper and lower case. */
export function patternFor(name) {
    const known = [...TOOLS].find(([n]) => n.toLowerCase() === name.toLowerCase());
    return known ? { name: known[0], re: known[1] } : { name, re: new RegExp(`(?<![\\w])${esc(name)}(?![\\w])`) };
}

export function snippet(text, re, size = 110) {
    const m = re.exec(text);
    if (!m) return null;
    const from = Math.max(0, m.index - size);
    const to = Math.min(text.length, m.index + m[0].length + size);
    return `${from ? '…' : ''}${text.slice(from, to).replace(/\s+/g, ' ').trim()}${to < text.length ? '…' : ''}`;
}

/** One company's use of one product, or null. The maker of a product is left out: it names it in every ad. */
export function companyUse(jobs, { name, re }, { board, now = Date.now() }) {
    if ([board, jobs[0]?.company].some((c) => flat(c) === flat(name))) return null;
    const hits = jobs.filter((j) => re.test(j.text)).sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
    if (!hits.length) return null;
    const departments = Object.entries(hits.reduce((o, j) => { if (j.department) o[j.department] = (o[j.department] ?? 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, jobCount]) => ({ name: n, jobCount }));
    return {
        software: name, company: jobs[0].company, jobsNamingIt: hits.length, openJobs: jobs.length, sharePercent: Math.round((hits.length / jobs.length) * 1000) / 10,
        newAdsLast30Days: hits.filter((j) => j.publishedAt && now - new Date(j.publishedAt) <= 30 * 864e5).length, latestAdAt: hits[0].publishedAt, departments,
        evidence: hits.slice(0, 3).map((j) => ({ title: j.title, location: j.location, url: j.url, quote: snippet(j.text, re) })),
    };
}
