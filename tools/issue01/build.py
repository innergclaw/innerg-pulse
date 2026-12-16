# Builds the PULSE Issue 01 pages (/, /issue-01/, /origins/, /issues/) from content.py.
# content.py is the single source for Issue 01 text (handoff from Mr G, Dec 16, 2026).
# Run from the repo root:  python3 tools/issue01/build.py
import html, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import content as C

E = html.escape
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SITE = "https://pulse.innergintel.study/"
FONTS = "https://fonts.googleapis.com/css2?family=Anton&family=Inter:ital,wght@0,400;0,600;0,800;0,900;1,800;1,900&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap"
COVER_ALT = ("PULSE Issue 01, January 2027 cover. A glowing pink and gold planet with a ring and a yellow heartbeat line, "
             "over a cream and black checkerboard floor in deep space. Main line: It's here. Adapt or ... not. "
             "Cover lines: The $828 billion year, Living with agents, Money gets an upgrade, The prophets of 1983. "
             "Plus: the Labor Brief, Market Pulse, new fiction.")
NOT_ADVICE = "PULSE and Market Pulse are for education only and are not investment advice."
PREVIEW_PAGES = 4  # Issue 01 is for subscribers: pages 1 to 4 are the public preview, pages 5 to 24 are locked.
LOCK_SVG = '<svg class="lock-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="4.5" y="10" width="15" height="10.5" rx="1.5" fill="currentColor"/></svg>'
BEAT = '<svg class="beat" viewBox="0 0 1200 48" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 24 H760 L778 24 L790 6 L804 44 L818 2 L830 30 L840 24 H1200"/></svg>'

