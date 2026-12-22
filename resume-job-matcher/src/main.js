import { Actor, log } from 'apify';
import { boardList, findJobs, withDetails } from './search.js';
import { levelFor, score, skillsIn, yearsIn } from './match.js';

const MAX_COMPARED = 800;
await Actor.init();
const input = (await Actor.getInput()) ?? {};
const text = String(input.resumeText ?? '').trim();
const titles = (input.jobTitles ?? []).map((t) => String(t).trim()).filter(Boolean);
if (!titles.length) throw new Error('Add at least one job title to search for, for example "data engineer".');
const skills = [...new Set([...skillsIn(text), ...skillsIn((input.skills ?? []).join(', '))])];
if (!skills.length) throw new Error('No known software or skill was found. Paste the resume text or list skills, for example Python, SQL, AWS.');
const years = input.yearsOfExperience ?? (yearsIn(text) ? Math.max(...yearsIn(text)) : null);
const resume = { skills, years, level: levelFor(years) };
log.info(`Skills found: ${skills.join(', ')}. Years of experience: ${years ?? 'not found'}.`);

const { jobs, read } = await findJobs(boardList(input), { titles, location: input.location, remoteOnly: input.remoteOnly, postedWithinDays: input.postedWithinDays }, log);
if (jobs.length > MAX_COMPARED) log.warning(`${jobs.length} jobs found. The newest ${MAX_COMPARED} are compared.`);
const detailed = await withDetails(jobs.slice(0, MAX_COMPARED), log);
const rows = detailed.map((j) => ({ ...score(j, resume), title: j.title, company: j.company, location: j.location, remote: j.remote, salary: j.salary, publishedAt: j.publishedAt, url: j.url }))
    .filter((r) => r.matchedSkills.length && r.matchScore >= Number(input.minScore ?? 30)).sort((a, b) => b.matchScore - a.matchScore || String(b.publishedAt).localeCompare(String(a.publishedAt))).slice(0, Math.min(Number(input.maxItems ?? 25), 500));
if (rows.length) await Actor.pushData(rows);
const missing = Object.entries(rows.flatMap((r) => r.missingSkills).reduce((o, s) => { o[s] = (o[s] ?? 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([name, jobCount]) => ({ name, jobCount }));
await Actor.setValue('SKILL_GAPS', { skillsFound: skills, yearsOfExperience: years, jobsCompared: detailed.length, mostRequestedMissingSkills: missing });
const summary = `${rows.length} matching jobs saved, ${detailed.length} compared from ${read} job boards.`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
