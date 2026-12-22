import { readFileSync } from 'node:fs';
import { Actor, log } from 'apify';
import { fetchBoard, fetchGreenhouseJob, parseBoardInput, pool } from './ats.js';
import { countTools } from './tools.js';
import { benchmark, locationMatches, titleMatches } from './benchmark.js';

const MAX_JOBS_PER_ROLE = 1000;

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const roles = [...new Set((input.roles ?? []).map((r) => String(r).trim()).filter(Boolean))].slice(0, 20);
if (!roles.length) throw new Error('Add at least one job title, for example "data engineer".');
const location = String(input.location ?? '').trim();
const currency = String(input.currency ?? 'USD').toUpperCase();

const seed = JSON.parse(readFileSync(new URL('./boards.json', import.meta.url)));
const own = (input.companyBoards ?? []).flatMap(parseBoardInput);
const boards = [...new Map([...(input.onlyMyBoards && own.length ? [] : Object.entries(seed).flatMap(([source, slugs]) => slugs.map((slug) => ({ source, slug })))), ...own].map((b) => [`${b.source}:${b.slug}`, b])).values()];

const wanted = (j) => roles.some((r) => titleMatches(j.title, r)) && locationMatches(j.location, location);
let failedBoards = 0;
let read = 0;
const matches = (await pool(boards, 8, async (b) => {
    try {
        const jobs = await fetchBoard(b.source, b.slug, { content: false });
        if (jobs) read++;
        return (jobs ?? []).filter(wanted);
    } catch (e) { failedBoards++; log.warning(`${b.source}/${b.slug}: ${e.message}`); return []; }
})).flat();
log.info(`${boards.length} job boards read, ${matches.length} matching jobs`);

// The same job can be listed once per city. Count it once per company.
const unique = new Map();
for (const j of matches) unique.set(`${j.board}|${j.title.toLowerCase()}|${j.source === 'greenhouse' ? '' : j.text?.length}`, j);
const perRole = roles.map((r) => [...unique.values()].filter((j) => titleMatches(j.title, r)).slice(0, MAX_JOBS_PER_ROLE));
const needed = [...new Set(perRole.flat())];
const details = new Map();
await pool(needed.filter((j) => j.source === 'greenhouse'), 8, async (j) => {
    try { details.set(j, await fetchGreenhouseJob(j.board, j.id)); } catch (e) { log.debug(`${j.url}: ${e.message}`); }
});

let saved = 0;
for (const [i, role] of roles.entries()) {
    const jobs = perRole[i].map((j) => details.get(j) ?? j);
    if (!jobs.length) { log.warning(`"${role}": no open jobs found (not charged)`); continue; }
    await Actor.pushData({ ...benchmark(role, jobs, { currency, countTools }), location: location || 'any', jobBoardsRead: read, jobBoardsFailed: failedBoards, checkedAt: new Date().toISOString() });
    saved++;
    log.info(`"${role}": ${jobs.length} jobs`);
}
const summary = `${saved} of ${roles.length} roles benchmarked from ${read} job boards.`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