def head(base, title, desc, path, extra=""):
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#1B1715" />
  <title>{E(title)}</title>
  <meta name="description" content="{E(desc)}" />
  <script>/* Preview builds (any host but the live domain) stay out of search. */if(location.hostname!=="pulse.innergintel.study"){{var m=document.createElement("meta");m.name="robots";m.content="noindex, nofollow";document.head.appendChild(m);}}</script>
  <meta property="og:title" content="{E(title)}" />
  <meta property="og:description" content="{E(desc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="{SITE}{path}" />
  <meta property="og:image" content="{SITE}assets/issue-01/og-issue01.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="PULSE Issue 01, January 2027. It's here. Adapt or ... not." />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="{SITE}assets/issue-01/og-issue01.jpg" />
  <link rel="canonical" href="{SITE}{path}" />
  <link rel="icon" href="{base}labor/favicon.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="{FONTS}" rel="stylesheet" />
  <link rel="stylesheet" href="{base}pulse-issue01.css?v=i1-3" />
{extra}</head>"""

def topbar(base, current):
    items = [("issue", "Issue 01", f"{base}issue-01/", ""), ("market", "Market Pulse", f"{base}#market", " opt"),
             ("labor", "Labor Brief", f"{base}labor/", ""), ("origins", "Origins", f"{base}origins/", "")]
    links = "".join(
        f'<a class="{cls.strip()}" href="{href}"{" aria-current=\"page\"" if key == current else ""}>{label}</a>'.replace('class=""', "")
        for key, label, href, cls in items)
    return f"""  <header class="pz-top">
    <div class="wrap">
      <a class="pz-brand" href="{base or './'}"><small>INNERG INTEL</small>PULSE</a>
      <nav class="pz-nav" aria-label="PULSE">{links}<a class="cta" href="{base}#tune-in">Tune in</a></nav>
    </div>
  </header>"""

def footer(base, no, extra_note=""):
    note2 = f'\n      <p class="note">{E(extra_note)}</p>' if extra_note else ""
    return f"""  <div class="ticker" aria-hidden="true"><span>It's here &middot; Adapt or ... not &middot; Learn the system &middot; Recode the mind &middot; Build the future &middot; Every number has a source and a date &middot; Issue 01 &middot; January 2027 &middot;</span></div>
  <div class="pz-foot">
    <div class="wrap">
      <p class="tagline">Learn the system. Recode the mind. Build the future.</p>
      <p class="note">PULSE is for education only and is not investment advice. OMNI is a trademark of its owners. PULSE is not affiliated with OMNI.</p>{note2}
      <div class="row">
        <p class="emblem"><img src="{base}assets/innerg-emblem.webp" width="36" height="36" alt="" />No. {no} &middot; PULSE &middot; 2027</p>
        <nav aria-label="PULSE links"><a href="{base}issue-01/">Issue 01</a><a href="{base}labor/">Labor Brief</a><a href="{base}origins/">Origins</a><a href="https://www.youtube.com/@innergintel">YouTube @innergintel</a><a href="https://innergintel.study/">innergintel.study</a><span>#ROADTO1000</span></nav>
      </div>
    </div>
  </div>"""

def tail(base, extra=""):
    return f"""  <noscript><p class="fine wrap">JavaScript is required to confirm your email.</p></noscript>
  <script src="{base}hub-nav.js?v=nofootcard-1" defer></script>
{extra}</body>
</html>
"""

def write(rel, text):
    p = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", rel, len(text))

# ---------- home ----------
CARD_CLASS = ["", "pink", "gold", ""]
SIGNAL_HOME = [
    ("$556.2B", "The bill for the brains", "Through the first three quarters of 2026, Amazon, Alphabet, Meta, Microsoft and SpaceX spent a combined $556.2 billion on capital expenditure.", "Business Insider, via Yahoo Finance, Oct 30, 2026"),
    ("2 in 10", "Agents at work, not at scale", "Nearly nine in ten organizations use SI regularly in at least one part of the business. Only about two in ten say their agents have reached the scaling stage.", "McKinsey &amp; Company, Aug 25, 2026"),
    ("-6,000", "A flat month for jobs", "US employers shed a net 6,000 jobs in November 2026 while unemployment held at 4.0%. The December report lands January 8, 2027.", "US Bureau of Labor Statistics, Dec 4, 2026"),
]
LISTS = [
    ("01", "Market Pulse", "Premarket, midday and close, every weekday. The numbers, simple and clear.", False),
    ("02", "The Labor Brief", "Every Monday. Who is cutting, who is hiring. Every row links to its source.", False),
    ("03", "Jobs", "Opportunities and new openings as they go out.", False),
    ("04", "Nasirr's Notes", "Written notes with insight, perspective and context.", False),
    ("05", "The Magazine", "New issues and releases, to you first.", True),
]
SCORE = [
    ("Oct 1979", "I.J. Good", "The ultraintelligent machine is \u201cthe invention that will end invention.\u201d", "Open", "c"),
    ("Nov 1981", "Hans Moravec", "Within about 30 years computers will be more intelligent than humans.", "Missed on timing", "p"),
    ("Jan 1983", "Vernor Vinge", "Greater than human intelligence brings history to \u201ca kind of singularity,\u201d \u201cbetween 20 and 100 years\u201d out.", "In the window", ""),
    ("Sep 1991", "Doug Lenat", "\u201cWe will be teaching the computer rather than programming it.\u201d", "Here, late", ""),
]

def home():
    b = ""
    cards = "\n".join(
        f'        <article class="card {CARD_CLASS[i]}"><p class="n">{i+1:02d}</p><h3>{E(t)}</h3><p>{E(s)}</p></article>'
        for i, (t, s) in enumerate(C.COVER_LINES))
    sig = "\n".join(
        f'        <article class="sig"><p class="num">{n}</p><h3>{h}</h3><p>{p}</p><cite class="src">{src}</cite></article>'
        for n, h, p, src in SIGNAL_HOME)
    lists = "\n".join(
        f'        <article class="list"><p class="n">{n}</p><h3>{E(h)}</h3><p>{E(p)}</p>{"<span class=\"tag\">New</span>" if new else ""}</article>'
        for n, h, p, new in LISTS)
    rows = "\n".join(
        f'            <tr><td>{w}</td><td>{who}</td><td>{E(said)}</td><td><span class="chip {c}">{v}</span></td></tr>'
        for w, who, said, v, c in SCORE)
    out = head(b, "INNERG INTEL PULSE ~ It's here. Adapt or ... not.",
               "The magazine of InnerG Intel. News, our own research and the latest numbers on superintelligence, automation, the new era of finance and living with agents. Issue 01, January 2027.",
               "", '  <link rel="preload" as="image" href="assets/issue-01/cover-issue01-600.webp" type="image/webp" />\n  <script type="module" src="pulse.js?v=pulse-15"></script>\n')
    out += f"""
