import { seniority } from './ats.js';

const DAY = 864e5;
const brief = ({ id, title, department, location, remote, salary, publishedAt, url }) => ({ id, title, department, location, remote, salary, publishedAt, url });
const tally = (jobs, f) => jobs.reduce((o, j) => { const k = f(j) ?? 'Unspecified'; o[k] = (o[k] ?? 0) + 1; return o; }, {});

/** What the next run needs to know about this one. */
export const toState = (jobs, at) => ({ checkedAt: at, jobs: Object.fromEntries(jobs.map((j) => [`${j.source}:${j.id}`, { title: j.title, department: j.department, location: j.location, publishedAt: j.publishedAt, url: j.url, min: j.salary?.annualMin ?? null, max: j.salary?.annualMax ?? null, currency: j.salary?.currency ?? null }])) });

export function compare(jobs, previous, now = new Date(), listLimit = 200) {
    const age = (j) => (j.publishedAt ? (now - new Date(j.publishedAt)) / DAY : Infinity);
    const within = (a, b) => jobs.filter((j) => age(j) > a && age(j) <= b).length;
    const old = previous?.jobs ?? null;
    const keys = new Set(jobs.map((j) => `${j.source}:${j.id}`));
    const opened = old ? jobs.filter((j) => !old[`${j.source}:${j.id}`]) : jobs.filter((j) => age(j) <= 7);
    const closed = old ? Object.entries(old).filter(([k]) => !keys.has(k)).map(([k, j]) => ({ id: k.split(':').slice(1).join(':'), title: j.title, department: j.department, location: j.location, url: j.url, publishedAt: j.publishedAt, daysOpen: j.publishedAt ? Math.round((now - new Date(j.publishedAt)) / DAY) : null })) : [];
    const payChanges = old ? jobs.flatMap((j) => {
        const o = old[`${j.source}:${j.id}`];
        const s = j.salary;
        return o?.min && s && o.currency === s.currency && (o.min !== s.annualMin || o.max !== s.annualMax) ? [{ id: j.id, title: j.title, url: j.url, currency: s.currency, before: [o.min, o.max], after: [s.annualMin, s.annualMax] }] : [];
    }) : [];
    const deptNow = tally(jobs, (j) => j.department);
    const deptOld = old ? tally(Object.values(old), (j) => j.department) : {};
    const departments = [...new Set([...Object.keys(deptNow), ...Object.keys(deptOld)])].map((name) => ({ name, openJobs: deptNow[name] ?? 0, change: old ? (deptNow[name] ?? 0) - (deptOld[name] ?? 0) : null })).sort((a, b) => b.openJobs - a.openJobs || a.name.localeCompare(b.name));
    const change = old ? jobs.length - Object.keys(old).length : null;
    return {
        isFirstCheck: !old, previousCheckAt: previous?.checkedAt ?? null,
        openJobs: jobs.length, openJobsChange: change, trend: change === null ? null : change > 0 ? 'growing' : change < 0 ? 'shrinking' : 'flat',
        postedLast7Days: within(-1, 7), postedLast30Days: within(-1, 30), posted31To60DaysAgoStillOpen: within(30, 60), openOver90Days: jobs.filter((j) => age(j) > 90 && age(j) < Infinity).length,
        newJobsCount: opened.length, newJobsMeaning: old ? 'opened since the previous check' : 'posted in the last 7 days', closedJobsCount: old ? closed.length : null,
        jobsWithPay: jobs.filter((j) => j.salary).length, remoteJobs: jobs.filter((j) => j.remote).length, bySeniority: tally(jobs, (j) => seniority(j.title)),
        departments, newJobs: opened.sort((a, b) => age(a) - age(b)).slice(0, listLimit).map(brief), closedJobs: closed.slice(0, listLimit), payChanges: payChanges.slice(0, listLimit),
    };
}
