import { Actor, log } from 'apify';
import { seniority } from './ats.js';
import { levelFor, score, skillsIn, yearsIn } from './match.js';
import { boardList, findJobs, withDetails } from './search.js';
import { countTools } from './tools.js';

const MAX_COMPARED = 800;
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const maxItems = Math.min(Number(input.maxItems ?? 50), 5000);
const minPay = Number(input.minAnnualPay ?? 0);
const currency = String(input.currency ?? 'USD');
const wantedSkills = (input.skills ?? []).map((s) => String(s).toLowerCase().trim()).filter(Boolean);

const resumeText = String(input.resumeText ?? '').trim();
let resume = null;
if (resumeText) {
    const skills = skillsIn(resumeText);
    if (!skills.length) throw new Error('No known software or skill was found in the resume text. Name some, for example Python, SQL or AWS, or leave the field empty.');
    const years = input.yearsOfExperience ?? (yearsIn(resumeText) ? Math.max(...yearsIn(resumeText)) : null);
    resume = { skills, years, level: levelFor(years) };
    log.info(`Resume: ${skills.length} known skills. Years of experience: ${years ?? 'not found'}.`);
}

const filters = { titles: input.jobTitles ?? [], location: input.location, remoteOnly: input.remoteOnly, postedWithinDays: input.postedWithinDays, levels: input.levels ?? [] };
const { jobs, read } = await findJobs(boardList(input), filters, log);
log.info(`${read} job boards read, ${jobs.length} jobs match title, place and date`);

async function* detailedJobs(list) {
    for (let i = 0; i < list.length; i += 40) {
        const batch = await withDetails(list.slice(i, i + 40), log);
        yield batch.map((j) => ({ ...j, tools: countTools([j]).map((t) => t.name) }))
            .filter((j) => (!minPay || (j.salary?.currency === currency && j.salary.annualMax >= minPay)) && (!input.onlyWithPay || j.salary)
                && wantedSkills.every((s) => j.tools.some((t) => t.toLowerCase() === s) || j.text.toLowerCase().includes(s)));
    }
}
const toRow = (j, match) => ({ ...(match ? { matchScore: match.matchScore, matchedSkills: match.matchedSkills, missingSkills: match.missingSkills, yearsAsked: match.yearsAsked } : {}), title: j.title, company: j.company, location: j.location, remote: j.remote, level: seniority(j.title), department: j.department, salary: j.salary, skills: j.tools, publishedAt: j.publishedAt, url: j.url, jobBoard: `${j.source}:${j.board}`, jobId: j.id, ...(input.includeDescription ? { description: j.text } : {}) });

let summary;
if (resume) {
    // The best match is known only after all jobs are compared.
    if (jobs.length > MAX_COMPARED) log.warning(`${jobs.length} jobs found. The newest ${MAX_COMPARED} are compared.`);
    let compared = 0;
    const rows = [];
    for await (const batch of detailedJobs(jobs.slice(0, MAX_COMPARED))) {
        compared += batch.length;
        rows.push(...batch.map((j) => toRow(j, score(j, resume))).filter((r) => r.matchedSkills.length && r.matchScore >= Number(input.minScore ?? 30)));
    }
    rows.sort((a, b) => b.matchScore - a.matchScore || String(b.publishedAt).localeCompare(String(a.publishedAt)));
    const best = rows.slice(0, maxItems);
    if (best.length) await Actor.pushData(best);
    const missing = {};
    for (const s of best.flatMap((r) => r.missingSkills)) missing[s] = (missing[s] ?? 0) + 1;
    await Actor.setValue('SKILL_GAPS', { skillsFound: resume.skills, yearsOfExperience: resume.years, jobsCompared: compared, mostRequestedMissingSkills: Object.entries(missing).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([name, jobCount]) => ({ name, jobCount })) });
    summary = best.length ? `${best.length} matching jobs saved, ${compared} compared from ${read} job boards.` : `None of the ${compared} compared jobs fits the resume and the filters (${read} job boards read).`;
} else {
    let saved = 0;
    for await (const batch of detailedJobs(jobs)) {
        const rows = batch.slice(0, maxItems - saved).map((j) => toRow(j));
        if (rows.length) await Actor.pushData(rows);
        saved += rows.length;
        if (saved >= maxItems) break;
    }
    summary = saved ? `${saved} jobs saved from ${read} job boards.` : `No open job matches these filters (${read} job boards read).`;
}
log.info(summary);
await Actor.exit({ statusMessage: summary });