<body class="pz" data-pulse-page="signup">
  <a class="skip" href="#main">Skip to content</a>
  <div class="pz-grain" aria-hidden="true"></div>
{topbar(b, "home")}
  <main id="main">
  <section class="hero stars" id="clarity" aria-labelledby="h-hero" data-section="1 clarity">
    <div class="wrap grid">
      <div>
        <div class="mast"><small>INNERG INTEL</small><p class="pulse" aria-hidden="true">PULSE</p><p class="issue">Issue 01 &middot; January 2027</p></div>
        <h1 id="h-hero" class="head"><span class="sr">INNERG INTEL PULSE: </span>It's here. <span>Adapt or ... not.</span></h1>
        <p class="lede">The heartbeat of the INNERG INTEL ecosystem. Now a magazine.</p>
        <div class="btns"><a class="btn primary" href="issue-01/">Preview Issue 01</a><a class="btn ghost" href="#tune-in">Tune in free</a></div>
      </div>
      <div class="coverwrap">
        <picture>
          <source type="image/webp" srcset="assets/issue-01/cover-issue01-600.webp 600w, assets/issue-01/cover-issue01-1100.webp 1100w" sizes="(max-width: 760px) 78vw, 390px" />
          <img src="assets/issue-01/cover-issue01-700.jpg" width="600" height="780" alt="{E(COVER_ALT)}" fetchpriority="high" />
        </picture>
      </div>
    </div>
    <div class="floor" aria-hidden="true"></div>
  </section>
  <div class="checker" aria-hidden="true"></div>

  <div class="wrap">
  {BEAT}
  <section id="signal" data-section="2 problem" aria-labelledby="h-signal">
    <div class="sechead"><div><p class="kicker">From Issue 01</p><h2 id="h-signal" class="head">Signal</h2></div></div>
    <div class="signal">
{sig}
    </div>
  </section>

  {BEAT}
  <section id="is-not" aria-labelledby="h-isnot">
    <div class="isnot single">
      <div><h3 id="h-isnot" class="head">PULSE is not</h3><ul><li>Hype. Fear. Guessing dressed up as news.</li><li>When we do not know something, we say so.</li><li>When it is our opinion, you will be able to tell.</li></ul></div>
    </div>
  </section>

  {BEAT}
  <section id="is" data-section="3 solution" aria-labelledby="h-is">
    <div class="isnot single">
      <div><h3 id="h-is" class="head">PULSE is</h3><ul><li>News you can use.</li><li>Our own ideas and research.</li><li>The latest numbers, each with a source and a date.</li></ul></div>
    </div>
  </section>

  {BEAT}
  <section id="issue" data-section="4 key features" aria-labelledby="h-issue">
    <div class="sechead">
      <div><p class="kicker">Issue 01 &middot; January 2027</p><h2 id="h-issue" class="head">In this issue</h2></div>
      <a class="textlink" href="issue-01/#contents">Full contents</a>
    </div>
    <div class="cards">
{cards}
    </div>
    <p class="plus"><b>Plus:</b> The Labor Brief &middot; Market Pulse &middot; New fiction</p>
    <p class="src">$828 billion: the top of the 2026 capital spending range for Amazon, Alphabet, Meta, Microsoft and SpaceX. Business Insider, via Yahoo Finance, Oct 30, 2026. January 18: effective date of the GENIUS Act final rule for issuers the OCC oversees. OCC Bulletin 2026-50, Oct 21, 2026.</p>
  </section>

  {BEAT}
  <section id="market" aria-labelledby="h-market" style="scroll-margin-top:80px">
    <div class="market">
      <p class="kicker">Market Pulse &middot; The data and money section</p>
      <h2 id="h-market" class="head">The numbers, simple and clear.</h2>
      <p>InnerG Market Pulse lives inside PULSE now. In the magazine it is the data pages. In your inbox it is three dispatches every weekday: premarket, midday and close.</p>
      <p class="notice"><b>Note:</b> Market Pulse is for education only and is not investment advice.</p>
    </div>
  </section>

  </div>

  <div class="checker" aria-hidden="true" style="margin-top:46px"></div>
  <section class="origins" id="origins-teaser" data-section="5 social proof" aria-labelledby="h-origins">
    <div class="wrap grid">
      <div>
        <p class="kicker">Where this comes from</p>
        <h2 id="h-origins" class="head">Same courage. <span>New era.</span></h2>
        <p>From 1978 to 1995 a magazine called OMNI mixed hard science, wild art, fiction and interviews with the people building tomorrow. In January 1983 it gave its opening page to Vernor Vinge, who said greater than human intelligence was coming. PULSE is built on that energy, for the people living through what OMNI imagined.</p>
        <p><a class="textlink" href="origins/">Read the origin story</a></p>
      </div>
      <div class="score-wrap">
        <table class="score">
          <caption>The 1983 scorecard</caption>
          <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">What they said in OMNI</th><th scope="col">Verdict</th></tr></thead>
          <tbody>
{rows}
          </tbody>
        </table>
        <p class="src">Quotes from OMNI: Oct 1979, Nov 1981, Jan 1983 (First Word, p10), Sep 1991. Verdicts are the PULSE read, from Issue 01, Rewind. Full references on the <a href="origins/#references">Origins page</a>.</p>
      </div>
    </div>
  </section>
  <div class="checker" aria-hidden="true"></div>

  <div class="wrap">
  {BEAT}
  <section id="lists" data-section="6 how it works" aria-labelledby="h-lists">
    <div class="sechead"><div><p class="kicker">In your inbox</p><h2 id="h-lists" class="head">Every day between issues</h2></div><a class="textlink" href="#tune-in">Pick your lists</a></div>
    <div class="lists">
{lists}
    </div>
  </section>

  </div>

  <div class="checker" aria-hidden="true"></div>
  <section class="offer" id="offer" aria-labelledby="h-offer" data-section="7 offer">
    <div class="wrap offer-grid">
      <div class="coverwrap offer-cover">
        <a href="issue-01/" tabindex="-1" aria-hidden="true">
        <picture>
          <source type="image/webp" srcset="assets/issue-01/cover-issue01-600.webp 600w" sizes="(max-width: 760px) 60vw, 260px" />
          <img src="assets/issue-01/cover-issue01-700.jpg" width="600" height="780" alt="" loading="lazy" />
        </picture>
        </a>
      </div>
      <div>
        <p class="kicker">Issue 01 &middot; January 2027</p>
        <h2 id="h-offer" class="head">Preview Issue 01</h2>
        <p class="deck">Preview Issue 01 online. Subscribe for the full issue.</p>
        <div class="btns"><a class="btn primary" href="issue-01/">Preview Issue 01</a><a class="btn ghost" href="#tune-in">Subscribe for the full issue</a></div>
        <p class="fine">All 24 pages. <a href="issue-01/#contents">Full contents</a></p>
      </div>
    </div>
  </section>
  <div class="checker" aria-hidden="true"></div>

  <div class="wrap" style="padding:56px 0 20px">
  <section class="tune" id="tune-in" data-section="8 final call to action" aria-labelledby="tn-title">
    <div>
      <h2 id="tn-title" class="head">Tune in.</h2>
      <p class="deck">Free. Pick what you want. Leave anytime.</p>
      <p class="fine" style="margin-top:14px">We send a one-time code to confirm your email. Only the lists you pick.</p>
    </div>
    <div id="signup-panel">
      <form id="email-form" novalidate>
        <label for="email" class="lbl">Email address</label>
        <input id="email" name="email" type="email" autocomplete="email" inputmode="email" maxlength="254" required placeholder="you@example.com" />
        <fieldset class="chips">
          <legend>Choose what to receive</legend>
          <label><input type="checkbox" name="list_pulse" id="pick-stocks" /><span>Market Pulse</span></label>
          <label><input type="checkbox" name="list_labor" id="pick-jobs" /><span>Labor Brief + Jobs</span></label>
          <label><input type="checkbox" name="list_magazine" id="pick-magazine" /><span>The Magazine</span> <em class="soon">New</em></label>
          <!-- Upcoming lists: hidden until the backend has them (see tune-in.js). -->
          <label class="tn-upcoming"><input type="checkbox" name="want_notes" id="pick-notes" /><span>Nasirr&rsquo;s Notes</span></label>
          <label class="tn-upcoming"><input type="checkbox" name="want_newsletters" id="pick-newsletters" /><span>Newsletters</span></label>
        </fieldset>
        <p id="tn-note" class="tn-note" hidden></p>
        <div class="hp" aria-hidden="true"><label for="pulse-hp">Leave this empty</label><input id="pulse-hp" name="pulse_hp" type="text" tabindex="-1" autocomplete="off" /></div>
        <div><button type="submit" class="btn primary">Join PULSE</button></div>
      </form>

      <form id="code-form" hidden novalidate>
        <p id="sent-to" class="tn-sent"></p>
        <label for="code" class="lbl">One-time code</label>
        <input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" minlength="8" maxlength="8" pattern="[0-9]{{8}}" required placeholder="00000000" />
        <div><button type="submit" class="btn primary">Confirm</button></div>
        <div class="tn-actions"><button id="resend-code" class="tn-quiet" type="button">Send a new code</button><button id="change-email" class="tn-quiet" type="button">Use a different email</button></div>
      </form>

      <div id="done-panel" hidden>
        <p class="tn-done">Leave any list from the link in any issue.</p>
        <p class="tn-actions"><a href="https://nasirr.innergintel.study/watchlist/">Open the Market Pulse desk</a></p>
      </div>

      <p id="panel-status" class="tn-status" role="status" aria-live="polite"></p>
    </div>
  </section>
  </div>
  </main>
{footer(b, "003")}
{tail(b, '<script defer src="tune-in.js?v=mag-1"></script>\n')}"""
    write("index.html", out)

# ---------- issue 01 ----------
CONTENTS = [(4, "First Word"), (5, "Signal"), (7, "Market Pulse"), (9, "The $828 Billion Year"), (12, "Living With Agents"),
            (15, "Money Gets An Upgrade"), (17, "The Labor Brief"), (18, "Rewind: The Prophets of 1983"),
            (20, "Fiction: The Handoff"), (22, "Last Word"), (23, "Sources")]

def issue():
    b = "../"
    contents = "\n".join(f'        <li><a href="#p{p}"><span class="pg">{p}</span><span class="t">{E(t)}</span></a></li>' for p, t in CONTENTS)
    covers = "\n".join(f'        <li><b>{E(t)}</b><span>~ {E(s)}</span></li>' for t, s in C.COVER_LINES)
    fw = "\n".join(f"      <p>{E(p)}</p>" for p in C.FIRST_WORD)
    srcs = "\n".join(f"        <li><b>{E(t)}</b><span>{E(s)}</span></li>" for t, s in C.SOURCES)
    pages = "\n".join(
        f'      <figure id="p{n}"><img src="{b}assets/issue-01/pages/p{n:02d}.webp" width="1000" height="1289" loading="{"eager" if n == 1 else "lazy"}" decoding="async" alt="PULSE Issue 01, page {n}{" (cover)" if n == 1 else ""}" /><figcaption>Page {n} of 24</figcaption></figure>'
        for n in range(1, PREVIEW_PAGES + 1))
    locks = "\n".join(
        f'        <li class="lock" id="p{n}"><img src="{b}assets/issue-01/locked/lock-p{n:02d}.webp" width="160" height="206" loading="lazy" decoding="async" alt="Locked page {n}" /><span class="lock-badge" aria-hidden="true">{LOCK_SVG}</span><span class="lock-pg" aria-hidden="true">{n}</span></li>'
        for n in range(PREVIEW_PAGES + 1, 25))
    out = head(b, "Issue 01 ~ It's here. Adapt or ... not. | INNERG INTEL PULSE",
               "Preview PULSE Issue 01, January 2027: the cover, contents and First Word. Subscribe for the full issue: the superintelligence buildout, living with agents, the new stablecoin rules, the prophets of 1983, the Labor Brief, Market Pulse and new fiction.",
               "issue-01/")
    out += f"""
