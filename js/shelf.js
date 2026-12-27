// The shelf: stands the list of releases up as software boxes on a curved shelf, with a caption,
// a 2026 ruler and a sheet that grows out of the open box. The list in the HTML is the content.
// Without this file, it is simply a readable list.

const wrap = document.querySelector('[data-shelf]');
const list = wrap && wrap.querySelector('[data-shelf-list]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const build = () => {
  const items = [...list.children].map((li) => {
    const q = (s) => li.querySelector(s);
    const name = q('h3').textContent, iso = q('time').getAttribute('datetime');
    return { li, key: li.dataset.key, name, iso, date: q('time').textContent, label: q('.label').textContent,
      line: li.dataset.line || q('.rel__line').textContent, copy: q('.rel__copy').textContent, link: q('a.link'), shot: q('.rel__shot').firstElementChild };
  });
  const last = items.length - 1;

  /* ---------- build the parts ---------- */
  const stage = el('div', 'stage');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'My releases. Use the left and right arrow keys to move along the shelf.');
  stage.append(el('div', 'stage__size'), el('div', 'stage__floor'));
  items.forEach((it, i) => {
    const [first, ...rest] = it.name.split(' '), foot = /^RIVET \d/.test(it.name) ? rest.join(' ') : it.iso.slice(0, 4);
    const box = el('button', `box box--${it.key}`);
    box.type = 'button'; box.dataset.i = i;
    box.innerHTML = `<span class="box__face box__spine"><span class="box__name">${/^RIVET \d/.test(it.name) ? first : it.name}</span><span class="box__foot">${foot}</span></span>`
      + `<span class="box__face box__front"><span class="box__title"><span>${first}</span><span>${rest.join(' ')}</span></span><span class="box__art"></span></span>`
      + ['back', 'rim', 'pages', 'lip', 'fore', 'under'].map((k) => `<span class="box__face box__${k}"></span>`).join('');
    const art = box.querySelector('.box__art');
    if (it.shot.matches('img')) {
      const pic = new Image();
      pic.alt = ''; pic.draggable = false; pic.decoding = 'async'; pic.dataset.src = it.shot.getAttribute('src');
      art.append(pic);
    } else art.innerHTML = [...it.shot.children].slice(1).map((p) => `<span class="${p.className}">${p.innerHTML}</span>`).join('');
    stage.append(box);
    it.box = box; it.front = box.querySelector('.box__front'); it.lift = 0;
  });

  const cap = el('div', 'cap wrap');
  const text = el('div', 'cap__text');
  const rows = ['name', 'date', 'line'].map((k) => { const r = el('p', `cap__row cap__${k}`); 
    // Every book's words stand here unseen, so the row is always as tall as the longest and the buttons never move.
    items.forEach((it) => { const s = el('span', 'cap__size'); s.setAttribute('aria-hidden', 'true'); s.textContent = it[k]; r.append(s); });
    text.append(r); return [k, r];
  });
  const icon = (d) => `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="${d}"/></svg>`;
  const prev = el('button', 'round', icon('M9 2L4 7l5 5')), next = el('button', 'round', icon('M5 2l5 5-5 5'));
  prev.type = next.type = 'button';
  prev.setAttribute('aria-label', 'Previous release'); next.setAttribute('aria-label', 'Next release');
  const look = el('button', 'btn btn--ghost', 'Open the book'); look.type = 'button';
  const controls = el('div', 'cap__controls'); controls.append(prev, next, look);
  cap.append(text, controls);

  const live = el('p', 'sr-only'); live.setAttribute('aria-live', 'polite');

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ruler = el('div', 'ruler wrap'); ruler.setAttribute('aria-hidden', 'true');
  const line = el('div', 'ruler__line', months.map((m, i) => `<span class="ruler__month" style="left:${i / 12 * 100}%">${m}</span>`).join(''));
  ruler.append(line);
  // A known day sits on its day. A month alone sits in the middle, and several share the month evenly.
  items.forEach((it) => {
    const [, m, d] = it.iso.split('-').map(Number);
    const same = items.filter((o) => o.iso === it.iso);
    it.at = (m - 1 + (d ? (d - .5) / new Date(2026, m, 0).getDate() : (same.indexOf(it) + 1) / (same.length + 1))) / 12;
    const mark = el('span', 'ruler__mark'); mark.style.left = `${it.at * 100}%`; line.append(mark);
  });
  const dot = el('span', 'ruler__dot'); line.append(dot);

  wrap.append(stage, cap, ruler, live);
  list.hidden = true;

  /* ---------- geometry ---------- */
  const P = 1400, STEP = 2, EYE = .95; // the eye is this many book heights above the middle of the books
  const floor = stage.querySelector('.stage__floor');
  let H, ws, d, gap, U, table, margin;
  const measure = () => {
    H = stage.querySelector('.stage__size').offsetHeight; // the CSS decides the height
    ws = H * .17; d = H * .74; gap = H * .035; U = H * (innerWidth < 768 ? 1.05 : 1.3);
    stage.style.setProperty('--H', `${H}px`); stage.style.setProperty('--eye', `${H * EYE}px`);
    margin = parseFloat(getComputedStyle(cap).paddingLeft);
    const far = last * (ws + gap) + d; table = [0];
    for (let u = 0, x = 0; u <= far; u += STEP) { x += STEP / (1 + ((u + STEP / 2) / U) ** 1.6); table.push(x); }
  };
  const xOf = (u) => { const a = Math.abs(u) / STEP, i = Math.min(Math.floor(a), table.length - 2); return Math.sign(u) * (table[i] + (table[i + 1] - table[i]) * (a - i)); };
  const smooth = (t) => t * t * (3 - 2 * t);

  let s = last, T = last, shown = -1, hover = -1, tx = 0, ty = 0, tiltX = 0, tiltY = 0;
  let dragging = false, visible = false, raf = 0, before = 0;

  // One light, up and to the left, a little in front. Every face is as bright as it faces that light.
  const LIGHT = [-.25, .76]; // across, towards the viewer; its height only matters to the page tops
  const lit = (x, z) => .38 + .62 * Math.max(0, x * LIGHT[0] + z * LIGHT[1]) / .8;

  const layout = () => {
    const E = H * EYE;
    let from = Infinity, to = -Infinity;
    const at = items.map((it, i) => {
      const r = i - s, B = Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : .5 * Math.sign(r);
      const u = r * (ws + gap) + (d - ws + 1.4 * gap) * B;
      const sc = 1 / (1 + (Math.abs(u) / U) ** 1.6), o = smooth(Math.max(0, 1 - Math.abs(r)));
      const z = P * (1 - 1 / sc) + o * H * .1, k = (P - z) / P, x = xOf(u);
      const y = H * .5 * (1 - sc) * .42 + o * H * .012;
      const turn = Math.sign(u) * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) - 90 * o;
      // How far the books reach on screen, corner by corner.
      const c = Math.cos(turn * Math.PI / 180), n = Math.sin(turn * Math.PI / 180);
      for (const a of [-ws / 2, ws / 2]) for (const b of [-d / 2, d / 2]) {
        const edge = (x * k + a * c + b * n) / (k - (b * c - a * n) / P);
        from = Math.min(from, edge); to = Math.max(to, edge);
      }
      return { it, u, sc, o, z, k, x, y, turn, c, n };
    });
    // Keep what can be seen in the middle of the page. A shelf wider than the screen only moves in to its margin.
    const half = stage.clientWidth / 2 - margin;
    const shift = to - from <= half * 2 ? -(from + to) / 2 : clamp(0, half - to, -half - from);
    floor.style.transform = `translateX(${((from + to) / 2 + shift).toFixed(1)}px) scaleX(${((to - from) / floor.offsetWidth * 1.12).toFixed(3)})`;

    at.forEach(({ it, u, sc, o, z, k, x, y, turn, c, n }) => {
      const up = it.lift * H * .05;
      const st = it.box.style;
      st.transform = `translate3d(${((x + shift) * k).toFixed(2)}px,${((y - up + E) * k - E).toFixed(2)}px,${z.toFixed(2)}px) rotateX(${(tiltX * o).toFixed(3)}deg) rotateY(${(turn + tiltY * o).toFixed(3)}deg)`;
      st.zIndex = Math.round(3000 + z);
      // Covers standing in the gap between two books get little of the light.
      const gapped = 1 - .5 * (1 - o) ** 3, far = 1 - (1 - sc) * .3;
      const spine = lit(n, c) * far, front = Math.max(.3, lit(c, -n) * gapped), back = Math.max(.3, Math.min(lit(-c, n) * gapped, spine * .62));
      st.setProperty('--spine', (1 - Math.min(1, spine)).toFixed(3));
      st.setProperty('--front', (1 - Math.min(1, front / .97)).toFixed(3));
      st.setProperty('--back', (1 - back).toFixed(3));
      st.setProperty('--cast', (u > 0 ? Math.min(1, u / (d * .6)) * (1 - o) : 0).toFixed(3)); // from the book on its left
      st.setProperty('--gap', (1 - o).toFixed(3));
      st.setProperty('--up', `${(up * k).toFixed(1)}px`);
    });
    const a = clamp(Math.floor(s), 0, last - 1), f = s - a;
    dot.style.left = `${(items[a].at + (items[a + 1].at - items[a].at) * f) * 100}%`;
  };

  /* ---------- caption ---------- */
  let saying = 0;
  const caption = (i) => {
    if (i === shown) return;
    const dir = Math.sign(i - shown), first = shown < 0; shown = i;
    items.forEach((it, j) => {
      const open = j === i;
      it.box.tabIndex = open ? 0 : -1;
      it.box.setAttribute('aria-label', `${it.name}, ${it.date}${open ? '. Open the book' : ''}`);
      if (open) it.box.setAttribute('aria-current', 'true'); else it.box.removeAttribute('aria-current');
    });
    prev.disabled = i === 0; next.disabled = i === last;
    rows.forEach(([k, row]) => {
      const old = [...row.querySelectorAll(':scope > :not(.cap__size)')], now = el('span', '');
      now.textContent = items[i][k]; row.append(now);
      if (first || reduced) { old.forEach((o) => o.remove()); return; }
      const opt = { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' };
      old.slice(0, -1).forEach((o) => o.remove());
      const out = old[old.length - 1];
      out.setAttribute('aria-hidden', 'true');
      out.animate([{ transform: 'none' }, { transform: `translateX(${-dir * 101}%)` }], opt).onfinish = () => out.remove();
      now.animate([{ transform: `translateX(${dir * 101}%)` }, { transform: 'none' }], opt);
    });
    clearTimeout(saying);
    if (!first) saying = setTimeout(() => { live.textContent = `${items[i].name}, ${items[i].date}. ${items[i].line}`; }, 400);
  };

  /* ---------- the loop: only while something moves and the shelf is on screen ---------- */
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(now - before, 50) / 1000; before = now;
    s += (T - s) * (1 - Math.exp(-(dragging ? 18 : 5.2) * dt));
    let busy = dragging || Math.abs(T - s) > .0004;
    if (!busy) s = T;
    const e = 1 - Math.exp(-7 * dt);
    tiltX += (tx - tiltX) * e; tiltY += (ty - tiltY) * e;
    if (Math.abs(tx - tiltX) + Math.abs(ty - tiltY) > .01) busy = true;
    items.forEach((it, i) => {
      const to = i === hover && i !== Math.round(T) ? 1 : 0;
      it.lift += (to - it.lift) * (1 - Math.exp(-12 * dt));
      if (Math.abs(to - it.lift) > .002) busy = true; else it.lift = to;
    });
    layout();
    stage.dataset.moving = busy;
    if (busy && visible) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (reduced) { s = T; items.forEach((it) => { it.lift = 0; }); layout(); return; }
    if (!raf && visible) { before = performance.now(); raf = requestAnimationFrame(tick); }
  };
  const go = (i) => { T = clamp(i, 0, last); caption(Math.round(T)); wake(); };
  const current = () => Math.round(T);

  /* ---------- controls ---------- */
  prev.addEventListener('click', () => go(current() - 1));
  next.addEventListener('click', () => go(current() + 1));
  look.addEventListener('click', () => openSheet(current(), true));
  stage.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const to = { ArrowRight: current() + 1, ArrowLeft: current() - 1, Home: 0, End: last }[e.key];
    if (to == null) return;
    e.preventDefault(); go(to); items[current()].box.focus({ preventScroll: true });
  });

  // Which box is under the pointer? The open one stands exactly edge-on to its own button, an angle the
  // browser can't hit-test, so it is found by its place on screen.
  const pick = (e) => {
    const i = current();
    if (Math.abs(T - s) < .2) {
      const r = items[i].front.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return i;
    }
    const box = e.target.closest('.box');
    return box ? +box.dataset.i : -1;
  };

  let start = null, moved = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    start = { x: e.clientX, T, id: e.pointerId }; moved = false;
  });
  stage.addEventListener('pointermove', (e) => {
    if (start && e.pointerId === start.id) {
      const dx = e.clientX - start.x;
      if (!dragging && Math.abs(dx) > 5) { dragging = moved = true; stage.setPointerCapture(e.pointerId); stage.classList.add('is-dragging'); stage.style.cursor = ''; hover = -1; tx = ty = 0; }
      if (dragging) { T = clamp(start.T - dx / (ws + gap), 0, last); caption(Math.round(T)); wake(); }
      return;
    }
    if (e.pointerType === 'touch' || reduced) return;
    const i = pick(e);
    hover = i; tx = ty = 0;
    stage.style.cursor = i < 0 ? '' : 'pointer';
    if (i === current() && Math.abs(T - s) < .2) {
      const r = items[i].front.getBoundingClientRect();
      ty = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * 8;
      tx = -clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) * 5;
    }
    wake();
  });
  const release = (e) => {
    if (!start || e.pointerId !== start.id) return;
    start = null;
    if (dragging) { dragging = false; stage.classList.remove('is-dragging'); go(Math.round(T)); }
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('pointerleave', () => { if (!dragging) { hover = -1; tx = ty = 0; wake(); } });
  stage.addEventListener('dragstart', (e) => e.preventDefault());
  stage.addEventListener('click', (e) => {
    if (moved) { moved = false; return; }
    const i = e.detail ? pick(e) : +(e.target.closest('.box') || {}).dataset?.i; // detail 0: Enter or Space
    if (!(i >= 0)) return;
    if (i === current()) openSheet(i, true); else go(i);
  });

  // Sideways wheel or trackpad only. Up and down belongs to the page.
  let settle = 0;
  stage.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); e.stopPropagation();
    T = clamp(T + e.deltaX / (ws + gap) * .6, 0, last); caption(Math.round(T)); wake();
    clearTimeout(settle); settle = setTimeout(() => go(Math.round(T)), 140);
  }, { passive: false });

  ruler.addEventListener('click', (e) => {
    const r = line.getBoundingClientRect(), at = (e.clientX - r.left) / r.width;
    go(items.reduce((best, it, i) => (Math.abs(it.at - at) < Math.abs(items[best].at - at) ? i : best), 0));
  });

  /* ---------- the sheet ---------- */
  const sheet = el('dialog', 'unbox');
  sheet.setAttribute('aria-labelledby', 'unbox-title');
  sheet.dataset.lenisPrevent = '';
  document.body.append(sheet);
  let opened = -1, grow = null, closing = false;
  const EASE = 'cubic-bezier(.76,0,.18,1)';

  // The front of the open box, wherever it is now, as an inset of the screen.
  const boxInset = (i) => {
    const r = items[i].front.getBoundingClientRect(), w = sheet.clientWidth || innerWidth, h = sheet.clientHeight || innerHeight;
    return `inset(${r.top}px ${w - r.right}px ${h - r.bottom}px ${r.left}px round 2px)`;
  };
  const lock = (on) => {
    const bar = on ? innerWidth - root.clientWidth : 0; // the page must not shift when its scrollbar goes
    root.classList.toggle('sheet-lock', on);
    root.style.setProperty('--bar', `${bar}px`);
    const lenis = window.__wkLenis; if (lenis) on ? lenis.stop() : lenis.start();
  };
  const cover = (on) => { root.classList.toggle('sheet-open', on); dispatchEvent(new Event('wk-wake')); }; // rest the cloud while it's hidden

  function openSheet(i, push) {
    if (opened >= 0) return;
    const it = items[i];
    opened = i; closing = false;
    s = T = i; tx = ty = tiltX = tiltY = 0; hover = -1; caption(i); layout();
    sheet.className = `unbox box--${it.key}`;
    const m = (tag, cls, html) => `<${tag} class="${cls}"><span class="mask"><span class="mask__in">${html}</span></span></${tag}>`;
    const link = it.link.cloneNode(true); link.className = 'unbox__link';
    sheet.innerHTML = `<button class="unbox__close" type="button">Close</button><div class="unbox__in"><div class="unbox__text">`
      + m('p', 'unbox__date', it.label) + `<h2 class="unbox__title" id="unbox-title"><span class="mask"><span class="mask__in">${it.name}</span></span></h2>`
      + (it.copy.startsWith(it.line) ? '' : m('p', 'unbox__line', it.line)) + m('p', 'unbox__copy', it.copy) + m('p', 'unbox__go', link.outerHTML)
      + '</div><div class="unbox__shot"></div></div>';
    const shot = it.shot.cloneNode(true);
    if (shot.matches('img')) shot.loading = 'eager';
    sheet.querySelector('.unbox__shot').append(shot);
    sheet.querySelector('.unbox__close').addEventListener('click', askClose);
    if (push) {
      history.scrollRestoration = 'manual'; // Back must not move the page under the closing sheet
      history.pushState({ wkSheet: i }, '');
    }
    lock(true);
    sheet.showModal(); sheet.scrollTop = 0;
    sheet.querySelector('.unbox__close').focus({ preventScroll: true });
    if (reduced) { cover(true); return; }
    grow = sheet.animate([{ clipPath: boxInset(i) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 900, easing: EASE, fill: 'both' });
    grow.onfinish = () => { if (!closing) { grow.cancel(); cover(true); } };
    sheet.animate([{ opacity: 0 }, { opacity: 1 }], 160); // the box front turns into the sheet, no snap
    sheet.querySelectorAll('.mask__in').forEach((n, j) => n.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }],
      { duration: 700, delay: 420 + j * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    shot.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 900, delay: 480, easing: EASE, fill: 'backwards' });
  }
  const finish = () => {
    const i = opened; if (i < 0) return;
    opened = -1; closing = false;
    if (grow) { grow.cancel(); grow = null; }
    if (sheet.open) sheet.close();
    sheet.innerHTML = '';
    lock(false); cover(false);
    if (!(history.state && history.state.wkSheet != null)) history.scrollRestoration = 'auto';
    items[i].box.focus({ preventScroll: true });
    wake();
  };
  const closeSheet = () => {
    if (opened < 0 || closing) return;
    closing = true;
    measure(); layout();
    if (!reduced) {
      const r = items[opened].front.getBoundingClientRect(); // after a resize the box may have moved off screen
      if (r.top < 0 || r.bottom > innerHeight) {
        const lenis = window.__wkLenis, y = scrollY + r.top + r.height / 2 - innerHeight / 2;
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' });
      }
    }
    if (reduced) { finish(); return; }
    cover(false);
    const from = getComputedStyle(sheet).clipPath;
    if (grow) grow.cancel();
    grow = sheet.animate([{ clipPath: from === 'none' ? 'inset(0px 0px 0px 0px round 0px)' : from }, { clipPath: boxInset(opened) }], { duration: 750, easing: EASE, fill: 'both' });
    const melt = sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 550, fill: 'both' });
    grow.onfinish = () => { finish(); melt.cancel(); };
  };
  // Every way out goes through the browser's history, so Back, Escape and Close all agree.
  function askClose() { if (closing) return; if (history.state && history.state.wkSheet != null) history.back(); else closeSheet(); }
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); askClose(); });
  sheet.addEventListener('close', () => { if (opened >= 0) finish(); });
  // Nothing in the sheet to scroll? Then the wheel must not reach the page underneath.
  sheet.addEventListener('wheel', (e) => { if (sheet.scrollHeight <= sheet.clientHeight) e.preventDefault(); }, { passive: false });
  addEventListener('popstate', (e) => {
    const i = e.state && e.state.wkSheet;
    if (i != null && items[i]) { if (opened < 0) openSheet(i, false); } else closeSheet();
  });
  if (history.state && history.state.wkSheet != null) history.replaceState(null, '');

  /* ---------- start ---------- */
  new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }).observe(stage);
  const near = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    stage.querySelectorAll('img[data-src]').forEach((p) => { p.src = p.dataset.src; });
    near.disconnect();
  }, { rootMargin: '900px 0px' });
  near.observe(stage);
  addEventListener('resize', () => { measure(); layout(); });
  measure(); caption(last); layout();
  wrap.classList.add('is-3d');
};

if (list) build();
