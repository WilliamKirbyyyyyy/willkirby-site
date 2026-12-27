# willkirby.co.uk

My personal site. Plain HTML, CSS and JavaScript: no framework and no build step. It has no ads or advertising trackers, and uses Cloudflare Web Analytics for visitor counts.

## What's in it (v5, branch v5-remake)

A light design system: one 12-column grid, five type sizes, and glass in only two places (the nav and the timeline's version card).

- **Home:** hero with Email me and Download CV, a 3D shelf of releases (Temu investigation to RIVET 3.8) with a 2026 timeline, how RIVET is built, Kirby Systems, achievements ordered by weight, beyond code, and contact.
- **/rivet/:** the case study: story, design directions, milestones, how it's run, screens.
- **/investigation/:** the Temu report, with the November update, evidence and the law table.
- **/about/:** profile, music, service, making, the VR build sheet and recognition.
- **/now/:** what I'm working on.

Motion is progressive. Without JavaScript, or with `prefers-reduced-motion`, every page is complete: hidden start states only apply under `html.anim`, and only to things that start below the fold. No loading screen.

## Structure

```
index.html, rivet/, investigation/, about/, now/   the pages
css/site.css      all styles (v5)
fonts/            Geist and Geist Mono (woff2) and their licence
js/site.js        all motion: GSAP 3.12.5 + ScrollTrigger and Lenis 1.1.13, self-hosted in js/vendor/
img/              web-ready WebP images
will-kirby-cv.pdf the CV (allowlisted in .assetsignore)
tools/            build_inner.py (inner pages), build_fonts.py (fonts), optimize.py (images); not deployed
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

## Fonts

Geist and Geist Mono are served from `fonts/`, trimmed to keep them small. They hold all of Basic Latin and Latin-1 (so é, £, © and ½ work), curly quotes, dashes, the minus sign, the ellipsis, bullets and the arrows → ↓ ↗. Anything else shows in a system font until it is added.

To add characters or weights:

1. Add the character's code to `KEEP` in `tools/build_fonts.py`, or change the weights in `FONTS`. If you change the weights, update the `@font-face` rules at the top of `css/site.css` too.
2. From [google/fonts](https://github.com/google/fonts/tree/main/ofl), download `ofl/geist/Geist[wght].ttf` and `ofl/geistmono/GeistMono[wght].ttf` into one folder outside this repo, and rename them `Geist.ttf` and `GeistMono.ttf`.
3. Run:

```bash
pip install fonttools brotli
python tools/build_fonts.py path/to/that/folder
```

4. Raise `?v=1` to the next number in the `@font-face` rules in `css/site.css`, the preload line in `index.html` and the same line in `tools/build_inner.py`, then run `python tools/build_inner.py`. Browsers keep fonts for a year (see `_headers`), so without this returning visitors keep the old ones.

The build prints each file's size and lists any character the font doesn't have. U+00AD, the invisible soft hyphen, is always listed and is fine.

The licence is the SIL Open Font License, in `fonts/OFL.txt`. Keep it next to the font files.
