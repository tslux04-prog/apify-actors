import assert from 'node:assert/strict';
import test from 'node:test';
import { byParty, countBy, leadParty } from '../src/details.js';
import { toTally } from '../src/tallies.js';
import { toVote } from '../src/votes.js';

test('votes per party', () => {
    const rows = [['국민의힘', '찬성'], ['국민의힘', '반대'], ['새정당', '불참']].map(([p, v]) => toVote({ POLY_NM: p, RESULT_VOTE_MOD: v, VOTE_DATE: '20261210 172123' }));
    assert.equal(rows[0].voteDate, '2026-12-10T17:21:23+09:00');
    assert.deepEqual(byParty(rows), { 'People Power Party': { yes: 1, no: 1, abstain: 0, absent: 0 }, 새정당: { yes: 0, no: 0, abstain: 0, absent: 1 } });
    assert.deepEqual(countBy(['a', 'b', 'b']), { b: 2, a: 1 });
});
test('vote result', () => {
    const t = toTally({ PROC_RESULT_CD: '원안가결', MEMBER_TCNT: '299', VOTE_TCNT: '200', YES_TCNT: '150', NO_TCNT: '30', BLANK_TCNT: '20' });
    assert.deepEqual([t.result, t.yesPct, t.absent], ['passed', 75, 99]);
});
test('party of two lead proposers', () => {
    const members = [{ nameKo: '이해민', memberCode: 'A' }, { nameKo: '이주희', memberCode: 'B' }];
    const party = new Map([['A', 'Rebuilding Korea Party'], ['B', 'Democratic Party']]);
    assert.equal(leadParty({ leadProposerMemberCodes: [], leadProposerKo: '이해민의원ㆍ이주희의원' }, party, members), 'Rebuilding Korea Party, Democratic Party');
    assert.equal(leadParty({ leadProposerMemberCodes: ['B'], leadProposerKo: '이해민의원ㆍ이주희의원' }, party, members), 'Rebuilding Korea Party, Democratic Party');
    assert.equal(leadParty({ leadProposerMemberCodes: ['B'], leadProposerKo: '김없음ㆍ이주희' }, party, members), null);
    assert.equal(leadParty({ leadProposerMemberCodes: ['B'] }, party, members), 'Democratic Party');
    assert.equal(leadParty({ leadProposerMemberCodes: ['X'], leadProposerKo: null }, party, members), null);
});
