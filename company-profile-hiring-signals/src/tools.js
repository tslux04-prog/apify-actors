// Software and skills looked up in job ads. Only names that are unambiguous in English text are matched by name alone.
const CASED = `Salesforce HubSpot Marketo Pardot Outreach.io Salesloft Gong Zendesk Freshdesk Intercom Gainsight Pendo Amplitude Mixpanel Looker Tableau Snowflake Databricks BigQuery Redshift Airflow dbt Fivetran Kafka Spark Flink Hadoop PostgreSQL MySQL MongoDB Redis Elasticsearch Cassandra DynamoDB AWS GCP Azure Kubernetes Docker Terraform Ansible Jenkins CircleCI ArgoCD Datadog Grafana Prometheus Splunk PagerDuty Okta CrowdStrike Jira Confluence Asana Airtable Figma Notion Workday NetSuite SAP QuickBooks Coupa Greenhouse Shopify Magento WordPress Webflow Segment Braze Klaviyo Iterable Python Java JavaScript TypeScript Golang Rust Kotlin Swift Ruby Scala PHP SQL GraphQL gRPC React Angular Vue.js Node.js Next.js Django FastAPI Rails PyTorch TensorFlow JAX CUDA LangChain OpenAI RAG LLM MLOps Excel ServiceNow Zapier Retool Stripe Twilio Adyen`.split(' ');
const EXTRA = {
    'Google Cloud': /\bGoogle Cloud\b|\bGCP\b/, 'Power BI': /\bPower ?BI\b/, 'GitHub Actions': /\bGitHub Actions\b/, 'Google Analytics': /\bGoogle Analytics\b|\bGA4\b/,
    'Google Ads': /\bGoogle Ads\b/, 'Spring Boot': /\bSpring Boot\b/, 'C++': /\bC\+\+/, 'C#': /\bC#/, '.NET': /(^|[\s(,/])\.NET\b/, 'Ruby on Rails': /\bRuby on Rails\b/,
    PostgreSQL: /\bPostgre(s|SQL)\b/i, AWS: /\bAWS\b|\bAmazon Web Services\b/, Golang: /\bGolang\b|\bGo(?=,| \(|\/| or (?:Java|Python|Rust))/, LLM: /\bLLMs?\b/, Rails: /(?<!Ruby on )\bRails\b/,
    // Everyday words: need a hint that the product is meant.
    Outreach: /\bOutreach\.io\b|\bOutreach(?=, (?:Salesloft|Gong|Salesforce))|(?<=(?:Salesloft|Gong|Salesforce), )Outreach\b/,
};
const SKIP = new Set(['GCP', 'Outreach.io', 'Segment', 'Greenhouse', 'Excel', 'Notion', 'Spark', 'Swift', 'Rust']);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const TOOLS = new Map([...CASED.filter((t) => !SKIP.has(t)).map((t) => [t, new RegExp(`(?<![\\w.])${esc(t)}(?!\\w)`)]), ...Object.entries(EXTRA),
    ['Apache Spark', /\b(?:Apache )?Spark\b(?=[,./) ]|$)(?! (?:joy|curiosity|innovation|change|ideas))/], ['Excel', /\b(?:Microsoft |MS |Google Sheets\/)?Excel\b(?= (?:skills|models)|[,/).]|$)/],
    ['Rust', /\bRust\b(?!-)/], ['Swift', /\bSwift(?=,|\/| and | or |UI|\))/], ['Notion', /\bNotion(?=,|\/|\))/]]);

const flat = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Tools mentioned in job texts, with the number of jobs that mention each one. */
export function countTools(jobs, exclude = []) {
    const skip = exclude.map(flat);
    const n = {};
    for (const [name, re] of TOOLS) {
        if (skip.includes(flat(name))) continue;
        const own = flat(name);
        const c = jobs.filter((j) => flat(j.company) !== own && re.test(j.text ?? '')).length; // Stripe's own ads always say "Stripe"
        if (c) n[name] = c;
    }
    return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([name, jobCount]) => ({ name, jobCount }));
}
