// 한글 자모 분해, 판정, 문제 선택 로직 (브라우저와 node 공용)
const CHO = ['ㄱ', 'ㄱㄱ', 'ㄴ', 'ㄷ', 'ㄷㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅂㅂ', 'ㅅ', 'ㅅㅅ', 'ㅇ', 'ㅈ', 'ㅈㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const JUNG = ['ㅏ', 'ㅏㅣ', 'ㅑ', 'ㅑㅣ', 'ㅓ', 'ㅓㅣ', 'ㅕ', 'ㅕㅣ', 'ㅗ', 'ㅗㅏ', 'ㅗㅏㅣ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅓㅣ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
const JONG = ['', 'ㄱ', 'ㄱㄱ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅅㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

// '괜찮' -> ['ㄱ','ㅗ','ㅏ','ㅣ','ㄴ','ㅊ','ㅏ','ㄴ','ㅎ']
function toJamo(word) {
  let out = '';
  for (const ch of word) {
    const c = ch.charCodeAt(0) - 0xAC00;
    out += CHO[Math.floor(c / 588)] + JUNG[Math.floor(c / 28) % 21] + JONG[c % 28];
  }
  return [...out];
}

// 'g'=초록, 'y'=노랑, 'b'=회색. 같은 자모가 중복될 때를 위해 초록을 먼저 확정합니다.
function judge(guess, answer) {
  const res = guess.map(() => 'b');
  const left = {};
  answer.forEach((a, i) => {
    if (guess[i] === a) res[i] = 'g';
    else left[a] = (left[a] || 0) + 1;
  });
  guess.forEach((g, i) => {
    if (res[i] !== 'g' && left[g] > 0) { res[i] = 'y'; left[g]--; }
  });
  return res;
}

// 한국 날짜(KST) 'YYYY-MM-DD'. 접속 지역과 무관하게 모두 같은 날짜를 씁니다.
function kstDate(now = Date.now()) {
  return new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
}

// 하루 문제 구성: 난이도마다 1~100번, parts는 [자모 수, 학습용 어휘 등급, 문제 수]
// 비율은 둘 다 3:7이고, 그날 두 난이도의 정답은 모두 서로 다릅니다.
const DAILY_COUNT = 100;
const LEVELS = {
  easy: { name: '쉬움', parts: [[5, 'AB', 30], [6, 'AB', 70]] },
  hard: { name: '어려움', parts: [[6, 'BC', 30], [7, 'BC', 70]] },
};

// FNV-1a 해시
function fnv(s) {
  let h = 0x811c9dc5;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

// 날짜를 시드로 그날의 정답 목록을 만듭니다. { easy: [100단어], hard: [100단어] }, n번 문제 = 목록[n - 1]
// 정답 목록(words.js)이나 이 순서가 바뀌면 같은 날짜의 문제가 달라집니다. (check.js가 지문으로 확인)
function dailyAnswers(date, words) {
  let a = fnv(`noravoca#${date}`);
  const r = () => { // mulberry32
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const shuffle = list => {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  };
  const used = new Set(), out = {};
  for (const [level, { parts }] of Object.entries(LEVELS)) {
    const list = [];
    for (const [n, grades, count] of parts) {
      const picked = shuffle([...grades].flatMap(g => words[n][g]).filter(w => !used.has(w))).slice(0, count);
      picked.forEach(w => used.add(w));
      list.push(...picked);
    }
    out[level] = shuffle(list); // 5자·6자가 번호에 고루 섞이도록
  }
  return out;
}

if (typeof module !== 'undefined') module.exports = { toJamo, judge, kstDate, fnv, dailyAnswers, LEVELS, DAILY_COUNT };