<body class="pz">
  <a class="skip" href="#main">Skip to content</a>
  <div class="pz-grain" aria-hidden="true"></div>
{topbar(b, "issue")}
  <main id="main">
  <section class="page-hero stars" aria-labelledby="h1">
    <div class="wrap two">
      <div>
        <p class="kicker">Issue 01 &middot; January 2027</p>
        <h1 id="h1" class="head">It's here. <span>Adapt or ... not.</span></h1>
        <p class="deck">Preview Issue 01 online. Subscribe for the full issue.</p>
        <div class="btns" style="margin-top:26px"><a class="btn primary" href="#read">Preview Issue 01</a><a class="btn ghost" href="{b}#tune-in">Subscribe for the full issue</a></div>
        <p class="notice"><b>Note:</b> {NOT_ADVICE}</p>
      </div>
      <div class="coverwrap" style="margin:0">
        <picture>
          <source type="image/webp" srcset="{b}assets/issue-01/cover-issue01-600.webp 600w, {b}assets/issue-01/cover-issue01-1100.webp 1100w" sizes="(max-width: 760px) 78vw, 390px" />
          <img src="{b}assets/issue-01/cover-issue01-700.jpg" width="600" height="780" alt="{E(COVER_ALT)}" />
        </picture>
      </div>
    </div>
  </section>
  <div class="checker" aria-hidden="true"></div>

  <div class="wrap">
  {BEAT}
  <section class="two" id="contents" aria-labelledby="h-contents" style="scroll-margin-top:80px">
    <div>
      <p class="kicker">Inside</p>
      <h2 id="h-contents" class="head" style="font-size:clamp(40px,5vw,66px);margin-bottom:18px">Contents</h2>
      <ol class="contents">
{contents}
      </ol>
      <p class="src">Page numbers match the print issue. Pages 1 to 4 are the preview. Later pages are locked and jump to the lock wall below.</p>
    </div>
    <div>
      <p class="kicker">On the cover</p>
      <ul class="covers">
{covers}
      </ul>
      <p class="plus"><b>Plus:</b> The Labor Brief &middot; Market Pulse &middot; New fiction</p>
    </div>
  </section>

  {BEAT}
  <section aria-labelledby="h-fw">
    <p class="kicker">Page 4</p>
    <h2 id="h-fw" class="head" style="font-size:clamp(40px,5vw,66px);margin-bottom:22px">First Word</h2>
    <div class="prose">
{fw}
      <p class="sign">{E(C.FIRST_WORD_SIGN)}</p>
      <p class="role">{E(C.FIRST_WORD_ROLE)}</p>
      <p class="src">$803 billion to $828 billion: 2026 capital spending range for Amazon, Alphabet, Meta, Microsoft and SpaceX. Business Insider, via Yahoo Finance, Oct 30, 2026. Vinge quotes: OMNI, January 1983, First Word, p10.</p>
    </div>
  </section>

  {BEAT}
  <section id="read" aria-labelledby="h-read" style="scroll-margin-top:80px">
    <div class="sechead">
      <div><p class="kicker">Preview</p><h2 id="h-read" class="head">Preview Issue 01</h2></div>
      <a class="textlink" href="{b}#tune-in">Subscribe for the full issue</a>
    </div>
    <p class="fine" style="margin-bottom:18px">Pages 1 to 4 of 24: the cover, the inside page, the contents and First Word. Physical copies launch January 18, 2027.</p>
    <div class="reader">
{pages}
    </div>
    <div class="lockwall" id="locked" aria-labelledby="h-locked">
      <div class="lock-cta">
        <span class="lock-big" aria-hidden="true">{LOCK_SVG}</span>
        <h3 id="h-locked" class="head">The rest of Issue 01 is for subscribers</h3>
        <p>Pages 5 to 24 are locked. Subscribe to unlock the full issue.</p>
        <a class="btn primary" href="{b}#tune-in">Subscribe to unlock the full issue</a>
      </div>
      <ul class="locks" aria-label="Locked pages 5 to 24">
{locks}
      </ul>
      <p class="lock-foot"><a class="btn ghost" href="{b}#tune-in">Subscribe to unlock the full issue</a></p>
    </div>
  </section>

  {BEAT}
  <section id="sources" aria-labelledby="h-sources">
    <p class="kicker">Page 23</p>
    <h2 id="h-sources" class="head" style="font-size:clamp(40px,5vw,66px);margin-bottom:18px">Sources</h2>
    <ul class="sources">
{srcs}
    </ul>
    <p class="src">{E(C.SOURCES_NOTE)}</p>
    <p class="notice" style="margin-top:22px"><b>Note:</b> {NOT_ADVICE}</p>
  </section>
  </div>
  </main>
{footer(b, "003")}
{tail(b)}"""
    write("issue-01/index.html", out)

# ---------- origins ----------
ORIGINS_COPY = [
    "Family,",
    "Before there were chat windows and agents, there was a magazine that took the future seriously. OMNI ran from October 1978 to Winter 1995, 199 issues in all. It put hard science next to wild painted art, short fiction next to long interviews with the people building tomorrow. It treated its readers like adults who could handle what was coming.",
    "OMNI went looking for the future in the minds of the people who were working on it. In its pages a statistician named I.J. Good talked about machines that could design smarter machines. A roboticist named Hans Moravec put a clock on computers passing human intelligence. A writer named William Gibson published \u201cBurning Chrome,\u201d the story where his hackers jack into the matrix. And in January 1983 a math professor and science fiction writer named Vernor Vinge used OMNI's opening page to say it plainly: \u201cWe will soon create intelligences greater than our own.\u201d",
    "They were mostly right about direction and mostly wrong about timing. Early on the machines. Late on what everyday people would get. The idea that held up best was the partnership: Good's \u201csynergy\u201d between people and computers, and Vinge's hope for \u201ca massive amplification of human intelligence rather than simply its replacement by machines.\u201d",
    "That is the lane PULSE lives in. We read all 199 issues of OMNI so we could carry the courage forward, not the costume. OMNI imagined it. We are living through it. PULSE is here to report it with real numbers, our own research and a clear head.",
    "It's here. Adapt or ... not.",
]
FULL_SCORE = [
    ("Oct 1979", "I.J. Good", "The ultraintelligent machine is \u201cthe invention that will end invention.\u201d", "Machines design more of their own chips and code every year, but humans are still inventing.", "Open", "c"),
    ("Oct 1979", "Hazel Henderson", "The link between jobs and income is breaking.", "Bosses expect fewer people, and wages still mostly come from jobs.", "Open", "c"),
    ("Nov 1981", "Hans Moravec", "Within about 30 years computers will be more intelligent than humans.", "The 2011 mark came early. The direction was right.", "Missed on timing", "p"),
    ("Jan 1983", "Vernor Vinge", "Greater than human intelligence brings history to \u201ca kind of singularity,\u201d \u201cbetween 20 and 100 years\u201d out. Students' hand computers will solve most of their coursework.", "We are 44 years in, inside his window. The classroom part already happened.", "In the window", ""),
    ("Aug 1989", "Hans Moravec", "\u201cSuperintelligent robots\u201d and a coming postbiological era.", "Superintelligence is now in earnings calls. Postbiological is still science fiction.", "Not yet", "g"),
    ("Sep 1991", "Doug Lenat", "\u201cWe will be teaching the computer rather than programming it.\u201d", "Late, but right. Writing plain language instructions for an agent is exactly that.", "Here, late", ""),
]
REFS = [
    ("Jan 1979", "I.J. Good interview, by Dr. Christopher Evans", "p70 (text PDF p47, p80)", "Machines designing smarter machines; \u201csynergy\u201d"),
    ("Apr 1979", "Letters, I.J. Good reply", "PDF p5", "Get the \u201cintelligence explosion\u201d first"),
    ("Oct 1979", "\u201cDecades of Decision\u201d forecasts (Good, Herbert, Henderson)", "PDF p51", "\u201cThe invention that will end invention\u201d; jobs and income"),
    ("Nov 1981", "Continuum, \u201cRobot Evolution\u201d (Moravec)", "PDF p55", "Computers smarter than humans within 30 years"),
    ("Jul 1982", "\u201cBurning Chrome,\u201d fiction by William Gibson", "p72", "The matrix and the \u201cCyberspace Seven\u201d deck"),
    ("Jan 1983", "First Word, Vernor Vinge", "p10", "The singularity essay; amplification over replacement"),
    ("Aug 1989", "Hans Moravec interview, by Ed Regis", "p74", "\u201cSuperintelligent robots\u201d; postbiological era"),
    ("Sep 1991", "Column \u201cWhere's HAL,\u201d by Lloyd Chrein (Lenat, Laird, Minsky)", "PDF p9", "\u201cTeaching the computer rather than programming it\u201d"),
]

def origins():
    b = "../"
    copy = "\n".join(f"      <p>{E(p)}</p>" for p in ORIGINS_COPY)
    rows = "\n".join(
        f'            <tr><td>{w}</td><td>{who}</td><td>{E(said)}</td><td>{E(chk)}</td><td><span class="chip {c}">{v}</span></td></tr>'
        for w, who, said, chk, v, c in FULL_SCORE)
    refs = "\n".join(f"            <tr><td>{w}</td><td>{E(p)}</td><td>{E(pg)}</td><td>{E(u)}</td></tr>" for w, p, pg, u in REFS)
    out = head(b, "Origins ~ Where PULSE comes from",
               "Where PULSE comes from: the OMNI story, the 1983 scorecard and our references. Same courage. New era.",
               "origins/")
    out += f"""
