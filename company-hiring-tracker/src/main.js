import { Actor, log } from 'apify';
import { fetchBoard, parseBoardInput, pool } from './ats.js';
import { countTools } from './tools.js';
import { compare, toState } from './tracker.js';

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const companies = [...new Set((input.companies ?? []).map((c) => String(c).trim()).filter(Boolean))];
if (!companies.length) throw new Error('Add at least one company job board, for example "greenhouse:gitlab" or "https://jobs.lever.co/palantir".');
const words = (input.titleKeywords ?? []).map((w) => String(w).toLowerCase().trim()).filter(Boolean);
const tracker = String(input.trackerName ?? 'default').toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'default';
const store = await Actor.openKeyValueStore(`hiring-tracker-${tracker}`);

const failed = [];
let saved = 0;
await pool(companies, 4, async (company) => {
    try {
        const candidates = parseBoardInput(company);
        if (!candidates.length) throw new Error('not a supported job board (Greenhouse, Lever or Ashby)');
        const found = [];
        for (const c of candidates) {
            const jobs = await fetchBoard(c.source, c.slug);
            if (jobs) found.push({ ...c, jobs });
        }
        if (!found.length) throw new Error('no Greenhouse, Lever or Ashby board with this name');
        // A plain name can exist on several systems. Boards with jobs win over empty ones.
        const used = found.some((f) => f.jobs.length) ? found.filter((f) => f.jobs.length) : found;
        for (const { source, slug, jobs: all } of used) {
            const now = new Date();
            const key = `${source}.${slug}`.replace(/[^\w.-]/g, '-');
            const jobs = words.length ? all.filter((j) => words.some((w) => j.title.toLowerCase().includes(w))) : all;
            // The full board is remembered, so changing the title filter never looks like opened or closed jobs.
            const saveState = toState(all, now.toISOString());
            const before = await store.getValue(key);
            const prev = before && words.length ? { ...before, jobs: Object.fromEntries(Object.entries(before.jobs).filter(([, j]) => words.some((w) => j.title.toLowerCase().includes(w)))) } : before;
            const result = compare(jobs, prev, now);
            if (input.onlyChanges && before && !result.newJobsCount && !result.closedJobsCount && !result.payChanges.length) {
                log.info(`${company}: no change since ${before.checkedAt} (not charged)`);
            } else {
                await Actor.pushData({ company: all[0]?.company ?? slug, jobBoard: `${source}:${slug}`, ...result, toolsInJobAds: countTools(jobs, [slug, all[0]?.company ?? '']).slice(0, 20), checkedAt: now.toISOString() });
                saved++;
                log.info(`${company}: ${jobs.length} open, ${result.newJobsCount} new, ${result.closedJobsCount ?? 0} closed`);
            }
            await store.setValue(key, saveState);
        }
    } catch (e) {
        failed.push({ company, reason: e.message });
        log.warning(`${company}: ${e.message} (not charged)`);
    }
});
await Actor.setValue('FAILED', failed);
const summary = `${saved} company reports saved, ${failed.length} failed (listed in the FAILED record, not charged).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
