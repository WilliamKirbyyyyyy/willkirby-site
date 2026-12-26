// The particle cloud: finds the [data-cloud] slots on the page and keeps one canvas in step
// with whichever is nearest the middle of the screen. The drawing itself is in cloud-engine.js.
// Three modes: running, paused by the visitor, and still (reduced motion or a slow machine).

const root = document.documentElement;
const slots = [...document.querySelectorAll('[data-cloud]')];
const button = document.querySelector('[data-cloud-toggle]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'wk-motion-paused';

let canvas = document.querySelector('#cloud');
let createCloud, cloud = null, current = null;
let small = innerWidth < 768, still = reduced, userPaused = false;
let raf = 0, settled = false, changedAt = 0, size = '';
let frames = 0, since = 0;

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

// No WebGL2, a lost context or a failed download: each slot shows its own SVG instead.
const giveUp = () => {
  cancelAnimationFrame(raf); raf = 0; cloud = null;
  canvas.hidden = true;
  root.classList.add('no-cloud');
  if (button) button.hidden = true;
};

// A picture that isn't moving is drawn once in the middle of the canvas, then the canvas itself
// is moved to the slot. Scrolling a paused page costs no drawing at all.
const drawStill = (slot, tidy) => {
  const r = slot.getBoundingClientRect(), n = +slot.dataset.cloud;
  cloud.setFrame({
    x: (canvas.clientWidth - r.width) / 2, y: (canvas.clientHeight - r.height) / 2, w: r.width, h: r.height,
  }, true);
  if (+canvas.dataset.shape !== n) { canvas.dataset.shape = n; cloud.setShape(n); settled = true; }
  else if (tidy || !settled) { cloud.settle(); settled = true; }
  else { cloud.step(1e-4); cloud.render(); }
  current = slot;
};
const moveStill = (slot) => {
  const r = slot.getBoundingClientRect();
  canvas.style.transform = `translate3d(${r.left + r.width / 2 - canvas.clientWidth / 2}px,${r.top + r.height / 2 - canvas.clientHeight / 2}px,0)`;
};

function track() {
  if (!cloud) return;
  const best = nearest();
  if (button) button.classList.toggle('is-away', !best);
  if (!best) {
    cloud.pause(); canvas.dataset.mode = 'off'; canvas.style.visibility = 'hidden';
    frames = 0; return false;
  }
  canvas.style.visibility = '';
  if (still || userPaused) {
    if (cloud.running) cloud.pause();
    canvas.dataset.mode = still ? 'still' : 'paused';
    if (best !== current) drawStill(best);
    moveStill(best);
    return false;
  }
  const r = best.getBoundingClientRect();
  canvas.style.transform = '';
  cloud.setFrame({ x: r.left, y: r.top, w: r.width, h: r.height }, best !== current && current ? 'ease' : false);
  if (best !== current) {
    current = best; changedAt = performance.now();
    canvas.dataset.shape = best.dataset.cloud; cloud.setShape(+best.dataset.cloud);
  }
  settled = true;
  canvas.dataset.mode = 'running';
  cloud.play();
  return true;
}

// One check a frame while the cloud is on screen, and none at all when it isn't. This callback is
// queued before the engine's own, so the shape is placed where the page is now, not a frame behind.
const frame = (now) => {
  raf = requestAnimationFrame(frame);
  if (!track()) { cancelAnimationFrame(raf); raf = 0; return; }
  measure(now);
};
const wake = () => { if (cloud && !raf) { frames = 0; frame(performance.now()); } };

// Average over the first 2 seconds. Too slow: a quarter of the particles. Still too slow: a still picture.
let measuring = true;
const measure = (now) => {
  if (!measuring) return;
  if (document.hidden) { frames = 0; return; }
  if (!frames++) { since = now; return; }
  if (now - since < 2000) return;
  const fps = (frames - 1) * 1000 / (now - since);
  canvas.dataset.fps = fps.toFixed(1);
  frames = 0;
  if (!small && fps < 45) { small = true; rebuild(); }
  else { measuring = false; if (fps < 30) { still = true; current = null; if (button) button.hidden = true; } }
};

const start = () => {
  size = canvasSize();
  try { cloud = createCloud(canvas, { phone: small, reduced }); } catch { cloud = null; }
  if (!cloud) { giveUp(); return; }
  canvas.dataset.particles = small ? 65536 : 262144;
  canvas.dataset.shape = 0;
  current = null; settled = false;
  const mine = canvas;
  mine.addEventListener('webglcontextlost', () => { if (mine === canvas) giveUp(); });
};
const rebuild = () => {
  const old = canvas;
  canvas = old.cloneNode(false); // a canvas whose context was given up can't get a new one
  cloud.destroy();
  old.replaceWith(canvas);
  start();
};

const label = () => {
  if (!button) return;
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
    if ((still || userPaused) && current) drawStill(current);
  }
  wake();
};

const init = async () => {
  try { ({ createCloud } = await import('./cloud-engine.js')); } catch { giveUp(); return; }
  start();
  if (!cloud) return;
  if (button && !reduced) {
    label();
    button.hidden = false;
    button.addEventListener('click', () => {
      userPaused = !userPaused;
      try { localStorage.setItem(KEY, userPaused ? '1' : '0'); } catch { /* the choice lasts for this visit */ }
      label();
      if (userPaused && current) {
        cloud.pause();
        drawStill(current, performance.now() - changedAt < 2500); // finish a half-made shape before freezing it
      } else if (!userPaused && current) {
        const r = current.getBoundingClientRect();
        cloud.setFrame({ x: r.left, y: r.top, w: r.width, h: r.height }, true);
      }
      wake();
    });
  }
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', onResize);
  wake();
};

// After first paint, so the text and the photo never wait for it.
window.__wkCloud = true;
if (canvas && slots.length) {
  const go = () => requestAnimationFrame(() => setTimeout(init, 0));
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}