<body class="pz">
  <a class="skip" href="#main">Skip to content</a>
  <div class="pz-grain" aria-hidden="true"></div>
{topbar(b, "origins")}
  <main id="main">
  <section class="page-hero stars" aria-labelledby="h1">
    <div class="wrap two">
      <div>
        <p class="kicker">Origins</p>
        <h1 id="h1" class="head">Same courage. <span>New era.</span></h1>
        <p class="deck">OMNI imagined it. We are living through it.</p>
      </div>
      <div class="coverwrap" style="margin:0">
        <picture>
          <source type="image/webp" srcset="{b}assets/issue-01/cover-issue01-600.webp 600w" sizes="(max-width: 760px) 78vw, 320px" />
          <img src="{b}assets/issue-01/cover-issue01-700.jpg" width="600" height="780" style="width:min(320px,70vw)" alt="{E(COVER_ALT)}" />
        </picture>
      </div>
    </div>
  </section>
  <div class="checker" aria-hidden="true"></div>

  <div class="wrap">
  {BEAT}
  <section aria-label="The origin story">
    <div class="prose">
{copy}
      <p class="sign">Mr G</p>
      <p class="src">OMNI dates and issue count: the OMNI archive scans, October 1978 to Winter 1995. Quotes: Jan 1979 (I.J. Good interview), Jul 1982 (\u201cBurning Chrome\u201d), Jan 1983 (First Word, p10). See references below.</p>
    </div>
  </section>

  {BEAT}
  <section aria-labelledby="h-path">
    <p class="kicker">How PULSE got here</p>
    <h2 id="h-path" class="head" style="font-size:clamp(40px,5vw,66px);margin-bottom:22px">From Frequency Connector to magazine</h2>
    <ol class="timeline">
      <li><b>2026</b>INNERG PULSE launches as one of InnerG Intel's Frequency Connectors: market updates three times a weekday, a Monday Labor Brief, jobs, notes and newsletters.</li>
      <li><b>December 2026</b>We study the full OMNI archive, issue by issue, and choose it as the creative direction for 2027. InnerG Market Pulse folds into PULSE as its data and money section.</li>
      <li><b>January 2027</b>PULSE Issue 01. \u201cIT'S HERE. ADAPT OR ... NOT.\u201d <a class="textlink" href="{b}issue-01/">Read it free</a></li>
    </ol>
  </section>

  {BEAT}
  <section aria-labelledby="h-score">
    <p class="kicker">From Issue 01, Rewind</p>
    <h2 id="h-score" class="head" style="font-size:clamp(40px,5vw,66px);margin-bottom:12px">The 1983 scorecard</h2>
    <p class="fine" style="margin-bottom:16px">The 2027 checks are from Issue 01. The verdict chips are our read, matched to the OMNI Archive draft.</p>
    <div class="score-wrap">
      <table class="score">
        <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">What they said in OMNI</th><th scope="col">2027 check</th><th scope="col">Verdict</th></tr></thead>
        <tbody>
{rows}
        </tbody>
      </table>
    </div>
    <p class="quote" style="margin-top:28px"><b style="font-style:normal;font-family:var(--sans);color:var(--signal)">The PULSE score:</b> Direction: right. Timing: mixed. The people who saw it earliest were not the loudest. They were the ones who studied the system.</p>
  </section>

  {BEAT}
  <section id="references" aria-labelledby="h-refs" style="scroll-margin-top:80px">
    <p class="kicker">References</p>
    <h2 id="h-refs" class="head" style="font-size:clamp(40px,5vw,66px);margin-bottom:12px">Where every quote comes from</h2>
    <p class="fine" style="margin-bottom:16px">Read from scans of the OMNI archive (199 issues, Oct 1978 to Winter 1995). \u201cp\u201d is the magazine page from the issue's contents page. \u201cPDF p\u201d is the page in the scanned file, used where the magazine page could not be confirmed.</p>
    <div class="score-wrap">
      <table class="refs">
        <thead><tr><th scope="col">Issue</th><th scope="col">Piece</th><th scope="col">Page</th><th scope="col">Used for</th></tr></thead>
        <tbody>
{refs}
        </tbody>
      </table>
    </div>
    <p class="src">Quotes are short excerpts from OMNI for commentary and review. OMNI is a trademark of its owners. PULSE is not affiliated with OMNI.</p>
  </section>
  </div>
  </main>
{footer(b, "003", "Quotes are short excerpts from OMNI for commentary and review. OMNI is a trademark of its owners. PULSE is not affiliated with OMNI.")}
{tail(b)}"""
    write("origins/index.html", out)

# ---------- issues archive ----------
PAST = [
    ("build-with-grok-bot-03/", "Build With Grok Bot, Lesson 03: Teach It How You Work", "Dec 1, 2026"),
    ("build-with-grok-bot-02/", "Build With Grok Bot, Lesson 02: Give Your Bot One Job", "Dec 1, 2026"),
    ("build-with-grok-bot-01/", "Build With Grok Bot, Lesson 01: What a Grok Bot Actually Is", "Dec 1, 2026"),
    ("2026-11-24-jensens-return/", "Jensen's Return", "Nov 24, 2026"),
    ("2026-11-11-content-studio/", "Content Studio", "Nov 11, 2026"),
]

def issues():
    b = "../"
    past = "\n".join(
        f'        <li><a href="{p[0]}"><span>{E(p[1])}</span><span class="d">{E(p[2]) if len(p) > 2 else "Dispatch"}</span></a></li>' for p in PAST)
    out = head(b, "Issues ~ INNERG INTEL PULSE", "Every PULSE magazine issue in one place, starting with Issue 01, January 2027.", "issues/")
    out += f"""
