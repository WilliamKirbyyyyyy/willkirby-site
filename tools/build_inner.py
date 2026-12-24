# Generates the inner pages (rivet, investigation, about, now) on the v5 system.
# Edit the content here, then run from the site folder: python tools/build_inner.py
# The homepage (index.html) is written by hand and is not touched.
import sys, os

SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

HEAD = """<!doctype html>
<html lang="en-GB" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta name="theme-color" content="#F4F3EF">
  <meta name="color-scheme" content="light">
  <link rel="canonical" href="https://willkirby.co.uk{path}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://willkirby.co.uk{path}">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:image" content="https://willkirby.co.uk/img/og-willkirby.v1.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Will Kirby, founder of Kirby Systems">
  <meta property="og:site_name" content="Will Kirby">
  <meta property="og:locale" content="en_GB">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{title}">
  <meta name="twitter:description" content="{desc}">
  <meta name="twitter:image" content="https://willkirby.co.uk/img/og-willkirby.v1.png">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%230E0F11'/%3E%3Ctext x='32' y='44' font-family='Arial,sans-serif' font-size='34' font-weight='700' text-anchor='middle' fill='%23fff'%3EW%3C/text%3E%3C/svg%3E">
  <script>
    // Motion is opt-in. Hidden start states only apply under html.anim.
    (function (d) {{
      var c = d.documentElement.classList;
      c.replace('no-js', 'js');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {{
        c.add('anim');
        setTimeout(function () {{ if (!window.__wkReady) c.remove('anim'); }}, 3500);
      }}
    }})(document);
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&amp;family=Geist+Mono:wght@400;500&amp;display=swap" onload="this.onload=null;this.rel='stylesheet'">
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&amp;family=Geist+Mono:wght@400;500&amp;display=swap"></noscript>
  <link rel="stylesheet" href="/css/site.css">
  <script src="/js/vendor/gsap.min.js" defer></script>
  <script src="/js/vendor/ScrollTrigger.min.js" defer></script>
  <script src="/js/vendor/lenis.min.js" defer></script>
  <script src="/js/site.js" defer></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>

  <header class="nav">
    <div class="nav__bar glass">
      <a class="nav__brand" href="/" aria-label="Will Kirby, home">Will Kirby</a>
      <nav aria-label="Main">
        <ul class="nav__links">
          <li><a href="/#work">Work</a></li>
          <li><a href="/#achievements">Achievements</a></li>
          <li><a href="/about/"{cur_about}>About</a></li>
          <li><a href="/now/"{cur_now}>Now</a></li>
        </ul>
      </nav>
      <a class="btn btn--primary btn--sm" href="mailto:will@willkirby.co.uk">Email me</a>
    </div>
  </header>

  <main id="main">
"""

FOOT = """
    <a class="next wrap" href="{next_href}">
      <span class="label">Up next</span>
      <span class="next__title">{next_title} <span aria-hidden="true">→</span></span>
    </a>
  </main>

  <footer class="footer wrap">
    <p>© 2026 Will Kirby · <a class="link" href="https://kirbysystems.uk">Kirby Systems</a></p>
    <p><a class="link" href="/rivet/">RIVET case study</a> · <a class="link" href="/investigation/">Investigation</a> · <a class="link" href="/about/">About</a> · <a class="link" href="/now/">Now</a></p>
  </footer>
</body>
</html>
"""


def page(path, title, desc, body, next_href, next_title):
    html = HEAD.format(title=title, desc=desc, path=path,
                       cur_about=' aria-current="page"' if path == '/about/' else '',
                       cur_now=' aria-current="page"' if path == '/now/' else '')
    html += body + FOOT.format(next_href=next_href, next_title=next_title)
    assert '—' not in html, f'em dash in {path}'
    out = os.path.join(SITE, path.strip('/'), 'index.html')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)
    print('wrote', out)


def head(label, h1, lede, actions=''):
    return f"""
    <header class="page-head wrap">
      <p class="label">{label}</p>
      <h1 id="page-title"><span class="mask"><span class="mask__in">{h1}</span></span></h1>
      <p class="page-head__lede">{lede}</p>
      {f'<div class="page-head__actions">{actions}</div>' if actions else ''}
    </header>
"""


def shot(name, sizes_avail, w, h, alt, cap, tag='', sizes='(min-width: 961px) 31vw, 92vw', full=None):
    srcset = ', '.join(f'/img/{name}-{s}.webp {s}w' for s in sizes_avail)
    small = f'/img/{name}-{sizes_avail[min(1, len(sizes_avail)-1)]}.webp'
    big = full or f'/img/{name}-{sizes_avail[-1]}.webp'
    t = f'<span class="shot__tag">{tag}</span>' if tag else ''
    return (f'<figure class="shot" data-reveal><a href="{big}"><img src="{small}" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" loading="lazy" decoding="async" alt="{alt} Open full size."></a>'
            f'<figcaption>{t}{cap}</figcaption></figure>')


# ---------------- RIVET ----------------
ms = [
    ('M1', 'ms-m1-shell', 'The shell', 'An empty window with the navigation, theme and command bar in place before any features: the frame everything else hangs on.', 'RIVET M1: the empty application shell with sidebar navigation.'),
    ('M2', 'ms-m2-hud', 'Live HUD, processes and services', 'Real CPU, memory, GPU, disk and network readings once a second, plus process and service lists with signed-publisher checks.', 'RIVET M2: the live HUD with CPU, memory, GPU, disk and network tiles.'),
    ('M3', 'ms-m3-startup', 'Startup manager', 'Every app that launches with Windows, how much it slows startup, and a safe way to delay or disable it.', 'RIVET M3: the startup manager listing startup apps and their impact.'),
    ('M4', 'ms-m4-tweaks', 'Cleanup and tweaks', 'Reclaimable space by category and plain-English Windows settings, each one reversible.', 'RIVET M4: the Tweaks screen with plain-English Windows settings.'),
    ('M5', 'ms-m5-sprint', 'Focus sprint', 'A pomodoro-style sprint ring that can lock distractions for the length of a session.', 'RIVET M5: the focus sprint ring counting down.'),
    ('M7', 'ms-m7-console', 'Command console', 'A keyboard-first console: type a command instead of clicking through screens.', 'RIVET M7: the command console with its help output.'),
    ('M8', 'ms-m8-ask', 'Ask RIVET', "A local AI that answers questions about your PC using the app's own live readings, with nothing sent off the machine.", 'RIVET M8: Ask RIVET answering why the PC is slow.'),
]
ms_html = '\n'.join(
    f'''          <li>
            <div class="ms__text" data-reveal><p class="label">{k}</p><h3 class="h3">{t}</h3><p>{d}</p></div>
            {shot(n, [480, 960, 1600], 960, 600, a, '', sizes='(min-width: 861px) 54vw, 92vw')}
          </li>''' for k, n, t, d, a in ms)

