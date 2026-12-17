"""Builds the static Maxbalk site from shared partials. Output: ../site/*.html"""
import pathlib
OUT = pathlib.Path(__file__).resolve().parent
IMG = 'assets/img/'

NAV = [('index.html', 'Home'), ('systems.html', 'Systems'), ('navigation.html', 'Navigation'),
       ('carriers.html', 'Carriers'), ('lab.html', 'Lab')]

def head(title, desc, page):
    links = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == page else ""}>{t}</a>' for h, t in NAV)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="claude:search" content="Website for Maxbalk Aerospace, an Indian autonomous drone company. Dark engineering-instrument look with bone sections and signal-orange accents, showing in-house flight electronics, GPS-denied navigation, the MX aircraft and the lab. Visitors can flip a site-wide GNSS switch and watch a simulated mission replay.">
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta name="theme-color" content="#0A0A0B">
<link rel="icon" href="{IMG}logo.webp">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&amp;family=Inter:wght@400;500;600&amp;family=JetBrains+Mono:wght@400;500;700&amp;display=swap">
<link rel="stylesheet" href="css/site.css">
<script>try{{if(localStorage.getItem('mx-gnss')==='denied')document.documentElement.dataset.gnss='denied'}}catch(e){{}}</script>
</head>
<body>
<a href="#main" class="mono" style="position:absolute;left:-999px">Skip to content</a>
<header class="top">
  <div class="wrap">
    <a class="brand" href="index.html"><img src="{IMG}logo.webp" alt="" width="22" height="26"><span>Maxbalk</span></a>
    <nav class="menu" aria-label="Main">{links}</nav>
    <a class="btn hot cta" href="#contact">Partner with us</a>
    <button class="btn burger" aria-expanded="false" aria-label="Open menu">Menu</button>
  </div>
</header>
<div class="noise" aria-hidden="true"></div>
<div class="banner" role="status">GNSS DENIED · MX FUSED NAVIGATION ACTIVE</div>
<main id="main">
'''

FOOT = f'''</main>
<section class="cta" id="contact">
  <div class="cstrip"><div class="wrap"><h2 class="disp">No signal? No problem.</h2><span>CONTACT // ENGINEERING TEAM</span></div></div>
  <div class="wrap" style="padding-top:clamp(48px,6vw,80px)">
    <p class="lede rv" style="margin-top:0">Defence programs, integrators and investors: talk directly to the engineers who designed every board.</p>
    <div class="cinfo rv">
      <a href="tel:+918655587403"><small>PHONE</small>+91 86555 87403</a>
      <a href="mailto:sales@maxbalk.com"><small>EMAIL</small>sales@maxbalk.com</a>
      <div><small>ADDRESS</small>Unit no. 71 B wing, 5th floor, Gami Industrial Park, Pawane MIDC, Navi Mumbai 400 710.</div>
    </div>
    <form class="cform" novalidate>
      <label>Name<input name="name" required autocomplete="name"></label>
      <label>Organisation<input name="org" autocomplete="organization"></label>
      <label class="full">Email<input name="email" type="email" required autocomplete="email"></label>
      <label class="full">What are you working on?<textarea name="msg" required></textarea></label>
      <button class="btn" type="submit">Email Maxbalk →</button>
      <output aria-live="polite"></output>
    </form>
    <div class="foot">
      <span>© 2026 MAXBALK AEROSPACE · DESIGNED AND BUILT IN INDIA</span>
      <nav>{''.join(f'<a href="{h}">{t.upper()}</a>' for h, t in NAV)}</nav>
      <span>ENGINEERING AUTONOMOUS AIRPOWER</span>
    </div>
  </div>
</section>
<script src="js/site.js"></script>
<script src="js/tunnel.js"></script>
</body>
</html>
'''

REPLAY = '''<div class="replay sim">
  <div class="bar">
    <span>NAVIGATION SIMULATOR · MX VELARION · ILLUSTRATIVE</span>
    <div class="ctl">
      <button type="button" class="b" data-act="play" aria-label="Pause">❚❚</button>
      <button type="button" class="b" data-act="restart" aria-label="Restart">↺</button>
      <span class="seg" role="group" aria-label="Speed"><button type="button" data-speed="1" aria-pressed="true">1×</button><button type="button" data-speed="2" aria-pressed="false">2×</button><button type="button" data-speed="4" aria-pressed="false">4×</button></span>
      <span class="seg" role="group" aria-label="Interference"><button type="button" data-mode="jam" aria-pressed="true">Jamming</button><button type="button" data-mode="spoof" aria-pressed="false">Spoofing</button></span>
      <button type="button" class="gnss" data-gnss-toggle aria-pressed="false" title="Cut satellite navigation across the whole site"><i></i>GNSS<span class="sep"> · </span><span class="if-locked">LOCKED</span><span class="if-denied">DENIED</span></button>
    </div>
  </div>
  <svg viewBox="0 0 800 340" role="img" aria-label="Simulated flight showing true position, a GNSS-only estimate and the MX-NAV estimate while crossing an interference zone">
    <defs><pattern id="pg" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#1c1d21"/></pattern></defs>
    <rect width="800" height="340" fill="url(#pg)"/>
    <g class="zonewrap"><circle class="zone" cx="470" cy="180" r="82"/><text class="zlabel" x="470" y="92" text-anchor="middle">JAMMING ZONE · DRAG ME</text></g>
    <path class="route" d="M70 292 C 170 280, 260 170, 380 160 S 560 190, 640 120 C 690 76, 772 96, 762 142 C 752 190, 660 200, 610 232 S 380 302, 250 302 S 110 300, 70 292"/>
    <polyline class="t-truth"/><polyline class="t-naive"/><polyline class="t-mx"/>
    <rect x="604" y="70" width="180" height="140" class="survey"/><text x="612" y="64" class="lbl">SURVEY AREA</text>
    <circle cx="70" cy="292" r="7" fill="#EDEAE3"/><text x="86" y="320" class="lbl">LAUNCH + RECOVERY</text>
    <g class="naive"><circle r="9"/><text x="14" y="-10">GNSS-ONLY</text></g>
    <g class="mx"><circle class="unc" r="8"/><circle r="5" class="dot"/><text x="14" y="18">MX-NAV</text></g>
    <g class="craft"><path d="M11 0 L-8 -8 L-4 0 L-8 8 Z"/></g>
  </svg>
  <div class="read">
    <div><small>GNSS</small><strong data-r="gnss">LOCKED</strong></div>
    <div><small>NAV SOURCE</small><strong data-r="nav">GNSS + INERTIAL</strong></div>
    <div><small>PHASE · <span data-r="clock">T+00:00</span></small><strong data-r="phase">PRE-FLIGHT</strong></div>
    <div class="err"><small>POSITION ERROR (SIM)</small>
      <span class="eb"><i data-r="bmx"></i>MX-NAV <b data-r="emx">0 m</b></span>
      <span class="eb n"><i data-r="bnv"></i>GNSS-ONLY <b data-r="env">0 m</b></span></div>
  </div>
  <div class="logrow">
    <ol class="evlog" data-r="log" aria-live="polite"></ol>
    <label class="rad">Zone size<input type="range" min="45" max="140" value="82" data-act="radius"></label>
  </div>
