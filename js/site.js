/* Maxbalk Aerospace: site interactions */
{
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k, s = localStorage) { try { return s.getItem(k); } catch (e) { return null; } },
    set(k, v, s = localStorage) { try { s.setItem(k, v); } catch (e) {} }
  };

  /* ---------- GNSS kill switch (site-wide) ---------- */
  const banner = document.querySelector('.banner');
  const setGnss = (mode, announce) => {
    root.dataset.gnss = mode;
    store.set('mx-gnss', mode);
    document.querySelectorAll('[data-gnss-toggle]').forEach(b => b.setAttribute('aria-pressed', mode === 'denied'));
    if (banner && announce) {
      banner.classList.toggle('show', mode === 'denied');
      clearTimeout(setGnss.t);
      setGnss.t = setTimeout(() => banner.classList.remove('show'), 4200);
    }
  };
  setGnss('locked', false);   // always start with satellites; the switch was retired with the 2D simulator
  /* Denial sequence: glitch -> MX fused navigation takes over -> back to normal,
     with green visual-odometry feature marks flickering while GNSS stays denied. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let busy = false;
  const fx = document.createElement('div');
  fx.className = 'fx'; fx.setAttribute('aria-hidden', 'true');
  fx.innerHTML = '<div class="fx-tear"></div><div class="fx-tear"></div><div class="fx-tear"></div>' +
    '<div class="fx-term"><b>MX-NAV // FUSED NAVIGATION</b><ol></ol><div class="fx-bar"><i></i></div></div><div class="fx-sweep"></div>';
  document.body.appendChild(fx);
  const term = fx.querySelector('ol');
  const LINES = [['GNSS', 'LOST', 'bad'], ['INERTIAL (IMU)', 'OK'], ['VISUAL ODOMETRY', 'OK'],
                 ['BARO + MAG', 'OK'], ['TERRAIN MATCH', 'OK'], ['FUSED SOLUTION', 'LOCKED', 'good']];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function denySequence() {
    busy = true; term.innerHTML = '';
    root.classList.add('fx-glitch'); fx.className = 'fx on glitch';
    await wait(520);
    setGnss('denied', false);
    root.classList.remove('fx-glitch'); fx.className = 'fx on term';
    for (const [k, v, c] of LINES) {
      const li = document.createElement('li');
      li.innerHTML = `<span>${k}</span><em class="${c || ''}">${v}</em>`;
      term.appendChild(li); await wait(c === 'good' ? 260 : 150);
    }
    await wait(420);
    fx.className = 'fx on out';
    await wait(380);
    fx.className = 'fx sweep';
    root.classList.add('fx-fused');
    setGnss('denied', true);
    setTimeout(() => { fx.className = 'fx'; root.classList.remove('fx-fused'); }, 1500);
    busy = false;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gnss-toggle]');
    if (!b || busy) return;
    if (root.dataset.gnss === 'denied') return setGnss('locked', true);
    calm ? setGnss('denied', true) : denySequence();
  });

  /* green feature-tracking marks: the aircraft "seeing" its way while GNSS is denied */
  if (!calm) setInterval(() => {
    if (root.dataset.gnss !== 'denied' || document.hidden || busy) return;
    const imgs = [...document.querySelectorAll('main img, .tunnel canvas.smoke, .hero h1')].filter(el => {
      const r = el.getBoundingClientRect(); return r.width > 80 && r.bottom > 60 && r.top < innerHeight - 40;
    });
    if (!imgs.length) return;
    const el = imgs[Math.random() * imgs.length | 0], r = el.getBoundingClientRect();
    const n = 3 + (Math.random() * 4 | 0);
    for (let i = 0; i < n; i++) {
      const m = document.createElement('span');
      m.className = 'feat' + (i === 0 ? ' big' : '');
      m.style.left = (r.left + r.width * (.1 + Math.random() * .8)) + 'px';
      m.style.top = (r.top + r.height * (.15 + Math.random() * .7)) + 'px';
      m.style.animationDelay = (i * 70) + 'ms';
      if (i === 0) m.dataset.t = 'FEAT ' + (100 + Math.random() * 900 | 0);
      document.body.appendChild(m);
      setTimeout(() => m.remove(), 1400 + i * 70);
    }
  }, 1100);

  /* ---------- mobile menu ---------- */
  const top = document.querySelector('.top');
  const burger = document.querySelector('.burger');
  if (burger) burger.addEventListener('click', () => {
    const open = top.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });

  /* ---------- boot splash (every homepage load; click to skip) ---------- */
  const boot = document.querySelector('.boot');
  if (boot) {
    const pre = boot.querySelector('pre');
    if (reduce) boot.remove();
    else {
      const lines = [
        '<b>MAXBALK MX-FC</b>  power-on self test',
        'IMU .................... <u>OK</u>',
        'BARO ................... <u>OK</u>',
        'MX-LINK ................ <u>OK  E2E KEYED</u>',
        'GNSS ................... <em>NO FIX</em>',
        'NAV SOURCE ............. <b>ONBOARD</b>',
        'ALL SYSTEMS IN-HOUSE ... <u>READY</u>'
      ];
      let i = 0;
      const step = () => {
        pre.innerHTML += (i ? '\n' : '') + lines[i++];
        if (i < lines.length) setTimeout(step, 170);
        else setTimeout(() => { boot.classList.add('done'); setTimeout(() => boot.remove(), 600); }, 450);
      };
      setTimeout(step, 200);
      boot.addEventListener('click', () => boot.classList.add('done'));
    }
  }

  /* ---------- reveal on scroll ---------- */
  const rvObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); }
  }), { threshold: .15 });
  document.querySelectorAll('.rv').forEach(el => rvObs.observe(el));

  /* ---------- strip the airframe (scroll-driven) ---------- */
  const strip = document.querySelector('.strip');
  if (strip && !reduce) {
    const layers = [...strip.querySelectorAll('.layers > *')];
    const steps = [...strip.querySelectorAll('.steps span')];
    const caps = [...strip.querySelectorAll('[data-cap]')];
    let cur = -1;
    const show = n => {
      if (n === cur) return; cur = n;
      layers.forEach((l, i) => {
        l.style.opacity = i === n ? 1 : 0;
        l.classList.toggle('on', i === n);
        l.style.transform = i === n ? 'none' : `translateY(${i < n ? -30 : 30}px) scale(.97)`;
      });
      steps.forEach((s, i) => s.classList.toggle('on', i <= n));
      caps.forEach((c, i) => c.hidden = i !== n);
    };
    const onScroll = () => {
      const r = strip.getBoundingClientRect();
      const p = Math.min(.999, Math.max(0, -r.top / (r.height - innerHeight)));
      show(Math.floor(p * layers.length));
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- live traces on the flight controller ---------- */
  const ledger = document.querySelector('.ledger');
  const traces = document.querySelector('.board svg');
  if (ledger && traces) {
    const btns = [...ledger.querySelectorAll('button')];
    const groups = [...traces.querySelectorAll('g')];
    let auto = 0, timer;
    const light = n => {
      btns.forEach((b, i) => b.classList.toggle('on', i === n));
      groups.forEach(g => g.classList.toggle('on', +g.dataset.l === n));
    };
    const cycle = () => { light(auto); auto = (auto + 1) % btns.length; };
    const start = () => { if (!reduce) timer = setInterval(cycle, 2400); };
    btns.forEach((b, i) => {
      const pick = () => { clearInterval(timer); light(i); };
      b.addEventListener('mouseenter', pick);
      b.addEventListener('focus', pick);
      b.addEventListener('click', pick);
    });
    ledger.addEventListener('mouseleave', () => { clearInterval(timer); start(); });
    light(0); start();
  }

  /* ---------- HUD cursor over renders ---------- */
  if (matchMedia('(pointer: fine)').matches && !reduce) {
    const hud = document.createElement('div');
    hud.className = 'hud'; hud.innerHTML = '<span></span>';
    document.body.append(hud);
    const label = hud.firstChild;
    document.querySelectorAll('[data-hud]').forEach(el => {
      el.addEventListener('mouseenter', () => hud.classList.add('on'));
      el.addEventListener('mouseleave', () => hud.classList.remove('on'));
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width).toFixed(3), y = ((e.clientY - r.top) / r.height).toFixed(3);
        hud.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
        label.textContent = `${el.dataset.hud}  X${x} Y${y}`;
      });
    });
  }

  /* ---------- navigation simulator ----------
     Illustrative model, not flight data. Three positions are tracked:
     truth (where the aircraft really is), a GNSS-only autopilot estimate
     (trusts whatever GNSS says, dead-reckons with a biased IMU when GNSS is gone)
     and the MX-NAV estimate (onboard fusion with periodic onboard corrections
     and an integrity gate that rejects GNSS that disagrees with it). */
  document.querySelectorAll('.replay.sim').forEach(rep => {
    const $ = s => rep.querySelector(s);
    const R = k => rep.querySelector(`[data-r=${k}]`);
    const svg = $('svg'), route = $('.route'), zone = $('.zone'), zlabel = $('.zlabel');
    const craft = $('.craft'), naiveG = $('.naive'), mxG = $('.mx'), unc = $('.unc');
    const tT = $('.t-truth'), tN = $('.t-naive'), tM = $('.t-mx');
    const L = route.getTotalLength();
    const M_PER_PX = 12;            // map scale: 800 px ≈ 9.6 km
    const DUR = 48;                 // seconds for one sortie at 1×
    const MISSION_MIN = 42;         // displayed mission length
    const GATE = 20;                // px: GNSS/onboard disagreement that triggers rejection
    const NAIVE_BIAS = { x: 3.4, y: -2.1 };   // px/s IMU bias, GNSS-only autopilot
    const MX_BIAS = { x: .35, y: -.22 };      // px/s residual drift after fusion
    const FIX_EVERY = 2.5;          // s between onboard corrections in MX-NAV

    let st, playing = !reduce, speed = 1, mode = 'jam', last = null, raf, visible = false;

    const reset = () => {
      const p = route.getPointAtLength(0);
      st = { s: 0, t: 0, truth: { x: p.x, y: p.y }, naive: { x: p.x, y: p.y }, mx: { x: p.x, y: p.y }, unc: 4, sinceFix: 0,
             gnss: 'LOCKED', phase: 'PRE-FLIGHT', spoof: { x: 0, y: 0 }, check: 0, hold: 0,
             trails: { T: [], N: [], M: [] }, log: [], lastG: null, vinn: 0, peak: { mx: 0, nv: 0 } };
      R('log').innerHTML = '';
      log('Pre-flight checks complete. Launch.');
    };
    const clock = () => {
      const m = st.s * MISSION_MIN, mm = Math.floor(m), ss = Math.floor((m - mm) * 60);
      return `T+${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    };
    function log(msg, hot) {
      const li = document.createElement('li');
      li.innerHTML = `<span></span>`; li.firstChild.textContent = clock();
      li.append(' ' + msg); if (hot) li.className = 'hot';
      const ol = R('log'); ol.prepend(li);
      while (ol.children.length > 6) ol.lastChild.remove();
    }
    const zc = () => ({ x: +zone.getAttribute('cx'), y: +zone.getAttribute('cy'), r: +zone.getAttribute('r') });
    const inZone = p => { const z = zc(); return Math.hypot(p.x - z.x, p.y - z.y) < z.r; };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const fmt = px => { const m = px * M_PER_PX; return m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 5) * 5 + ' m'; };
    const phaseAt = s => s < .02 ? 'LAUNCH' : s < .40 ? 'TRANSIT' : s < .66 ? 'SURVEY' : s < .985 ? 'RETURN' : 'RECOVERED';
    const setTrail = (el, arr) => el.setAttribute('points', arr.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' '));
    const push = (arr, p) => { const l = arr[arr.length - 1]; if (!l || dist(l, p) > 2) { arr.push({ x: p.x, y: p.y }); if (arr.length > 700) arr.shift(); } };

    function step(dt) {
      if (st.s >= 1) { st.hold += dt; if (st.hold > 2.5) reset(); return; }
      st.t += dt; st.s = Math.min(1, st.s + dt / DUR);
      const p = route.getPointAtLength(st.s * L);
      const v = { x: p.x - st.truth.x, y: p.y - st.truth.y };  // true motion this tick (what the IMU senses)
      st.truth = { x: p.x, y: p.y };

      // what the GNSS receiver reports
      const globalDenied = root.dataset.gnss === 'denied';
      const covered = inZone(p);
      let gnss = null;
      if (!globalDenied && !(covered && mode === 'jam')) {
        if (covered && mode === 'spoof') {           // spoofer drags the reported fix sideways
          st.spoof.x += 2.2 * dt * 3; st.spoof.y += 3.4 * dt * 3;
        } else { st.spoof.x *= .0; st.spoof.y *= .0; }
        gnss = { x: p.x + st.spoof.x, y: p.y + st.spoof.y };
      }

      // integrity: does GNSS motion agree with the motion the IMU felt?
      if (gnss && st.lastG && dt > 0) {
        const innov = Math.hypot(gnss.x - st.lastG.x - v.x, gnss.y - st.lastG.y - v.y) / dt;
        st.vinn = st.vinn * .85 + innov * .15;
      } else st.vinn *= .85;
      st.lastG = gnss;

      // GNSS-only autopilot: trusts any fix, otherwise integrates biased IMU
      if (gnss) st.naive = { ...gnss };
      else st.naive = { x: st.naive.x + v.x + NAIVE_BIAS.x * dt, y: st.naive.y + v.y + NAIVE_BIAS.y * dt };

      // MX-NAV: predict with IMU, then correct
      st.mx = { x: st.mx.x + v.x + MX_BIAS.x * dt, y: st.mx.y + v.y + MX_BIAS.y * dt };
      st.unc += dt * 1.6;
      let state;
      if (!gnss) {
        state = globalDenied ? 'DENIED' : 'JAMMED';
      } else if (st.vinn > 4 || dist(gnss, st.mx) > GATE + st.unc) {
        state = 'REJECTED'; st.check = 0;
      } else if (['JAMMED', 'DENIED', 'REJECTED', 'CHECKING'].includes(st.gnss) && st.check < 1.2) {
        state = 'CHECKING'; st.check += dt;           // must agree for 1.2 s before it is trusted again
      } else {
        state = 'LOCKED';
        st.mx.x += (gnss.x - st.mx.x) * Math.min(1, dt * 4); st.mx.y += (gnss.y - st.mx.y) * Math.min(1, dt * 4);
        st.unc = Math.max(4, st.unc - dt * 30);
      }
      if (state !== 'LOCKED') {                         // onboard correction cycle
        st.sinceFix += dt;
        if (st.sinceFix > FIX_EVERY) {
          st.sinceFix = 0;
          st.mx.x += (p.x - st.mx.x) * .7; st.mx.y += (p.y - st.mx.y) * .7;
          st.unc = Math.max(5, st.unc * .45);
        }
      } else st.sinceFix = 0;

      // events
      if (state !== st.gnss) {
        const msgs = {
          JAMMED: ['GNSS lost: jamming detected. Switching to onboard navigation.', 1],
          DENIED: ['GNSS unavailable. Flying on onboard navigation.', 1],
          REJECTED: ['GNSS rejected: fix disagrees with onboard estimate (spoofing suspected).', 1],
          CHECKING: ['GNSS signal back. Checking it against onboard estimate.'],
          LOCKED: ['GNSS accepted. Fused navigation restored.']
        };
        if (!(state === 'LOCKED' && st.t < .2)) log(...msgs[state]);
        st.gnss = state;
      }
      const ph = phaseAt(st.s);
      if (ph !== st.phase) {
        const pm = { LAUNCH: 'Climb-out.', TRANSIT: 'Transit to survey area.', SURVEY: 'Survey pattern started.',
                     RETURN: 'Survey complete. Returning to launch point.', RECOVERED: 'Recovered at launch point.' };
        log(pm[ph]); st.phase = ph;
      }
      st.peak.mx = Math.max(st.peak.mx, dist(st.mx, p)); st.peak.nv = Math.max(st.peak.nv, dist(st.naive, p));
      push(st.trails.T, p); push(st.trails.N, st.naive); push(st.trails.M, st.mx);
    }

    function draw() {
      const p = st.truth, a = route.getPointAtLength(Math.min(L, st.s * L + 2));
      craft.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(a.y - p.y, a.x - p.x) * 57.3})`);
      naiveG.setAttribute('transform', `translate(${st.naive.x} ${st.naive.y})`);
      mxG.setAttribute('transform', `translate(${st.mx.x} ${st.mx.y})`);
      unc.setAttribute('r', st.unc.toFixed(1));
      setTrail(tT, st.trails.T); setTrail(tN, st.trails.N); setTrail(tM, st.trails.M);
      const onboard = st.gnss !== 'LOCKED';
      const z = inZone(p);
      zone.classList.toggle('hot', z);
      rep.classList.toggle('onboard', onboard);
      R('gnss').textContent = st.gnss === 'REJECTED' ? 'SPOOFED · REJECTED' : st.gnss;
      R('gnss').style.color = st.gnss === 'LOCKED' ? 'var(--lock)' : 'var(--signal)';
      R('nav').textContent = onboard ? 'ONBOARD FUSION' : 'GNSS + INERTIAL';
      R('phase').textContent = st.phase;
      R('clock').textContent = clock();
      const em = dist(st.mx, p), en = dist(st.naive, p), cap = 160;
      R('emx').textContent = `${fmt(em)} · peak ${fmt(st.peak.mx)}`; R('env').textContent = `${fmt(en)} · peak ${fmt(st.peak.nv)}`;
      R('bmx').style.width = Math.min(100, em / cap * 100) + '%';
      R('bnv').style.width = Math.min(100, en / cap * 100) + '%';
    }

    const frame = ts => {
      const dt = last === null ? 0 : Math.min(.05, (ts - last) / 1000);
      last = ts;
      if (playing) { const n = speed; for (let i = 0; i < n; i++) step(dt); }
      draw();
      if (visible) raf = requestAnimationFrame(frame);
    };
    const kick = () => { cancelAnimationFrame(raf); last = null; if (visible) raf = requestAnimationFrame(frame); };

    // controls
    const playBtn = $('[data-act=play]');
    const setPlay = v => { playing = v; playBtn.textContent = v ? '❚❚' : '▶'; playBtn.setAttribute('aria-label', v ? 'Pause' : 'Play'); };
    playBtn.addEventListener('click', () => setPlay(!playing));
    $('[data-act=restart]').addEventListener('click', () => { reset(); draw(); });
    rep.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
      speed = +b.dataset.speed;
      rep.querySelectorAll('[data-speed]').forEach(x => x.setAttribute('aria-pressed', x === b));
    }));
    rep.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode;
      rep.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
      rep.classList.toggle('spoof', mode === 'spoof');
      zlabel.textContent = (mode === 'spoof' ? 'SPOOFING ZONE' : 'JAMMING ZONE') + ' · DRAG ME';
      log(mode === 'spoof' ? 'Interference set to spoofing (fake GNSS fixes).' : 'Interference set to jamming (no GNSS).');
    }));
    $('[data-act=radius]').addEventListener('input', e => { zone.setAttribute('r', e.target.value); placeLabel(); });

    // drag the zone
    const placeLabel = () => { const z = zc(); zlabel.setAttribute('x', z.x); zlabel.setAttribute('y', Math.max(14, z.y - z.r - 8)); };
    const toSvg = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
    let drag = null;
    zone.addEventListener('pointerdown', e => {
      const q = toSvg(e), z = zc(); drag = { dx: z.x - q.x, dy: z.y - q.y };
      zone.setPointerCapture(e.pointerId); rep.classList.add('dragging');
    });
    zone.addEventListener('pointermove', e => {
      if (!drag) return;
      const q = toSvg(e), r = zc().r;
      zone.setAttribute('cx', Math.max(0, Math.min(800, q.x + drag.dx)).toFixed(0));
      zone.setAttribute('cy', Math.max(0, Math.min(340, q.y + drag.dy)).toFixed(0));
      placeLabel(); if (!playing) draw();
    });
    const endDrag = () => { if (drag) { drag = null; rep.classList.remove('dragging'); } };
    zone.addEventListener('pointerup', endDrag); zone.addEventListener('pointercancel', endDrag);

    // keyboard: arrows move the zone when it has focus
    zone.setAttribute('tabindex', '0'); zone.setAttribute('role', 'slider');
    zone.setAttribute('aria-label', 'Interference zone position. Use arrow keys to move.');
    zone.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
      if (!k) return; e.preventDefault();
      const z = zc(); zone.setAttribute('cx', z.x + k[0]); zone.setAttribute('cy', z.y + k[1]); placeLabel();
    });

    reset(); setPlay(playing); placeLabel(); draw();
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(rep);
  });

  /* ---------- contact form ---------- */
  document.querySelectorAll('.cform').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const o = f.querySelector('output');
    if (!f.checkValidity()) { f.reportValidity(); return; }
    // No backend: hand the message to the visitor's email app, addressed to sales.
    const v = n => (f.elements[n] && f.elements[n].value || '').trim();
    const subject = `Enquiry from ${v('name')}${v('org') ? ' (' + v('org') + ')' : ''}`;
    const body = `${v('msg')}\n\n${v('name')}\n${v('org')}\n${v('email')}`;
    location.href = `mailto:sales@maxbalk.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    o.textContent = 'Opening your email app. If nothing opens, write to sales@maxbalk.com.';
  }));
}