dirs = [
    ('A', 'dir-liquid-glass', 'Liquid glass', 'Frosted panels over colour'),
    ('B', 'dir-fluent-mica', 'Fluent / Mica', 'Native Windows 11 look'),
    ('C', 'dir-swiss-editorial', 'Swiss editorial', 'Big numbers, quiet type'),
    ('D', 'dir-neo-brutalist', 'Neo-brutalist', 'Loud blocks and hard edges'),
]
def dir_tab(i, k, n, t, d):
    on = i == 0
    return (f'          <button class="dirs__tab" role="tab" id="dir-tab-{k.lower()}" aria-controls="dir-{k.lower()}" '
            f'aria-selected="{"true" if on else "false"}" tabindex="{0 if on else -1}">'
            f'<span class="shot__tag">{k}</span><b>{t}</b><span class="dirs__desc">{d}</span></button>')
def dir_panel(i, k, n, t, d):
    return (f'          <div class="dirs__panel{" is-on" if i == 0 else ""}" id="dir-{k.lower()}" role="tabpanel" aria-labelledby="dir-tab-{k.lower()}"><figure>'
            f'<a href="/img/{n}-1600.webp"><img src="/img/{n}-960.webp" srcset="/img/{n}-480.webp 480w, /img/{n}-960.webp 960w, /img/{n}-1600.webp 1600w" '
            f'sizes="(min-width: 961px) 60vw, 92vw" width="960" height="600" loading="lazy" decoding="async" '
            f'alt="RIVET design direction {k}: {t}, {d.lower()}. Open full size."></a>'
            f'<figcaption><span class="shot__tag">{k}</span><b>{t}</b>{d}</figcaption></figure></div>')
dirs_html = ('      <div class="dirs" data-dirs>\n'
             '        <div class="dirs__tabs" role="tablist" aria-label="Design directions">\n'
             + '\n'.join(dir_tab(i, *x) for i, x in enumerate(dirs)) + '\n'
             '        </div>\n'
             '        <div class="dirs__frame">\n'
             + '\n'.join(dir_panel(i, *x) for i, x in enumerate(dirs)) + '\n'
             '        </div>\n'
             '      </div>')

today = [
    ('rivet-guard', [640, 1280, 1920], 640, 360, 'Guard &amp; Restore', 'Watches for Windows updates that change your settings'),
    ('rivet-checkup', [640, 1280, 1920], 640, 360, 'Checkup', "What's slowing the PC down, with a fix for each"),
    ('rivet-ask', [640, 1280, 1920], 640, 360, 'Ask RIVET', 'On-device answers about your own PC'),
    ('rivet-processes', [480, 960, 1920], 960, 540, 'Processes', 'Signed-publisher checks on everything running'),
    ('rivet-history', [480, 960, 1920], 960, 540, 'History', 'Every change logged, with roll back to a date'),
    ('rivet-cleanup', [480, 960, 1920], 960, 540, 'Cleanup', 'Reclaimable space by category'),
]
today_html = '\n'.join('          ' + shot(n, s, w, h, f'RIVET {t} screen: {d[0].lower() + d[1:]}.', f'<b>{t}</b>{d}') for n, s, w, h, t, d in today)

