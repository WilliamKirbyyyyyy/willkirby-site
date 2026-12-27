// The particle cloud: finds the [data-cloud] slots on the page and keeps one canvas in step
// with whichever is nearest the middle of the screen. The drawing itself is in cloud-engine.js.
// Three modes: running, paused by the visitor, and still (reduced motion or a slow machine).

const root = document.documentElement;
const slots = [...document.querySelectorAll('[data-cloud]')];
const button = document.querySelector('[data-cloud-toggle]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const oneColumn = matchMedia('(max-width: 899px)'); // no room to travel beside the words: re-form in place
const KEY = 'wk-motion-paused';

let canvas = document.querySelector('#cloud');
let createCloud, cloud = null, current = null;
let small = innerWidth < 768, still = reduced, userPaused = false;
let raf = 0, stepped = false, settled = false, changedAt = 0, size = '', rush = 0;
let frames = 0, since = 0, measuring = true, checked = false;

// index.html asks for this file with ?v=... The files it loads carry the same version, so a visitor
// never gets a new cloud.js with an old engine. Change the number there whenever a cloud file changes.
const version = new URL(import.meta.url).search;

try { userPaused = localStorage.getItem(KEY) === '1'; } catch { /* storage blocked: start playing */ }

const nearest = () => {
  let best = null, distance = Infinity;
  for (const slot of slots) {
    const r = slot.getBoundingClientRect();
    const d = Math.abs(r.top + r.height / 2 - innerHeight / 2);
    if (r.width && r.bottom > 0 && r.top < innerHeight && d < distance) { distance = d; best = slot; }
  }
  return best;
};
const canvasSize = () => `${canvas.clientWidth}x${canvas.clientHeight}@${devicePixelRatio}`;

/* ---------- dark sections ---------- */
// A dark section is black in CSS. While its slot is the current one, the section turns see-through
// at the slot only (css/motion.css) and the engine paints the black behind it.
// Phones can scroll the page a frame or two before the canvas catches up. So the engine's black
// reaches past the slot on every side but stops short of the section's own edges, with most of
// that slack on the side the scrolling needs. Neither edge ever shows.
let band = null, bandColor = null, bandTop = 0;
const darkOf = (slot) => slot && slot.closest('[data-cloud-dark]');
const colorOf = (el) => getComputedStyle(el).backgroundColor.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255);
const setBand = (el) => {
  if (el === band) return;
  if (band) band.classList.remove('is-live');
  if (el) {
    bandColor = colorOf(el); el.classList.add('is-live');
    bandTop = el.getBoundingClientRect().top > 0 ? Infinity : -Infinity; // coming in from below, or from above
  }
  else if (cloud) cloud.setDark(null);
  band = el;
};
const placeBand = () => {
  if (!band) return;
  const r = band.getBoundingClientRect(), h = band.querySelector('[data-cloud]').getBoundingClientRect();
  const up = r.top < bandTop, down = r.top > bandTop; // which way the page is moving
  bandTop = r.top;
  const top = (h.top - r.top) * (up ? .1 : down ? .9 : .5), bottom = (r.bottom - h.bottom) * (up ? .9 : down ? .1 : .5);
  cloud.setDark({ x: r.left, y: r.top + top, w: r.width, h: r.height - top - bottom, color: bandColor });
};

// No WebGL2, a lost context or a failed download: each slot shows its own SVG instead.
const giveUp = () => {
  const old = cloud;
  cancelAnimationFrame(raf); raf = 0; cloud = null;
  if (old) old.destroy();
  clearStills();
  setBand(null);
  canvas.hidden = true;
  root.classList.add('no-cloud');
  if (button) button.hidden = true;
};

// Some phones run the shaders without an error and still get them wrong. So look once, soon after the
// start: if the particles are bunched together or aren't numbers, show the photo instead.
const looksRight = () => {
  if (checked) return true;
  checked = true;
  const p = cloud.sample();
  if (!p) return true; // this device can't say
  const places = new Set();
  for (let i = 0; i < p.length; i += 4) {
    if (!(Math.hypot(p[i], p[i + 1], p[i + 2]) < 4)) return false;
    places.add(`${Math.round(p[i] * 20)},${Math.round(p[i + 1] * 20)},${Math.round(p[i + 2] * 20)}`);
  }
  canvas.dataset.places = places.size; // about 200 of the 256 when all is well, 1 when they have collapsed
  return places.size > 60;
};

