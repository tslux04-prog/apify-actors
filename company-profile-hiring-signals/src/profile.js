import * as cheerio from 'cheerio';

const ROLES = 'info|hello|hi|contact|contactus|office|sales|support|help|helpdesk|service|customerservice|care|team|press|media|pr|marketing|partners|partnerships|partner|careers|jobs|recruiting|hr|billing|accounts|orders|enquiries|inquiries|inquiry|admin|mail|general|business|legal|privacy|security|investors|ir|feedback|bookings|reservations';
const ROLE_RE = new RegExp(`^(?:${ROLES})(?:[._-](?:${ROLES}|us|uk|eu|emea|apac|de|fr|kr|jp|global))?$`);
const TWO_LEVEL = /\.(co|com|org|net|ac|gov|or|ne|go)\.[a-z]{2}$/;
export const baseDomain = (host) => String(host).toLowerCase().split('.').slice(TWO_LEVEL.test(host) ? -3 : -2).join('.');

/** Pages also link to profiles of partners and founders, so only a profile named like the company counts. */
export function pickSocial(urls, domain) {
    const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const label = flat(domain.split('.')[0]);
    return urls.find((u) => flat(u.split('/').pop()).includes(label)) ?? null;
}

/** Shared company inboxes only. Addresses that look like a named person are counted, never returned. */
export function findEmails(text, domain) {
    const all = new Set((String(text).match(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi) ?? []).map((e) => e.toLowerCase().replace(/^\.+/, '')).filter((e) => !/\.(png|jpe?g|gif|svg|webp|css|js)$/.test(e)));
    const own = [...all].filter((e) => baseDomain(e.split('@')[1]) === domain);
    const shared = own.filter((e) => ROLE_RE.test(e.split('@')[0]));
    return { emails: shared, omitted: own.length - shared.length };
}