rivet_body = head(
    'Case study', 'RIVET',
    'A native Windows system manager that started life as a PowerShell script. How it was designed and built, and the problems that only showed up once real people could install it.',
    '<a class="btn btn--primary" href="https://get-rivet.com" data-magnet>Try RIVET <span class="btn__icon" aria-hidden="true">↗</span></a>'
    '<a class="btn btn--ghost" href="https://apps.microsoft.com/detail/9nvh0c7jzk0m?cid=willkirby">Microsoft Store <span class="btn__icon" aria-hidden="true">↗</span></a>') + f"""
    <div class="wrap section" style="padding-top: clamp(48px, 6vw, 80px)">
      <figure class="shot">
        <img src="/img/rivet37-spark-1600.webp" srcset="/img/rivet37-spark-800.webp 800w, /img/rivet37-spark-1600.webp 1600w" sizes="(min-width: 1400px) 1320px, 92vw" width="1600" height="1071" fetchpriority="high" alt="Ask RIVET answering Why is my PC slow, with the measurements behind the answer and a fix button">
      </figure>
      <dl class="facts" style="margin-top: clamp(48px, 6vw, 80px)">
        <div><dt class="label">Current version</dt><dd>3.7.8</dd></div>
        <div><dt class="label">Store installs</dt><dd data-count="93">93</dd></div>
        <div><dt class="label">2.x downloads</dt><dd data-count="137">137</dd></div>
        <div><dt class="label">Built with</dt><dd>.NET 10</dd></div>
      </dl>
      <p class="stats__note">Store figures from Partner Center, 10 December 2026: 93 installs across 29 countries from 543 listing views, a 17.1% conversion rate. itch.io figure as of 7 December 2026.</p>
    </div>

    <section class="section wrap" aria-labelledby="story-title">
      <div class="section__head">
        <p class="label">The story</p>
        <h2 class="h2" id="story-title" data-split>A script that kept growing up.</h2>
      </div>
      <ol class="rows">
        <li data-reveal><span class="rows__key">1.0</span><h3 class="rows__title">Jarvis</h3><p class="rows__text">A personal productivity tool. Never shipped, but it started everything.</p></li>
        <li data-reveal><span class="rows__key">2.x</span><h3 class="rows__title">PowerShell</h3><p class="rows__text">Thousands of lines in a single script. Released on itch.io in Free, Lite and Pro tiers: 137 downloads. <a class="link" href="https://github.com/WilliamKirbyyyyyy/rivet-2">Source on GitHub</a></p></li>
        <li data-reveal><span class="rows__key">3.0 to 3.3</span><h3 class="rows__title">Native app</h3><p class="rows__text">Rebuilt from scratch in C# with .NET 10 and WPF. Live on the Microsoft Store since 29 July 2026.</p></li>
        <li data-reveal><span class="rows__key">3.5</span><h3 class="rows__title">Guard &amp; rollback</h3><p class="rows__text">Eleven new features, including a first-run checkup, Guard &amp; Restore and roll back to a date.</p></li>
        <li data-reveal><span class="rows__key">3.6</span><h3 class="rows__title">Ten languages, new looks</h3><p class="rows__text">Translated into nine more languages, with new themes that each have their own layout, all meeting WCAG AA contrast.</p></li>
        <li class="is-now" data-reveal><span class="rows__key">3.7 to 3.7.8, now</span><h3 class="rows__title">Spark, and ten times lighter</h3><p class="rows__text">An assistant you summon over any app, answers that show their measurements, before-and-after proof for every fix, and a model picker sized to your PC. Idle CPU fell from 24.4% to 2.3% of one core.</p></li>
      </ol>
    </section>

    <section class="section wrap" aria-labelledby="design-title">
      <div class="section__head">
        <p class="label">Design</p>
        <h2 class="h2" id="design-title" data-split>Four directions before one line of UI.</h2>
        <p>Before writing any interface code I mocked the same screen in four very different visual styles, to decide what RIVET should feel like rather than defaulting to the first idea.</p>
      </div>
{dirs_html}
    </section>

    <section class="section wrap" aria-labelledby="ms-title">
      <div class="section__head">
        <p class="label">Build</p>
        <h2 class="h2" id="ms-title" data-split>Ten milestones, each one runnable.</h2>
        <p>RIVET 3 was built in ten milestones, written to a spec, with the core logic covered by automated tests. Each milestone had to run before the next one started.</p>
      </div>
      <ol class="ms">
{ms_html}
      </ol>
      <p class="ms__more">Not pictured: M6 tasks, deadlines and progression (with an importer for RIVET 2.x data), M9 licensing and the free trial, and M10 packaging and Microsoft Store certification.</p>
    </section>

    <section class="section wrap" aria-labelledby="run-title">
      <div class="section__head">
        <p class="label">How it's run</p>
        <h2 class="h2" id="run-title" data-split>A professional codebase.</h2>
        <p>I plan the architecture, write the specs and direct AI coding tools, then test, debug and ship each release myself. Version control is on GitHub, tasks live in Linear, and Greptile reviews the code before every release. There are 882 automated tests.</p>
      </div>
      <ol class="points">
        <li data-reveal>
          <p class="label">A · Packaging</p>
          <h3>Tweaks that silently did nothing</h3>
          <p>Store apps run in a container that quietly redirects registry writes. Every tweak looked applied but changed nothing. I proved it by measuring on the installed Store build, not by reading code. When Store review refused the standard opt-out twice, I found a fix that works within the rules.</p>
        </li>
        <li data-reveal>
          <p class="label">B · Local AI</p>
          <h3>Measured, not guessed</h3>
          <p>Ask RIVET moved from a separate local AI server to an engine bundled in the app, with a model download that only happens if you agree. That's the single network connection RIVET makes. I built an evaluation harness and let the results decide; one technique stayed switched off because the numbers showed it made answers worse.</p>
        </li>
        <li data-reveal>
          <p class="label">C · Real hardware</p>
          <h3>One Wi-Fi card, seven times</h3>
          <p>Windows lists a network adapter once per filter driver attached to it, so a single Wi-Fi card showed up seven times with a nonsense link speed. Tests passed; a real machine didn't. RIVET now works out which adapters are real.</p>
        </li>
      </ol>
    </section>

    <section class="section wrap" aria-labelledby="shots-title">
      <div class="section__head">
        <p class="label">Inside the app</p>
        <h2 class="h2" id="shots-title" data-split>Six screens from RIVET 3.5.</h2>
      </div>
      <div class="gallery gallery--3">
{today_html}
      </div>
      <div class="page-head__actions" style="margin-top: 48px">
        <a class="btn btn--primary btn--lg" href="https://apps.microsoft.com/detail/9nvh0c7jzk0m?cid=willkirby" data-magnet>Get RIVET on the Store <span class="btn__icon" aria-hidden="true">↗</span></a>
      </div>
    </section>
"""
page('/rivet/', 'RIVET case study · Will Kirby', 'How I built RIVET, a native Windows system manager, from a PowerShell script to the Microsoft Store.', rivet_body, '/investigation/', 'Investigation')


# ---------------- Investigation ----------------
def ev(tag, name, h, alt, cap):
    return (f'<li data-reveal><a href="/img/{name}-1008.webp"><img src="/img/{name}-300.webp" srcset="/img/{name}-300.webp 300w, /img/{name}-600.webp 600w" '
            f'sizes="(min-width: 961px) 23vw, (min-width: 641px) 30vw, 46vw" width="300" height="{h}" loading="lazy" decoding="async" alt="{alt} Open full size."></a>'
            f'<p><span class="shot__tag">{tag}</span>{cap}</p></li>')