</div>'''

# trace groups over fc3.webp (viewBox 1000x880, image is 1400 wide)
def _hl(l, shapes, anchor, label_xy, lines, side='start'):
    ax, ay = anchor; lx, ly = label_xy
    fs = 21; lh = 28
    w = max(len(t) for t in lines) * fs * .62 + 26; h = lh * len(lines) + 14
    bx = lx if side == 'start' else lx - w
    txt = ''.join(f'<text x="{bx + 13}" y="{ly + 9 + lh * (k + 1) - 8}" class="{"t1" if k == 0 else "t2"}">{t}</text>' for k, t in enumerate(lines))
    ex = bx if side == 'start' else bx + w
    return (f'<g data-l="{l}">{shapes}<polyline class="ld" points="{ax},{ay} {ex},{ly + h / 2}"/><circle class="pin" cx="{ax}" cy="{ay}" r="7"/>'
            f'<rect class="tagbg" x="{bx}" y="{ly}" width="{w:.0f}" height="{h}"/>{txt}</g>')

def _poly(pts):
    return '<polygon class="hl" points="' + ' '.join(f'{x},{y}' for x, y in pts) + '"/>'

_BOARD = [(2, 180), (500, 2), (1000, 555), (395, 870)]
_MCU = [(322, 275), (482, 230), (556, 328), (395, 395)]
_IMU = [(282, 492), (445, 422), (525, 548), (362, 602)]
_T1 = [(110, 370), (160, 345), (215, 430), (165, 458)]
_T2 = [(178, 478), (228, 455), (285, 560), (235, 590)]
_USB = [(88, 95), (175, 85), (210, 150), (110, 185)]
TRACES = ('<svg viewBox="0 0 1000 880" aria-hidden="true">'
  + _hl(0, _poly(_BOARD) + ''.join(f'<circle class="hl" cx="{x}" cy="{y}" r="30"/>' for x, y in [(45, 180), (505, 22), (945, 550), (405, 790)]),
        (760, 300), (990, 14), ['MX-FC BOARD + STACK', 'OUR SCHEMATIC + LAYOUT'], 'end')
  + _hl(1, _poly(_IMU), (400, 512), (14, 800), ['ISOLATED IMU ISLAND', 'NAVIGATION SENSING'])
  + _hl(2, _poly(_MCU), (440, 310), (990, 14), ['MAIN PROCESSOR', 'MISSION FIRMWARE, IN-HOUSE'], 'end')
  + _hl(3, _poly(_T1) + _poly(_T2), (200, 470), (14, 14), ['TELEMETRY PORTS', 'TO MX-LINK RADIO'])
  + _hl(4, _poly(_USB), (150, 135), (14, 14), ['CONFIG + GCS PORT', 'TO GROUND CONTROL'])
  + '</svg>')

LEDGER = [('L1', 'Flight controller + PCB stack'), ('L2', 'AI guidance + navigation'), ('L3', 'Autonomous mission logic'),
          ('L4', 'Long-range telemetry, end-to-end encrypted'), ('L5', 'Ground control + operator interface')]

CARRIERS = [
    ('MX-01 · LOITERING', 'MX Velarion', 'velarion.webp', ['120 MIN ENDURANCE', '100 KM RANGE', '1 KG PAYLOAD', '2.5 M WINGSPAN']),
    ('MX-02 · HIGH-SPEED TACTICAL', 'MX Raider', 'raider.webp', ['180 KM/H DIVE SPEED', '100 KM RANGE', 'AI TERMINAL GUIDANCE', '1.2 M DELTA WING']),
    ('MX-03 · VTOL ISR', 'MX Raevion VT', 'raevion.webp', ['2 HR ENDURANCE', 'VTOL', '1 KG PAYLOAD', '2 M WINGSPAN']),
]

def cards():
    return ''.join(f'''<a class="card rv" href="carriers.html#{n.split()[1].lower()}">
      <span class="k" style="color:var(--mute)">{k}</span>
      <img src="{IMG}{img}" alt="{n} render" loading="lazy" data-hud="{n.upper()}">
      <h3 class="disp">{n}</h3>
      <ul>{''.join(f'<li>{s}</li>' for s in specs[:3])}<li class="runs">■ RUNS MX-FC + MX-NAV</li></ul>
    </a>''' for k, n, img, specs in CARRIERS)

LAB = [('w', None, None), ('', 'mesh.webp', 'Comp mesh analysis'), ('', 'expo_stand.webp', 'MX Raider prototype'),
       ('w', 'hangar.webp', 'MX Velarion prototype'), ('w', 'expo_brief.webp', 'MX Raider prototype')]

def mosaic(items):
    return '<div class="mosaic">' + ''.join(TUNNEL_TILE if f is None else f'<figure class="{c} rv"><img src="{IMG}{f}" alt="{t}" loading="lazy"><figcaption>{t.upper()}</figcaption></figure>' for c, f, t in items) + '</div>'

LOG = [('2024', 'Winner, Maharashtra State Innovation Challenge'), ('2025', 'Most Inspiring Innovator Award, MakerMela'),
       ('■', 'MX Raider designed and validated in simulation'), ('■', 'MX Velarion controls and glide validation'),
       ('■', 'In-house manufacturing capability online'), ('■', 'MX Raevion VT initial architecture')]

def log_list():
    return '<ol>' + ''.join(f'<li><span>{y}</span>{t}</li>' for y, t in LOG) + '</ol>'


# --- strip-the-airframe overlays (viewBox = velarion_wire.webp pixels) ---
def tube(x1, y1, x2, y2, d=0):
    return (f'<g class="tube" style="--d:{d}s"><line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" pathLength="1" class="t-edge"/>'
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" pathLength="1" class="t-core"/>'
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" pathLength="1" class="t-weave"/></g>')

def lead(x1, y1, x2, y2, tx, ty, label, anchor='start', sub='', cls=''):
    t = f'<text x="{tx}" y="{ty}" text-anchor="{anchor}">{label}</text>'
    if sub: t += f'<text x="{tx}" y="{ty + 22}" text-anchor="{anchor}" class="sub">{sub}</text>'
    return f'<g class="lead {cls}"><polyline points="{x1},{y1} {x2},{y2}"/><circle cx="{x1}" cy="{y1}" r="4"/>{t}</g>'

SPAR_LINES = [(70, 80, 1652, 357), (255, 125, 1303, 307), (804, 34, 853, 144), (855, 74, 883, 122)]
SPARS = ('<svg class="ov spars" viewBox="0 0 1800 424" aria-hidden="true"><defs>'
         '<pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         '<rect width="4" height="8" fill="#2f3136"/><rect x="4" width="4" height="8" fill="#1b1c20"/></pattern></defs>'
         + ''.join(tube(*l, d=i * .15) for i, l in enumerate(SPAR_LINES))
         + lead(1180, 274, 1120, 200, 1120, 190, 'CARBON-FIBRE SPARS', 'start', 'MAIN + REAR, FULL SPAN', 'rside')
         + lead(868, 98, 960, 40, 968, 34, 'FIN SPARS')
         + '</svg>')

def part(cx, cy, w, h, ang, cls):
    return f'<rect class="part {cls}" x="{cx - w / 2}" y="{cy - h / 2}" width="{w}" height="{h}" rx="6" transform="rotate({ang} {cx} {cy})"/>'

def bulk(x1, y1, x2, y2):
    return f'<line class="bulk" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>'

XRAY = ('<svg class="ov xr" viewBox="0 0 1800 424" aria-hidden="true">'
        + ''.join(f'<line class="ghost" x1="{a}" y1="{b}" x2="{c}" y2="{d}"/>' for a, b, c, d in SPAR_LINES)
        + bulk(510, 193, 558, 291) + bulk(670, 158, 711, 250) + bulk(804, 132, 837, 205)
        + part(446, 258, 112, 48, -14, 'neutral') + part(607, 222, 124, 50, -12, 'neutral')
        + part(724, 195, 50, 42, -12, 'hot') + part(778, 177, 50, 42, -12, 'hot')
        + part(269, 110, 74, 18, 10, 'hot') + part(1287, 271, 74, 18, 10, 'hot')
        + lead(430, 282, 400, 372, 400, 392, 'PAYLOAD', 'middle')
        + lead(600, 246, 600, 330, 600, 352, 'BATTERY', 'middle')
        + lead(752, 168, 690, 80, 690, 70, 'MX-FC + MX-AI', 'end', 'IN-HOUSE', 'hot')
        + lead(269, 101, 250, 36, 250, 26, 'MX-LINK', 'middle', cls='hot')
        + lead(1287, 280, 1300, 336, 1300, 360, 'MX-LINK', 'middle', 'BOTH WINGS', 'hot rside')
        + '</svg>')


TUNNEL_FULL = """<div class="tunnel">
  <div class="tbar">
    <span class="tsec">NACA 2412 · WING SECTION</span>
    <span class="seg" role="group" aria-label="View"><button type="button" data-view="smoke" aria-pressed="true">Smoke</button><button type="button" data-view="speed" aria-pressed="false">Speed</button><button type="button" data-view="vort" aria-pressed="false">Vorticity</button><button type="button" data-view="press" aria-pressed="false">Pressure</button></span>
    <span class="seg"><button type="button" class="b" data-k="play" aria-label="Pause">❚❚</button><button type="button" class="b" data-k="reset" aria-label="Reset flow">↺</button></span>
  </div>
  <div class="stage tstage"><canvas class="field"></canvas><canvas class="smoke" aria-label="Live airflow around a NACA 2412 wing section. Drag to stir the air."></canvas><span class="hint">DRAG TO STIR THE AIR</span></div>
  <div class="tctl">
    <label class="aoa-row">Angle of attack <output>4°</output><input type="range" min="-8" max="16" value="4" data-k="aoa"></label>
    <label>Airspeed <output>100%</output><input type="range" min="40" max="130" value="100" data-k="speed"></label>
    <label>Viscosity <output>0.016</output><input type="range" min="10" max="50" value="16" data-k="visc"></label>
  </div>
  <div class="tread">
    <div><small>LIFT COEFF. C<sub>L</sub></small><strong data-t="cl">–</strong></div>
    <div><small>DRAG COEFF. C<sub>D</sub></small><strong data-t="cd">–</strong></div>
    <div><small>LIFT / DRAG</small><strong data-t="ld">–</strong></div>
    <div><small>ANGLE OF ATTACK</small><strong data-t="aoa">6°</strong></div>
    <div><small>REYNOLDS NO.</small><strong data-t="re">–</strong></div>
    <div class="hwrap"><small><span class="sig">━ C<sub>L</sub></span> &#160; <span style="color:var(--mute)">━ C<sub>D</sub></span> &#160; HISTORY</small><canvas class="hist"></canvas></div>
  </div>
  <p class="note" style="padding:0 16px 14px">2D lattice-Boltzmann simulation at low Reynolds number, running live in your browser. Illustrative only, not test data.</p>
</div>"""

TUNNEL_TILE = """<figure class="w rv tile-tunnel"><div class="tunnel" data-compact><div class="stage"><canvas class="field"></canvas><canvas class="smoke" aria-label="Live airflow simulation. Drag to stir the air."></canvas></div></div>
  <figcaption>NACA 2412 · LIVE WIND TUNNEL · <a href="lab.html#tunnel">OPEN IT →</a></figcaption></figure>"""

# ---------------------------------------------------------------- HOME
home = head('Maxbalk Aerospace · Built to fly where GPS dies', 'Indian autonomous aircraft with fully in-house electronics, built to operate in GPS-denied environments.', 'index.html') + f'''
<div class="boot" aria-hidden="true"><div><img src="{IMG}logo.webp" alt=""><pre></pre></div></div>

