import { seniority } from './ats.js';
import { TOOLS } from './tools.js';

export const skillsIn = (text) => [...TOOLS].filter(([, re]) => re.test(text)).map(([n]) => n);
// Someone who works with the first also knows the others.
const IMPLIES = { TypeScript: ['JavaScript'], React: ['JavaScript'], Angular: ['JavaScript', 'TypeScript'], 'Vue.js': ['JavaScript'], 'Node.js': ['JavaScript'], 'Next.js': ['JavaScript', 'React', 'Node.js'], PostgreSQL: ['SQL'], MySQL: ['SQL'], BigQuery: ['SQL'], Redshift: ['SQL'], dbt: ['SQL'], Django: ['Python'], FastAPI: ['Python'], 'Spring Boot': ['Java'], 'Ruby on Rails': ['Ruby', 'Rails'], Rails: ['Ruby', 'Ruby on Rails'] };
export const withImplied = (skills) => [...new Set(skills.flatMap((s) => [s, ...(IMPLIES[s] ?? [])]))];
const RANK = { intern: 0, junior: 1, not_stated: 2, senior: 3, staff_lead: 4, manager: 4, director_plus: 5 };

/** Highest number of years stated as experience, for example "8+ years of experience". */
export function yearsIn(text) {
    const n = [...String(text).matchAll(/(\d{1,2})\s?\+?\s*(?:-\s*\d{1,2}\s*)?(?:years?|yrs?)(?=[^.\n]{0,40}(?:experience|exp\b|in |of ))/gi)].map((m) => Number(m[1])).filter((y) => y <= 40);
    return n.length ? n : null;
}
export function levelFor(years) {
    if (years === null) return null;
    return years < 2 ? 'junior' : years < 5 ? 'not_stated' : years < 9 ? 'senior' : 'staff_lead';
}

/** 0 to 100: 75 points for the share of named skills the resume has, 25 for the level. */
export function score(job, resume) {
    const asked = skillsIn(job.text);
    const known = withImplied(resume.skills);
    const matched = asked.filter((s) => known.includes(s));
    const need = yearsIn(job.text);
    const requiredYears = need ? Math.min(...need.filter((y) => y > 0), 40) : null;
    const level = seniority(job.title);
    const gap = resume.level ? Math.abs(RANK[level] - RANK[resume.level]) : 0;
    const levelPoints = Math.max(0, 25 - gap * 10) - (requiredYears && resume.years !== null && requiredYears > resume.years ? 10 : 0);
    // Ads that name one or two skills say little, so they cannot reach the full score.
    const confidence = Math.min(1, asked.length / 4);
    return { matchScore: Math.max(0, Math.round((asked.length ? matched.length / asked.length : 0) * confidence * 75 + levelPoints)), matchedSkills: matched, missingSkills: asked.filter((s) => !matched.includes(s)), level, yearsAsked: requiredYears === 40 ? null : requiredYears };
}
