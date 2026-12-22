// Finds open jobs on the built-in job boards. Greenhouse lists are read without texts first, and texts are loaded only for matches.
import { readFileSync } from 'node:fs';
import { fetchBoard, fetchGreenhouseJob, isUs, parseBoardInput, pool, seniority } from './ats.js';

const plain = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').trim();
export const titleMatches = (title, role) => plain(role) !== '' && ` ${plain(title)} `.includes(` ${plain(role)} `);
export function locationMatches(location, wanted) {
    const w = String(wanted ?? '').trim().toLowerCase();
    if (!w) return true;
    if (/^(us|usa|united states)$/.test(w)) return isUs(location);
    return String(location ?? '').toLowerCase().includes(w);
}

export function boardList({ companyBoards = [], onlyMyBoards = false }) {
    const seed = JSON.parse(readFileSync(new URL('./boards.json', import.meta.url)));
    const own = companyBoards.flatMap(parseBoardInput);
    const all = [...(onlyMyBoards && own.length ? [] : Object.entries(seed).flatMap(([source, slugs]) => slugs.map((slug) => ({ source, slug })))), ...own];
    return [...new Map(all.map((b) => [`${b.source}:${b.slug}`, b])).values()];
}

/** Filters that need only the list data. */
export function basicFilter(j, { titles = [], location, remoteOnly, postedWithinDays, levels = [] }, now = Date.now()) {
    return (!titles.length || titles.some((t) => titleMatches(j.title, t))) && locationMatches(j.location, location) && (!remoteOnly || j.remote)
        && (!postedWithinDays || (j.publishedAt && now - new Date(j.publishedAt) <= postedWithinDays * 864e5)) && (!levels.length || levels.includes(seniority(j.title)));
}

export async function findJobs(boards, filters, log) {
    let read = 0;
    const jobs = (await pool(boards, 8, async (b) => {
        try {
            const list = await fetchBoard(b.source, b.slug, { content: false });
            if (list) read++;
            return (list ?? []).filter((j) => basicFilter(j, filters));
        } catch (e) { log.warning(`${b.source}/${b.slug}: ${e.message}`); return []; }
    })).flat().sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
    return { jobs, read };
}

/** Adds text and pay to Greenhouse jobs. Jobs that closed in the meantime are dropped. */
export async function withDetails(jobs, log) {
    return (await pool(jobs, 8, async (j) => {
        if (j.source !== 'greenhouse') return j;
        try { return await fetchGreenhouseJob(j.board, j.id); } catch (e) { log.warning(`${j.url}: ${e.message}`); return null; }
    })).filter(Boolean);
}