<section class="hero gridbg">
  <div class="wrap">
    <div class="meta"><span>MX-NAV // AUTONOMOUS AIRPOWER</span><span>DESIGNED + BUILT IN INDIA</span><span class="sig">● SATELLITE LINK NOT REQUIRED</span></div>
    <h1 class="disp">Built to fly<br>where GPS <span class="sig">dies.</span></h1>
    <div class="row">
      <p class="lede">Every circuit board, every line of firmware and every navigation algorithm inside a Maxbalk aircraft is designed in our own lab. So when satellites are jammed, spoofed or simply gone, the mission keeps going.</p>
      <div class="acts"><a class="btn" href="#strip">Open the aircraft ↓</a><a class="btn fill" href="navigation.html#planner">Fly through jamming →</a></div>
    </div>
    <div class="stage" data-hud="MX VELARION">
      <img src="{IMG}velarion.webp" alt="MX Velarion long-range autonomous aircraft" width="1800" height="424" fetchpriority="high">
      <div class="ret" aria-hidden="true"></div>
      <div class="tele" aria-hidden="true">
        <div>GNSS ........ <span class="if-locked">LOCKED</span><span class="if-denied">DENIED</span></div>
        <div>NAV SOURCE .. <span class="if-locked">GNSS + INERTIAL</span><span class="if-denied">ONBOARD FUSION</span></div>
        <div>FLIGHT CTRL . MX-FC</div>
        <div>LINK ........ ENCRYPTED E2E</div>
      </div>
    </div>
  </div>
  <div class="ticker" aria-hidden="true"><div>FLIGHT CONTROLLER<b>■ IN-HOUSE</b>PCB STACK<b>■ IN-HOUSE</b>AI GUIDANCE<b>■ IN-HOUSE</b>MISSION LOGIC<b>■ IN-HOUSE</b>TELEMETRY + LINK<b>■ IN-HOUSE</b>GROUND CONTROL<b>■ IN-HOUSE</b>AIRFRAMES<b>■ IN-HOUSE</b>FIRMWARE<b>■ IN-HOUSE</b></div></div>
