# willkirby.co.uk

My personal site. Plain HTML, CSS and JavaScript: no framework, no build step, no trackers.

## What's in it (v5, branch v5-remake)

A light design system: one 12-column grid, five type sizes, and glass in only two places (the nav and the timeline's version card).

- **Home:** hero with Email me and Download CV, a pinned "What I've built" timeline (2.x, 3.0, 3.6, 3.7.8) that swaps screenshots as you scroll, how RIVET is built, Kirby Systems, achievements ordered by weight, beyond code, and contact.
- **/rivet/:** the case study: story, design directions, milestones, how it's run, screens.
- **/investigation/:** the Temu report, with the November update, evidence and the law table.
- **/about/:** profile, music, service, making, the VR build sheet and recognition.
- **/now/:** what I'm working on.

Motion is progressive. Without JavaScript, or with `prefers-reduced-motion`, every page is complete: hidden start states only apply under `html.anim`, and only to things that start below the fold. No loading screen.

## Structure

```
index.html, rivet/, investigation/, about/, now/   the pages
css/site.css      all styles (v5)
js/site.js        all motion: GSAP 3.12.5 + ScrollTrigger and Lenis 1.1.13, self-hosted in js/vendor/
img/              web-ready WebP images
will-kirby-cv.pdf the CV (allowlisted in .assetsignore)
tools/            build_inner.py (inner pages), optimize.py (images); not deployed
```

## Editing the inner pages

`rivet/`, `investigation/`, `about/` and `now/` are generated. Edit their content in `tools/build_inner.py`, then run:

```bash
python tools/build_inner.py
```

The homepage, `index.html`, is edited by hand.

## Run locally

```bash
python -m http.server 8137
```

Then open http://localhost:8137. Browsers cache hard, so add `?v=N` to the URL after editing CSS or JS.

## Deploy

The site is a Cloudflare Worker with static assets. `.assetsignore` is an allowlist: a new top-level folder only deploys once it is added there.

Preview (workers.dev only, can't touch the domain):

```bash
npx -y wrangler@4 deploy -c wrangler.preview.jsonc
```

Live (willkirby.co.uk and www), from `master`:

```bash
npx -y wrangler@4 deploy
```

## Images

Put originals in `images/`, add them to the `JOBS` list in `tools/optimize.py`, then run:

```bash
python tools/optimize.py
```

Strip GPS data from photos, and never publish an IP address in a screenshot.

Fonts: Geist and Geist Mono from Google Fonts.
