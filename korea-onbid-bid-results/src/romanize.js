// Revised Romanization of Korean, the official system for place names. Names of people and brands often use other spellings.
const INITIAL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const VOWEL = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
// Sound of the 28 final consonants at the end of a word, and what they become before a vowel.
const FINAL = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
const LINKED = ['', 'g', 'kk', 'ks', 'n', 'nj', 'n', 'd', 'r', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'r', 'm', 'b', 'ps', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', ''];
const [N, R, M, SILENT] = [2, 5, 6, 11];

export function romanize(text) {
    const parts = [...String(text)].map((c) => {
        const n = c.charCodeAt(0) - 0xac00;
        return n >= 0 && n < 11172 ? { i: Math.floor(n / 588), v: Math.floor((n % 588) / 28), f: n % 28 } : { other: c };
    });
    let out = '';
    parts.forEach((p, at) => {
        if (p.other !== undefined) { out += p.other; return; }
        const before = parts[at - 1];
        const after = parts[at + 1];
        const f = before?.f ? FINAL[before.f] : '';
        let start = INITIAL[p.i];
        if (p.i === R && f) start = f === 'l' || f === 'n' ? 'l' : 'n';
        if (p.i === N && f === 'l') start = 'l';
        let end = FINAL[p.f];
        if (p.f && after?.i !== undefined) {
            if (after.i === SILENT) end = LINKED[p.f];
            else if ([N, R, M].includes(after.i)) end = { k: 'ng', t: 'n', p: 'm' }[end] ?? end;
            if (after.i === R && end === 'n' && FINAL[p.f] === 'n') end = 'l';
        }
        out += start + VOWEL[p.v] + end;
    });
    return out;
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const UNIT = { 특별자치도: '-do', 도: '-do', 시: '-si', 군: '-gun', 구: '-gu', 읍: '-eup', 면: '-myeon', 동: '-dong', 리: '-ri', 로: '-ro', 길: '-gil' };

/** 강남구 -> Gangnam-gu. Several words are kept apart: 수원시 팔달구 -> Suwon-si Paldal-gu. */
export function romanizePlace(name) {
    if (!name) return null;
    return String(name).trim().split(/\s+/).map((word) => {
        const m = word.match(/^([가-힣]+?)(\d*)(시|군|구|읍|면|동|리)$/);
        return m ? `${capital(romanize(m[1]))}${m[2] ? ` ${m[2]}` : ''}${UNIT[m[3]]}` : capital(romanize(word));
    }).join(' ');
}