</section>

<section class="strip" id="strip">
  <div class="pin gridbg">
    <div class="wrap head">
      <div><span class="k">00 / STRIP THE AIRFRAME</span><h2 class="disp" style="margin-top:14px">The wings are the easy part.</h2></div>
      <div class="steps" aria-hidden="true"><span>AIRFRAME</span><span>WIREFRAME</span><span>X-RAY</span><span>THE BRAIN</span></div>
    </div>
    <div class="layers wrap">
      <img src="{IMG}velarion.webp" alt="MX Velarion airframe" style="filter:grayscale(1)">
      <div class="xray" style="opacity:0">
        <img src="{IMG}velarion_wire.webp" alt="MX Velarion outline showing carbon-fibre spar tubes in the wings and fin">
        {SPARS}
      </div>
      <div class="xray" style="opacity:0">
        <img src="{IMG}velarion_wire.webp" alt="" style="opacity:.45">
        {XRAY}
      </div>
      <img src="{IMG}fc3.webp" alt="Maxbalk MX-FC flight controller" style="opacity:0" data-hud="MX-FC">
    </div>
    <div class="wrap cap">
      <p data-cap>Most drone companies start here: an airframe, then an autopilot bought off the shelf. We start from the inside.</p>
      <p data-cap hidden>Strip the skin away and carbon-fibre spar tubes carry the loads through the wings and fin. The shape is just a carrier for what sits inside.</p>
      <p data-cap hidden>Payload in the nose, battery mid-fuselage, our MX-FC and MX-AI boards behind it, and an MX-LINK radio in each wing.</p>
      <p data-cap hidden>The MX flight controller. Our schematic, our layout, our firmware. Nothing on board is a black box.</p>
      <span>SCROLL ↓</span>
    </div>
  </div>
</section>

