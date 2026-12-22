import assert from 'node:assert/strict';
import test from 'node:test';
import { findBoards, htmlToText, parseBoardInput, salaryFromText, seniority } from '../src/ats.js';
import { baseDomain, detectTech, findEmails, parsePage, pickPages, readDns } from '../src/profile.js';
import { countTools } from '../src/tools.js';
import { isAllowed, normalizeUrl, parseRobots } from '../src/web.js';

test('only shared inboxes of the company are returned', () => {
    assert.deepEqual(findEmails('info@acme.com jane.doe@acme.com sales-eu@acme.com info@other.com logo@2x.png jane@acme.com', 'acme.com'), { emails: ['info@acme.com', 'sales-eu@acme.com'], omitted: 2 });
});
test('company domain', () => {
    assert.equal(baseDomain('www.shop.acme.co.kr'), 'acme.co.kr');
    assert.equal(baseDomain('careers.acme.com'), 'acme.com');
    assert.equal(normalizeUrl('acme.com'), 'https://acme.com/');
    assert.equal(normalizeUrl('not a site'), null);
});
test('page data', () => {
    const html = `<html lang="en"><title>Acme</title><script type="application/ld+json">{"@graph":[{"@type":"Organization","name":"Acme Inc","telephone":"+1 (555) 010-2030","address":{"streetAddress":"1 Main St","addressCountry":"US"}}]}</script>
      <a href="tel:+15550102030">call</a><a href="https://www.linkedin.com/company/partner">p</a><a href="https://www.linkedin.com/company/acme-inc/">l</a><a href="https://x.com/share?u=1">s</a><a href="https://github.com/founder">f</a><script>{"yt":"https:\\/\\/www.youtube.com\\/@AcmeHQ"}</script>
      <a href="/about-us">About</a><a href="https://careers.acme.com/">Careers</a><a href="https://evil.com/contact">Contact</a><a href="/contact.pdf">Contact</a><a href="mailto:hello@acme.com?subject=x">m</a>`;
    const p = parsePage(html, 'https://acme.com/', 'acme.com');
    assert.equal(p.orgName, 'Acme Inc');
    assert.deepEqual(p.phones, ['+15550102030']);
    assert.equal(p.address, '1 Main St, US');
    assert.deepEqual(p.socials, { linkedin: 'https://www.linkedin.com/company/acme-inc', youtube: 'https://www.youtube.com/@AcmeHQ' });
    assert.deepEqual(p.emails, ['hello@acme.com']);
    assert.deepEqual(pickPages(p.links, 'acme.com'), ['https://careers.acme.com/', 'https://acme.com/about-us']);
});
test('technology and DNS', () => {
    assert.deepEqual(detectTech('<script src="https://cdn.shopify.com/x.js"></script><script>fbq("init")</script>', { 'cf-ray': '1' }).map((t) => t.name), ['Shopify', 'Meta Pixel', 'Cloudflare']);
    assert.deepEqual(readDns({ mx: [{ exchange: 'aspmx.l.google.com' }], txt: [['v=spf1 include:_spf.google.com ', 'include:_spf.salesforce.com ~all'], ['atlassian-domain-verification=x']] }), { canReceiveEmail: true, mailServers: ['aspmx.l.google.com'], emailProvider: 'Google Workspace', services: ['Salesforce', 'Atlassian'] });
});
test('job board links', () => {
    assert.deepEqual(findBoards('<script src="https://boards.greenhouse.io/embed/job_board/js?for=acme"></script> "https:\\/\\/jobs.lever.co\\/acme-eu\\/123"'), [{ source: 'greenhouse', slug: 'acme' }, { source: 'lever', slug: 'acme-eu' }]);
    assert.deepEqual(parseBoardInput('Ashby:notion'), [{ source: 'ashby', slug: 'notion' }]);
    assert.equal(parseBoardInput('acme').length, 3);
    assert.deepEqual(parseBoardInput('https://example.com/jobs'), []);
});
test('salary in text', () => {
    assert.equal(salaryFromText('Range: $140,000—$348,000 USD', 'Paris').annualMax, 348000);
    assert.equal(salaryFromText('$120k - $150k', 'New York, NY').annualMin, 120000);
    assert.equal(salaryFromText('$120k - $150k', 'Sydney'), null);
    assert.equal(salaryFromText('$20.50 - $25 per hour', 'Austin, TX').annualMin, 42640);
    assert.equal(salaryFromText('from $10 to $20 million raised', 'US'), null);
    assert.equal(salaryFromText('£60,000 to £70,000', 'London').currency, 'GBP');
});
test('titles, text and tools', () => {
    assert.equal(seniority('Sr. Data Engineer'), 'senior');
    assert.equal(seniority('Director, Sales'), 'director_plus');
    assert.equal(seniority('Data Engineer II'), 'not_stated');
    assert.equal(htmlToText('<p>A &amp; B</p><ul><li>C</li></ul>'), 'A & B\nC');
    const jobs = [{ company: 'Acme', text: 'You excel at SQL, Java and Go, and spark joy.' }, { company: 'Stripe', text: 'Stripe uses JavaScript, Excel, Apache Spark and C++.' }];
    assert.deepEqual(countTools(jobs).map((t) => t.name).sort(), ['Apache Spark', 'C++', 'Excel', 'Golang', 'Java', 'JavaScript', 'SQL']);
});
test('robots.txt', () => {
    const r = parseRobots('User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/ok$\nDisallow: /*.pdf\nSitemap: https://a.com/s.xml');
    assert.equal(isAllowed(r, 'GPTBot', '/'), false);
    assert.equal(isAllowed(r, 'ccbot', '/x'), false);
    assert.equal(isAllowed(r, 'Googlebot', '/'), true);
    assert.equal(isAllowed(r, 'Googlebot', '/private/x'), false);
    assert.equal(isAllowed(r, 'Googlebot', '/private/ok'), true);
    assert.equal(isAllowed(r, 'Googlebot', '/a/b.pdf?x'), false);
    assert.deepEqual(r.sitemaps, ['https://a.com/s.xml']);
});