nov = [
    ('N01', 'temu-n1', 638, 'Temu listing for a six-pack of handheld spring fireworks tubes, shipped from the UK, from a store ranked in Stationery and Gift Wrapping.', '“6-Pack Handheld Spring Fireworks Tube Set”, £8.22, ships from the UK. The store is ranked in Stationery &amp; Gift Wrapping. The title also says “with Colored Paper”, and I haven’t confirmed what’s inside.'),
    ('N02', 'temu-n2', 638, 'Temu listing for two No.60 industrial stainless steel scalpel blades.', 'Two No.60 stainless-steel blades, £1.92. 286 sold.'),
    ('N03', 'temu-n3', 668, 'Temu checkout screen with an Order and Pay button for the tubes listed as fireworks, and a notice that the blades are under the £10 minimum order. Personal details are blacked out.', 'The checkout. “Order and Pay (1)” covers the tubes only. The blades show “Orders under £10 cannot be placed”. No age prompt on this screen. Personal details redacted.'),
]
feb = [
    ('E01', 'temu-e1', 'Temu UK homepage showing two vapes that looked disposable, one in Clearance deals and one in Lightning deals.', 'Two vapes that looked disposable, on the homepage: £4.12 in “Clearance deals” and £3.56 in “Lightning deals”. Selling single-use vapes has been banned UK-wide since June 2025.'),
    ('E02', 'temu-e2', 'Temu listing for a 510 battery pen, from a store ranked in Power Tools.', 'A 510 battery pen with charger. The store is ranked #15 in Power Tools. 8.2K+ sold.'),
    ('E03', 'temu-e3', 'Temu listing for mini cake sparklers, from a store ranked in Makeup.', 'Mini cake sparklers. The store is ranked #10 in Makeup. 904 sold.'),
    ('E04', 'temu-e4', 'Temu listing for a heavy-duty ice pick.', 'A heavy-duty stainless-steel ice pick, £9.42. 404 sold.'),
    ('E05', 'temu-e5', 'Temu listing for Roundup weedkiller, from a store ranked in Pet Food and Treats.', 'Roundup weedkiller. The store is ranked #9 in Pet Food &amp; Treats.'),
    ('E06', 'temu-e6', 'Temu listing for slug and snail killer, from a store ranked in Pet Food and Treats.', 'Slug and snail killer. The store is ranked #9 in Pet Food &amp; Treats.'),
    ('E07', 'temu-e7', 'Temu listing for rat and mouse poison, ranked as a new arrival in ultrasonic repellers.', 'Rat and mouse poison blocks, ranked #3 New Arrival in Ultrasonic Insect &amp; Pest Repellers.'),
    ('E08', 'temu-e8', 'Temu listing for sterile syringes, from a store ranked in Kitchen Utensils and Supplies.', 'Twenty sterile syringes. The store is ranked #7 in Kitchen Utensils &amp; Supplies.'),
    ('E09', 'temu-e9', 'Temu listing for chlorine pool tablets with a danger label.', '1 kg of chlorine pool tablets labelled DANGER, £4.06. 947 sold.'),
    ('E10', 'temu-e10', 'Temu listing for a beginner tattoo kit with needles and ink.', 'Beginner tattoo kit with needles and ink, £4.03. 2.2K+ sold.'),
    ('E11', 'temu-e11', 'Temu listing for a set of tattoo inks.', 'Tattoo ink set. No compliance labelling is visible on this screen.'),
    ('E12', 'temu-e12', 'Temu listing for a supplement called Testo-MX.', '“Testo” supplement capsules. The store is ranked #4 in Diet &amp; Sports Nutrition.'),
]
nov_html = '\n'.join('        ' + ev(t, n, h, a, c) for t, n, h, a, c in nov)
feb_html = '\n'.join('        ' + ev(t, n, 629, a, c) for t, n, a, c in feb)

