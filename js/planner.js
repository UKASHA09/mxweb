/* Mission planner: pick a launch point and a destination on 3D terrain and fly
   the MX Raider there on the direct route. Jammers can be placed on the map, but
   the aircraft does not know about them: it senses jamming in flight, holds GNSS
   with MX-SHIELD in a jammer's outer ring, flies on INS alone at the core,
   and corrects the accumulated drift when GNSS returns. Illustrative only. */
import { THREE, C, makeRaider, makeLabel, stage, orbit } from './mx3d.js';
import { makeJammer } from './jammer3d.js';

const root = document.querySelector('[data-planner]');
if (root) init(root);

function init(root) {
  const view = root.querySelector('.p3d');
  const MAP = 40;              // km square
  const U = 10;                // scene units per km
  const VZ = 2.2;              // vertical exaggeration (scene units per km of height * U)
  const RANGE = 100, RESERVE = 10, VOPT = 100;

  // ---------- terrain ----------
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const heightKm = (x, z) => {   // x, z in km from map centre
    let h = 0, amp = 1, f = .08;
    for (let o = 0; o < 5; o++) { h += amp * vnoise(x * f + 11, z * f + 7); amp *= .5; f *= 2.1; }
    const ridge = Math.max(0, 1 - Math.abs(z + x * .35 - 6) / 9);
    return Math.max(0, (h - .55) * 1.1 + ridge * .5) + .05;
  };
  const hY = (x, z) => heightKm(x, z) * U * VZ;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.void, 420, 900);
  const cam = new THREE.PerspectiveCamera(40, 1, .5, 3000);
  const target = new THREE.Vector3(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xdfe4ff, 0x0a0a0b, 1.5));
  const sun = new THREE.DirectionalLight(0xfff2e0, 1.6); sun.position.set(-200, 260, 120); scene.add(sun);

  const SEG = 180, size = MAP * U;
  const tg = new THREE.PlaneGeometry(size, size, SEG, SEG); tg.rotateX(-Math.PI / 2);
  const P = tg.attributes.position, col = [];
  const cLow = new THREE.Color(0x15161a), cMid = new THREE.Color(0x2c2e35), cHigh = new THREE.Color(0x6e7078);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) / U, z = P.getZ(i) / U, hk = heightKm(x, z);
    P.setY(i, hk * U * VZ);
    const t = Math.min(1, hk / 1.1), c = t < .5 ? cLow.clone().lerp(cMid, t * 2) : cMid.clone().lerp(cHigh, (t - .5) * 2);
    col.push(c.r, c.g, c.b);
  }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95 }));
  scene.add(terrain);
  const wire = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0x3a3d44, wireframe: true, transparent: true, opacity: .12 }));
  wire.position.y = .05; scene.add(wire);
  // km grid on the map edge for scale
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(size, .1, size)), new THREE.LineBasicMaterial({ color: 0x2a2c31 }));
  scene.add(frame);

  // ---------- markers ----------
  const mkPin = (color, text) => {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, .6, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .55 }));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 26, 8), new THREE.MeshBasicMaterial({ color }));
    pole.position.y = 13; g.add(pad, pole);
    const l = makeLabel(text, '#' + new THREE.Color(color).getHexString().toUpperCase(), 30); l.setH(11); l.position.y = 34; g.add(l);
    scene.add(g); return g;
  };
  const pinL = mkPin(C.bone, 'LAUNCH'), pinD = mkPin(C.lock, 'DESTINATION');
  const zoneGroup = new THREE.Group(); scene.add(zoneGroup);

  // ---------- state ----------
  const S = {
    launch: { x: -14, z: 12 }, dest: { x: 13, z: -11 },
    zones: [{ x: -2, z: 2, r: 5.5 }, { x: 8, z: -3, r: 3.5 }],
    mode: 'launch', speed: 110, agl: 250, flying: false, done: false, path: [], stats: null, playT: 0
  };
  const DRIFT_X = 25;   // drift is metres; drawn 25x larger so it can be seen on a 40 km map

  const placeGround = (obj, p) => obj.position.set(p.x * U, hY(p.x, p.z), p.z * U);
  const zoneViz = [];
  const drawZones = () => {
    zoneGroup.clear(); zoneViz.length = 0;
    S.zones.forEach((z, i) => {
      const h = 34;
      const mat = o => new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(z.r * U, z.r * U, h, 64, 1, true), mat(.04));
      cyl.position.set(z.x * U, h / 2, z.z * U);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(z.r * U * .45, z.r * U * .45, h, 48, 1, true), mat(.05));
      core.position.copy(cyl.position);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(z.r * U, .2, 6, 96), new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: .35 }));
      ring.rotation.x = Math.PI / 2; ring.position.set(z.x * U, .6 + hY(z.x, z.z) * 0, z.z * U); ring.position.y = h;
      const mast = makeJammer(1.1); mast.position.set(z.x * U, hY(z.x, z.z), z.z * U); mast.rotation.y = i * 1.3 + .4;
      const l = makeLabel('JAMMER ' + (i + 1) + ' · UNKNOWN TO AIRCRAFT', '#9A9DA3', 24); l.setH(7); l.position.set(z.x * U, h + 8, z.z * U);
      const l2 = makeLabel('JAMMER ' + (i + 1) + ' · DETECTED', '#FF5B1F', 26); l2.setH(9); l2.position.copy(l.position); l2.visible = false;
      zoneGroup.add(cyl, core, ring, mast, l, l2);
      zoneViz.push({ cyl, core, ring, l, l2, veh: mast, detected: false });
    });
  };
  const setDetected = (i, on) => {
    const v = zoneViz[i]; if (!v) return;
    v.detected = on; v.l.visible = !on; v.l2.visible = on;
    v.cyl.material.opacity = on ? .1 : .04; v.core.material.opacity = on ? .16 : .05; v.ring.material.opacity = on ? 1 : .35;
  };
  // jamming felt at a point: 0 outside, rising to 1 at the jammer
  const zoneAt = (x, z) => {
    let d = 0, k = -1;
    S.zones.forEach((q, i) => { const r = Math.hypot(x - q.x, z - q.z) / q.r; if (r < 1 && 1 - r > d) { d = 1 - r; k = i; } });
    return { d, k };
  };

  // ---------- plan: the direct route, sampled at altitude ----------
  function plan() {
    const a = new THREE.Vector3(S.launch.x, 0, S.launch.z), b = new THREE.Vector3(S.dest.x, 0, S.dest.z);
    const len2d = a.distanceTo(b), M = Math.max(80, Math.round(len2d * 10));
    const path = [];
    for (let i = 0; i <= M; i++) {
      const p = a.clone().lerp(b, i / M);
      let ground = 0; for (let k = -4; k <= 4; k++) { const q = a.clone().lerp(b, Math.max(0, Math.min(1, (i + k * 3) / M))); ground = Math.max(ground, heightKm(q.x, q.z)); }
      const ramp = Math.min(1, i / (M * .06), (M - i) / (M * .06));
      const alt = heightKm(p.x, p.z) + (ground - heightKm(p.x, p.z) + S.agl / 1000) * Math.max(.02, ramp);
      path.push({ x: p.x, z: p.z, alt });
    }
    for (let it = 0; it < 4; it++) for (let i = 1; i < path.length - 1; i++) path[i].alt = Math.max(heightKm(path[i].x, path[i].z) + .03, (path[i - 1].alt + path[i].alt * 2 + path[i + 1].alt) / 4);
    S.path = path;
    let dist = 0, climb = 0;
    for (let i = 1; i < path.length; i++) { const p0 = path[i - 1], p1 = path[i]; dist += Math.hypot(p1.x - p0.x, p1.z - p0.z); climb += Math.max(0, p1.alt - p0.alt); }
    const perKm = .85 * (.5 * (S.speed / VOPT) ** 2 + .5 * (VOPT / S.speed) ** 2);
    const used = dist * perKm + climb * 3;
    S.stats = { dist, climb, used, left: 100 - used, perKm, maxKm: (100 - RESERVE) / perKm, time: dist / S.speed * 3600, ok: used <= 100 - RESERVE };
    drawRoute(); showStats();
  }

  let routeLine = null, shadowLine = null;
  function drawRoute() {
    if (routeLine) { scene.remove(routeLine, shadowLine); routeLine.geometry.dispose(); shadowLine.geometry.dispose(); }
    const pts = S.path.map(p => new THREE.Vector3(p.x * U, p.alt * U * VZ, p.z * U));
    routeLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: C.lock, dashSize: 2.2, gapSize: 1.4, depthTest: false, transparent: true, opacity: .8 }));
    routeLine.computeLineDistances(); routeLine.renderOrder = 4;
    shadowLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(S.path.map(p => new THREE.Vector3(p.x * U, hY(p.x, p.z) + .3, p.z * U))),
      new THREE.LineDashedMaterial({ color: 0x9a9da3, dashSize: 1.5, gapSize: 1.2, transparent: true, opacity: .35 }));
    shadowLine.computeLineDistances();
    scene.add(routeLine, shadowLine);
    buildProfile(); drawProfile();
  }

  const $ = s => root.querySelector(s);
  const set = (k, v) => { const el = root.querySelector(`[data-o=${k}]`); if (el) el.textContent = v; };
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  function showStats() {
    const s = S.stats;
    set('pdist', s.dist.toFixed(1) + ' km');
    set('ptime', mmss(s.time));
    set('pbatt', Math.round(s.used) + '%');
    set('pleft', Math.max(0, Math.round(s.left)) + '%');
    set('prange', Math.round(s.maxKm) + ' km');
    const v = $('.pverdict');
    v.textContent = s.ok ? `Within range · ${Math.round(s.left)}% battery on arrival` : `Out of range at this speed · needs ${Math.round(s.used)}% of battery`;
    v.className = 'pverdict ' + (s.ok ? 'ok' : 'bad');
    $('[data-act=fly]').disabled = !s.ok;
  }

  // altitude profile: terrain and route are drawn once into a cache; flight only adds shading and a cursor
  const prof = $('canvas.pprof'), pc = prof.getContext('2d'), profBase = document.createElement('canvas');
  function buildProfile() {
    const w = profBase.width = prof.width = Math.max(2, prof.clientWidth * 2), h = profBase.height = prof.height = Math.max(2, prof.clientHeight * 2), P = S.path;
    const x = profBase.getContext('2d'); x.clearRect(0, 0, w, h);
    if (!P.length) return;
    let maxA = 0; for (const p of P) maxA = Math.max(maxA, p.alt); maxA *= 1.15;
    const X = i => i / (P.length - 1) * w, Y = a => h - a / maxA * (h - 10);
    x.fillStyle = '#24262c'; x.beginPath(); x.moveTo(0, h);
    P.forEach((p, i) => x.lineTo(X(i), Y(heightKm(p.x, p.z)))); x.lineTo(w, h); x.fill();
    x.strokeStyle = '#7FD3A8'; x.lineWidth = 3; x.beginPath();
    P.forEach((p, i) => i ? x.lineTo(X(i), Y(p.alt)) : x.moveTo(X(i), Y(p.alt))); x.stroke();
  }
  function drawProfile(prog = -1, upto = -1) {
    if (prof.width !== Math.max(2, prof.clientWidth * 2)) buildProfile();
    const w = prof.width, h = prof.height, P = S.path, L = (S.navLog || []);
    pc.clearRect(0, 0, w, h);
    // nav-state bands, painted only up to where the aircraft has flown
    for (let n = 0; n < L.length; n++) {
      const [i0, st] = L[n], i1 = n + 1 < L.length ? L[n + 1][0] : upto;
      if (st === 'fix' || i1 <= i0) continue;
      pc.fillStyle = st === 'coast' ? 'rgba(243,192,74,.25)' : 'rgba(127,211,168,.13)';
      pc.fillRect(i0 / (P.length - 1) * w, 0, (i1 - i0) / (P.length - 1) * w, h);
    }
    pc.drawImage(profBase, 0, 0);
    if (prog >= 0) { pc.fillStyle = '#EDEAE3'; pc.fillRect(prog * w - 2, 0, 4, h); }
  }

  // mission log
  const logEl = $('.plog');
  const log = (text, cls = '') => {
    const li = document.createElement('li'); li.className = cls;
    li.innerHTML = `<span>T+${mmss(S.stats.time * S.playT / PLAY)}</span>${text}`;
    logEl.appendChild(li); logEl.scrollTop = logEl.scrollHeight;
  };

  // ---------- interaction ----------
  const ctl = orbit(view, cam, target, { az: 1.1, el: .78, dist: 560, min: 120, max: 900 });
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  view.addEventListener('click', e => {
    if (ctl.wasDrag() || S.flying) return;
    const r = view.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mouse, cam);
    const hit = ray.intersectObject(terrain)[0]; if (!hit) return;
    const p = { x: hit.point.x / U, z: hit.point.z / U };
    if (S.mode === 'launch') S.launch = p;
    else if (S.mode === 'dest') S.dest = p;
    else if (S.mode === 'zone') { S.zones.push({ x: p.x, z: p.z, r: +$('[data-r=zr]').value }); if (S.zones.length > 6) S.zones.shift(); drawZones(); }
    reset();
  });
  root.querySelectorAll('[data-pm]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.pm === 'clear') { S.zones = []; drawZones(); reset(); return; }
    S.mode = b.dataset.pm; root.querySelectorAll('[data-pm]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('.phint').textContent = { launch: 'CLICK THE MAP TO SET THE LAUNCH POINT', dest: 'CLICK THE MAP TO SET THE DESTINATION', zone: 'CLICK THE MAP TO PLACE A JAMMER · THE AIRCRAFT IS NOT TOLD' }[S.mode];
  }));
  const rng = (k, fn, f) => { const el = $(`[data-r=${k}]`), o = el.parentElement.querySelector('output'); el.addEventListener('input', () => { fn(+el.value); o.textContent = f(+el.value); }); o.textContent = f(+el.value); };
  rng('speed', v => { S.speed = v; reset(); }, v => v + ' km/h');
  rng('agl', v => { S.agl = v; reset(); }, v => v + ' m');
  rng('zr', () => {}, v => v + ' km');
  let follow = false;
  // in follow mode the camera flies past labels at close range: cap their on-screen size
  const LREF = 340, lblTmp = new THREE.Vector3();
  let lblList = [], lblTick = 0;
  function scaleLabels() {
    if (lblTick++ % 30 === 0) {
      lblList = []; scene.traverse(o => { if (o.isSprite && o.userData.aspect) { o.userData.baseH ??= o.scale.y; lblList.push(o); } });
    }
    for (const l of lblList) {
      let f = 1, op = 1;
      if (follow) {
        const d = cam.position.distanceTo(l.getWorldPosition(lblTmp));
        f = Math.min(1, d / LREF); op = Math.min(1, Math.max(0, (d - 25) / 40));
      }
      const h = l.userData.baseH * f; l.scale.set(h * l.userData.aspect, h, 1);
      l.material.opacity = op;
    }
  }
  $('[data-act=cam]').addEventListener('click', e => { follow = !follow; e.currentTarget.textContent = follow ? 'Overview' : 'Follow'; scaleLabels(); });
  const flyBtn = $('[data-act=fly]');
  flyBtn.addEventListener('click', () => { if (!S.stats.ok) return; reset(true); start(); });
  $('[data-act=stop]').addEventListener('click', () => { S.flying = false; root.classList.remove('flying'); flyBtn.textContent = 'Restart simulation ↺'; });

  function reset(keepView) {
    placeGround(pinL, S.launch); placeGround(pinD, S.dest); plan();
    S.flying = false; S.done = false; S.playT = 0; S.navLog = [];
    root.classList.remove('flying'); root.dataset.nav = 'fix';
    ac.visible = false; ghost.visible = false; shadow.visible = false; trLineReset();
    zoneViz.forEach((_, i) => setDetected(i, false));
    logEl.innerHTML = '<li class="muted">Set the route, place jammers if you like, then fly.</li>';
    flyBtn.textContent = 'Fly mission ▶';
    if (!keepView) drawProfile();
  }
  function start() {
    S.flying = true; S.playT = 0; S.err = 2; S.state = 'fix'; S.drift = new THREE.Vector2(); S.driftDir = Math.random() * Math.PI * 2; S.maxDrift = 0; S.navLog = [[0, 'fix']];
    ac.visible = true; ghost.visible = false; root.classList.add('flying'); logEl.innerHTML = '';
    log('Launch · GNSS + INS fused', 'fix');
  }

  // split-second screen glitch when the jammer's core knocks GNSS out
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function glitch() {
    if (calm) return;
    const h = document.documentElement;
    h.classList.remove('fx-blip'); void h.offsetWidth; h.classList.add('fx-blip');
    setTimeout(() => h.classList.remove('fx-blip'), 200);
  }
  // matching green flash when GNSS comes back and the aircraft starts rejoining the route
  let lockFx = null;
  function relock() {
    if (calm) return;
    if (!lockFx) { lockFx = document.createElement('div'); lockFx.className = 'fx-lock'; lockFx.setAttribute('aria-hidden', 'true'); document.body.appendChild(lockFx); }
    lockFx.classList.remove('on'); void lockFx.offsetWidth; lockFx.classList.add('on');
  }

  // ---------- flight ----------
  const ac = makeRaider(16); ac.visible = false; scene.add(ac);
  const ghost = new THREE.Mesh(new THREE.OctahedronGeometry(2.4), new THREE.MeshBasicMaterial({ color: 0xf3c04a, wireframe: true }));
  ghost.visible = false; scene.add(ghost);
  // ground shadow under the aircraft, for depth
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .45, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.visible = false; scene.add(shadow);
  // flown track: preallocated buffers, no per-frame allocation
  const TMAX = 4000;
  const trPos = new Float32Array(TMAX * 3), trCol = new Float32Array(TMAX * 3);
  const trGeo = new THREE.BufferGeometry();
  trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3).setUsage(THREE.DynamicDrawUsage));
  trGeo.setAttribute('color', new THREE.BufferAttribute(trCol, 3).setUsage(THREE.DynamicDrawUsage));
  trGeo.setDrawRange(0, 0);
  const trLine = new THREE.Line(trGeo, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }));
  trLine.renderOrder = 6; trLine.frustumCulled = false; scene.add(trLine);
  let trN = 0;
  const trail = { length: 0 }, trailCols = { length: 0 };   // kept so reset() can clear them
  const trLineReset = () => { trN = 0; trGeo.setDrawRange(0, 0); };
  const camGoal = new THREE.Vector3(), lookGoal = new THREE.Vector3();
  const COL = { fix: new THREE.Color(C.lock), shield: new THREE.Color(0x9fe6c4), coast: new THREE.Color(0xf3c04a) };
  const X1 = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0), ORIGIN = new THREE.Vector3();
  const planned = new THREE.Vector3(), pos = new THREE.Vector3(), lastPos = new THREE.Vector3(), vel = new THREE.Vector3(), head = new THREE.Vector3(1, 0, 0);
  const qYaw = new THREE.Quaternion(), qRoll = new THREE.Quaternion(), qGoal = new THREE.Quaternion();
  const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10);   // smootherstep: no jolt at either end
  drawZones(); reset();

  const PLAY = 26;   // seconds of screen time for the whole flight
  let profTick = 0;
  stage(view, cam, scene, (dt, now) => {
    zoneViz.forEach((v, n) => { v.veh.userData.head.rotation.y = now * .8 + n; });   // jammer antennas sweep
    if (!S.flying) {
      if (!S.done) { target.lerp(ORIGIN, .05); ctl.apply(); }
      return;
    }
    if (S.playT === 0) { trLineReset(); lastPos.set(NaN, 0, 0); S.corr = null; S.drift.set(0, 0); S.bank = 0; }
    S.playT = Math.min(PLAY, S.playT + dt);
    const u = S.playT / PLAY, P = S.path, f = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), k = f - i;
    const a = P[i], b = P[i + 1];
    const flightDt = dt * S.stats.time / PLAY;      // real flight seconds this frame
    const flownKm = S.stats.dist * u;

    // what the aircraft senses here (it has no map of jammers)
    const z = zoneAt(a.x, a.z);
    const st = z.d > .55 ? 'coast' : z.d > 0 ? 'shield' : 'fix';
    if (st !== S.state) {
      if (S.state === 'fix' && st !== 'fix') { log('Interference sensed · jamming detected', 'warn'); setDetected(z.k, true); }
      if (st === 'shield' && S.state === 'fix') log('Interference in the outer ring · MX-SHIELD holds GNSS', 'shield');
      if (st === 'coast') { log('GNSS lost at the jamming core · INS only', 'coast'); S.corr = null; glitch(); }
      if (S.state === 'coast' && st !== 'coast') {
        // GNSS is back: the estimate snaps to truth at once, but the aircraft eases back onto the
        // planned line over a distance proportional to the error, like a gentle intercept turn
        const m = S.drift.length();
        S.corr = { from: S.drift.clone(), d0: flownKm, L: Math.max(1.8, m * .06) };
        log(`GNSS reacquired · ${m.toFixed(0)} m drift found, rejoining the route`, 'fix'); relock();
      }
      if (st === 'fix' && S.state !== 'fix' && S.state !== 'coast') log('Clear of interference · GNSS + INS fused', 'fix');
      S.state = st;
      S.navLog.push([i, st]);
    }

    // error model: INS-only drift grows ~0.4 m per second of coasting; with GNSS the error is small
    if (st === 'coast') {
      S.err += .4 * flightDt;
      // the drift direction wanders slowly, so the drifting track curves gently instead of zig-zagging
      S.driftDir += Math.sin(now * .7) * .25 * dt;
      const d = new THREE.Vector2(Math.cos(S.driftDir), Math.sin(S.driftDir)).multiplyScalar(S.err);
      S.drift.lerp(d, Math.min(1, dt * 3));
    } else {
      S.err += ((st === 'shield' ? 3 : 2) - S.err) * Math.min(1, dt * 1.5);
      if (S.corr) {
        const t = (flownKm - S.corr.d0) / S.corr.L;
        S.drift.copy(S.corr.from).multiplyScalar(1 - smooth(t));
        if (t >= 1) { S.corr = null; S.drift.set(0, 0); log('Back on the planned route', 'fix'); }
      }
    }
    S.maxDrift = Math.max(S.maxDrift, S.drift.length());
    const ox = S.drift.x * DRIFT_X / 1000 * U, oz = S.drift.y * DRIFT_X / 1000 * U;

    planned.set((a.x + (b.x - a.x) * k) * U, (a.alt + (b.alt - a.alt) * k) * U * VZ, (a.z + (b.z - a.z) * k) * U);
    pos.set(planned.x + ox, planned.y, planned.z + oz);

    // heading follows the actual motion (so the aircraft visibly turns to rejoin), smoothed
    if (!isNaN(lastPos.x)) {
      vel.subVectors(pos, lastPos);
      if (vel.lengthSq() > 1e-6) {
        vel.normalize();
        const prevYaw = Math.atan2(-head.z, head.x);
        head.lerp(vel, Math.min(1, dt * 6)).normalize();
        const yaw = Math.atan2(-head.z, head.x);
        let dyaw = yaw - prevYaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
        S.bank += ((-dyaw / Math.max(dt, 1e-3)) * .35 - S.bank) * Math.min(1, dt * 4);   // bank into turns
        S.bank = Math.max(-.6, Math.min(.6, S.bank));
      }
    } else head.subVectors(new THREE.Vector3(b.x * U, b.alt * U * VZ, b.z * U), new THREE.Vector3(a.x * U, a.alt * U * VZ, a.z * U)).normalize();
    lastPos.copy(pos);
    ac.position.copy(pos);
    qYaw.setFromUnitVectors(X1, head);
    qRoll.setFromAxisAngle(X1, S.bank);
    qGoal.copy(qYaw).multiply(qRoll);
    ac.quaternion.slerp(qGoal, Math.min(1, dt * 10));
    ac.userData.prop.rotation.x += dt * 50;
    shadow.visible = true; shadow.position.set(pos.x, hY(pos.x / U, pos.z / U) + .4, pos.z);
    // where the aircraft believes it is, shown while it is coasting
    ghost.visible = st === 'coast'; ghost.position.copy(planned); ghost.rotation.y += dt * 2;

    // append to the flown track only when it has moved a little
    const li = (trN - 1) * 3;
    if (trN === 0 || (Math.abs(trPos[li] - pos.x) + Math.abs(trPos[li + 2] - pos.z) > .35 && trN < TMAX)) {
      const o = trN * 3, c = COL[st];
      trPos[o] = pos.x; trPos[o + 1] = pos.y; trPos[o + 2] = pos.z; trCol[o] = c.r; trCol[o + 1] = c.g; trCol[o + 2] = c.b;
      trN++; trGeo.setDrawRange(0, trN);
      trGeo.attributes.position.needsUpdate = true; trGeo.attributes.color.needsUpdate = true;
    }
    root.dataset.nav = st === 'coast' ? 'coast' : 'fix';

    if ((profTick = (profTick + 1) % 3) === 0) {
      set('fT', 'T+' + mmss(S.stats.time * u));
      set('fspd', S.speed + ' km/h');
      set('fagl', Math.round((a.alt - heightKm(a.x, a.z)) * 1000) + ' m');
      set('fbatt', Math.round(100 - S.stats.used * u) + '%');
      set('fnav', st === 'coast' ? 'INS ONLY' : st === 'shield' ? 'GNSS · MX-SHIELD' : 'GNSS + INS FUSED');
      set('ferr', S.err.toFixed(1) + ' m');
      drawProfile(u, i);
    }

    if (follow) { camGoal.copy(pos).addScaledVector(head, -60).addScaledVector(UP, 24); cam.position.lerp(camGoal, Math.min(1, dt * 4)); lookGoal.copy(pos).addScaledVector(head, 20); cam.lookAt(lookGoal); }
    else { target.lerp(pos, Math.min(1, dt * 2)); ctl.apply(); }
    scaleLabels();

    if (u >= 1) {
      S.flying = false; S.done = true; root.classList.remove('flying');
      log(`Arrived · position error ${S.err.toFixed(1)} m · ${Math.round(S.stats.left)}% battery`, 'fix');
      if (S.maxDrift > 5) log(`Largest drift while jammed: ${S.maxDrift.toFixed(0)} m`, 'muted');
      flyBtn.textContent = 'Restart simulation ↺';
      drawProfile(1, P.length - 1);
    }
  });
}