/* ---------- still pictures ---------- */
// A picture that isn't moving is drawn once, copied into its slot, and then scrolls with the page
// like any image. The section behind it keeps its own CSS background.
const drawStill = (slot, tidy) => {
  cloud.pause();
  setBand(null);
  const r = slot.getBoundingClientRect(), n = +slot.dataset.cloud, dark = darkOf(slot);
  const cw = canvas.clientWidth, ch = canvas.clientHeight, x = (cw - r.width) / 2, y = (ch - r.height) / 2;
  cloud.setDark(dark ? { x: 0, y: 0, w: cw, h: ch, color: colorOf(dark) } : null);
  cloud.setFrame({ x, y, w: r.width, h: r.height }, true);
  if (+canvas.dataset.shape !== n) {
    // Changing shape while running scatters the particles first, so the new one fills evenly.
    canvas.dataset.shape = n;
    cloud.play(); cloud.setShape(n); cloud.pause(); cloud.settle();
  } else if (tidy || !settled) cloud.settle();
  else { cloud.step(1e-4); cloud.render(); }
  stepped = settled = true;
  cloud.setDark(null);

  const pic = slot.querySelector('.cloud-still') || slot.appendChild(document.createElement('canvas'));
  pic.className = 'cloud-still';
  const b = Math.max(0, Math.min(24, r.left, root.clientWidth - r.right)), k = canvas.width / cw; // room for loose particles
  const w = r.width + b * 2, h = r.height + b * 2;
  pic.width = Math.round(w * k); pic.height = Math.round(h * k);
  pic.style.cssText = `left:${-b}px;top:${-b}px;width:${w}px;height:${h}px`;
  pic.getContext('2d').drawImage(canvas, (x - b) * k, (y - b) * k, pic.width, pic.height, 0, 0, pic.width, pic.height);
  slot.classList.add('has-still');
  current = slot;
  if (!looksRight()) giveUp();
};
const clearStills = () => slots.forEach((s) => s.classList.remove('has-still'));

// The pause button sits in the bottom right corner of the picture it controls, and scrolls with it.
// Between pictures it waits, hidden, by the last one, so it can't widen the page when the window narrows.
let buttonAt = '', lastSlot = null;
const placeButton = (slot) => {
  if (!button || button.hidden || !slot) return;
  lastSlot = slot;
  const r = slot.getBoundingClientRect(), size = 44, edge = 12;
  const x = Math.min(r.right, root.clientWidth - edge) - size, y = r.bottom + scrollY - size - edge;
  const at = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  if (at !== buttonAt) { buttonAt = at; button.style.transform = at; }
};

/* ---------- following the page ---------- */
function track() {
  if (!cloud) return false;
  const best = nearest();
  if (button) button.classList.toggle('is-away', !best);
  placeButton(best || lastSlot);
  if (still || userPaused) {
    canvas.dataset.mode = still ? 'still' : 'paused';
    canvas.style.visibility = 'hidden';
    if (best && !best.classList.contains('has-still')) drawStill(best);
    return false;
  }
  if (!best || root.classList.contains('sheet-open')) {
    cloud.pause(); setBand(null);
    canvas.dataset.mode = 'off'; canvas.style.visibility = 'hidden';
    frames = 0; return false;
  }
  canvas.style.visibility = '';
  const r = best.getBoundingClientRect(), before = band, switched = best !== current;
  cloud.setFrame({ x: r.left, y: r.top, w: r.width, h: r.height }, switched && current ? (oneColumn.matches || 'ease') : false);
  if (switched) {
    current = best; changedAt = performance.now();
    canvas.dataset.shape = best.dataset.cloud; cloud.setShape(+best.dataset.cloud);
  }
  setBand(darkOf(best));
  placeBand();
  if (switched || before !== band) { // the new background goes up in the same frame as the switch
    if (!stepped) cloud.step(1 / 60);
    cloud.render();
  }
  stepped = settled = true;
  canvas.dataset.mode = 'running';
  cloud.play();
  return true;
}