inv_body = head(
    'Investigation · February 2026, updated November', 'What the app doesn’t check.',
    'On 4 and 5 February 2026 I recorded twelve listings on the Temu app, set to the UK, without signing in. Some were for products that can’t be sold to under-18s, or appeared to be banned from sale altogether. Others, such as pesticides and syringes, I included because of safety concerns. I added each one to the basket and saw no age check. I didn’t buy anything. I wrote it up with the law I thought was relevant and submitted it to Trading Standards.',
    '<a class="btn btn--ghost" href="#evidence">See the evidence <span class="btn__icon" aria-hidden="true">↓</span></a>') + f"""
    <section class="section wrap" id="update" aria-labelledby="update-title">
      <div class="section__head">
        <p class="label">Update · 1 November 2026</p>
        <h2 class="h2" id="update-title" data-split>As far as checkout.</h2>
        <p>In February I stopped at the basket. On 1 November 2026 I went further. In the Temu UK Android app, I took a six-pack of tubes listed as “Spring Fireworks” from search, to the basket, to the checkout page. I also added two packs of No.60 scalpel blades, and at checkout Temu’s £10 minimum order applied to them. I saw no age prompt up to that point, and I stopped before paying.</p>
      </div>
      <ol class="evidence">
{nov_html}
      </ol>
      <div class="pair">
        <div class="card" data-reveal>
          <p class="label">Where this has gone</p>
          <ol>
            <li>Trading Standards: the February report, updated with this evidence through the Citizens Advice consumer service on 22 November 2026.</li>
            <li>The Office for Product Safety and Standards, the UK’s national product regulator.</li>
            <li>My MP, asking what happened to the February report.</li>
          </ol>
        </div>
        <div class="card" data-reveal>
          <p class="label">What this doesn’t show</p>
          <p>I don’t know whether the tubes are pyrotechnic or just spring-loaded confetti, so I only say they were listed as fireworks. I didn’t pay, so I make no claim about any check at payment, after it, or at delivery. Reaching checkout isn’t a completed sale. The steps were filmed in one continuous screen recording, which I’ve kept but not published because it shows my address.</p>
        </div>
      </div>
    </section>

    <section class="section wrap" aria-labelledby="found-title">
      <div class="section__head">
        <p class="label">What I found</p>
        <h2 class="h2" id="found-title" data-split>Six patterns, one gap.</h2>
      </div>
      <ol class="findings">
        <li data-reveal><span class="findings__tag">01</span><span><b>Vapes that looked disposable</b>, promoted on the homepage. Selling single-use vapes has been unlawful UK-wide since 1 June 2025.</span></li>
        <li data-reveal><span class="findings__tag">02</span><span><b>A 510 battery pen described as a repair tool</b>, from a store ranked in Power Tools. 510 is a common vape fitting, but the part of the listing I captured doesn’t mention vaping.</span></li>
        <li data-reveal><span class="findings__tag">03</span><span><b>Sparklers from a store ranked in “Makeup”.</b> Category F2 fireworks can’t be supplied to under-18s. The screenshot doesn’t show which category these are.</span></li>
        <li data-reveal><span class="findings__tag">04</span><span><b>A pointed tool, and separately, blades.</b> In my 4–5 February 2026 screenshots: an ice pick, with no age check shown when I added it to the basket. On 1 November 2026: No.60 scalpel blades, with no age prompt on the checkout screen. Knife blades can’t be sold to under-18s. Whether the ice pick is covered depends on what it’s made for.</span></li>
        <li data-reveal><span class="findings__tag">05</span><span><b>Tattoo inks with no compliance labelling</b> on the screen I captured. The rest of the listing may show it.</span></li>
        <li data-reveal><span class="findings__tag">06</span><span><b>Poisons and sharps beside unrelated categories</b>: weedkiller and slug killer from a store ranked in Pet Food &amp; Treats, syringes from one ranked in Kitchen Utensils, and rat poison ranked among ultrasonic repellers.</span></li>
      </ol>
      <blockquote class="callout" data-reveal>
        <p class="label">What Temu does hide</p>
        <p>In February I noted that Temu hid some adult products behind an “Adults only” image, but I didn’t keep a screenshot. So Temu can treat a product type differently, but this hides a picture and doesn’t prove there’s an age check. I saw no similar image on the vapes or sparklers I recorded on 4 and 5 February 2026. I also saw none on the scalpel blades I recorded on 1 November 2026.</p>
      </blockquote>
    </section>

    <section class="section wrap" id="evidence" aria-labelledby="evidence-title">
      <div class="section__head">
        <p class="label">Evidence</p>
        <h2 class="h2" id="evidence-title" data-split>Twelve screenshots from February.</h2>
        <p>Captured on 4 and 5 February 2026 in the Temu UK Android app on a Google Pixel. E01 is the homepage. The rest are listings, showing the product, price and sales count. Where a badge says “Store”, it ranks the seller’s store in that category, not the product. Tap one to open it full size.</p>
      </div>
      <ol class="evidence">
{feb_html}
      </ol>
    </section>

    <section class="section wrap" aria-labelledby="law-title">
      <div class="section__head">
        <p class="label">The law</p>
        <h2 class="h2" id="law-title" data-split>The law I think is relevant.</h2>
      </div>
      <table class="table">
        <caption class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Products and the UK legislation I think is relevant</caption>
        <thead><tr><th scope="col">Product</th><th scope="col">Legislation</th></tr></thead>
        <tbody>
          <tr><td>Single-use vapes</td><td>Environmental Protection (Single-use Vapes) Regulations: sale and supply unlawful UK-wide from 1 June 2025</td></tr>
          <tr><td>Vaping products</td><td>Selling nicotine vapes to under-18s was already an offence in February 2026. In England and Wales, the Tobacco and Vapes Act 2026 s.10 now covers all vaping products</td></tr>
          <tr><td>Sparklers</td><td>Pyrotechnic Articles (Safety) Regulations 2015: category F2 can’t be supplied to under-18s, or category F1 to under-16s</td></tr>
          <tr><td>Blades and pointed tools</td><td>Criminal Justice Act 1988 s.141A: no sale of knives or knife blades to under-18s. Other bladed or pointed articles are covered if made or adapted for causing injury</td></tr>
          <tr><td>Tattoo inks</td><td>EU REACH Annex XVII Entry 75 sets labelling and substance limits. Great Britain’s own version, the REACH (Amendment) (No. 3) Regulations 2026, wasn’t law when I took these screenshots. It comes into force on 5 January 2027, and its labelling rules apply from January 2029</td></tr>
          <tr><td>Tattoo kits</td><td>Tattooing of Minors Act 1969: bans tattooing under-18s, not selling the kits</td></tr>
        </tbody>
      </table>
    </section>

    <section class="section wrap" aria-labelledby="asked-title">
      <div class="section__head">
        <p class="label">The report</p>
        <h2 class="h2" id="asked-title" data-split>What I asked for, and what I didn’t claim.</h2>
      </div>
      <div class="pair">
        <div class="card" data-reveal>
          <p class="label">What I asked Trading Standards to do</p>
          <ol>
            <li>Log the listings for intelligence purposes.</li>
            <li>Assess the disposable-vape listings first, since that product is banned outright, not just age-restricted.</li>
            <li>Consider whether filing vape hardware under “Power Tools” and fireworks under “Makeup” points to a systematic classification failure rather than isolated seller error.</li>
          </ol>
        </div>
        <div class="card" data-reveal>
          <p class="label">Limits, stated plainly</p>
          <p>The screenshots come from 4 and 5 February 2026, in the UK app only. Not every product here has a legal age limit. I didn’t buy anything, so in February I made no claim about checks at checkout or delivery. (The November update goes as far as the checkout page, before payment.) A listing being available isn’t evidence that an underage sale happened, and the sales figures are Temu’s own.</p>
        </div>
      </div>
    </section>
"""
page('/investigation/', 'Temu investigation · Will Kirby', 'Twelve Temu UK listings, from sparklers to vapes that looked disposable, added to the basket with no age check shown. Reported to Trading Standards.', inv_body, '/about/', 'About')


# ---------------- About ----------------
parts = [
    (1, 'Frame', 'Holds the 2K screen a fixed 35 mm behind the lenses.'),
    (2, 'Lens rings', 'Two 38 mm lenses, centred 63 mm apart to match the wearer’s eyes.'),
    (3, 'Back cover', 'A shelf that keeps the motion sensor flat with its cables pointing down, so head tracking reads true, plus a cradle for the Pro Micro board.'),
    (4, 'Face rim', 'Curved to sit against the face.'),
    (5, 'Visor', 'One double-curved shell over all the electronics, so it looks like a headset rather than a cardboard box.'),
    (6, 'Assembled', 'Six printed parts, each sized to fit the print bed in one piece.'),
]
frames = '\n'.join(
    f'            <img{" class=\"is-on\"" if i == 5 else ""} data-frame="{i}" src="/img/build-vr-{i}-1600.webp" srcset="/img/build-vr-{i}-800.webp 800w, /img/build-vr-{i}-1600.webp 1600w" sizes="(min-width: 861px) 54vw, 92vw" width="1600" height="1200" loading="lazy" decoding="async" alt="{"Exploded render of the VR headset shell: face rim, lens rings, frame, back cover and curved visor, spaced out front to back" if i == 5 else ""}">'
    for i in range(1, 7))
