// Linh vật pixel trên đầu trang: gõ chữ khi mới vào, đứng chơi, ngủ khi để lâu, ưỡn người khi được đánh thức.
(() => {
  const host = document.getElementById('pet');
  if (!host) return;
  const TEXT = 'Vào học tiếng Anh thôi';
  // Mèo cam nhìn chính diện: K viền, O cam, D vằn, W kem, P tai, N mũi, E mắt, H ánh mắt, A/B chân, T/Y đuôi.
  const GRID = [
    '..KK..........KK..',
    '..KOK........KOK..',
    '.KOPOK......KOPOK.',
    '.KOOOOKKKKKKOOOOK.',
    '.KOOOOOODDOOOOOOK.',
    '.KOOOOODOODOOOOOK.',
    '.KOOHEOOOOOOHEOOK.',
    '.KOOEEOOOOOOEEOOK.',
    'KOOOEEOOOOOOEEOOOK',
    'KOOOOOWWNNWWOOOOOK',
    '.KOOOOOWWWWOOOOOK.',
    '..KKKKKKKKKKKKKK..',
    '....KOOWWWWOOK...Y',
    '....KDOWWWWODK..TT',
    '....KOOWWWWOOKTTT.',
    '...KAAK....KBBK...',
  ];
  const CLS = { K: 'k', O: 'b', D: 'd', W: 'w', P: 'p', N: 'n', E: 'e', H: 'hl', A: 'la', B: 'lb', T: 'tl', Y: 'ty' };
  const rects = GRID.flatMap((row, y) => [...row].map((c, x) => (CLS[c] ? `<rect class="${CLS[c]}" x="${x}" y="${y}" width="1" height="1"/>` : ''))).join('');
  host.innerHTML = `<div class="stage"><div class="field"><button class="pet" aria-label="Linh vật. Chạm để chơi hoặc đánh thức">
    <svg class="crab" viewBox="0 0 18 16" width="63" height="56" aria-hidden="true">${rects}</svg>
    <span class="laptop" aria-hidden="true"></span><span class="zzz" aria-hidden="true"><b>z</b><b>z</b><b>Z</b></span></button></div>
    <div class="brand" aria-hidden="true"><span class="t"></span><span class="rest">${TEXT}</span></div></div>`;
  host.hidden = false;

  const pet = host.querySelector('.pet');
  const brand = host.querySelector('.brand');
  const typed = brand.querySelector('.t');
  const rest = brand.querySelector('.rest');
  const SLEEP_AFTER = 30000;
  let gen = 0, sleepTimer;

  // Mỗi lần đổi trạng thái tăng gen để huỷ các hẹn giờ của trạng thái cũ.
  const to = (s) => { gen++; pet.dataset.s = s; };
  const later = (ms, fn) => { const g = gen; setTimeout(() => { if (g === gen) fn(); }, ms); };
  const rand = (a, b) => a + Math.random() * (b - a);

  function idle() {
    to('idle');
    later(rand(2500, 5500), () => {
      to(Math.random() < .5 ? 'hop' : 'wiggle');
      later(1700, idle);
    });
  }

  // Mèo gõ laptop, chữ tiêu đề hiện dần ra.
  function typing(k = 0) {
    if (!k) { to('type'); brand.classList.add('typing'); }
    typed.textContent = TEXT.slice(0, k);
    rest.textContent = TEXT.slice(k);
    if (k < TEXT.length) return later(rand(90, 150), () => typing(k + 1));
    later(1500, () => { brand.classList.remove('typing'); idle(); });
  }

  function poke() {
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => to('sleep'), SLEEP_AFTER);
    if (pet.dataset.s === 'sleep') { to('stretch'); later(1400, idle); }
  }

  // Chạm vào linh vật khi đang tỉnh: nhảy một cái.
  pet.addEventListener('click', () => { if (pet.dataset.s === 'idle') { to('hop'); later(1200, idle); } });
  ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, poke, { passive: true }));
  window.addEventListener('hashchange', poke);

  poke();
  typing();
})();
