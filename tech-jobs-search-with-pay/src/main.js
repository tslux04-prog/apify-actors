import { Actor, log } from 'apify';
import { seniority } from './ats.js';
import { boardList, findJobs, withDetails } from './search.js';
import { countTools } from './tools.js';

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const filters = { titles: input.jobTitles ?? [], location: input.location, remoteOnly: input.remoteOnly, postedWithinDays: input.postedWithinDays, levels: input.levels ?? [] };
const maxItems = Math.min(Number(input.maxItems ?? 50), 5000);
const minPay = Number(input.minAnnualPay ?? 0);
const currency = String(input.currency ?? 'USD');
const skills = (input.skills ?? []).map((s) => String(s).toLowerCase().trim()).filter(Boolean);

const { jobs, read } = await findJobs(boardList(input), filters, log);
log.info(`${read} job boards read, ${jobs.length} jobs match title, place and date`);
let saved = 0;
for (let i = 0; i < jobs.length && saved < maxItems; i += 40) {
    const batch = await withDetails(jobs.slice(i, i + 40), log);
    const rows = batch.map((j) => ({ ...j, tools: countTools([j]).map((t) => t.name) }))
        .filter((j) => (!minPay || (j.salary?.currency === currency && j.salary.annualMax >= minPay)) && (!input.onlyWithPay || j.salary)
            && skills.every((s) => j.tools.some((t) => t.toLowerCase() === s) || j.text.toLowerCase().includes(s)))
        .slice(0, maxItems - saved)
        .map(({ text, board, source, ...j }) => ({ title: j.title, company: j.company, location: j.location, remote: j.remote, level: seniority(j.title), department: j.department, salary: j.salary, skills: j.tools, publishedAt: j.publishedAt, url: j.url, jobBoard: `${source}:${board}`, jobId: j.id, ...(input.includeDescription ? { description: text } : {}) }));
    if (rows.length) await Actor.pushData(rows);
    saved += rows.length;
}
const summary = saved ? `${saved} jobs saved from ${read} job boards.` : `No open job matches these filters (${read} job boards read).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