parts_html = '\n'.join(f'          <li data-part="{i}"><span class="label">{i:02d}</span><b>{t}</b><p>{d}</p></li>' for i, t, d in parts)

about_body = head(
    'About', 'Hi, I’m Will.',
    'I’m a student and indie developer, and the founder of <b>Kirby Systems</b>. RIVET is the first thing I’ve shipped properly: it started as a PowerShell script and is now a native Windows app on the Microsoft Store.') + f"""
    <section class="section wrap" style="padding-top: clamp(48px, 6vw, 80px)" aria-label="Profile">
      <div class="feature">
        <figure class="feature__media">
          <div class="frame"><img src="/img/will-tree-1280.webp" srcset="/img/will-tree-640.webp 640w, /img/will-tree-1280.webp 1280w, /img/will-tree-1920.webp 1920w" sizes="(min-width: 861px) 56vw, 92vw" width="1280" height="853" fetchpriority="high" data-parallax="5" alt="Will Kirby outdoors under a tree, with a field fence and blue sky behind"></div>
        </figure>
        <div class="feature__text prose">
          <p class="label">Profile</p>
          <p style="margin-top:16px">I’m at Blundell’s School, where I’m an <b>Academic Scholar and a DT Scholar</b>. I’m aiming at machine learning and business, learning machine learning now and preparing for the UK Olympiad in AI.</p>
          <p>Alongside the code there are microcontrollers, CAD and 3D printing.</p>
        </div>
      </div>
    </section>

    <section class="section wrap" aria-labelledby="music-title">
      <div class="feature feature--flip">
        <figure class="feature__media">
          <div class="frame"><img src="/img/choir-remembrance-2026-1280.webp" srcset="/img/choir-remembrance-2026-640.webp 640w, /img/choir-remembrance-2026-1280.webp 1280w" sizes="(min-width: 861px) 56vw, 92vw" width="1280" height="853" loading="lazy" decoding="async" data-parallax="6" alt="Blundell’s School choir in white surplices and red poppies, singing outside the chapel at the Remembrance service, November 2026"></div>
          <figcaption>Remembrance service, November 2026. Photo: Blundell’s School</figcaption>
        </figure>
        <div class="feature__text prose">
          <p class="label">Music</p>
          <h2 class="h2" id="music-title" data-split>Four choirs and a flute.</h2>
          <p>I sing in four choirs at Blundell’s: the Full Choir, Chamber Choir, Boys’ Close Harmony and Cantorum. I also play in the Senior Orchestra and the Junior Instrumental Ensemble.</p>
          <p>Highlights so far: concerts at Exeter Cathedral and Bath Abbey, a tour to Vienna singing at <b>St Stephen’s Cathedral</b> and St Peter’s Church, and this term’s Halloween concert, with the Lacrimosa and the Dies Irae.</p>
          <p><b>ABRSM Grade 3 Flute with Merit</b> (2026). I was awarded a year of funded singing lessons and I’m working towards Grade 5 Singing and Grade 4 Flute.</p>
        </div>
      </div>
    </section>

    <section class="section wrap" aria-labelledby="service-title">
      <div class="section__head">
        <p class="label">Service and leadership</p>
        <h2 class="h2" id="service-title" data-split>£450 for Cancer Research UK.</h2>
        <p>Plus £107.50 Gift Aid: 450% of the £100 target, doing 100 push-ups a day through September 2026. It’s one exercise a day for a different charity each month, as the volunteering section of my DofE Silver.</p>
      </div>
      <ul class="rows rows--two">
        <li data-reveal><span>Cadet, Royal Marines section, Combined Cadet Force</span><span class="label">CCF</span></li>
        <li data-reveal><span>Movember: <a class="link" href="https://uk.movember.com/mospace/15556991">2,580 pull-ups (1,500 plus 5 for every £1 donated), £216 raised, finishing over the Christmas holidays</a></span><span class="label">In progress</span></li>
        <li data-reveal><span>School Council representative for Francis House (previously School House)</span><span class="label">Two houses</span></li>
        <li data-reveal><span>Senior interhouse debating competition</span><span class="label">Competed</span></li>
        <li data-reveal><span>Was House Captain and a STEM Ambassador in Year 8</span><span class="label">Leadership</span></li>
      </ul>
    </section>

    <section class="section wrap" aria-labelledby="making-title">
      <div class="feature">
        <figure class="feature__media">
          <div class="frame"><img src="/img/making-vr-1280.webp" srcset="/img/making-vr-640.webp 640w, /img/making-vr-1280.webp 1280w" sizes="(min-width: 861px) 56vw, 92vw" width="1280" height="853" loading="lazy" decoding="async" data-parallax="6" alt="A DIY VR headset display held up beside a laptop, showing the same SteamVR scene split into two lens-corrected views"></div>
          <figcaption>DIY VR headset, display test</figcaption>
        </figure>
        <div class="feature__text prose">
          <p class="label">Making</p>
          <h2 class="h2" id="making-title" data-split>Hardware, too.</h2>
          <p>I design parts in CAD and print them, and build with microcontrollers like the ESP32 and RP2040. I’ve just finished a <a class="link" href="/projects/vr-headset/">DIY VR headset</a> that runs SteamVR, and I’m designing a beetle watch (Voronoi pattern) for GCSE 3D Design, and building a high-altitude balloon for a CREST Award.</p>
        </div>
      </div>
    </section>

    <section class="section wrap" aria-labelledby="sheet-title">
      <div class="section__head">
        <p class="label">Build sheet</p>
        <h2 class="h2" id="sheet-title" data-split>The headset, layer by layer.</h2>
        <p>The new shell for my DIY VR headset, modelled in Fusion. Every dimension is a parameter, so swapping the screen or lenses rebuilds the whole thing. <a class="link" href="/projects/vr-headset/">The full build</a>.</p>
      </div>
      <div class="sheet" data-sheet>
        <figure class="sheet__stage">
          <div class="sheet__frames">
{frames}
          </div>
          <figcaption class="sheet__bar"><span>Fusion model, exploded</span><span>173 × 92 × 125 mm</span></figcaption>
        </figure>
        <ol class="sheet__parts">
{parts_html}
        </ol>
      </div>
    </section>

    <section class="section wrap" aria-labelledby="record-title">
      <div class="section__head">
        <p class="label">Recognition</p>
        <h2 class="h2" id="record-title" data-split>On the record.</h2>
      </div>
      <ul class="rows">
        <li data-reveal><span class="rows__key">Gold</span><h3 class="rows__title">BPhO Physics Challenge</h3><p class="rows__text">2024-25</p></li>
        <li data-reveal><span class="rows__key">Distinction</span><h3 class="rows__title">Perse Coding Team Challenge</h3><p class="rows__text">Round 2 Final. Best in school, ahead of older year groups. 2025-26</p></li>
        <li data-reveal><span class="rows__key">Silver</span><h3 class="rows__title">BAAO Junior Astro Challenge</h3><p class="rows__text">Second in school. 2026</p></li>
        <li data-reveal><span class="rows__key">Distinction</span><h3 class="rows__title">UK Bebras Challenge, Seniors</h3><p class="rows__text">December 2026</p></li>
        <li data-reveal><span class="rows__key">Bronze</span><h3 class="rows__title">UKMT Senior Maths Challenge</h3><p class="rows__text">2026</p></li>
        <li data-reveal><span class="rows__key">Gold</span><h3 class="rows__title">UK Bebras Challenge, Juniors</h3><p class="rows__text">2023</p></li>
        <li data-reveal><span class="rows__key">Silver</span><h3 class="rows__title">UKMT Junior Maths Challenge</h3><p class="rows__text">2025. Intermediate Bronze in 2026, and about 10 bronzes and 2 silvers across UKMT challenges</p></li>
        <li data-reveal><span class="rows__key">Merit</span><h3 class="rows__title">Oxford University Computing Challenge</h3><p class="rows__text">2023-24</p></li>
        <li data-reveal><span class="rows__key">Bronze</span><h3 class="rows__title">Duke of Edinburgh’s Award</h3><p class="rows__text">June 2026. Silver in progress</p></li>
      </ul>
      <div class="card" style="margin-top:40px" data-reveal>
        <p class="label">Currently</p>
        <p>RIVET 3.7.8 live on the Store. CREST balloon project in progress. Entered for BIO, BPhO and UKOAI. DIY VR headset finished in December: <a class="link" href="/projects/vr-headset/">read how it was built</a>.</p>
      </div>
    </section>
"""
page('/about/', 'About · Will Kirby', 'Student and indie developer at Blundell’s School, Academic and DT Scholar, founder of Kirby Systems.', about_body, '/#contact', 'Contact')


