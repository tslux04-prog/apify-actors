// "Only new and changed": remembers what earlier runs with the same filters saw, in a named key-value store of the user.
import { createHash } from 'node:crypto';
import { Actor, log } from 'apify';

const KEEP_DAYS = 200;
const PRICE_EVENT = 'apify-default-dataset-item';
const RUN_OPTIONS = ['onlyNew', 'trackerName', 'maxItems', 'maxPages'];

/** Runs with the same filters share one memory. The size of a run is not a filter. */
export function trackerKey(input, ignore = []) {
    const skip = new Set([...RUN_OPTIONS, ...ignore]);
    const filters = Object.entries(input).filter(([k, v]) => !skip.has(k) && v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)).sort(([a], [b]) => (a < b ? -1 : 1));
    return createHash('sha256').update(JSON.stringify([String(input.trackerName ?? '').trim(), filters])).digest('hex').slice(0, 24);
}

export class Tracker {
    /** id(row) names a record. A record is reported again when one of the `watch` fields changes. */
    constructor({ state, limit, id, watch = [], today = new Date().toISOString().slice(0, 10) }) {
        this.firstRun = !state;
        this.items = state?.items ?? {};
        this.groups = state?.groups ?? {};
        // Results can appear a few days after the opening date.
        this.lastDay = state?.savedAt ? new Date(Date.parse(state.savedAt) - 4 * 864e5).toISOString().slice(0, 10) : null;
        this.limit = limit;
        Object.assign(this, { id, watch, today });
        this.found = [];
        this.waiting = 0;
    }

    get room() { return this.limit - this.found.length; }

    #compare(memory, key, values) {
        const old = memory[key];
        if (!old) return { changeType: 'new' };
        // After an update of this Actor that watches other fields, old values cannot be compared.
        const changes = old[0].length === values.length ? values.flatMap((after, i) => (JSON.stringify(after) === JSON.stringify(old[0][i]) ? [] : [{ i, before: old[0][i], after }])) : [];
        if (changes.length) return { changeType: 'updated', changes };
        memory[key] = [values, this.today];
        return null;
    }

    /**
     * Returns the new and changed rows that still fit under the limit. On the first run the rest is remembered too,
     * so that the next run reports what is new since today. Later, rows that did not fit wait for the next run.
     */
    take(rows) {
        const out = [];
        for (const row of rows) {
            const key = String(this.id(row));
            const values = this.watch.map((f) => row[f] ?? null);
            const news = this.#compare(this.items, key, values);
            if (!news) continue;
            const fits = this.room - out.length > 0;
            if (fits || this.firstRun) this.items[key] = [values, this.today];
            if (fits) out.push({ changeType: this.firstRun ? 'first_run' : news.changeType, changes: (news.changes ?? []).map(({ i, ...c }) => ({ field: this.watch[i], ...c })), ...row });
            else this.waiting++;
        }
        return out;
    }

    save(rows) { this.found.push(...rows); }

    /**
     * Groups are records that need another request to read, for example a notice. `parts` are the entries of the group in
     * the list, for example its rounds. A group without a new part need not be read. Parts that left the list do not count.
     */
    isNewGroup(key, parts = []) {
        const old = this.groups[key];
        if (!old || parts.some((p) => !old[0].includes(p))) return true;
        old[1] = this.today;
        return false;
    }

    /** The day from which rows of a group that was seen before can be new. Null for a group never seen. */
    groupSince(key) { return this.groups[key] ? (this.groups[key][2] ?? this.lastDay) : null; }

    markGroup(key, parts = []) { this.groups[key] = [parts, this.today]; }

    /** The rows of a known group did not all fit: the next run looks from the same day on. */
    keepGroupWaiting(key) { if (this.groups[key]) this.groups[key] = [this.groups[key][0], this.today, this.groupSince(key)]; }

    /** Rows of a group that was read completely need no memory of their own. */
    forget(ids) { for (const id of ids) delete this.items[id]; }

    get state() {
        const oldest = new Date(Date.parse(this.today) - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
        const recent = (o) => Object.fromEntries(Object.entries(o).filter(([, [, day]]) => day >= oldest));
        return { items: recent(this.items), groups: recent(this.groups) };
    }
}

/** Rows that the spending limit of the run still allows. Rows above it are dropped by the platform without an error. */
export const affordable = (wanted) => Math.max(0, Math.min(wanted, Actor.getChargingManager().calculateMaxEventChargeCountWithinLimit(PRICE_EVENT) ?? Infinity));

/** Reads the memory. `finish` saves the rows first and the memory after, so a failed run loses nothing. */
export async function openTracker(storeName, input, { id, watch, maxItems, ignore }) {
    const store = await Actor.openKeyValueStore(storeName);
    const key = trackerKey(input, ignore);
    const state = await store.getValue(key);
    const tracker = new Tracker({ state, limit: maxItems, id, watch });
    log.info(state ? `Comparing with the last run of ${state.savedAt}` : 'First run with these filters: saving the current results and remembering everything that matches.');
    tracker.finish = async () => {
        for (let i = 0; i < tracker.found.length; i += 500) await Actor.pushData(tracker.found.slice(i, i + 500));
        if (tracker.limit > 0) await store.setValue(key, { savedAt: new Date().toISOString(), ...tracker.state });
        if (tracker.waiting) log.info(tracker.firstRun ? `${tracker.waiting} more records match. They are remembered and not saved. Raise maxItems to get them on a first run.` : `${tracker.waiting} more new or changed records did not fit under maxItems. The next run returns them.`);
        return tracker.found.length;
    };
    return tracker;
}