// One check a frame while the cloud is on screen, and none at all when it isn't. This callback is
// queued before the engine's own, so the shape is placed where the page is now, not a frame behind.
const frame = (now) => {
  raf = requestAnimationFrame(frame);
  if (!track()) { cancelAnimationFrame(raf); raf = 0; return; }
  if (rush > 0) {
    rush--;
    for (let i = 0; i < 3; i++) cloud.step(1 / 30);
    if (!rush && !looksRight()) giveUp();
    return;
  }
  measure(now);
};
const wake = () => { if (cloud && !raf) { frames = 0; frame(performance.now()); } };
const onScroll = () => { if (raf) track(); else wake(); };

// Average over the first 2 seconds. Too slow: a quarter of the particles. Still too slow: a still picture.
const measure = (now) => {
  if (!measuring) return;
  if (document.hidden) { frames = 0; return; }
  if (!frames++) { since = now; return; }
  if (now - since < 2000) return;
  const fps = (frames - 1) * 1000 / (now - since);
  canvas.dataset.fps = fps.toFixed(1);
  frames = 0;
  if (!small && fps < 45) { small = true; rebuild(); }
  else { measuring = false; if (fps < 30) { still = true; if (button) button.hidden = true; } }
};

const start = () => {
  size = canvasSize();
  try { cloud = createCloud(canvas, { phone: small }); } catch { cloud = null; }
  if (!cloud) { giveUp(); return; }
  canvas.dataset.particles = small ? 65536 : 262144;
  canvas.dataset.shape = 0;
  current = null; stepped = settled = checked = false;
  rush = 20; // the first frames run fast, so the shape can be read within a second
  const mine = canvas;
  mine.addEventListener('webglcontextlost', () => { if (mine === canvas) giveUp(); });
};
const rebuild = () => {
  const old = canvas;
  canvas = old.cloneNode(false); // a canvas whose context was given up can't get a new one
  setBand(null);
  cloud.destroy();
  old.replaceWith(canvas);
  start();
};

const label = () => {
  const text = userPaused ? 'Play animation' : 'Pause animation';
  button.setAttribute('aria-label', text);
  button.title = text;
  button.classList.toggle('is-paused', userPaused);
};

const onResize = () => {
  if (!cloud) return;
  if (canvasSize() !== size) {
    size = canvasSize();
    cloud.resize();
    clearStills();
  }
  onScroll();
};

// The shaders compile in a worker first (js/cloud-warm.js), so the page never freezes. If that can't
// work here, or takes too long, the cloud starts anyway.
const warm = () => new Promise((done) => {
  let worker;
  const end = () => { clearTimeout(limit); if (worker) worker.terminate(); done(); };
  const limit = setTimeout(end, 8000);
  try {
    if (!window.OffscreenCanvas) { end(); return; }
    worker = new Worker(`/js/cloud-warm.js${version}`, { type: 'module' });
    worker.onmessage = worker.onerror = end;
    worker.postMessage(small);
  } catch { end(); }
});

const init = async () => {
  if (!window.WebGL2RenderingContext) { giveUp(); return; }
  try { ({ createCloud } = await import(`./cloud-engine.js${version}`)); } catch { giveUp(); return; }
  await warm();
  start();
  if (!cloud) return;
  if (button && !reduced) {
    label();
    button.hidden = false;
    button.addEventListener('click', () => {
      userPaused = !userPaused;
      try { localStorage.setItem(KEY, userPaused ? '1' : '0'); } catch { /* the choice lasts for this visit */ }
      label();
      if (userPaused) {
        const best = nearest();
        if (best && best === current) drawStill(best, performance.now() - changedAt < 2500); // finish a half-made shape before freezing it
      } else { clearStills(); current = null; }
      onScroll();
    });
  }
  // Lenis reports each scroll step as it makes it. Native scrolling (phones, keys, the scrollbar) uses the event.
  if (window.__wkLenis) window.__wkLenis.on('scroll', onScroll);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onResize);
  addEventListener('wk-wake', onScroll);
  wake();
};

// After first paint, so the text and the photo never wait for it.
window.__wkCloud = true;
if (canvas && slots.length) requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(init, 0)));