# ---------------- Now ----------------
now_body = head('Now · December 2026', 'What I’m on now.', 'Live means it’s out. Done means it’s finished. In progress means I’m working on it now. Planned means it hasn’t started yet.') + """
    <section class="section wrap" style="padding-top: clamp(56px, 7vw, 96px)" aria-label="Now">
      <ul class="now">
        <li data-reveal><h2>Shipping</h2><ul><li><span class="status">Live</span>RIVET 3.7.8</li><li><span class="status">Live</span>RIVET XP 1.1</li></ul></li>
        <li data-reveal><h2>Learning</h2><ul><li>Machine learning, with the Google ML Crash Course and Brilliant</li><li>Preparing for the UK Olympiad in AI</li></ul></li>
        <li data-reveal><h2>Building</h2><ul><li><span class="status">Done</span><a class="link" href="/projects/vr-headset/">A DIY VR headset</a></li><li><span class="status">In progress</span>A beetle watch for GCSE 3D Design</li><li><span class="status">In progress</span>A CREST high-altitude balloon</li></ul></li>
        <li data-reveal><h2>Planning</h2><ul><li><span class="status">Planned</span>An entry for CERN Beamline for Schools 2028</li></ul></li>
      </ul>
      <p class="label" style="margin-top:24px">Last updated 12 December 2026</p>
    </section>
"""
page('/now/', 'Now · Will Kirby', 'What Will Kirby is working on now.', now_body, '/#contact', 'Contact')



# ---------------- Projects: DIY VR headset ----------------
VR = '/media/vr/web'
VR_REPO = 'https://github.com/WilliamKirbyyyyyy/vr-headset-shell'
VR_DIMS = {'flatlay': (1600, 1399), 'dad': (1600, 1205), 'front': (1600, 1205), 'side': (1600, 1205),
           'internals': (1600, 2125), 'working': (1600, 2125),
           'cad-iso': (1304, 815), 'cad-back': (832, 520), 'cad-shell': (1304, 815)}


def vr_pic(name, alt, sizes, lazy=True, extra=''):
    """WebP at 800/1600 px with a 1600 px JPG fallback. Lazy unless it's above the fold."""
    w, h = VR_DIMS[name]
    load = 'loading="lazy" ' if lazy else 'fetchpriority="high" '
    return (f'<picture><source type="image/webp" srcset="{VR}/{name}-800.webp 800w, {VR}/{name}-1600.webp {w}w" sizes="{sizes}">'
            f'<img src="{VR}/{name}-1600.jpg" width="{w}" height="{h}" {load}decoding="async"{extra} alt="{alt}"></picture>')


def vr_shot(name, alt, cap, tag):
    return (f'<figure class="shot" data-reveal><a href="{VR}/{name}-1600.jpg">{vr_pic(name, alt + " Open full size.", "(min-width: 861px) 44vw, 92vw")}</a>'
            f'<figcaption><span class="shot__tag">{tag}</span>{cap}</figcaption></figure>')


# The demo slot only appears once media/vr/demo.mp4 exists (rebuild after adding it).
if os.path.exists(os.path.join(SITE, 'media', 'vr', 'demo.mp4')):
    vr_demo = ('\n      <figure class="vr-demo" data-reveal><video controls muted playsinline preload="metadata" '
               'poster="/media/vr/web/working-1600.jpg" src="/media/vr/demo.mp4"></video>'
               '<figcaption>Demo: the SteamVR view following head movement.</figcaption></figure>')
else:
    vr_demo = ''

