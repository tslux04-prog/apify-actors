import { isUs, seniority } from './ats.js';

export function quantile(sorted, q) {
    if (!sorted.length) return null;
    const p = (sorted.length - 1) * q;
    const lo = Math.floor(p);
    return Math.round(sorted[lo] + (sorted[Math.ceil(p)] - sorted[lo]) * (p - lo));
}
const plain = (s) => String(s).toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').trim();
/** The role must appear in the title as a phrase: "product manager" is not "Program Manager, Product". */
export const titleMatches = (title, role) => plain(role) !== '' && ` ${plain(title)} `.includes(` ${plain(role)} `);
/** Level words outside the role name. Otherwise every "product manager" would count as a manager. */
export const levelOf = (title, role) => seniority(` ${plain(title)} `.replace(` ${plain(role)} `, ' '));

export function locationMatches(location, wanted) {
    if (!wanted) return true;
    const w = wanted.trim().toLowerCase();
    if (/^(us|usa|united states)$/.test(w)) return isUs(location);
    return String(location ?? '').toLowerCase().includes(w);
}
const mid = (j) => (j.salary.annualMin + j.salary.annualMax) / 2;
export function payStats(jobs) {
    const m = jobs.map(mid).sort((a, b) => a - b);
    return { jobs: m.length, p25: quantile(m, 0.25), median: quantile(m, 0.5), p75: quantile(m, 0.75) };
}

export function benchmark(role, jobs, { currency, countTools }) {
    const paid = jobs.filter((j) => j.salary?.currency === currency);
    const companies = Object.entries(jobs.reduce((o, j) => { (o[j.company] ??= []).push(j); return o; }, {})).sort((a, b) => b[1].length - a[1].length);
    const levels = ['intern', 'junior', 'not_stated', 'senior', 'staff_lead', 'manager', 'director_plus'];
    const share = (n) => Math.round((n / jobs.length) * 1000) / 10;
    // One employer with many ads must not decide the result, so the median of company medians is given too.
    const companyMedians = Object.values(paid.reduce((o, j) => { (o[j.company] ??= []).push(mid(j)); return o; }, {})).map((v) => quantile(v.sort((a, b) => a - b), 0.5)).sort((a, b) => a - b);
    return {
        role, jobsFound: jobs.length, companies: companies.length, currency,
        annualPay: paid.length ? { ...payStats(paid), lowestOffered: Math.min(...paid.map((j) => j.salary.annualMin)), highestOffered: Math.max(...paid.map((j) => j.salary.annualMax)), medianOfCompanies: quantile(companyMedians, 0.5), companiesWithPay: companyMedians.length } : null,
        reliability: companyMedians.length >= 15 && paid.length >= 30 ? 'good' : companyMedians.length >= 5 && paid.length >= 10 ? 'fair' : 'low',
        payByLevel: Object.fromEntries(levels.map((l) => [l, payStats(paid.filter((j) => levelOf(j.title, role) === l))]).filter(([, s]) => s.jobs >= 5)),
        remoteSharePercent: share(jobs.filter((j) => j.remote).length),
        skills: countTools(jobs).slice(0, 30).map((t) => ({ ...t, sharePercent: share(t.jobCount) })),
        topCompanies: companies.slice(0, 15).map(([name, l]) => { const p = l.filter((j) => j.salary?.currency === currency); return { name, jobs: l.length, medianPay: p.length ? payStats(p).median : null }; }),
        exampleJobs: [...jobs].sort((a, b) => Number(Boolean(b.salary)) - Number(Boolean(a.salary)) || String(b.publishedAt).localeCompare(String(a.publishedAt))).slice(0, 10).map(({ title, company, location, salary, publishedAt, url }) => ({ title, company, location, salary, publishedAt, url })),
    };
}
