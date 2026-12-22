const FREE = new Set('gmail.com googlemail.com yahoo.com yahoo.co.uk yahoo.co.jp ymail.com outlook.com hotmail.com hotmail.co.uk live.com msn.com icloud.com me.com mac.com aol.com proton.me protonmail.com gmx.com gmx.de gmx.net web.de mail.com zoho.com yandex.com yandex.ru mail.ru naver.com daum.net hanmail.net kakao.com nate.com qq.com 163.com 126.com fastmail.com hey.com orange.fr free.fr libero.it t-online.de comcast.net'.split(' '));
const DISPOSABLE = new Set('mailinator.com guerrillamail.com guerrillamail.net guerrillamail.org sharklasers.com grr.la 10minutemail.com 10minutemail.net temp-mail.org tempmail.com tempmailo.com tempail.com tempr.email yopmail.com yopmail.fr yopmail.net trashmail.com trashmail.de trashmail.net getnada.com nada.email dispostable.com maildrop.cc mailnesia.com mintemail.com mohmal.com fakeinbox.com throwawaymail.com emailondeck.com mytemp.email moakt.com spamgourmet.com mailcatch.com discard.email discardmail.com spam4.me burnermail.io inboxkitten.com tempinbox.com 33mail.com mail-temp.com emailfake.com generator.email 1secmail.com 1secmail.net 1secmail.org minutemailbox.com wegwerfmail.de einrot.com cuvox.de armyspy.com dayrep.com fleckens.hu gustr.com jourrapide.com rhyta.com superrito.com teleworm.us'.split(' '));
const ROLE = new Set('admin administrator info contact support help helpdesk sales marketing billing accounts office hello team hr jobs careers press media legal privacy security abuse postmaster webmaster hostmaster noreply no-reply donotreply newsletter subscribe unsubscribe orders service customerservice feedback enquiries inquiries root mailer-daemon'.split(' '));
const COMMON = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'aol.com', 'live.com', 'naver.com', 'hanmail.net', 'protonmail.com'];

/** Edit distance where swapping two neighbours counts as one mistake. */
export function distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
    }
    return d[a.length][b.length];
}
export function suggestDomain(domain) {
    if (FREE.has(domain)) return null;
    return COMMON.find((c) => distance(domain, c) === 1) ?? null;
}

export function parseEmail(raw) {
    const s = String(raw ?? '').trim().replace(/^mailto:/i, '').replace(/^.*<([^<>]+)>\s*$/, '$1').trim();
    const at = s.lastIndexOf('@');
    const local = s.slice(0, at);
    let domain = s.slice(at + 1).toLowerCase();
    try { domain = new URL(`http://${domain}`).hostname; } catch { /* checked below */ }
    const valid = at > 0 && local.length <= 64 && s.length <= 254 && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) && !/^\.|\.$|\.\./.test(local)
        && /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(domain);
    return { email: valid ? `${local}@${domain}` : s, local, domain: valid ? domain : null, valid };
}

/** Verdict from the address and the mail setup of its domain (null when the address is malformed). */
export function judge(p, mail) {
    const flags = { isRoleAddress: ROLE.has(p.local.toLowerCase().split('+')[0]), isFreeProvider: FREE.has(p.domain), isDisposable: DISPOSABLE.has(p.domain) || [...DISPOSABLE].some((d) => p.domain?.endsWith(`.${d}`)), hasPlusTag: p.local.includes('+') };
    const typo = p.domain ? suggestDomain(p.domain) : null;
    const reasons = [];
    let verdict = 'good';
    const set = (v, r) => { reasons.push(r); if (v === 'bad' || verdict === 'good') verdict = v; };
    if (!p.valid) set('bad', 'malformed_address');
    else {
        if (mail.refusesEmail) set('bad', 'domain_refuses_email');
        else if (!mail.domainExists) set('bad', 'domain_has_no_dns_records');
        else if (!mail.mailServers.length) set('risky', 'domain_has_no_mail_server');
        if (flags.isDisposable) set('bad', 'disposable_provider');
        if (typo) set('risky', 'domain_looks_mistyped');
        // Who reads the inbox does not matter when nothing can arrive there.
        if (verdict === 'bad') { /* keep the reasons above */ } else if (/^(no-?reply|donotreply|mailer-daemon)$/i.test(p.local)) set('risky', 'nobody_reads_this_address');
        else if (flags.isRoleAddress) set('risky', 'shared_inbox');
    }
    return { verdict, reasons, suggestion: typo ? `${p.local}@${typo}` : null, ...flags };
}
