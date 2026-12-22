import { createHash } from 'node:crypto';
import { Actor, log } from 'apify';
import { chromium, devices } from 'playwright';
import { BOT, isAllowed, loadRobots, normalizeUrl } from './web.js';

const DEVICES = { desktop: { viewport: { width: 1440, height: 900 } }, laptop: { viewport: { width: 1280, height: 720 } }, tablet: devices['iPad (gen 7)'], mobile: devices['iPhone 13'] };
const MAX_HEIGHT = 15000;

async function capture(browser, url, device, { fullPage, format, delay }) {
    const { defaultBrowserType, ...options } = DEVICES[device];
    const context = await browser.newContext({ ...options, locale: 'en-US' });
    try {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
        page.on('dialog', (d) => d.dismiss().catch(() => {}));
        const failed = new Set();
        page.on('response', (r) => { if (r.status() >= 400 && r.url() !== url) failed.add(`${r.status()} ${r.url().slice(0, 200)}`); });
        const res = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
        await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
        if (fullPage) {
            // Scroll once so images that load late are in the picture.
            await page.evaluate(async (max) => { for (let y = 0; y < Math.min(document.body.scrollHeight, max); y += 700) { window.scrollTo(0, y); await new Promise((r) => { setTimeout(r, 80); }); } window.scrollTo(0, 0); }, MAX_HEIGHT);
        }
        await page.waitForTimeout(delay * 1000);
        const data = await page.evaluate(() => {
            const nav = performance.getEntriesByType('navigation')[0];
            const paint = performance.getEntriesByName('first-contentful-paint')[0];
            const meta = (n) => document.querySelector(`meta[name="${n}"],meta[property="${n}"]`)?.content?.trim() || null;
            return {
                title: document.title || null, description: meta('description'), h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.trim()).filter(Boolean).slice(0, 5), language: document.documentElement.lang || null, previewImage: meta('og:image'),
                pageHeight: document.documentElement.scrollHeight, widerThanScreen: document.documentElement.scrollWidth > window.innerWidth + 1,
                firstPaintMs: paint ? Math.round(paint.startTime) : null, loadMs: nav?.loadEventEnd ? Math.round(nav.loadEventEnd) : null, requests: performance.getEntriesByType('resource').length,
            };
        });
        const cut = fullPage && data.pageHeight > MAX_HEIGHT;
        const width = options.viewport.width;
        const image = await page.screenshot({ type: format, ...(format === 'jpeg' ? { quality: 80 } : {}), ...(cut ? { fullPage: true, clip: { x: 0, y: 0, width, height: MAX_HEIGHT } } : { fullPage }), animations: 'disabled', timeout: 60000 });
        return { image, row: { url: page.url(), status: res?.status() ?? null, device, viewport: options.viewport, ...data, screenshotCutAtHeight: cut ? MAX_HEIGHT : null, scriptErrors: errors.slice(0, 10), failedRequests: [...failed].slice(0, 20) } };
    } finally { await context.close(); }
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const urls = [...new Set((input.urls ?? []).map((s) => String(typeof s === 'string' ? s : s?.url ?? '').trim()).filter(Boolean))];
if (!urls.length) throw new Error('Add at least one page address.');
const wanted = (input.devices ?? ['desktop', 'mobile']).filter((d) => d in DEVICES);
if (!wanted.length) throw new Error('Choose at least one device.');
const format = input.format === 'png' ? 'png' : 'jpeg';
const options = { fullPage: input.fullPage !== false, format, delay: Math.min(Math.max(Number(input.delaySeconds ?? 1), 0), 20) };
const store = await Actor.openKeyValueStore();
const browser = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
const failed = [];
const robots = new Map();
let saved = 0;
const queue = urls.flatMap((u) => wanted.map((device) => ({ input: u, device })));
await Promise.all(Array.from({ length: Math.min(3, queue.length) }, async () => {
    for (let t = queue.shift(); t; t = queue.shift()) {
        try {
            const url = normalizeUrl(t.input);
            if (!url) throw new Error('not a valid address');
            const u = new URL(url);
            if (!robots.has(u.origin)) robots.set(u.origin, loadRobots(u.origin));
            if (!isAllowed(await robots.get(u.origin), BOT, u.pathname + u.search)) throw new Error('robots.txt of the site does not allow this page');
            const { image, row } = await capture(browser, url, t.device, options);
            const key = `${u.hostname}-${t.device}-${createHash('sha1').update(url).digest('hex').slice(0, 8)}.${format === 'jpeg' ? 'jpg' : 'png'}`;
            await store.setValue(key, image, { contentType: `image/${format}` });
            await Actor.pushData({ input: t.input, screenshotUrl: store.getPublicUrl(key), ...row, imageBytes: image.length, takenAt: new Date().toISOString() });
            saved++;
            log.info(`${t.input} (${t.device}): saved`);
        } catch (e) {
            const reason = e.message.split('\n')[0];
            failed.push({ url: t.input, device: t.device, reason });
            log.warning(`${t.input} (${t.device}): ${reason} (not charged)`);
        }
    }
}));
await browser.close();
await Actor.setValue('FAILED', failed);
const summary = `${saved} screenshots saved, ${failed.length} failed (listed in the FAILED record, not charged).`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