<section class="bone pad" id="origin">
  <div class="wrap origin">
    <div>
      <span class="k">01 / BILL OF ORIGIN</span>
      <h2 class="disp rv" style="margin:16px 0 24px">Nothing on board is a black box.</h2>
      <p class="lede rv">We don't buy the brain and bolt on wings. The electronics are the product, and every layer below is designed, coded and tested by Maxbalk engineers in India. Hover a layer to see where it lives.</p>
      <div class="ledger">{''.join(f'<button type="button"><em>{a}</em><span>{b}</span><b>■ IN-HOUSE</b></button>' for a, b in LEDGER)}</div>
      <a class="btn" href="systems.html" style="margin-top:32px">Explore the systems →</a>
    </div>
    <div class="board rv" data-hud="MX-FC">
      <img src="{IMG}fc3.webp" alt="Maxbalk MX-FC flight controller render" width="1400" height="1232" loading="lazy">
      {TRACES}
      <span class="tag">MX-FC · DESIGNED IN-HOUSE</span>
    </div>
  </div>
</section>

<section class="denied pad" id="denied">
  <div class="wrap">
    <span class="k">02 / GPS-DENIED OPERATIONS</span>
    <h2 class="disp rv" style="margin:16px 0 18px">Satellites off.<br>Mission on.</h2>
    <p class="lede rv">Jamming and spoofing are now routine on contested ground. Our navigation doesn't trust the sky: it fuses onboard sensors on our own flight computer to know where it is. Fly it yourself: hide jammers on a 3D map and watch the aircraft find its way.</p>
    <div class="dgrid">
      <nav class="pjump rv" aria-label="Interactive navigation demos">
        <a href="navigation.html#planner"><span>01</span>Mission planner · 3D<i>Fly the Raider through jamming it doesn't know is there</i></a>
        <a href="navigation.html#fusion"><span>02</span>Fusion lab · 3D<i>Watch a jammer lose against MX-SHIELD and the INS</i></a>
      </nav>
      <div class="sea rv">
        <div><span class="k">SENSE</span><p>Onboard sensors read the world directly, with no outside signal needed.</p></div>
        <div><span class="k">ESTIMATE</span><p>Sensor fusion runs on our own flight computer, never a borrowed autopilot.</p></div>
        <div><span class="k">ACT</span><p>AI guidance holds the route and finds the target without a single satellite.</p></div>
      </div>
    </div>
    <a class="btn" href="navigation.html" style="margin-top:36px">How navigation works →</a>
  </div>
</section>

<section class="gridbg pad" id="carriers">
  <div class="wrap">
    <div class="sh"><div><span class="k">03 / CARRIERS</span><h2 class="disp rv" style="margin-top:16px">Airframes carry it.<br>The stack is the point.</h2></div>
      <p class="lede">Three platforms, one in-house electronics stack. Swap the airframe, keep the brain.</p></div>
    <div class="cards">{cards()}</div>
  </div>
</section>

<section class="bone pad" id="lab">
  <div class="wrap">
    <div class="sh"><div><span class="k">04 / THE LAB</span><h2 class="disp rv" style="margin-top:16px">Simulated, printed,<br>flown. Under one roof.</h2></div>
      <a class="btn" href="lab.html">Inside the lab →</a></div>
    {mosaic(LAB)}
  </div>
</section>

<section class="pad">
  <div class="wrap log">
    <div><span class="k">05 / FLIGHT LOG</span><h2 class="disp rv" style="margin-top:16px">Indigenous, by design.</h2></div>
    {log_list()}
  </div>
</section>
''' + FOOT

# ---------------------------------------------------------------- SYSTEMS
SYS = [
    ('01', 'MX-FC', 'Flight control', 'fc_detail.webp', 'The flight controller is where everything meets: sensors, motors, radio and guidance. We design the schematic, lay out the PCB and write the firmware ourselves, so we can change any of it overnight.',
     [('Design', 'Schematic, layout, firmware'), ('Origin', 'Maxbalk, India'), ('Role', 'Stabilisation, control, sensor I/O')]),
    ('02', 'MX-AI', 'AI guidance + navigation', 'el_ai_pcb.webp', 'A dedicated guidance computer runs perception and navigation. It is what lets our aircraft hold a route and find a target when satellite navigation is gone.',
     [('Design', 'In-house compute module'), ('Role', 'Perception, navigation, terminal guidance'), ('Works without', 'GNSS')]),
    ('03', 'MX-MISSION', 'Autonomous mission logic', None, 'Mission logic decides what the aircraft does next: route, loiter, re-plan, return. It is written in-house and runs on our own hardware, so behaviour is fully known and fully ours.',
     [('Design', 'In-house software'), ('Role', 'Planning, re-planning, failsafes'), ('Runs on', 'MX-FC + MX-AI')]),
    ('04', 'MX-LINK', 'Telemetry + long-range link', 'el_link_pcb.webp', 'Long-range telemetry with end-to-end encryption, built and keyed by us. Operators stay in the loop for as long as the link lives, and the aircraft keeps flying when it doesn\'t.',
     [('Design', 'In-house radio stack'), ('Security', 'End-to-end encrypted'), ('Role', 'Telemetry, command, payload data')]),
    ('05', 'MX-GCS', 'Ground control', 'el_gcs_v2.webp', 'Mission control and the operator interface, designed around one person running a mission under pressure. Same team, same codebase, same standards as the aircraft.',
     [('Design', 'In-house hardware + software'), ('Role', 'Mission planning, monitoring, control'), ('Link', 'MX-LINK')]),
]

def mission_code():
    return '''<pre class="code" data-hud="MX-MISSION"><b>mission</b> VELARION-ISR-07
  <b>state</b>  CRUISE → LOITER
  <b>gnss</b>   <em>DENIED</em>          <i># jamming detected</i>
  <b>nav</b>    ONBOARD FUSION   <i># no change to route</i>
  <b>event</b>  link degraded → continue autonomous
  <b>plan</b>   loiter 12 min → re-task on uplink
  <b>fail</b>   return-to-launch armed
