import { Actor, log } from 'apify';
import { fetchBoard, pool } from './ats.js';
import { basicFilter, boardList } from './search.js';
import { countTools } from './tools.js';
import { companyUse, patternFor } from './finder.js';

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const wanted = [...new Set((input.software ?? []).map((s) => String(s).trim()).filter(Boolean))].slice(0, 20).map(patternFor);
if (!wanted.length) throw new Error('Add at least one software name, for example "Snowflake".');
const max = Math.min(Number(input.maxResults ?? 100), 5000);
const minJobs = Number(input.minJobsNamingIt ?? 1);

let read = 0;
const rows = (await pool(boardList(input), 5, async (b) => {
    try {
        const jobs = await fetchBoard(b.source, b.slug);
        if (!jobs?.length) return [];
        read++;
        const inPlace = jobs.filter((j) => basicFilter(j, { location: input.location }));
        if (!inPlace.length) return [];
        const uses = wanted.map((w) => companyUse(inPlace, w, { board: b.slug })).filter((u) => u && u.jobsNamingIt >= minJobs);
        if (!uses.length) return [];
        const other = countTools(inPlace, [b.slug, jobs[0].company]).slice(0, 15);
        return uses.map((u) => ({ ...u, otherSoftware: other.filter((t) => t.name !== u.software).map((t) => t.name), jobBoard: `${b.source}:${b.slug}` }));
    } catch (e) { log.warning(`${b.source}/${b.slug}: ${e.message}`); return []; }
})).flat().sort((a, b) => b.jobsNamingIt - a.jobsNamingIt).slice(0, max);
if (rows.length) await Actor.pushData(rows);
const summary = rows.length ? `${rows.length} company matches saved from ${read} companies.` : `No open job ad names this software (${read} companies read).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
