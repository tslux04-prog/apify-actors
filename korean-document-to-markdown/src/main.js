import { createHash } from 'node:crypto';
import { Actor, log } from 'apify';

// Parsing engine: kordoc (MIT, https://github.com/chrisryugj/kordoc). Keep it offline: no model downloads, no telemetry.
process.env.KORDOC_OFFLINE = '1';
const { parse, blocksToChunks } = await import('kordoc');

const DOWNLOAD_TIMEOUT_MS = 60_000;
const PARSE_TIMEOUT_MS = 120_000;
const MAX_INLINE_CHARS = 2_000_000; // bigger outputs go to the key-value store, dataset items have a size cap

async function download(url, maxBytes) {
    const res = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; korean-document-to-markdown/0.1)' },
    });
    if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
    const declared = Number(res.headers.get('content-length') ?? 0);
    if (declared > maxBytes) throw new Error(`File is ${(declared / 1e6).toFixed(1)} MB, over the ${maxBytes / 1e6} MB limit`);
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body) {
        size += chunk.length;
        if (size > maxBytes) throw new Error(`File is over the ${maxBytes / 1e6} MB limit`);
        chunks.push(chunk);
    }
    return { buffer: Buffer.concat(chunks), fileName: fileNameOf(res, url) };
}

function fileNameOf(res, url) {
    const cd = res.headers.get('content-disposition') ?? '';
    const star = cd.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/);
    if (star) { try { return decodeURIComponent(star[1].trim()); } catch { /* fall through */ } }
    const plain = cd.match(/filename\s*=\s*"?([^";]+)"?/);
    if (plain) {
        const raw = plain[1].trim();
        // Korean servers often send EUC-KR or raw UTF-8 bytes in this header
        try { return decodeURIComponent(raw); } catch { return Buffer.from(raw, 'latin1').toString('utf8'); }
    }
    try { return decodeURIComponent(new URL(res.url || url).pathname.split('/').pop() || '') || null; } catch { return null; }
}

function countTables(blocks) {
    return (blocks ?? []).filter((b) => b.type === 'table').length;
}

await Actor.init();
const input = (await Actor.getInput()) ?? {};
const urls = [...new Set((input.fileUrls ?? []).map((u) => String(u?.url ?? u).trim()).filter(Boolean))];
if (!urls.length) throw new Error('Add at least one document URL in "fileUrls".');
const outputFormat = input.outputFormat ?? 'markdown';
const tableFormat = input.tableFormat ?? 'gfm';
const maxBytes = Math.min(Number(input.maxFileSizeMb ?? 30), 100) * 1_000_000;

const options = {
    ocr: false,
    ...(tableFormat === 'gfm' ? { tableFormat: 'gfm' } : {}),
    ...(outputFormat === 'plain' ? { plain: true } : {}),
    ...(input.pages ? { pages: String(input.pages) } : {}),
    ...(input.password ? { password: String(input.password) } : {}),
};

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
// "Only new and changed": the hash of every converted file is kept in a named store of the user. Other output settings have their own memory.
const seenStore = input.onlyNew ? await Actor.openKeyValueStore('korean-document-seen') : null;
const seenKey = sha256(JSON.stringify([String(input.trackerName ?? '').trim(), outputFormat, tableFormat, input.pages ?? null])).slice(0, 24);
const seen = (await seenStore?.getValue(seenKey)) ?? {};
const affordable = () => Actor.getChargingManager().calculateMaxEventChargeCountWithinLimit('document-converted') ?? Infinity;

let ok = 0;
let unchanged = 0;
let failed = 0;
for (const [i, url] of urls.entries()) {
    if (affordable() <= 0) {
        log.warning(`The spending limit of this run is reached. ${urls.length - i} documents were not converted.`);
        break;
    }
    const row = { url, fileName: null, success: false, fileType: null, error: null };
    try {
        if (!/^https?:\/\//i.test(url)) throw new Error('Only http(s) URLs are supported');
        const { buffer, fileName } = await download(url, maxBytes);
        row.fileName = fileName;
        row.fileSizeBytes = buffer.length;
        row.contentHash = sha256(buffer);
        if (seenStore) {
            if (seen[url] === row.contentHash) {
                unchanged++;
                log.info(`[${i + 1}/${urls.length}] ${fileName ?? url}: unchanged, skipped`);
                continue;
            }
            row.changeType = seen[url] ? 'updated' : 'new';
        }
        const result = await parse(buffer, { ...options, signal: AbortSignal.timeout(PARSE_TIMEOUT_MS) });
        row.fileType = result.fileType ?? null;
        if (!result.success) throw new Error(`${result.code ? `${result.code}: ` : ''}${result.error}`);

        const md = (result.markdown ?? '').replace(/\n{3,}/g, '\n\n').trim();
        const meta = result.metadata ?? {};
        Object.assign(row, {
            success: true,
            title: meta.title || null,
            author: meta.author || null,
            createdAt: meta.createdAt || null,
            modifiedAt: meta.modifiedAt || null,
            pageCount: result.pageCount ?? meta.pageCount ?? null,
            tableCount: countTables(result.blocks),
            charCount: md.length,
            outline: (result.outline ?? []).map((o) => ({ level: o.level, text: o.text })),
        });
        if (outputFormat === 'chunks') {
            row.chunks = blocksToChunks(result.blocks ?? [], { ...(tableFormat === 'gfm' ? { tableFormat: 'gfm' } : {}) })
                .map((c) => ({ id: c.id, type: c.type, breadcrumb: c.breadcrumb, page: c.page ?? null, text: c.text }));
            row.chunkCount = row.chunks.length;
        } else {
            row.markdown = md;
        }
        const size = JSON.stringify(row).length;
        if (size > MAX_INLINE_CHARS) {
            const key = `document-${String(i + 1).padStart(4, '0')}`;
            const body = outputFormat === 'chunks' ? row.chunks : md;
            await Actor.setValue(key, body, outputFormat === 'chunks' ? {} : { contentType: 'text/markdown; charset=utf-8' });
            const store = await Actor.openKeyValueStore();
            row.outputUrl = store.getPublicUrl(key);
            delete row.markdown;
            delete row.chunks;
            row.note = 'Output too large for one dataset item, download it from outputUrl.';
        }
        row.warnings = [...new Set((result.warnings ?? []).map((w) => w.code))];
        await Actor.pushData(row);
        try { await Actor.charge({ eventName: 'document-converted' }); } catch (e) { log.debug(`charge skipped: ${e.message}`); }
        seen[url] = row.contentHash;
        ok++;
        log.info(`[${i + 1}/${urls.length}] ${row.fileType} ${row.fileName ?? url}: ${row.charCount} chars, ${row.tableCount} tables`);
    } catch (e) {
        failed++;
        row.error = e.name === 'TimeoutError' ? 'Timed out' : e.message;
        await Actor.pushData(row); // failures are listed but not charged
        log.warning(`[${i + 1}/${urls.length}] ${url}: ${row.error}`);
    }
}
await seenStore?.setValue(seenKey, seen);
const summary = `${ok} converted, ${failed} failed${seenStore ? `, ${unchanged} unchanged and skipped` : ''}.`;
log.info(summary);
await Actor.exit({ statusMessage: summary });
