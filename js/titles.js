// Section titles: the letters roll up from behind a mask the first time a title is seen, then lean
// heavier as the pointer passes. Split for the eye only: screen readers get the title as one piece.
// The hero name is already split in the HTML and rolls in with CSS alone, so it never waits for this file.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const ROLL = 550, GAP = 28; // the same as in css/motion.css
const BUMP = 95, REST = 600, HEAVY = 860; // Geist has a weight axis and no width axis
const make = (cls, text) => { const n = document.createElement('span'); n.className = cls; if (text) n.textContent = text; return n; };

const setUp = (title) => {
  const hero = title.closest('.hero'), words = title.textContent.trim().replace(/\s+/g, ' ');
  let letters = [], raf = 0, before = 0, x = null, y = null;

  // Find the lines as the browser breaks them now, then hold each one together.
  const split = (seen) => {
    title.textContent = words;
    const range = document.createRange(), node = title.firstChild, lines = [];
    let top = null;
    for (let i = 0; i < words.length; i++) {
      range.setStart(node, i); range.setEnd(node, i + 1);
      const r = range.getClientRects()[0];
      if (!lines.length || (r && r.width && r.top - top > r.height / 2)) { lines.push(''); if (r) top = r.top; }
      lines[lines.length - 1] += words[i];
    }
    const show = make('title__show'); show.setAttribute('aria-hidden', 'true');
    let n = 0;
    for (const text of lines) {
      const line = make('title__line');
      for (const c of text.trimEnd()) {
        if (c === ' ') { line.append(' '); continue; }
        const letter = make('title__ch', c); letter.style.setProperty('--i', n++); line.append(letter);
      }
      show.append(line);
    }
    title.replaceChildren(make('sr-only', words), show);
    title.classList.add('is-split'); title.classList.toggle('is-seen', seen); title.classList.toggle('is-done', seen);
    measure();
  };
  const measure = () => {
    const box = title.getBoundingClientRect();
    letters = [...title.querySelectorAll('.title__ch')].map((el) => {
      const l = el.parentNode.getBoundingClientRect(), r = el.getBoundingClientRect();
      return { el, x: r.left + r.width / 2 - box.left, y: l.top + l.height / 2 - box.top, h: l.height, w: REST };
    });
  };
  const done = () => { title.classList.add('is-done'); measure(); };

  const tick = (now) => {
    raf = 0;
    const e = 1 - Math.exp(-11 * Math.min(now - before, 50) / 1000); before = now;
    let busy = false;
    for (const l of letters) {
      const near = x === null || Math.abs(y - l.y) > l.h * .6 ? 0 : Math.exp(-(((x - l.x) / (BUMP / 2)) ** 2));
      const to = REST + (HEAVY - REST) * near;
      if (l.w === to) continue;
      if (Math.abs(to - l.w) < 1) l.w = to; else { l.w += (to - l.w) * e; busy = true; }
      l.el.style.fontWeight = l.w === REST ? '' : l.w.toFixed(0);
    }
    if (busy) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { before = performance.now(); raf = requestAnimationFrame(tick); } };
  if (fine) {
    title.addEventListener('pointermove', (e) => {
      if (!title.classList.contains('is-done')) return;
      const r = title.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top; wake();
    });
    title.addEventListener('pointerleave', () => { x = y = null; wake(); });
  }

  const time = () => ROLL + title.querySelectorAll('.title__ch').length * GAP;
  if (hero) { setTimeout(done, time() + 200); return () => { if (title.classList.contains('is-done')) measure(); }; }

  // A title already on screen when the page opens stays as it is. The rest wait below the fold.
  // The tall margin above catches titles that a fast scroll jumps straight past.
  const onScreen = title.getBoundingClientRect().top < innerHeight;
  split(onScreen);
  if (!onScreen) {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect(); title.classList.add('is-seen'); setTimeout(done, time());
    }, { rootMargin: '99999px 0px -12% 0px' });
    io.observe(title);
  }
  return () => split(title.classList.contains('is-seen'));
};

if (!reduced) {
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(() => {
    const again = [...document.querySelectorAll('[data-title]')].map(setUp);
    let width = innerWidth, wait = 0;
    const redo = () => { clearTimeout(wait); wait = setTimeout(() => again.forEach((f) => f()), 120); };
    addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; redo(); } }); // phone toolbars change the height only
    if (document.fonts) document.fonts.addEventListener('loadingdone', redo); // a late font breaks the lines differently
  });
}
