import { promises as dns } from 'node:dns';
import { Actor, log } from 'apify';
import { fetchBoard, findBoards, parseBoardInput, pool, SOURCES } from './ats.js';
import { countTools } from './tools.js';
import { BOT, getPage, isAllowed, loadRobots, normalizeUrl } from './web.js';
import { baseDomain, detectTech, hiringSummary, parsePage, pickPages, readDns } from './profile.js';

async function readBoards(boards) {
    const results = await Promise.all(boards.map((b) => fetchBoard(b.source, b.slug).then((jobs) => jobs && { ...b, jobs }).catch((e) => { log.warning(`${b.source}/${b.slug}: ${e.message}`); return null; })));
    return results.filter((r) => r?.jobs.length);
}

async function profile(site, { includeHiring }) {
    const url = normalizeUrl(site.url);
    if (!url) throw new Error('not a valid website address');
    const { origin, hostname } = new URL(url);
    const domain = baseDomain(hostname);
    const robots = await loadRobots(origin);
    if (robots.unreachable) throw new Error('website could not be reached');
    const allowed = (u) => { const x = new URL(u); return x.origin !== origin || isAllowed(robots, BOT, x.pathname + x.search); };
    if (!allowed(url)) throw new Error('robots.txt of the site does not allow this page');
    const home = await getPage(url);
    if (!home.ok) throw new Error(home.error ?? `HTTP ${home.status}`);

    const first = parsePage(home.body, home.url, domain);
    const pages = [{ ...home, data: first }];
    for (const link of pickPages(first.links, domain)) {
        if (!allowed(link)) continue;
        const p = await getPage(link);
        if (p.ok) pages.push({ ...p, data: parsePage(p.body, p.url, domain) });
    }
    const merged = (f) => [...new Set(pages.flatMap((p) => p.data[f]))];
    const firstOf = (f) => pages.map((p) => p.data[f]).find(Boolean) ?? null;

    const [mx, txt] = await Promise.all([dns.resolveMx(domain).catch(() => []), dns.resolveTxt(domain).catch(() => [])]);
    const mail = readDns({ mx, txt });
    const tech = new Map(pages.flatMap((p) => detectTech(p.body, p.headers)).map((t) => [t.name, t]));

    let hiring = null;
    if (includeHiring) {
        let match = 'given';
        let boards = site.jobBoard ? await readBoards(parseBoardInput(site.jobBoard)) : [];
        if (!boards.length) {
            match = 'linked_from_website';
            boards = await readBoards(findBoards(pages.map((p) => `${p.url}\n${p.body}`).join('\n')).slice(0, 4));
        }
        if (!boards.length) {
            // Boards named like the domain only count when their job ads mention the company's own domain.
            match = 'name_match_confirmed_by_domain';
            const slug = domain.split('.')[0];
            const re = new RegExp(`(?<![\\w-])${domain.replaceAll('.', '\\.')}(?![\\w-]|\\.\\w)`, 'i');
            boards = (await readBoards(SOURCES.map((source) => ({ source, slug })))).filter((b) => b.jobs.some((j) => re.test(j.text)));
        }
        if (boards.length) {
            const jobs = boards.flatMap((b) => b.jobs);
            hiring = { match, jobBoards: boards.map((b) => `${b.source}:${b.slug}`), ...hiringSummary(jobs, countTools(jobs, [domain.split('.')[0], jobs[0].company])) };
        }
    }
    return {
        input: site.url, domain, website: home.url, companyName: firstOf('orgName') ?? firstOf('siteName') ?? null, title: first.title, description: first.description, language: first.language,
        emails: merged('emails'), personalEmailsOmitted: pages.reduce((n, p) => Math.max(n, p.data.omitted), 0), phones: merged('phones').slice(0, 10), address: firstOf('address'),
        socialProfiles: Object.assign({}, ...pages.map((p) => p.data.socials).reverse()),
        canReceiveEmail: mail.canReceiveEmail, emailProvider: mail.emailProvider, mailServers: mail.mailServers, servicesInDns: mail.services,
        websiteTechnologies: [...tech.values()], runsAds: [...tech.values()].some((t) => t.category === 'advertising'),
        isHiring: hiring ? true : null, hiring, pagesRead: pages.map((p) => p.url), checkedAt: new Date().toISOString(),
    };
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const boards = input.jobBoards ?? {};
const seen = new Set();
const sites = (input.websites ?? []).map((s) => String(typeof s === 'string' ? s : s?.url ?? '').trim()).filter((s) => s && !seen.has(s) && seen.add(s)).map((url) => ({ url, jobBoard: boards[url] }));
if (!sites.length) throw new Error('Add at least one website, for example "gitlab.com".');
const failed = [];
let saved = 0;
await pool(sites, 5, async (site) => {
    try {
        await Actor.pushData(await profile(site, { includeHiring: input.includeHiring !== false }));
        saved++;
        log.info(`${site.url}: saved`);
    } catch (e) {
        failed.push({ website: site.url, reason: e.message });
        log.warning(`${site.url}: ${e.message} (not charged)`);
    }
});
await Actor.setValue('FAILED', failed);
const summary = `${saved} companies saved, ${failed.length} failed (listed in the FAILED record, not charged).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
