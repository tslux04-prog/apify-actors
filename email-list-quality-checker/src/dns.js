import { promises as dns } from 'node:dns';

const GONE = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN', 'NOTFOUND']);
/** DNS answer, [] when there is no such record. Throws when the DNS server could not answer. */
export async function lookup(type, name) {
    for (let i = 0; ; i++) {
        try { return await dns.resolve(name, type); } catch (e) {
            if (GONE.has(e.code)) return [];
            if (i === 2) throw new Error(`DNS lookup failed for ${name} (${e.code})`);
            await new Promise((r) => { setTimeout(r, 500 * 2 ** i); });
        }
    }
}

const PROVIDERS = [[/(google|googlemail)\.com$/, 'Google'], [/outlook\.com$/, 'Microsoft'], [/zoho/, 'Zoho Mail'], [/protonmail|proton\.me/, 'Proton Mail'], [/pphosted|ppe-hosted/, 'Proofpoint'], [/mimecast/, 'Mimecast'], [/messagingengine/, 'Fastmail'], [/yahoodns/, 'Yahoo'], [/icloud\.com$/, 'Apple iCloud'], [/secureserver\.net$/, 'GoDaddy'], [/hey\.com$/, 'HEY'], [/yandex/, 'Yandex'], [/naver\.com$/, 'Naver'], [/daum\.net$|kakao/, 'Kakao'], [/amazonaws\.com$/, 'Amazon SES'], [/barracudanetworks/, 'Barracuda'], [/ovh\.net$/, 'OVH'], [/ionos|kundenserver/, 'IONOS'], [/registrar-servers\.com$/, 'Namecheap']];
export const mailProvider = (hosts) => PROVIDERS.find(([re]) => hosts.some((h) => re.test(h)))?.[1] ?? null;

export function parseMail({ mx, txt, dmarc }) {
    const join = (t) => (Array.isArray(t) ? t.join('') : t);
    const hosts = [...mx].sort((a, b) => a.priority - b.priority).map((m) => m.exchange.toLowerCase().replace(/\.$/, ''));
    const nullMx = hosts.length === 1 && hosts[0] === '';
    const spf = txt.map(join).filter((t) => /^v=spf1(\s|$)/i.test(t));
    const d = dmarc.map(join).find((t) => /^v=DMARC1/i.test(t)) ?? null;
    return {
        mailServers: hosts.filter(Boolean), refusesEmail: nullMx, provider: mailProvider(hosts),
        spf: spf[0] ?? null, spfRecords: spf.length, spfPolicy: { '-': 'reject', '~': 'soft_fail', '?': 'neutral', '+': 'allow_all' }[spf[0]?.match(/([-~?+]?)all\b/i)?.[1] || (/\ball\b/i.test(spf[0] ?? '') ? '+' : '')] ?? null,
        dmarc: d, dmarcPolicy: d?.match(/;\s*p\s*=\s*(\w+)/i)?.[1]?.toLowerCase() ?? null,
    };
}
export async function mailSetup(domain) {
    const [mx, txt, dmarc] = await Promise.all([lookup('MX', domain), lookup('TXT', domain), lookup('TXT', `_dmarc.${domain}`)]);
    return parseMail({ mx, txt, dmarc });
}
