// Chạy: node test.js (bắt buộc chạy sau mỗi lần sửa data/lessons.json)
const assert = require('assert');
const fs = require('fs');
const { makeQuiz, clash, passed, norm, check, dayStat, unlocked } = require('./app.js');
const { week, days, questions } = require('./data/lessons.json');

assert(Number.isInteger(week) && week >= 1, 'week');
assert.deepStrictEqual(days.map((d) => d.day), [1, 2, 3, 4, 5, 6, 7]);
const words = days.flatMap((d) => d.words);
assert.strictEqual(words.length, 60);
assert.strictEqual(new Set(words.map((w) => norm(w.word))).size, 60, 'trùng từ');
assert.strictEqual(new Set(words.map((w) => norm(w.vi))).size, 60, 'trùng đề tiếng Việt');
assert.strictEqual(days[6].words.length, 0);
for (const d of days.slice(0, 6)) {
  assert.strictEqual(d.words.length, 10);
  assert.strictEqual(d.phrases.length, 3);
  assert(d.phrases.every((x) => x.en && x.vi));
}
for (const w of words) {
  for (const f of ['word', 'ipa', 'meaning', 'example', 'exampleVi', 'fill', 'why', 'vi']) assert(w[f], `${w.word}: thiếu ${f}`);
  assert.strictEqual(w.fill.split('___').length, 2, `${w.word}: câu điền cần đúng một ___`);
  // Câu hỏi không được lộ đáp án.
  for (const a of [w.word, ...(w.also || [])]) assert(!new RegExp(`\\b${a}\\b`, 'i').test(w.fill) || w.word === 'hello', `${w.word}: câu điền lộ "${a}"`);
  assert(w.accept.length, `${w.word}: thiếu accept`);
  assert(check('fill', w, w.word) && check('vien', w, ` ${w.word.toUpperCase()} `));
  assert(w.accept.every((a) => check('envi', w, a)));
}
assert(questions.length && questions.every((q) => q.q && q.sample));

const bill = { word: 'bill', accept: ['hóa đơn'], also: ['check'] };
assert(check('envi', bill, 'Hóa  Đơn.') && check('envi', bill, 'hóa đơn'.normalize('NFD')));
assert(!check('envi', bill, 'hóađơn') && !check('envi', bill, 'hoa don') && !check('envi', bill, ''));
assert(check('fill', bill, 'check') && !check('fill', bill, 'bil'));

const ten = days[0].words.map((w) => w.word);
assert(!dayStat(days, days[0], {}).complete);
assert(!dayStat(days, days[0], { '1-fill': ten, '1-vien': ten, '1-envi': ten.slice(1) }).complete);
assert(dayStat(days, days[0], { '1-fill': ten, '1-vien': ten, '1-envi': ten }).complete);
assert.strictEqual(dayStat(days, days[0], { '1-fill': ['từ cũ đã bị thay'] }).done, 0);
assert(unlocked(days, days[0], {}) && !unlocked(days, days[1], {}));
const done1 = { '1-fill': ten, '1-vien': ten, '1-envi': ten };
assert(unlocked(days, days[1], done1) && !unlocked(days, days[2], done1));
assert(!unlocked(days, days[1], { ...done1, '1-envi': ten.slice(1) }));
assert.strictEqual(dayStat(days, days[6], {}).total, 60);
assert(dayStat(days, days[6], { '7-envi': words.map((w) => w.word) }).complete);

for (let i = 0; i < 500; i++) {
  for (const q of makeQuiz(words, words, 60)) {
    assert.strictEqual(new Set(q.options).size, 4);
    // Đổi đáp án tiếng Anh về nghĩa để kiểm tra cả hai chiều.
    const meanings = q.options.map((o) => (q.reverse ? words.find((w) => w.word === o).meaning : o));
    assert.strictEqual(q.options.filter((o) => o === q.answer).length, 1);
    assert.strictEqual(meanings.filter((m) => clash(m, q.item.meaning)).length, 1, q.item.word);
  }
}
assert.strictEqual(makeQuiz(words, words, 10).filter((q) => q.reverse).length, 5);
assert.strictEqual(makeQuiz([words[0]], words, 1)[0].options.length, 4);
assert(passed({ score: 7, total: 10 }) && !passed({ score: 6, total: 10 }) && !passed(undefined));
// Mọi file sw.js lưu sẵn phải tồn tại, nếu không cài offline sẽ hỏng.
for (const [, f] of fs.readFileSync('sw.js', 'utf8').matchAll(/'((?:[\w-]+\/)?[\w-]+\.\w+)'/g)) assert(fs.existsSync(f), f);
console.log('OK');