<em>■</em> all logic written + flown in-house</pre>'''

layers_html = ''.join(f'''<div class="layer wrap{' flip' if i % 2 else ''}">
  <div class="rv">{f'<img src="{IMG}{img}" alt="{code} render" loading="lazy" data-hud="{code}">' if img else mission_code()}</div>
  <div class="rv"><div class="num">{n}</div><span class="k">{code}</span><h2 class="disp">{name}</h2><p class="lede">{txt}</p>
    <ul class="specs">{''.join(f'<li><span>{a}</span><span>{b}</span></li>' for a, b in specs)}</ul><span class="stamp">■ IN-HOUSE</span></div>
</div>''' for i, (n, code, name, img, txt, specs) in enumerate(SYS))

systems = head('Systems · Maxbalk Aerospace', 'The in-house Maxbalk electronics stack: flight controller, AI guidance, mission logic, telemetry and ground control.', 'systems.html') + f'''
<section class="phero gridbg">
  <div class="wrap grid2">
    <div><span class="crumb"><a href="index.html">HOME</a> / SYSTEMS</span>
      <h1 class="disp">The stack<br>is the <span class="sig">product.</span></h1>
      <p class="lede">Five layers, designed from the silicon up in India. Our aircraft are carriers for this stack, and every layer is something we can open, change and fly the next day.</p>
      <div class="acts" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:28px">{''.join(f'<a class="btn" href="#l{s[0]}">{s[1]}</a>' for s in SYS)}</div></div>
    <img class="rv" src="{IMG}fc3.webp" alt="Maxbalk MX-FC flight controller" data-hud="MX-FC" style="max-height:560px;margin-inline:auto">
  </div>
</section>
''' + layers_html + FOOT
# give each layer an anchor
for n, *_ in SYS:
    systems = systems.replace(f'<div class="num">{n}</div>', f'<div class="num" id="l{n}">{n}</div>', 1)

# ---------------------------------------------------------------- NAVIGATION
navigation = head('GPS-denied navigation · Maxbalk Aerospace', 'How Maxbalk aircraft keep flying when satellite navigation is jammed, spoofed or gone.', 'navigation.html') + f'''
<section class="phero denied">
  <div class="wrap grid2">
    <div><span class="crumb"><a href="index.html">HOME</a> / NAVIGATION</span>
      <h1 class="disp">Satellites<br>are <span class="sig">optional.</span></h1>
      <p class="lede">GNSS is the first thing an adversary takes away. Our aircraft are designed on the assumption that it will be gone, and navigate from what they carry.</p>
      <a class="btn fill" href="#planner" style="margin-top:28px">Fly through jamming ↓</a></div>
    <nav class="pjump rv" aria-label="On this page">
      <a href="#fusion"><span>01</span>Fusion lab · 3D<i>Watch a jammer lose against MX-SHIELD and the INS</i></a>
      <a href="#planner"><span>02</span>Mission planner · 3D<i>Fly the Raider through unknown jamming</i></a>
    </nav>
  </div>
</section>
<section class="pad gridbg">
  <div class="wrap">
    <span class="k">THE PROBLEM</span>
    <h2 class="disp rv" style="margin:16px 0 0">Three ways GPS fails.</h2>
    <div class="steps4" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
      <div class="rv"><span class="k">JAMMING</span><p>The signal is drowned out. Most aircraft drift, hover or fall back to manual control.</p></div>
      <div class="rv"><span class="k">SPOOFING</span><p>A fake signal pulls the aircraft off course while it thinks everything is fine.</p></div>
      <div class="rv"><span class="k">TERRAIN + URBAN</span><p>Valleys, buildings and dense cover block or bounce the signal.</p></div>
      <div class="rv"><span class="k">OUR ANSWER</span><p>Don't depend on it. Navigation runs on onboard sensing and our own fusion.</p></div>
    </div>
  </div>
</section>
<section class="pad gridbg" id="fusion"><div class="wrap">
  <span class="k">FUSION LAB · LIVE 3D</span>
  <h2 class="disp rv" style="margin:16px 0 18px">Watch a jammer lose.</h2>
  <p class="lede rv" style="margin-bottom:36px">A ground jammer floods the GNSS band. A plain antenna hears it as loudly as it hears the satellites, and they drop out one by one. Our MX-SHIELD anti-jam antenna rejects the jammer and keeps the satellites in view. Push the jammer hard enough and even MX-SHIELD is overwhelmed: then the INS carries the solution, with visual odometry, barometer and magnetometer holding the drift down. Toggle each piece and see what it is worth.</p>
  <div class="fusion" data-fusion data-state="fix">
    <div class="fview"><div class="f3d" aria-label="3D view of a jammer, GNSS satellites and an aircraft with its MX-SHIELD antenna pattern"></div>
      <span class="phint">DRAG TO ORBIT · SCROLL TO ZOOM</span>
      <div class="flegend"><span><i style="background:#7FD3A8"></i>Satellite tracked</span><span><i style="background:#FF5B1F"></i>Lost / jammer</span><span><i style="border:1px solid #7FD3A8"></i>MX-SHIELD reception pattern</span><span><i style="background:#F3C04A"></i>INS coasting</span></div></div>
    <div class="fside">
      <div class="fgrp"><span class="k">ANTENNA + SENSORS</span>
        <div class="sw"><button type="button" data-sw="shield" aria-pressed="true">MX-SHIELD anti-jam</button><button type="button" data-sw="ins" aria-pressed="true">INS (IMU)</button><button type="button" data-sw="vo" aria-pressed="true">Visual odometry</button><button type="button" data-sw="baro" aria-pressed="true">Barometer</button><button type="button" data-sw="mag" aria-pressed="true">Magnetometer</button></div></div>
      <div class="fgrp"><span class="k">JAMMER</span>
        <div class="sw"><button type="button" data-sw="jammer" aria-pressed="true">Jammer on</button></div>
        <label>Power <output></output><input type="range" min="-10" max="40" value="10" data-r="power"></label>
        <label>Distance <output></output><input type="range" min="1.5" max="8" step=".1" value="3.5" data-r="jdist"></label></div>
      <div class="fread">
        <div><span>J/S, plain antenna</span><b data-o="js">—</b></div>
        <div><span>J/S with MX-SHIELD</span><b data-o="jse">—</b></div>
        <div><span>Satellites tracked</span><b data-o="sats">—</b></div>
        <div><span>Position error</span><b data-o="err">—</b></div>
        <div class="wide"><span>Navigation source</span><b data-o="sol">—</b></div>
      </div>
      <div class="fgrp"><span class="k">SIGNAL STRENGTH C/N0 PER SATELLITE</span><div class="fsats"></div></div>
      <div class="fgrp"><span class="k">POSITION ERROR · LAST 40 S</span><canvas class="fhist"></canvas></div>
      <div class="seg" role="group" aria-label="Time speed"><button type="button" data-warp="1" aria-pressed="true">1×</button><button type="button" data-warp="4" aria-pressed="false">4×</button><button type="button" data-warp="10" aria-pressed="false">10×</button></div>
    </div>
  </div>
  <p class="tnote">Simplified physics: free-space path loss at GPS L1, jammer-to-signal ratio at the antenna, effective C/N0 per satellite and a 28 dB-Hz tracking threshold. Illustrative, not performance data.</p>
