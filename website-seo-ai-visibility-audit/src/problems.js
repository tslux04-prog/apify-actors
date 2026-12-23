import { classify, probeAll, refsIn } from './links.js';

const ADVICE = { broken: 'Remove the link or point it to a working page.', redirects_to_home: 'The target page is gone and visitors land on the start page. Link to a better page.', redirect_chain: 'Link straight to the final address.', moved_permanently: 'Update the link to the new address.', invalid: 'The address is not valid. Fix it.' };
const SEVERITY = { broken: 'high', invalid: 'high', redirects_to_home: 'medium', redirect_chain: 'low', moved_permanently: 'low' };
const RANK = { high: 0, medium: 1, low: 2 };

/** Collects the links of all pages first, so that an address used on many pages is tested once. */
export function linkCollector({ checkExternal, includeRedirects }) {
    const refs = new Map();
    let host;
    return {
        add(html, pageUrl) {
            host ??= new URL(pageUrl).host;
            for (const r of refsIn(html, pageUrl)) {
                if (!r.invalid && !checkExternal && new URL(r.url).host !== host) continue;
                if (!refs.has(r.url)) refs.set(r.url, { ...r, pages: new Map() });
                const e = refs.get(r.url);
                if (!e.pages.has(pageUrl)) e.pages.set(pageUrl, r.text);
            }
        },
        async test() {
            const urls = [...refs.values()].filter((r) => !r.invalid).map((r) => r.url);
            const results = await probeAll(urls);
            const count = { ok: 0, unverified: 0 };
            const problems = [];
            const unverified = [];
            for (const r of refs.values()) {
                const res = r.invalid ? null : results.get(r.url);
                const problem = r.invalid ? 'invalid' : classify(res, r.url);
                count[problem] = (count[problem] ?? 0) + 1;
                if (problem === 'unverified') unverified.push({ url: r.url, status: res.status || null, error: res.error ?? null });
                if (!SEVERITY[problem] || (!includeRedirects && SEVERITY[problem] === 'low')) continue;
                problems.push({ problem, severity: SEVERITY[problem], url: r.url, element: r.type, internal: r.invalid ? null : new URL(r.url).host === host, httpStatus: res?.status || null, error: res?.error ?? null, finalUrl: res?.hops.length ? res.finalUrl : null, redirectHops: res?.hops.length ?? 0, pages: r.pages, advice: ADVICE[problem] });
            }
            problems.sort((a, b) => RANK[a.severity] - RANK[b.severity] || b.pages.size - a.pages.size);
            return { checked: urls.length, count, unverified, problems };
        },
    };
}

export const problemsOn = (problems, pageUrl) => problems.filter((p) => p.pages.has(pageUrl)).map((p) => ({ problem: p.problem, severity: p.severity, url: p.url, linkText: p.pages.get(pageUrl), element: p.element, httpStatus: p.httpStatus, finalUrl: p.finalUrl, advice: p.advice }));

export const problemRow = (site, { pages, advice, ...p }) => ({ type: 'problem', site, ...p, foundOnPages: pages.size, examples: [...pages].slice(0, 10).map(([page, text]) => ({ page, linkText: text })), advice });
