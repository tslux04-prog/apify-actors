import assert from 'node:assert/strict';
import test from 'node:test';
import { toFailure } from '../src/failures.js';
import { toRecall } from '../src/recalls.js';

test('records', () => {
    const r = toRecall({ PRDTNM: '김치 ', RTRVL_GRDCD_NM: '2등급', CRET_DTM: '2026-12-17 17:57:13', DISTBTMLMT: '(소비기한) 2027-04-30', IMG_FILE_PATH: 'a,b' });
    assert.deepEqual([r.recordType, r.productName, r.recallGrade, r.registeredAt, r.expiryDate, r.imageUrls.length], ['recall', '김치', 2, '2026-12-17T17:57:13+09:00', '2027-04-30', 2]);
    const f = toFailure({ PRDTNM: 'x', TESTANALS_RSLT: '0.3 mg/kg', CRET_DTM: '20261217' });
    assert.deepEqual([f.recordType, f.resultValue, f.resultUnit, f.registeredAt], ['inspection_failure', 0.3, 'mg/kg', '2026-12-17']);
});
