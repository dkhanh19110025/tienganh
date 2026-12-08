const BASE_KEY = 'tienganh-progress';
// App ID của OneSignal (công khai được). Để trống thì tắt phần thông báo. KHÔNG để REST API Key ở đây.
const ONESIGNAL_APP_ID = '';
const MODES = { fill: 'Điền từ', vien: 'Dịch Việt → Anh', envi: 'Dịch Anh → Việt' };

// Không phân biệt hoa thường; khoảng cách giữa các từ phải đúng, chỉ bỏ cách thừa và dấu câu cuối.
const norm = (s) => s.normalize('NFC').toLowerCase().replace(/’/g, "'").trim().replace(/[.!?]+$/, '').trim().replace(/\s+/g, ' ');
const answers = (mode, w) => (mode === 'envi' ? w.accept : [w.word, ...(w.also || [])]);
const check = (mode, w, text) => answers(mode, w).some((a) => norm(a) === norm(text));

// Ngày có từ mới: làm cả 3 trang. Ngày tổng ôn: chỉ Anh → Việt với toàn bộ từ.
function dayStat(days, day, typed) {
  const modes = day.words.length ? Object.keys(MODES) : ['envi'];
  const words = day.words.length ? day.words : days.flatMap((d) => d.words);
  const parts = modes.map((mode) => {
    const right = typed[`${day.day}-${mode}`] || [];
    return { mode, words, left: words.filter((w) => !right.includes(w.word)) };
  });
  const total = words.length * modes.length;
  const done = total - parts.reduce((sum, p) => sum + p.left.length, 0);
  return { parts, done, total, complete: total > 0 && done === total };
}

// Chỉ mở một ngày khi mọi ngày trước đó đã hoàn thành.
const unlocked = (days, day, typed) => days.filter((d) => d.day < day.day).every((d) => dayStat(days, d, typed).complete);

const shuffle = (a) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

// Các nghĩa gần nhau ("vui" / "vui, niềm vui") không được cùng xuất hiện trong một câu.
const senses = (m) => m.toLowerCase().replace(/\(.*?\)/g, '').split(/[,;]/).map((s) => s.trim().replace(/^xin /, ''));
const clash = (a, b) => senses(a).some((s) => senses(b).includes(s));

// Xen kẽ hai chiều: Anh → Việt và Việt → Anh (reverse).
function makeQuiz(words, pool, count) {
  return shuffle(words).slice(0, count).map((w, i) => {
    const picked = [w];
    for (const o of shuffle(pool)) {
      if (picked.length === 4) break;
      if (!picked.some((p) => clash(p.meaning, o.meaning))) picked.push(o);
    }
    const reverse = i % 2 === 1;
    const side = reverse ? 'word' : 'meaning';
    return { item: w, reverse, answer: w[side], options: shuffle(picked.map((p) => p[side])) };
  });
}

const passed = (s) => Boolean(s) && s.score / s.total >= 0.7;

if (typeof module !== 'undefined') module.exports = { makeQuiz, clash, passed, norm, check, dayStat, unlocked, ONESIGNAL_APP_ID };