broke = [
    ('The screen only fitted upside down', 'The HDMI and power ports were in the wrong place in the CAD. I re-measured them from the back of the board and moved the cutouts.'),
    ('The laptop couldn’t power the screen', 'The screen’s power now goes to a wall charger instead of a laptop USB port.'),
    ('No picture at all', 'A faulty HDMI cable. A new one fixed it.'),
    ('Tracking on the wrong axes', 'The new mount turned the IMU over, so head movement came out on the wrong axes. I flipped two axes in the firmware.'),
    ('No way to reach the power button', 'The visor covers the screen’s ON/OFF button, so I printed a plunger that pokes through the visor to press it.'),
]
broke_html = '\n'.join(f'        <li data-reveal><span class="findings__tag">{i:02d}</span><span><b>{t}.</b> {d}</span></li>'
                       for i, (t, d) in enumerate(broke, 1))

vr_body = head(
    'Finished December 2026', 'DIY VR Headset',
    'A working PC VR headset for SteamVR, with a parametric shell I designed and printed.',
    f'<a class="btn btn--ghost" href="{VR_REPO}">Files on GitHub <span class="btn__icon" aria-hidden="true">↗</span></a>') + f"""
    <figure class="vr-hero wrap">
      <div class="vr-hero__frame">{vr_pic('flatlay', 'Every part of the headset laid out on a desk: the blue visor, black printed frame, back cover and face plate, the 5.5 inch screen board, two lenses with their rings, the IMU wiring, the plunger and the cables, next to the laptop it runs from', '(min-width: 1280px) 1200px, 94vw', lazy=False)}</div>
      <figcaption>Every part, before assembly.</figcaption>
    </figure>

    <section class="section wrap" aria-labelledby="deal-title">
      <div class="feature">
        <figure class="feature__media">
          <div class="frame">{vr_pic('dad', 'My dad wearing the finished headset, holding the blue visor up to his eyes', '(min-width: 861px) 56vw, 92vw', extra=' data-parallax="6"')}</div>
          <figcaption>My dad wearing it.</figcaption>
        </figure>
        <div class="feature__text prose">
          <p class="label">The deal</p>
          <h2 class="h2" id="deal-title" data-split>£100 if it worked.</h2>
          <p>In January 2026 my dad promised me £100 if I could build a working VR headset. In December I collected it.</p>
        </div>
      </div>
    </section>

    <section class="section wrap" aria-labelledby="what-title">
      <div class="feature feature--flip">
        <figure class="feature__media">
          <div class="frame frame--tall">{vr_pic('working', 'The headset held up in front of the laptop, with the picture showing through both lenses', '(min-width: 861px) 56vw, 92vw', extra=' data-parallax="6"')}</div>
          <figcaption>Running, with the picture through both lenses.</figcaption>
        </figure>
        <div class="feature__text prose">
          <p class="label">What it is</p>
          <h2 class="h2" id="what-title" data-split>A real SteamVR headset.</h2>
          <p>It’s a PC headset for SteamVR, built on the open-source <a class="link" href="https://github.com/relativty/Relativty">Relativty</a> framework. A 5.5" 1440x2560 screen sits behind two lenses, and a BNO055 IMU on an Arduino Pro Micro tracks your head.</p>
          <p><b>It tracks rotation only (3DOF):</b> you can look around, but it doesn’t know if you lean or walk. It has no controllers yet.</p>
        </div>
      </div>{vr_demo}
    </section>

    <section class="section wrap" aria-labelledby="shell-title">
      <div class="section__head">
        <p class="label">The shell</p>
        <h2 class="h2" id="shell-title" data-split>Written, not drawn.</h2>
        <p>The shell is a parametric Fusion 360 design generated by a Python script, so lens size and IPD are just parameters. I printed two versions on a Bambu X2D in black and blue PLA. The visor uses finer layers near the top for a smoother dome.</p>
      </div>
      <div class="gallery gallery--2 vr-pairs">
        {vr_shot('cad-iso', 'Fusion 360 model of the shell from the side, showing the curved visor and the plunger.', '<b>Fusion</b>Side, with the visor', 'CAD')}
        {vr_shot('side', 'The printed headset from the same side: blue visor, screw heads and the plunger.', '<b>Printed</b>The same side in blue PLA', 'Print')}
        {vr_shot('cad-back', 'Fusion 360 model from the face side: the lens plate with two lens holes and the nose cut-out.', '<b>Fusion</b>Lens plate, face side', 'CAD')}
        {vr_shot('front', 'The printed headset from the face side, with both lenses fitted.', '<b>Printed</b>With the lenses in', 'Print')}
      </div>
    </section>

    <section class="section wrap" aria-labelledby="broke-title">
      <div class="section__head">
        <p class="label">What broke</p>
        <h2 class="h2" id="broke-title" data-split>Five problems, five fixes.</h2>
      </div>
      <ol class="findings">
{broke_html}
      </ol>
      <div class="gallery gallery--2 vr-pairs" style="margin-top:48px">
        {vr_shot('cad-shell', 'Fusion 360 model with the visor hidden: the back cover with its IMU shelf, Pro Micro cradle and screw posts.', '<b>Fusion</b>Back cover, visor hidden', 'CAD')}
        {vr_shot('internals', 'Inside the back cover: the screen’s driver board, the Arduino Pro Micro and the IMU wiring.', '<b>Inside</b>Screen board and Arduino in the back', 'Print')}
      </div>
    </section>

    <section class="section wrap" aria-labelledby="next-title">
      <div class="pair">
        <div class="card" data-reveal>
          <p class="label">Next version</p>
          <h2 class="h3" id="next-title">Two things to add.</h2>
          <ul class="vr-list"><li>An LED light bar.</li><li>A wear sensor, so it knows when it’s on your head.</li></ul>
        </div>
        <div class="card" data-reveal>
          <p class="label">Files</p>
          <h2 class="h3">The whole build is on GitHub.</h2>
          <p>The Fusion script, STLs, firmware and launch script, with the problems and fixes written up.</p>
          <p style="margin-top:18px"><a class="link" href="{VR_REPO}">WilliamKirbyyyyyy/vr-headset-shell <span aria-hidden="true">↗</span></a></p>
        </div>
      </div>
    </section>
"""
page('/projects/vr-headset/', 'DIY VR Headset · Will Kirby', 'A working PC VR headset for SteamVR, with a parametric shell Will Kirby designed in Fusion 360 and 3D printed.', vr_body, '/about/', 'About')