</div></section>

<section class="pad" id="planner"><div class="wrap">
  <span class="k">MISSION PLANNER · LIVE 3D</span>
  <h2 class="disp rv" style="margin:16px 0 18px">Plan it. Fly it.</h2>
  <p class="lede rv" style="margin-bottom:36px">Pick a launch point and a destination, hide jammers anywhere on the map, and fly the MX Raider there. The aircraft isn't told where the jammers are. It senses the interference in flight, keeps navigating through interference in a jammer's outer ring thanks to MX-SHIELD, flies on its INS alone when the core knocks GNSS out, and corrects the drift the moment satellites return. No detours, no wasted battery.</p>
  <div class="planner" data-planner>
    <div class="ptools">
      <span class="seg" role="group" aria-label="Map tool"><button type="button" data-pm="launch" aria-pressed="true">Set launch</button><button type="button" data-pm="dest" aria-pressed="false">Set destination</button><button type="button" data-pm="zone" aria-pressed="false">Place jammer</button><button type="button" data-pm="clear">Clear jammers</button></span>
    </div>
    <div class="pview"><div class="p3d" aria-label="3D terrain map with launch point, destination, jamming zones and the planned route"></div>
      <span class="phint">CLICK THE MAP TO SET THE LAUNCH POINT</span>
      <div class="phud"><div><span>Time</span><b data-o="fT">T+0:00</b></div><div><span>Speed</span><b data-o="fspd">—</b></div><div><span>Height</span><b data-o="fagl">—</b></div><div><span>Battery</span><b data-o="fbatt">—</b></div><div><span>Nav</span><b data-o="fnav">—</b></div><div><span>Error</span><b data-o="ferr">—</b></div></div>
      <div class="pbtns"><button type="button" class="b" data-act="cam">Follow</button><button type="button" class="btn fill" data-act="fly">Fly mission ▶</button><button type="button" class="b" data-act="stop">Stop</button></div>
    </div>
    <div class="pside">
      <label>Cruise speed <output></output><input type="range" min="70" max="160" step="5" value="110" data-r="speed"></label>
      <label>Height above terrain <output></output><input type="range" min="80" max="800" step="10" value="250" data-r="agl"></label>
      <label>New jammer reach <output></output><input type="range" min="1.5" max="8" step=".5" value="4" data-r="zr"></label>
      <div class="fread">
        <div><span>Route distance</span><b data-o="pdist">—</b></div>
        <div><span>Flight time</span><b data-o="ptime">—</b></div>
        <div><span>Battery used</span><b data-o="pbatt">—</b></div>
        <div><span>Battery on arrival</span><b data-o="pleft">—</b></div>
        <div><span>Max range, this speed</span><b data-o="prange">—</b></div>
      </div>
      <p class="pverdict"></p>
      <span class="k">MISSION LOG</span><ol class="plog"></ol>
      <span class="k">ALTITUDE PROFILE</span><canvas class="pprof"></canvas>
    </div>
  </div>
  <p class="tnote">40 × 40 km synthetic terrain. Drift while coasting is drawn 25× larger so it can be seen at map scale. Energy model: 100 km range at the best cruise speed with a 10% reserve; faster or slower costs more per km, climbing costs extra. Illustrative, not performance data.</p>
</div></section>

<section class="bone pad">
  <div class="wrap">
    <span class="k">WHY IT HAS TO BE IN-HOUSE</span>
    <h2 class="disp rv" style="margin:16px 0 24px">You can't harden what you didn't build.</h2>
    <p class="lede rv">Off-the-shelf autopilots are built for open skies. Because we own the boards, the firmware and the algorithms, we can decide exactly how the aircraft behaves when signals disappear, and change it the next day.</p>
    <a class="btn" href="systems.html" style="margin-top:28px">See the stack →</a>
  </div>