if (typeof document !== 'undefined') {
  const view = document.getElementById('view');
  let days = [];
  let questions = [];

  // Mỗi tuần một khoá riêng, để đổi nội dung tuần mới không lẫn tiến độ cũ.
  let key = BASE_KEY;
  const read = (k) => {
    try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; }
  };
  const write = (k, value) => {
    try { localStorage.setItem(k, JSON.stringify(value)); return true; } catch { return false; }
  };
  const load = () => read(key);
  // Chỉ giữ điểm cao nhất của mỗi ngày.
  const saveScore = (id, score, total) => {
    const p = load();
    if (p[id] && p[id].score / p[id].total >= score / total) return true;
    p[id] = { score, total };
    return write(key, p);
  };
  const loadTyped = () => read(`${key}-typed`);
  const saveTyped = (id, word) => {
    const t = loadTyped();
    t[id] = [...new Set([...(t[id] || []), word])];
    return write(`${key}-typed`, t);
  };
  const stat = (d) => dayStat(days, d, loadTyped());
  // Sổ ghi chú chung, mở từ nút nổi ở mọi trang.
  const NOTES = `${BASE_KEY}-notes`;
  const noteBox = document.getElementById('note-text');
  const sheet = document.getElementById('note-sheet');
  const openNote = (open) => {
    sheet.hidden = !open;
    if (open) { noteBox.value = read(NOTES).text || ''; noteBox.focus(); }
  };
  document.getElementById('note-btn').onclick = () => openNote(true);
  document.getElementById('note-close').onclick = () => openNote(false);
  sheet.onclick = (e) => { if (e.target === sheet) openNote(false); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openNote(false); });
  noteBox.oninput = () => write(NOTES, { text: noteBox.value });
  // Bàn phím điện thoại che khung: đặt khung ngay trên bàn phím khi nó mở.
  const panel = sheet.querySelector('.sheet');
  const lift = () => {
    const v = window.visualViewport;
    const kb = v ? window.innerHeight - v.height - v.offsetTop : 0;
    panel.style.bottom = kb > 100 ? `${kb + 8}px` : '';
  };
  if (window.visualViewport) visualViewport.addEventListener('resize', lift);

  const findDay = (n) => days.find((d) => d.day === n);
  const allWords = () => days.flatMap((d) => d.words);
  const learnedWords = () => days.filter((d) => stat(d).complete).flatMap((d) => d.words);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Giọng đọc có sẵn của điện thoại.
  const canSpeak = 'speechSynthesis' in window;
  const say = (text) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.9;
    const voice = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-') === 'en-GB');
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  };
  const listen = (text) => (canSpeak ? `<button class="say" type="button" data-say="${esc(text)}" aria-label="Nghe: ${esc(text)}">${icon('sound')}</button>` : '');
  view.addEventListener('click', (e) => {
    const b = e.target.closest('[data-say]');
    if (b) say(b.dataset.say);
  });

  // Icon nét vẽ, dùng chung viewBox 24x24.
  const ICONS = {
    cards: '<rect x="3" y="7" width="14" height="14" rx="3"/><path d="M7 3h11a3 3 0 0 1 3 3v11"/>',
    talk: '<path d="M21 12a8 8 0 0 1-8 8H4l1.8-3.3A8 8 0 1 1 21 12Z"/><path d="M8.5 10h7M8.5 14h4"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.5"/>',
    wave: '<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    heart: '<path d="M12 20s-8-4.6-8-10.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.6C20 15.4 12 20 12 20Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
    food: '<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-3 1-4 5-4 10h4"/>',
    cup: '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0ZM8 6H4a4 4 0 0 0 4 5M16 6h4a4 4 0 0 1-4 5M12 14v4M8 21h8M10 18h4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9ZM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  };
  const DAY_ICONS = ['wave', 'briefcase', 'heart', 'sun', 'food', 'cup', 'trophy'];
  const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  const link = (href, text, cls = '') => `<a class="btn ${cls}" href="${href}">${text}</a>`;
  const tile = (href, name, title, sub, cls = '') => `<a class="tile ${cls}" href="${href}"><span class="badge">${icon(name)}</span>
    <span class="grow"><strong>${title}</strong><small>${sub}</small></span>${icon('next')}</a>`;
  const lockedTile = (title, sub) => `<div class="tile locked"><span class="badge">${icon('lock')}</span>
    <span class="grow"><strong>${title}</strong><small>${sub}</small></span></div>`;
  const back = (href, text) => `<a class="back" href="${href}">${icon('back')}${text}</a>`;
  const bar = (value, max, label) => `<div class="bar" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}"><i style="width:${max ? (value / max) * 100 : 0}%"></i></div>`;
  const scoreText = (s) => (s ? `Cao nhất ${s.score}/${s.total}` : 'Chưa làm');
  const summary = () => {
    const lessons = days.filter((d) => d.words.length);
    const done = lessons.filter((d) => stat(d).complete).length;
    const week = days.find((d) => !d.words.length);
    return `<section class="hero"><p>${week && stat(week).complete ? 'Đã hoàn thành tuần' : 'Tiến độ tuần này'}</p><strong>${done}/${lessons.length} ngày</strong>
      ${bar(done, lessons.length, 'Số ngày đã hoàn thành')}<p>${learnedWords().length}/${allWords().length} từ đã nhớ</p></section>`;
  };
  const statusText = (s) => (s.complete ? 'Hoàn thành' : s.done ? `Đang học ${s.done}/${s.total}` : 'Chưa học');

  function learn() {
    const current = days.find((d) => !stat(d).complete);
    view.innerHTML = '<h1 class="sr">Học tiếng Anh</h1>' + summary() + '<h2>Bài học</h2>' + days.map((d) => {
      if (!unlocked(days, d, loadTyped())) return lockedTile(d.topic, `Ngày ${d.day} · Xong ngày ${d.day - 1} để mở`);
      const s = stat(d);
      const status = !s.done && d === current ? 'Học tiếp ở đây' : statusText(s);
      return tile(`#day/${d.day}`, DAY_ICONS[d.day - 1] || 'cards', d.topic, `Ngày ${d.day} · ${status}`,
        s.complete ? 'done' : d === current ? 'current' : '');
    }).join('');
  }

  const typeTile = (d, part, number) => {
    const done = part.words.length - part.left.length;
    return tile(`#type/${part.mode}/${d.day}`, 'pen', `${number}${MODES[part.mode]}`, `Đúng ${done}/${part.words.length}`, part.left.length ? '' : 'done');
  };

  function day(n) {
    const d = findDay(n);
    if (!d) return learn();
    const s = stat(d);
    const head = `${back('#learn', 'Bài học')}<p class="eyebrow">Ngày ${n} · ${statusText(s)}</p><h1>${d.topic}</h1>`;
    if (!d.words.length) {
      view.innerHTML = head + typeTile(d, s.parts[0], '') +
        (s.complete ? tile('#qa', 'talk', 'Hỏi đáp', 'Không bắt buộc, không tính tiến độ', 'current')
          : `<p class="note">Đúng đủ ${s.total} từ để hoàn thành tuần và mở phần Hỏi đáp (không bắt buộc).</p>`);
      return;
    }
    const item = (en, extra, vi) => `<li class="spoken"><span class="grow"><span><strong lang="en">${en}</strong> <span class="muted">${extra}</span></span><small>${vi}</small></span>${listen(en)}</li>`;
    const warmUp = n > 1 && !s.complete ? tile(`#cards/${n - 1}`, 'cards', 'Ôn 5 phút trước', `Xem lại từ của ngày ${n - 1}`, 'current') : '';
    view.innerHTML = head + warmUp +
      tile(`#cards/${n}`, 'cards', '1. Học từ mới', `${d.words.length} thẻ từ vựng`) +
      tile(`#quiz/${n}`, 'quiz', '2. Bài làm', scoreText(load()[n])) +
      s.parts.map((part, k) => typeTile(d, part, `${k + 3}. `)).join('') +
      '<h2>Câu giao tiếp</h2><ul class="list">' + d.phrases.map((x) => item(x.en, '', x.vi)).join('') +
      '</ul><h2>Từ mới</h2><ul class="list">' + d.words.map((w) => item(w.word, w.ipa, w.meaning)).join('') + '</ul>';
  }

  const answerForm = (label) => `<form id="form" autocomplete="off"><input id="answer" aria-label="${label}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">
    <button class="btn primary">Kiểm tra</button></form>`;

  // Gõ chữ: sai thì quay lại ở lượt sau, đến khi đúng hết. Câu đúng được lưu ngay.
  function type(mode, n) {
    const d = findDay(n);
    const part = d && stat(d).parts.find((x) => x.mode === mode);
    if (!part) return learn();
    const total = part.words.length;
    const top = `${back(`#day/${n}`, `Ngày ${n}`)}<p class="eyebrow">${MODES[mode]}</p>`;
    let queue = shuffle(part.left), wrong = [], i = 0, right = total - part.left.length;

    const finish = () => {
      view.innerHTML = `${top}<div class="result"><h1>Đúng ${total}/${total}</h1><p class="muted">${stat(d).complete ? (d.words.length ? 'Bạn đã hoàn thành ngày học.' : 'Bạn đã hoàn thành tuần!') : 'Làm tiếp các phần còn lại để hoàn thành ngày.'}</p></div>
        ${link(`#day/${n}`, 'Tiếp tục', 'primary')}<button class="btn" id="again">Luyện lại</button>`;
      // Luyện lại không xoá tiến độ đã đạt.
      view.querySelector('#again').onclick = () => { queue = shuffle(part.words); wrong = []; i = 0; right = 0; draw(); };
    };

    const draw = () => {
      window.scrollTo(0, 0);
      if (i === queue.length) {
        if (!wrong.length) return finish();
        view.innerHTML = `${top}<div class="result"><h1>Còn ${wrong.length} từ chưa nhớ</h1></div><button class="btn primary" id="next">Làm lại từ sai</button>`;
        view.querySelector('#next').onclick = () => { queue = shuffle(wrong); wrong = []; i = 0; draw(); };
        return;
      }
      const w = queue[i];
      const question = mode === 'fill' ? `<p class="sentence" lang="en">${esc(w.fill)}</p>`
        : mode === 'vien' ? `<h1>${w.vi}</h1>` : `<h1 lang="en">${w.word}</h1>${listen(w.word)}`;
      view.innerHTML = `${top}${bar(right, total, 'Số từ đã đúng')}<p class="muted">Đúng ${right}/${total}</p>
        <div class="question">${question}</div>${answerForm(mode === 'envi' ? 'Nghĩa tiếng Việt' : 'Từ tiếng Anh')}<div id="result" role="status"></div>`;
      const input = view.querySelector('#answer');
      input.lang = mode === 'envi' ? 'vi' : 'en';
      input.focus();
      view.querySelector('#form').onsubmit = (e) => {
        e.preventDefault();
        const text = input.value;
        if (!norm(text) || input.readOnly) return;
        input.readOnly = true;
        const ok = check(mode, w, text);
        let saved = true;
        if (ok) { right++; saved = saveTyped(`${n}-${mode}`, w.word); } else wrong.push(w);
        const other = !ok && allWords().find((x) => x !== w && (mode === 'envi' ? check(mode, x, text) : norm(x.word) === norm(text)));
        view.querySelector('#form button').remove();
        view.querySelector('#result').innerHTML = `<div class="answer ${ok ? 'ok-box' : 'bad-box'}">
          <strong>${ok ? 'Đúng ✓' : 'Sai ✗'}</strong>
          <p>Bạn gõ: <b>${esc(text.trim())}</b>${other ? `<small>${mode === 'envi' ? `Đó là nghĩa của "${other.word}".` : `"${other.word}" nghĩa là "${other.meaning}".`}</small>` : ''}</p>
          <p class="spoken"><span class="grow">Đáp án: ${mode === 'envi'
              ? `<b>${w.meaning}</b><small>Chấp nhận: ${w.accept.join(' / ')}</small><small><span lang="en">${w.word}</span> ${w.ipa}</small>`
              : `<b lang="en">${w.word}</b> ${w.ipa}<small>${w.meaning}</small>`}</span>${listen(w.word)}</p>
          ${mode === 'fill'
            ? `<p lang="en">${esc(w.fill.replace('___', w.word))}</p><p>${esc(w.why)}</p>${ok && norm(text) !== norm(w.word) ? `<p>Được tính đúng. Từ của bài là "${w.word}".</p>` : ''}`
            : `<p class="spoken"><span class="grow">Ví dụ: <span lang="en">${esc(w.example)}</span><small>${esc(w.exampleVi)}</small></span>${listen(w.example)}</p>`}
          ${saved ? '' : '<p role="alert">Không lưu được tiến độ trên máy này.</p>'}</div>
          <button class="btn primary dock" id="next">Tiếp</button>`;
        const next = view.querySelector('#next');
        next.onclick = () => { i++; draw(); };
        next.focus({ preventScroll: true });
      };
    };
    draw();
  }

  // Hỏi đáp: câu trả lời tự do nên không chấm, chỉ hiện câu mẫu để tự so sánh.
  function qa() {
    const week = days.find((d) => !d.words.length);
    if (!week || !stat(week).complete || !questions.length) return day(week?.day);
    let deck = [];
    const draw = () => {
      window.scrollTo(0, 0);
      if (!deck.length) deck = shuffle(questions);
      const item = deck.pop();
      view.innerHTML = `${back(`#day/${week.day}`, `Ngày ${week.day}`)}<p class="eyebrow">Hỏi đáp · không tính tiến độ</p>
        <div class="question"><p class="sentence" lang="en">${esc(item.q)}</p>${listen(item.q)}</div>
        ${answerForm('Câu trả lời bằng tiếng Anh')}<div id="result" role="status"></div><button class="btn" id="skip">Câu khác</button>`;
      const input = view.querySelector('#answer');
      input.lang = 'en';
      view.querySelector('#skip').onclick = draw;
      view.querySelector('#form').onsubmit = (e) => {
        e.preventDefault();
        if (!norm(input.value) || input.readOnly) return;
        input.readOnly = true;
        view.querySelector('#form button').remove();
        view.querySelector('#result').innerHTML = `<div class="answer"><p>Bạn trả lời: <b>${esc(input.value.trim())}</b></p>
          <p class="spoken"><span class="grow">Câu mẫu: <b lang="en">${esc(item.sample)}</b></span>${listen(item.sample)}</p>
          <small>Câu của bạn khác câu mẫu vẫn có thể đúng.</small></div>`;
      };
    };
    draw();
  }

  function cards(n) {
    const words = findDay(n)?.words;
    if (!words?.length) return learn();
    let queue = shuffle(words);
    const hist = []; // các hàng đợi trước đó, để bấm "quay lại"
    const step = (change) => { hist.push([...queue]); change(); draw(); };
    const undo = () => { queue = hist.pop(); draw(); };
    const draw = () => {
      const top = back(`#day/${n}`, `Ngày ${n}`);
      if (!queue.length) {
        view.innerHTML = `${top}<div class="result"><h1>Đã nhớ hết ${words.length} từ</h1></div>
          ${link(`#quiz/${n}`, 'Làm quiz luyện thêm', 'primary')}<button class="btn" id="undo">Xem lại thẻ trước</button><button class="btn" id="again">Học lại</button>`;
        view.querySelector('#again').onclick = () => cards(n);
        view.querySelector('#undo').onclick = undo;
        return;
      }
      const w = queue[0];
      const known = words.length - queue.length;
      view.innerHTML = `${top}<h1 class="eyebrow">Đã nhớ ${known}/${words.length}</h1>${bar(known, words.length, 'Số từ đã nhớ')}
        <button class="flash" id="flip"><span class="face front"><strong lang="en">${w.word}</strong><span class="muted">${w.ipa}</span><small>Chạm để xem nghĩa</small></span>
        <span class="face rear"><strong>${w.meaning}</strong><span class="example"${canSpeak ? ` data-say="${esc(w.example)}"` : ''}><span lang="en">${w.example}</span>${canSpeak ? icon('sound') : ''}</span><span class="muted">${w.exampleVi}</span><small>Chạm để lật lại</small></span></button>
        <div class="listen-row">${listen(w.word)}${listen(w.example)}</div>
        <div class="row dock"><button class="btn undo" id="undo" aria-label="Quay lại thẻ trước"${hist.length ? '' : ' disabled'}>${icon('back')}</button><button class="btn" id="again">Chưa nhớ</button><button class="btn primary" id="known">Đã nhớ</button></div>`;
      // Nút nghe thứ hai đọc câu ví dụ, ghi chữ để phân biệt.
      view.querySelectorAll('.listen-row .say').forEach((b, k) => b.append(k ? 'Câu ví dụ' : 'Từ'));
      const flip = view.querySelector('#flip');
      // Chạm vào câu ví dụ thì chỉ đọc (listener data-say ở trên), không lật thẻ.
      flip.onclick = (e) => { if (!e.target.closest('[data-say]')) flip.classList.toggle('flipped'); };
      view.querySelector('#again').onclick = () => step(() => queue.push(queue.shift()));
      view.querySelector('#known').onclick = () => step(() => queue.shift());
      view.querySelector('#undo').onclick = undo;
    };
    draw();
  }

  // id là số ngày, hoặc "learned" (ôn các ngày đã học). Ngày không có từ mới = quiz tổng hợp.
  function quiz(id) {
    const d = findDay(Number(id));
    const words = id === 'learned' ? learnedWords() : d?.words;
    if (!words?.length) return review();
    runQuiz(id, makeQuiz(words, allWords(), d ? words.length : 20), d, d ? `#day/${d.day}` : '#review');
  }

  // saveDay rỗng = lượt ôn, không tính điểm.
  function runQuiz(id, qs, saveDay, backHref) {
    let i = 0, score = 0;
    const wrong = [];
    const draw = () => {
      window.scrollTo(0, 0);
      if (i === qs.length) {
        const saved = !saveDay || saveScore(saveDay.day, score, qs.length);
        const result = { score, total: qs.length };
        const title = score === qs.length ? 'Xuất sắc!' : passed(result) ? 'Làm tốt lắm!' : 'Cố thêm chút nữa!';
        view.innerHTML = `<div class="result"><div class="ring" style="--p:${(score / qs.length) * 100}"><span>${score}/${qs.length}</span></div>
          <h1>${title}</h1><p class="muted">Quiz để luyện thêm, không tính hoàn thành ngày.</p></div>
          ${saved ? '' : '<p role="alert">Không lưu được tiến độ trên máy này.</p>'}
          ${wrong.length ? `<h2>Từ trả lời sai</h2><ul class="list">${wrong.map((w) => `<li class="spoken"><span class="grow"><strong lang="en">${w.word}</strong><small>${w.meaning}</small></span>${listen(w.word)}</li>`).join('')}</ul>
          <button class="btn primary" id="retry">Ôn lại ${wrong.length} từ sai</button>` : ''}
          <button class="btn" id="again">Làm lại cả bài</button>${link(backHref, 'Quay lại')}`;
        view.querySelector('#again').onclick = () => quiz(id);
        const retry = view.querySelector('#retry');
        if (retry) retry.onclick = () => runQuiz(id, makeQuiz(wrong, allWords(), wrong.length), null, backHref);
        return;
      }
      const q = qs[i];
      // Câu Việt → Anh: chỉ cho nghe sau khi trả lời, kẻo lộ đáp án.
      view.innerHTML = `${back(backHref, 'Thoát')}<p class="eyebrow">Câu ${i + 1}/${qs.length}</p>${bar(i + 1, qs.length, 'Vị trí câu hỏi')}
        <div class="question">${q.reverse
          ? `<h1>${q.item.meaning}</h1><p class="muted">tiếng Anh là gì?</p>`
          : `<h1 lang="en">${q.item.word}</h1><p class="muted">nghĩa là gì?</p>${listen(q.item.word)}`}</div>` +
        q.options.map((o) => `<button class="btn option" ${q.reverse ? 'lang="en"' : ''}>${o}</button>`).join('') + '<p class="feedback" role="status"></p>';
      const buttons = [...view.querySelectorAll('.option')];
      buttons.forEach((b, k) => b.onclick = () => {
        const right = q.options[k] === q.answer;
        if (right) score++;
        else wrong.push(q.item);
        if (q.reverse) view.querySelector('.question').insertAdjacentHTML('beforeend', listen(q.item.word));
        buttons.forEach((x, j) => { x.disabled = true; if (q.options[j] === q.answer) x.classList.add('ok'); });
        if (!right) b.classList.add('bad');
        const feedback = view.querySelector('.feedback');
        feedback.textContent = right ? 'Đúng rồi!' : `Chưa đúng. Đáp án: ${q.answer}`;
        feedback.classList.add(right ? 'good' : 'wrong');
        view.insertAdjacentHTML('beforeend', `<div class="dock"><button class="btn primary" id="next">${i < qs.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả'}</button></div>`);
        view.querySelector('#next').onclick = () => { i++; draw(); };
      });
    };
    draw();
  }

  function review() {
    const count = learnedWords().length;
    view.innerHTML = '<h1>Ôn tập</h1>' +
      (count ? tile('#quiz/learned', 'cards', 'Ôn từ đã nhớ', `Quiz từ ${count} từ của các ngày đã hoàn thành`, 'current')
        : '<p class="note">Hoàn thành một ngày học để mở phần ôn từ đã nhớ.</p>');
  }

  // Thông báo qua OneSignal, chỉ tải khi đã điền App ID.
  let push = null;
  if (ONESIGNAL_APP_ID) {
    window.OneSignalDeferred = [async (os) => {
      // Worker nằm ở thư mục riêng để không đè lên sw.js.
      await os.init({ appId: ONESIGNAL_APP_ID, serviceWorkerPath: 'push/onesignal/OneSignalSDKWorker.js', serviceWorkerParam: { scope: '/push/onesignal/' } });
      push = os;
      const refresh = () => { if (location.hash === '#progress' && days.length) progress(); };
      os.User.PushSubscription.addEventListener('change', refresh);
      refresh();
    }];
    const sdk = document.createElement('script');
    sdk.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
    sdk.defer = true;
    document.head.append(sdk);
  }

  const reminder = () => {
    if (!ONESIGNAL_APP_ID) return '';
    const body = !push ? '<p class="note">Đang tải phần thông báo (cần có mạng).</p>'
      : !push.Notifications.isPushSupported() ? '<p class="note">Trên iPhone (iOS 16.4 trở lên): thêm app vào màn hình chính rồi mở từ biểu tượng để bật thông báo.</p>'
        : push.User.PushSubscription.optedIn ? '<p class="muted">Thông báo đang bật.</p><button class="btn" id="push">Tắt thông báo</button>'
          : '<button class="btn primary" id="push">Bật thông báo</button>';
    return `<h2>Nhắc học lúc 20:00</h2>${body}<p class="muted" id="push-status" role="status"></p>`;
  };

  function bindReminder() {
    const button = view.querySelector('#push');
    if (!button) return;
    button.onclick = async () => {
      const sub = push.User.PushSubscription;
      const turnOn = !sub.optedIn;
      button.disabled = true;
      try {
        await (turnOn ? sub.optIn() : sub.optOut());
        progress();
        if (turnOn && !push.Notifications.permission) view.querySelector('#push-status').textContent = 'Chưa được cho phép. Hãy bật thông báo cho app trong Cài đặt của máy.';
      } catch {
        button.disabled = false;
        view.querySelector('#push-status').textContent = 'Không đổi được thông báo. Kiểm tra mạng rồi thử lại.';
      }
    };
  }

  function progress() {
    view.innerHTML = '<h1>Tiến độ</h1>' + summary() + '<h2>Từng ngày</h2><ul class="list">' + days.map((d) => {
      const s = stat(d);
      return `<li><span class="split"><strong>Ngày ${d.day}</strong><span class="muted">${s.done}/${s.total}${s.complete ? ' · Hoàn thành' : ''}</span></span>
        <small>${d.topic}</small>${bar(s.done, s.total, `Tiến độ ngày ${d.day}`)}</li>`;
    }).join('') + '</ul>' + reminder();
    bindReminder();
  }

  function route() {
    const [page, arg, extra] = location.hash.slice(1).split('/');
    const pages = { learn, review, progress, qa, type: () => type(arg, Number(extra)), day: () => day(Number(arg)), cards: () => cards(Number(arg)), quiz: () => quiz(arg) };
    window.scrollTo(0, 0);
    if (canSpeak) speechSynthesis.cancel();
    // Chặn cả khi gõ thẳng địa chỉ của ngày đang khóa.
    const target = findDay(Number(page === 'type' ? extra : arg));
    (target && !unlocked(days, target, loadTyped()) ? learn : pages[page] || learn)();
    const tab = page === 'review' || arg === 'learned' ? 'review' : page === 'progress' ? 'progress' : 'learn';
    document.querySelectorAll('nav a').forEach((a) => (a.hash === `#${tab}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  }

  fetch('data/lessons.json')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => { days = data.days; questions = data.questions || []; if (data.week > 1) key = `${BASE_KEY}-w${data.week}`; window.onhashchange = route; route(); })
    .catch(() => { view.textContent = 'Không tải được bài học. Hãy kiểm tra mạng rồi mở lại.'; });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
}