const SOCIAL = {
    linkedin: /^https?:\/\/(?:[\w-]+\.)?linkedin\.com\/(?:company|school)\/[^/?#]+/i, x: /^https?:\/\/(?:www\.)?(?:twitter|x)\.com\/(?!intent|share|home|search)[A-Za-z0-9_]+/i,
    facebook: /^https?:\/\/(?:(?:www|m|web|[a-z]{2}-[a-z]{2})\.)?facebook\.com\/(?!sharer|share|tr\b|dialog|plugins)[^/?#]+/i, instagram: /^https?:\/\/(?:www\.)?instagram\.com\/(?!p\/|reel)[^/?#]+/i,
    youtube: /^https?:\/\/(?:www\.)?youtube\.com\/(?:@|c\/|channel\/|user\/)[^/?#]+/i, tiktok: /^https?:\/\/(?:www\.)?tiktok\.com\/@[^/?#]+/i, github: /^https?:\/\/(?:www\.)?github\.com\/[^/?#]+/i,
};

// name, category, pattern tested on the page HTML
const TECH = [
    ['WordPress', 'cms', /\/wp-(?:content|includes)\//], ['Shopify', 'ecommerce', /cdn\.shopify\.com|Shopify\.theme/], ['WooCommerce', 'ecommerce', /plugins\/woocommerce/], ['Magento', 'ecommerce', /Magento_|\/static\/version\d+\/frontend/],
    ['BigCommerce', 'ecommerce', /cdn\d*\.bigcommerce\.com/], ['Webflow', 'cms', /data-wf-(?:page|site)|website-files\.com/], ['Wix', 'cms', /static\.(?:wixstatic|parastorage)\.com/], ['Squarespace', 'cms', /static1?\.squarespace\.com/],
    ['Framer', 'cms', /framerusercontent\.com/], ['Drupal', 'cms', /drupal-settings-json|\/sites\/default\/files/], ['Joomla', 'cms', /\/media\/jui\/|content="Joomla/i], ['Ghost', 'cms', /content="Ghost/i], ['Contentful', 'cms', /(?:images|assets)\.ctfassets\.net/], ['Sanity', 'cms', /cdn\.sanity\.io/],
    ['Next.js', 'framework', /\/_next\/static|__NEXT_DATA__/], ['Nuxt', 'framework', /\/_nuxt\/|__NUXT__/], ['Gatsby', 'framework', /id="___gatsby"/], ['Angular', 'framework', /ng-version="/], ['Astro', 'framework', /\/_astro\/|<astro-island/], ['jQuery', 'framework', /jquery[.-][\w.-]*js/i],
    ['Google Analytics', 'analytics', /googletagmanager\.com\/gtag\/js\?id=G-|google-analytics\.com/], ['Google Tag Manager', 'analytics', /googletagmanager\.com\/gtm\.js|googletagmanager\.com\/ns\.html/], ['Segment', 'analytics', /cdn\.segment\.com/], ['Mixpanel', 'analytics', /cdn\.mxpnl\.com/], ['Amplitude', 'analytics', /cdn\.amplitude\.com/],
    ['Hotjar', 'analytics', /static\.hotjar\.com/], ['Microsoft Clarity', 'analytics', /clarity\.ms\/tag/], ['FullStory', 'analytics', /fullstory\.com\/s\/fs\.js/], ['PostHog', 'analytics', /posthog\.com/], ['Plausible', 'analytics', /plausible\.io\/js/],
    ['Meta Pixel', 'advertising', /connect\.facebook\.net\/[^"']*fbevents\.js|fbq\(/], ['Google Ads', 'advertising', /[?"']id=AW-|googleadservices\.com|['"]AW-\d+/], ['LinkedIn Insight', 'advertising', /snap\.licdn\.com/], ['TikTok Pixel', 'advertising', /analytics\.tiktok\.com/], ['Microsoft Ads', 'advertising', /bat\.bing\.com/], ['Pinterest Tag', 'advertising', /s\.pinimg\.com\/ct/],
    ['HubSpot', 'crm_marketing', /js\.hs-scripts\.com|js\.hsforms\.net|hs-banner\.com/], ['Marketo', 'crm_marketing', /munchkin\.marketo\.net/], ['Salesforce Pardot', 'crm_marketing', /pi\.pardot\.com/], ['Klaviyo', 'crm_marketing', /static\.klaviyo\.com/], ['Mailchimp', 'crm_marketing', /list-manage\.com|chimpstatic\.com/],
    ['Intercom', 'support_chat', /widget\.intercom\.io|js\.intercomcdn\.com/], ['Zendesk', 'support_chat', /static\.zdassets\.com/], ['Drift', 'support_chat', /js\.driftt\.com/], ['Crisp', 'support_chat', /client\.crisp\.chat/], ['Tawk.to', 'support_chat', /embed\.tawk\.to/], ['Freshchat', 'support_chat', /wchat\.freshchat\.com/],
    ['Stripe', 'payments', /js\.stripe\.com/], ['PayPal', 'payments', /paypal\.com\/sdk\/js/], ['Sentry', 'monitoring', /browser\.sentry-cdn\.com|js\.sentry-cdn\.com/], ['Datadog RUM', 'monitoring', /datadoghq-browser-agent/], ['Optimizely', 'testing', /cdn\.optimizely\.com/], ['VWO', 'testing', /dev\.visualwebsiteoptimizer\.com/],
    ['OneTrust', 'consent', /cdn\.cookielaw\.org/], ['Cookiebot', 'consent', /consent\.cookiebot\.com/], ['reCAPTCHA', 'security', /google\.com\/recaptcha/], ['Calendly', 'scheduling', /assets\.calendly\.com|calendly\.com\//], ['Typeform', 'forms', /embed\.typeform\.com/],
];

export function detectTech(html, headers = {}) {
    const out = TECH.filter(([, , re]) => re.test(html)).map(([name, category]) => ({ name, category }));
    const h = `${headers.server ?? ''} ${headers['x-powered-by'] ?? ''}`.toLowerCase();
    const add = (name, category) => { if (!out.some((t) => t.name === name)) out.push({ name, category }); };
    if (headers['cf-ray'] || h.includes('cloudflare')) add('Cloudflare', 'hosting_cdn');
    if (headers['x-vercel-id'] || h.includes('vercel')) add('Vercel', 'hosting_cdn');
    if (headers['x-nf-request-id'] || h.includes('netlify')) add('Netlify', 'hosting_cdn');
    if (headers['x-amz-cf-id']) add('Amazon CloudFront', 'hosting_cdn');
    if (/^cache-/.test(headers['x-served-by'] ?? '')) add('Fastly', 'hosting_cdn');
    if (h.includes('php')) add('PHP', 'language');
    if (h.includes('asp.net')) add('ASP.NET', 'framework');
    return out;
}

const MX = [[/google(mail)?\.com$/, 'Google Workspace'], [/outlook\.com$/, 'Microsoft 365'], [/zoho/, 'Zoho Mail'], [/protonmail/, 'Proton Mail'], [/pphosted|ppe-hosted/, 'Proofpoint'], [/mimecast/, 'Mimecast'], [/messagingengine/, 'Fastmail'], [/yandex/, 'Yandex'], [/secureserver\.net$/, 'GoDaddy'], [/hey\.com$/, 'HEY'], [/daum|hiworks|worksmobile/, 'Korean business mail']];
const SPF = [[/salesforce\.com/, 'Salesforce'], [/hubspotemail|hubspot/, 'HubSpot'], [/mktomail/, 'Marketo'], [/zendesk/, 'Zendesk'], [/sendgrid/, 'SendGrid'], [/mailgun/, 'Mailgun'], [/mcsv\.net/, 'Mailchimp'], [/amazonses/, 'Amazon SES'], [/freshemail|freshdesk/, 'Freshdesk'], [/intercom/, 'Intercom'], [/greenhouse/, 'Greenhouse'], [/postmarkapp|mtasv/, 'Postmark'], [/klaviyo/, 'Klaviyo'], [/netsuite/, 'NetSuite'], [/workday/, 'Workday']];
const VERIFY = [[/^atlassian-domain-verification/, 'Atlassian'], [/^docusign/, 'DocuSign'], [/^stripe-verification/, 'Stripe'], [/^slack-domain/, 'Slack'], [/^zoom[-_]/i, 'Zoom'], [/^notion/, 'Notion'], [/^miro-/, 'Miro'], [/^onetrust-/, 'OneTrust'], [/^openai-domain/, 'OpenAI'], [/^anthropic-domain/, 'Anthropic'], [/^figma-/, 'Figma'], [/^dropbox-domain/, 'Dropbox'], [/^airtable-/, 'Airtable'], [/^1password-/, '1Password']];

/** Services revealed by public DNS records. */
export function readDns({ mx = [], txt = [] }) {
    const hosts = mx.map((m) => m.exchange.toLowerCase().replace(/\.$/, '')).filter(Boolean);
    const records = txt.map((t) => (Array.isArray(t) ? t.join('') : t));
    const spf = records.find((t) => /^v=spf1/i.test(t)) ?? '';
    const pick = (list, s) => list.filter(([re]) => re.test(s)).map(([, n]) => n);
    return {
        canReceiveEmail: hosts.length > 0, mailServers: hosts,
        emailProvider: MX.find(([re]) => hosts.some((h) => re.test(h)))?.[1] ?? null,
        services: [...new Set([...pick(SPF, spf.toLowerCase()), ...records.flatMap((r) => pick(VERIFY, r))])],
    };
}

export function parsePage(html, url, domain) {
    const $ = cheerio.load(html);
    const links = [];
    let org = null;
    const found = {};
    const phones = new Set();
    const addSocial = (u) => { for (const [k, re] of Object.entries(SOCIAL)) { const m = u.match(re); if (m) (found[k] ??= []).push(m[0]); } };
    $('a[href]').each((_, el) => {
        const href = $(el).attr('href').trim();
        if (/^tel:/i.test(href)) {
            let p = href.slice(4);
            try { p = decodeURIComponent(p); } catch { /* keep as written */ }
            p = p.split(/[;,]/)[0].replace(/[^\d+]/g, '');
            if (p.replace('+', '').length >= 7 && p.length <= 16) phones.add(p);
            return;
        }
        let abs;
        try { abs = new URL(href, url).href; } catch { return; }
        addSocial(abs);
        links.push({ href: abs.split('#')[0], text: $(el).text().trim().toLowerCase().slice(0, 80) });
    });
    // Some sites keep their footer links only in page data.
    const raw = html.replaceAll('\\/', '/').replaceAll('\\u002F', '/');
    for (const m of raw.matchAll(/https?:\/\/[\w.-]+\/[^\s"'<>\\)]+/g)) addSocial(m[0]);
    const socials = Object.fromEntries(Object.entries(found).map(([k, v]) => [k, pickSocial(v, domain)]).filter(([, v]) => v));
    $('script[type="application/ld+json"]').each((_, el) => {
        try {
            const walk = (n) => {
                if (Array.isArray(n)) { n.forEach(walk); return; }
                if (!n || typeof n !== 'object') return;
                if (!org && [n['@type']].flat().some((t) => /Organization|Corporation|LocalBusiness|Store$/.test(t ?? ''))) org = n;
                if (n['@graph']) walk(n['@graph']);
                if (n.publisher) walk(n.publisher);
            };
            walk(JSON.parse($(el).text()));
        } catch { /* invalid JSON-LD */ }
    });
    const phone = typeof org?.telephone === 'string' ? org.telephone.replace(/[^\d+]/g, '') : '';
    if (phone.length >= 7) phones.add(phone);
    const a = [org?.address].flat()[0];
    const address = typeof a === 'string' ? a : a && typeof a === 'object' ? [a.streetAddress, a.addressLocality, a.addressRegion, a.postalCode, a.addressCountry?.name ?? a.addressCountry].filter((x) => typeof x === 'string' && x).join(', ') || null : null;
    $('script,style,noscript').remove();
    const mailto = $('a[href^="mailto:"]').map((_, el) => { try { return decodeURIComponent($(el).attr('href').slice(7).split('?')[0]); } catch { return ''; } }).get().join(' ');
    return {
        links, socials, phones: [...phones], address, ...findEmails(`${mailto} ${$('body').text()} ${raw}`, domain),
        orgName: typeof org?.name === 'string' ? org.name : null, siteName: $('meta[property="og:site_name"]').attr('content')?.trim() || null,
        title: $('title').first().text().trim() || null, description: ($('meta[name="description"]').attr('content') ?? $('meta[property="og:description"]').attr('content'))?.trim() || null,
        language: $('html').attr('lang')?.trim() || null,
    };
}

/** Next pages to read: contact, careers, about, on the same company domain. */
export function pickPages(links, domain, max = 4) {
    const out = [];
    for (const re of [/career|\bjobs?\b|join-?us|work-with-us|채용/, /contact|문의/, /about|company|회사소개/, /impressum|imprint|legal-notice/]) {
        const hit = links.find((l) => {
            const u = new URL(l.href);
            return /^https?:$/.test(u.protocol) && baseDomain(u.hostname) === domain && !out.includes(l.href) && (re.test(u.pathname.toLowerCase()) || re.test(u.hostname) || re.test(l.text)) && !/\.(pdf|zip|png|jpe?g)$/i.test(u.pathname);
        });
        if (hit) out.push(hit.href);
    }
    return out.slice(0, max);
}

export function hiringSummary(jobs, tools, now = Date.now()) {
    const age = (j) => (j.publishedAt ? (now - new Date(j.publishedAt)) / 864e5 : Infinity);
    const top = (key, n = 8) => Object.entries(jobs.reduce((o, j) => { const k = j[key]; if (k) o[k] = (o[k] ?? 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, count]) => ({ name, jobCount: count }));
    return {
        openJobs: jobs.length, jobsPostedLast30Days: jobs.filter((j) => age(j) <= 30).length, remoteJobs: jobs.filter((j) => j.remote).length,
        topDepartments: top('department'), topLocations: top('location'), toolsInJobAds: tools.slice(0, 25),
        latestJobs: [...jobs].sort((a, b) => age(a) - age(b)).slice(0, 5).map(({ title, department, location, publishedAt, url }) => ({ title, department, location, publishedAt, url })),
    };
}
