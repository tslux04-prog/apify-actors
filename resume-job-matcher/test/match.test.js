import assert from 'node:assert/strict';
import test from 'node:test';
import { levelFor, score, skillsIn, yearsIn } from '../src/match.js';

test('resume reading', () => {
    assert.deepEqual(skillsIn('Python, SQL and AWS').sort(), ['AWS', 'Python', 'SQL']);
    assert.deepEqual(yearsIn('6 years of experience, 3+ years in sales'), [6, 3]);
    assert.equal(yearsIn('a company founded 20 years ago'), null);
    assert.equal(levelFor(6), 'senior');
});
test('score', () => {
    const resume = { skills: ['Python', 'SQL', 'AWS', 'Terraform'], years: 6, level: 'senior' };
    const best = score({ title: 'Senior Data Engineer', text: 'Python, SQL, AWS, Terraform. 5+ years of experience' }, resume);
    const half = score({ title: 'Senior Data Engineer', text: 'Python, SQL, Kafka, Snowflake' }, resume);
    const none = score({ title: 'Data Engineer Intern', text: 'Be nice' }, resume);
    assert.equal(best.matchScore, 100);
    assert.deepEqual([half.matchScore, half.missingSkills.sort()], [63, ['Kafka', 'Snowflake']]);
    assert.ok(none.matchScore < 30);
    assert.equal(best.yearsAsked, 5);
});
test('implied skills', () => {
    const r = score({ title: 'Engineer', text: 'JavaScript, SQL, Kafka' }, { skills: ['TypeScript', 'PostgreSQL'], years: null, level: null });
    assert.deepEqual([r.matchedSkills.sort(), r.missingSkills], [['JavaScript', 'SQL'], ['Kafka']]);
});
