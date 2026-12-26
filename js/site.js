// willkirby.co.uk v5 motion. Progressive: without this file, or with reduced motion,
// every page is already complete. Only transform and opacity are animated.
(() => {
  const root = document.documentElement;

  // RIVET page: the four design directions as tabs. This is interaction, not motion,
  // so it runs with reduced motion too (the cross-fade is CSS under html.anim).
  document.querySelectorAll('[data-dirs]').forEach((box) => {
    const tabs = Array.from(box.querySelectorAll('[role="tab"]'));
    const select = (i, focus) => {
      tabs.forEach((t, j) => {
        const on = j === i;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).classList.toggle('is-on', on);
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
        if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
    // Load the other directions once the switcher is close, so a click swaps instantly.
    const warm = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      box.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
      warm.disconnect();
    }, { rootMargin: '400px' });
    warm.observe(box);
  });

  if (!root.classList.contains('anim')) return;

  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) { root.classList.remove('anim'); return; }
  window.__wkReady = true;
  gsap.registerPlugin(ScrollTrigger);

  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const mm = gsap.matchMedia();
  const DESKTOP = '(min-width: 961px)';
  const FINE = '(hover: hover) and (pointer: fine)';
  const ease = 'power3.out';

  // Smooth, weighty scroll on desktop only. Phones keep native scrolling.
  let lenis = null;
  if (window.Lenis && matchMedia(`${DESKTOP} and ${FINE}`).matches) {
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    window.__wkLenis = lenis; // the homepage cloud and shelf follow it
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains('skip')) return;
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -40, duration: 1.4 });
    });
  }

  // Split a heading into masked lines. After the reveal, the original markup goes back,
  // so the text reflows normally when the window is resized.
  const splitLines = (el) => {
    const original = el.innerHTML;
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="w" style="display:inline-block">${w}</span>`).join(' ');
    const lines = [];
    let top = null;
    $$('.w', el).forEach((w) => {
      if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; }
      lines[lines.length - 1].push(w.textContent);
    });
    el.innerHTML = lines.map((l) => `<span class="mask"><span class="mask__in">${l.join(' ')}</span></span>`).join('');
    el.classList.add('is-split');
    return () => { el.innerHTML = original; el.classList.remove('is-split', 'is-pending'); };
  };

  // Only what starts below the fold gets a reveal. Anything already on screen stays put,
  // so the first paint never waits for these scripts.
  const belowFold = (el) => el.getBoundingClientRect().top > innerHeight * 0.92;
  const splits = $$('[data-split]').filter(belowFold);
  const reveals = $$('[data-reveal]').filter(belowFold);
  splits.forEach((el) => el.classList.add('is-pending'));
  reveals.forEach((el) => el.classList.add('is-pending'));

  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(() => {
    splits.forEach((el) => {
      const restore = splitLines(el);
      gsap.fromTo($$('.mask__in', el), { yPercent: 105 }, {
        yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.08,
        scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        onComplete: restore,
      });
    });
    ScrollTrigger.refresh();
  });

  // Blocks rise in once.
  if (reveals.length) ScrollTrigger.batch(reveals, {
    start: 'top 88%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease, stagger: 0.08, overwrite: true }),
  });

  // Numbers count up once.
  $$('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count);
    const state = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(state, {
        v: to, duration: 1.4, ease: 'power2.out',
        onUpdate: () => { el.textContent = Math.round(state.v); },
      }),
    });
  });

  // About build sheet: the render swaps to the part being read.
  const sheet = document.querySelector('[data-sheet]');
  if (sheet) {
    const frames = $$('[data-frame]', sheet);
    const parts = $$('[data-part]', sheet);
    const show = (i) => {
      frames.forEach((f) => f.classList.toggle('is-on', f.dataset.frame === i));
      parts.forEach((p) => p.classList.toggle('is-on', p.dataset.part === i));
    };
    mm.add('(min-width: 861px)', () => {
      frames.forEach((f) => { f.loading = 'eager'; });
      parts.forEach((p) => ScrollTrigger.create({
        trigger: p, start: 'top 60%', end: 'bottom 60%',
        onToggle: (self) => { if (self.isActive) show(p.dataset.part); },
      }));
      return () => show('5');
    });
  }

  // Restrained parallax on photos, desktop only.
  mm.add(DESKTOP, () => {
    $$('[data-parallax]').forEach((img) => {
      const d = Number(img.dataset.parallax) || 6;
      gsap.fromTo(img, { yPercent: -d }, {
        yPercent: d, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  });

  // Main buttons lean towards the pointer.
  mm.add(FINE, () => {
    const off = [];
    $$('[data-magnet]').forEach((btn) => {
      const x = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3' });
      const y = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3' });
      const move = (e) => {
        const r = btn.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * 0.18);
        y((e.clientY - r.top - r.height / 2) * 0.3);
      };
      const leave = () => { x(0); y(0); };
      btn.addEventListener('pointermove', move);
      btn.addEventListener('pointerleave', leave);
      off.push(() => { btn.removeEventListener('pointermove', move); btn.removeEventListener('pointerleave', leave); gsap.set(btn, { x: 0, y: 0 }); });
    });
    return () => off.forEach((f) => f());
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