<body class="pz">
  <a class="skip" href="#main">Skip to content</a>
  <div class="pz-grain" aria-hidden="true"></div>
{topbar(b, "issues")}
  <main id="main">
  <section class="page-hero stars" aria-labelledby="h1">
    <div class="wrap">
      <p class="kicker">The archive</p>
      <h1 id="h1" class="head">Issues</h1>
      <p class="deck">One so far. Pick <a href="{b}#tune-in">The Magazine</a> to hear about the next one first.</p>
    </div>
  </section>
  <div class="checker" aria-hidden="true"></div>
  <div class="wrap" style="padding-top:46px">
  <section aria-label="Issue 01">
    <article class="issue-card">
      <a href="{b}issue-01/"><img src="{b}assets/issue-01/cover-issue01-600.webp" width="600" height="780" alt="{E(COVER_ALT)}" loading="lazy" /></a>
      <div>
        <p class="meta">Issue 01 &middot; January 2027</p>
        <h2 class="head">It's here. <span>Adapt or ... not.</span></h2>
        <ul class="covers" style="margin:14px 0 22px">
{chr(10).join(f'          <li><b>{E(t)}</b><span>~ {E(s)}</span></li>' for t, s in C.COVER_LINES)}
        </ul>
        <a class="btn primary" href="{b}issue-01/">Preview Issue 01</a>
      </div>
    </article>
  </section>
  {BEAT}
  <section aria-labelledby="h-past">
    <p class="kicker">Before the magazine</p>
    <h2 id="h-past" class="head" style="font-size:clamp(34px,4vw,52px);margin-bottom:16px">Earlier dispatches</h2>
    <ul class="past">
{past}
    </ul>
  </section>
  </div>
  </main>
{footer(b, "003")}
{tail(b)}"""
    write("issues/index.html", out)

home(); issue(); origins(); issues()