</section>
''' + FOOT.replace('</body>', '<script type="module" src="js/fusion.js"></script>\n<script type="module" src="js/planner.js"></script>\n</body>')

# ---------------------------------------------------------------- CARRIERS
CAR_DETAIL = [
    ('velarion', 'MX Velarion', 'Long-range autonomous loitering platform', 'velarion.webp', 'velarion_cad.webp', 'cfd_velarion.webp',
     [('Wingspan', '2.5 m'), ('MTOW', '6 kg'), ('Endurance', '120 min'), ('Operational range', '100 km'), ('Payload', '1 kg+'), ('Guidance', 'Autonomous')]),
    ('raider', 'MX Raider', 'Compact high-speed tactical platform', 'raider.webp', 'raider_cad.webp', 'expo_brief.webp',
     [('Wingspan', '1.2 m'), ('Architecture', 'Delta wing'), ('Dive speed', '180 km/h'), ('Endurance', '120 min'), ('Operational range', '100 km'), ('Terminal guidance', 'AI-enabled')]),
    ('raevion', 'MX Raevion VT', 'Autonomous VTOL ISR platform', 'raevion.webp', None, None,
     [('Wingspan', '2 m'), ('Configuration', 'VTOL'), ('Endurance', '2 hr'), ('Payload', '1 kg')]),
]
car_html = ''.join(f'''<section class="{'bone ' if i % 2 else ''}pad" id="{slug}">
  <div class="wrap">
    <span class="k">MX-0{i+1} · {sub.upper()}</span>
    <h2 class="disp rv" style="margin:16px 0 32px">{name}</h2>
    <img class="rv" src="{IMG}{hero}" alt="{name} render" data-hud="{name.upper()}" style="width:100%;max-height:440px;object-fit:contain">
    <div class="layer" style="border:0;padding-bottom:0">
      <div class="rv">{f'<img src="{IMG}{cad}" alt="{name} CAD model" loading="lazy">' if cad else '<p class="lede">Initial architecture complete. Details to follow as development continues.</p>'}
        {f'<img src="{IMG}{cfd}" alt="{name} {'prototype' if cfd.startswith('expo') else 'CFD analysis'}" loading="lazy" style="margin-top:12px">' if cfd else ''}</div>
      <div class="rv"><ul class="specs">{''.join(f'<li><span>{a}</span><span>{b}</span></li>' for a, b in specs)}<li><span>Flight electronics</span><span class="sig">MX-FC · MX-AI · MX-LINK</span></li></ul>
        <span class="stamp">■ RUNS THE MAXBALK STACK</span></div>
    </div>
  </div>
</section>''' for i, (slug, name, sub, hero, cad, cfd, specs) in enumerate(CAR_DETAIL))

carriers = head('Carriers · Maxbalk Aerospace', 'MX Velarion, MX Raider and MX Raevion VT: three autonomous platforms carrying one in-house electronics stack.', 'carriers.html') + f'''
<section class="phero gridbg">
  <div class="wrap"><span class="crumb"><a href="index.html">HOME</a> / CARRIERS</span>
    <h1 class="disp">Three airframes.<br>One <span class="sig">brain.</span></h1>
    <p class="lede">Each platform is shaped for a mission. All of them fly the same in-house flight controller, guidance computer and link, so every improvement to the stack lands on the whole fleet.</p></div>
</section>
''' + car_html + FOOT

# ---------------------------------------------------------------- LAB
lab = head('Lab · Maxbalk Aerospace', 'How Maxbalk designs, simulates, builds and flies its aircraft and electronics in-house.', 'lab.html') + f'''
<section class="phero gridbg">
  <div class="wrap"><span class="crumb"><a href="index.html">HOME</a> / LAB</span>
    <h1 class="disp">Iterate in days,<br>not <span class="sig">quarters.</span></h1>
    <p class="lede">Design, simulation, fabrication and flight test all happen under one roof. That loop is why we can change a board, a wing or a line of code and fly it within the week.</p>
    <div class="steps4">
      <div class="rv"><span class="k">DESIGN</span><p>CAD for airframes, schematics and layout for every board.</p></div>
      <div class="rv"><span class="k">SIMULATE</span><p>CFD, digital wind tunnel and mesh analysis before anything is printed.</p></div>
      <div class="rv"><span class="k">BUILD</span><p>In-house 3D printing and assembly of airframes and electronics.</p></div>
      <div class="rv"><span class="k">FLY</span><p>Controls and glide validation in the field, then straight back to design.</p></div>
    </div></div>
</section>
<section class="pad gridbg" id="tunnel"><div class="wrap">
  <span class="k">DIGITAL WIND TUNNEL · LIVE</span>
  <h2 class="disp rv" style="margin:16px 0 20px">Put it in the tunnel.</h2>
  <p class="lede rv" style="margin-bottom:36px">A real flow solver running in your browser. This is the NACA 2412 section used on our wings. Change the angle of attack and airspeed, and watch lift, drag and the wake respond. Drag across the flow to stir the air.</p>
  {TUNNEL_FULL}
</div></section>
<section class="bone pad"><div class="wrap">
  <span class="k">SIMULATE</span><h2 class="disp rv" style="margin:16px 0 32px">Proven in software first.</h2>
  {mosaic([('w', 'windtunnel.webp', 'Digital wind tunnel footage'), ('w', 'mesh.webp', 'Comp mesh analysis'), ('w', 'velarion_cad.webp', 'MX Velarion CAD'), ('w', 'raider_cad.webp', 'MX Raider CAD')])}
</div></section>
<section class="pad"><div class="wrap">
  <span class="k">BUILD + FLY</span><h2 class="disp rv" style="margin:16px 0 32px">Then printed and flown.</h2>
  {mosaic([('t', 'expo_stand_tall.webp', 'MX Raider prototype'), ('', 'field_assembly.webp', 'Field assembly'), ('w', 'expo_brief.webp', 'MX Raider prototype'), ('', 'expo_crowd.webp', 'MX Raider prototype'), ('w', 'field.webp', 'Glide validation')])}
</div></section>
<section class="pad bone"><div class="wrap log">
  <div><span class="k">FLIGHT LOG</span><h2 class="disp rv" style="margin-top:16px">Milestones.</h2></div>
  {log_list()}
</div></section>
''' + FOOT

for name, html in [('index.html', home), ('systems.html', systems), ('navigation.html', navigation), ('carriers.html', carriers), ('lab.html', lab)]:
    (OUT / name).write_text(html)
    print(name, len(html))
