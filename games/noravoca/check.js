// 실행: node check.js
const assert = require('assert');
const fs = require('fs');
const { toJamo, judge, kstDate, fnv, dailyAnswers, LEVELS, DAILY_COUNT } = require('./jamo.js');

assert.deepStrictEqual(toJamo('괜찮'), [...'ㄱㅗㅏㅣㄴㅊㅏㄴㅎ']);
assert.deepStrictEqual(toJamo('짜'), [...'ㅈㅈㅏ']);
assert.deepStrictEqual(toJamo('쌀'), [...'ㅅㅅㅏㄹ']);
assert.deepStrictEqual(toJamo('의'), [...'ㅇㅡㅣ']);

// 중복 자모: 정답에 ㄱ·ㅏ가 1개씩이면 초록/노랑도 1개씩만
assert.deepStrictEqual(judge([...'ㄱㄱㅏㅏㄴ'], [...'ㅏㄱㄴㅇㅇ']).join(''), 'bgyby');
assert.deepStrictEqual(judge([...'ㄱㅏㄴㄷㄹ'], [...'ㄱㅏㄴㄷㄹ']).join(''), 'ggggg');

assert.strictEqual(kstDate(Date.UTC(2026, 0, 1, 15)), '2026-01-02'); // UTC 15시 = KST 다음날 0시

// words.js의 모든 단어가 해당 자모 개수인지 (build_words.py와 분해 표 일치 확인)
eval(fs.readFileSync(__dirname + '/words.js', 'utf8').replace(/const /g, 'global.'));
for (const [n, { A, B, C, valid }] of Object.entries(WORDS)) {
  const answers = [...A, ...B, ...C];
  for (const w of [...answers, ...valid]) assert.strictEqual(toJamo(w).length, +n, w);
  const set = new Set(valid);
  assert(answers.every(w => set.has(w)));
  assert.strictEqual(new Set(answers).size, answers.length); // 한 단어는 한 등급에만
  console.log(n, A.length, B.length, C.length, valid.length);
}

// 배포된 정답 목록은 바뀌면 안 됩니다. 같은 날짜·번호의 문제가 달라집니다.
const fp = (lengths, grades) => fnv(`${lengths.flatMap(n => [...grades].flatMap(g => WORDS[n][g])).join(' ')}#0`);
assert.strictEqual(fp([5, 6], 'AB'), 393122483); // 쉬움
assert.strictEqual(fp([6, 7], 'BC'), 1489354676); // 어려움

// 하루 문제: 난이도마다 100문제, 자모 수 비율 3:7, 두 난이도를 합쳐 정답 중복 없음, 날짜마다 다름
for (const date of ['2026-01-01', '2026-12-08', '2027-06-30']) {
  const day = dailyAnswers(date, WORDS);
  assert.deepStrictEqual(day, dailyAnswers(date, WORDS)); // 같은 날짜면 같은 결과
  const all = Object.values(day).flat();
  assert.strictEqual(new Set(all).size, all.length, `${date} 정답 중복`);
  for (const [level, { parts }] of Object.entries(LEVELS)) {
    assert.strictEqual(day[level].length, DAILY_COUNT);
    for (const [n, grades, count] of parts) {
      const allowed = new Set([...grades].flatMap(g => WORDS[n][g]));
      assert.strictEqual(day[level].filter(w => allowed.has(w)).length, count, `${date} ${level} ${n}자`);
    }
  }
}
assert.notDeepStrictEqual(dailyAnswers('2026-01-01', WORDS).easy, dailyAnswers('2026-01-02', WORDS).easy);
// 배포 후 바뀌면 안 되는 대표 지문 (의도한 변경이면 출력된 값으로 갱신)
assert.strictEqual(fnv(JSON.stringify(dailyAnswers('2026-01-01', WORDS))), 954085910, '하루 문제 구성이 바뀌었습니다');

console.log('OK');
