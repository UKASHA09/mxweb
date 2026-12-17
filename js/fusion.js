/* Fusion lab: how a jammer overwhelms GNSS, how the MX-SHIELD antenna rejects it,
   and how INS-led fusion keeps the position when satellites are lost.
   Physics is simplified but follows the real relationships:
   free-space path loss at L1, J/S at the antenna, effective C/N0 per satellite,
   tracking threshold, and INS drift with or without aiding. Illustrative only. */
import { THREE, C, makeRaider, makeLabel, stage, orbit } from './mx3d.js';
import { makeJammer } from './jammer3d.js';

const root = document.querySelector('[data-fusion]');
if (root) init(root);

function init(root) {
  const view = root.querySelector('.f3d');
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.void, 2400, 5200);
  const cam = new THREE.PerspectiveCamera(42, 1, 1, 6000);
  const target = new THREE.Vector3(0, 60, 0);

  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x0a0a0b, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(400, 900, 300); scene.add(sun);

  // ground: dark plane with a fine grid
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x0e0f12, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const grid = new THREE.GridHelper(4000, 80, 0x2a2c31, 0x1a1b1f); grid.position.y = .5; scene.add(grid);

  // satellites: 8 in a realistic spread of azimuth and elevation (deg)
  const SATS = [[20, 72], [75, 38], [130, 55], [170, 18], [215, 46], [260, 24], [300, 63], [340, 30]].map(([az, el], n) => {
    const a = az * Math.PI / 180, e = el * Math.PI / 180, R = 2200;
    const pos = new THREE.Vector3(R * Math.cos(e) * Math.sin(a), R * Math.sin(e), -R * Math.cos(e) * Math.cos(a));
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(18), new THREE.MeshBasicMaterial({ color: C.lock }));
    m.position.copy(pos); scene.add(m);
    const geo = new THREE.BufferGeometry().setFromPoints([pos, new THREE.Vector3()]);
    const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: C.lock, dashSize: 14, gapSize: 10, transparent: true, opacity: .7 }));
    line.computeLineDistances(); line.frustumCulled = false; scene.add(line);
    const lab = makeLabel('G' + String(n + 1).padStart(2, '0'), '#7FD3A8', 26); lab.setH(34); lab.position.copy(pos).add(new THREE.Vector3(0, 40, 0)); scene.add(lab);
    return { pos, dir: pos.clone().normalize(), m, line, cn0: 45, lock: true, el };
  });

  // jammer: ground vehicle with a mast and pulsing emission shells
  const jam = new THREE.Group();
  const veh = makeJammer(14); veh.position.set(36, 0, 0); jam.add(veh);   // antenna head sits over the group origin
  const tip = veh.userData.beacon, jhead = veh.userData.head;
  const shells = [0, 1, 2, 3].map(n => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: C.signal, wireframe: true, transparent: true, opacity: .25, depthWrite: false }));
    s.userData.phase = n / 4; s.position.y = 119; jam.add(s); return s;
  });
  const jl = makeLabel('JAMMER', '#FF5B1F', 28); jl.setH(40); jl.position.set(0, 190, 0); jam.add(jl);
  scene.add(jam);

  // aircraft + MX-SHIELD gain pattern + uncertainty ring + estimate marker
  const ac = makeRaider(90); scene.add(ac);
  const PAT_W = 48, PAT_H = 24;
  const patGeo = new THREE.SphereGeometry(1, PAT_W, PAT_H);
  const patBase = patGeo.attributes.position.array.slice();
  const pattern = new THREE.Mesh(patGeo, new THREE.MeshBasicMaterial({ color: C.lock, wireframe: true, transparent: true, opacity: .22, depthWrite: false }));
  scene.add(pattern);
  const rejLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineDashedMaterial({ color: C.signal, dashSize: 10, gapSize: 8 }));
  rejLine.frustumCulled = false; scene.add(rejLine);
  // INS takeover indicator: yellow gimbal rings + label, shown when GNSS is lost
  const insG = new THREE.Group(); scene.add(insG);
  const insMat = new THREE.MeshBasicMaterial({ color: 0xF3C04A, transparent: true, opacity: 0, depthWrite: false });
  const insWire = new THREE.MeshBasicMaterial({ color: 0xF3C04A, wireframe: true, transparent: true, opacity: 0, depthWrite: false });
  const insRings = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(62 - k * 6, 1.4, 8, 96), insMat); insG.add(m); return m; });
  insRings[1].rotation.x = Math.PI / 2; insRings[2].rotation.y = Math.PI / 2;
  const insCore = new THREE.Mesh(new THREE.IcosahedronGeometry(70, 1), insWire); insG.add(insCore);
  const insLab = makeLabel('INS ONLY', '#F3C04A', 28); insLab.setH(40); insLab.position.set(0, 105, 0); insG.add(insLab);
  insLab.material.transparent = true; insLab.material.opacity = 0;
  const ring = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 64), new THREE.MeshBasicMaterial({ color: C.lock, transparent: true, opacity: .8, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const est = new THREE.Mesh(new THREE.OctahedronGeometry(8), new THREE.MeshBasicMaterial({ color: C.lock, wireframe: true }));
  scene.add(est);
  const trail = new Float32Array(220 * 3); const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trail, 3).setUsage(THREE.DynamicDrawUsage)); const trailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: C.bone, transparent: true, opacity: .25 }));
  trailLine.frustumCulled = false; scene.add(trailLine);

  const ctl = orbit(view, cam, target, { az: 2.0, el: .3, dist: 1900, min: 600, max: 3600 });

  // ---------- state ----------
  const S = {
    shield: true, ins: true, baro: false, mag: false, vo: false, jammer: true,
    power: 10,           // jammer EIRP, dBW
    jdist: 3.5,          // km, from orbit centre
    t: 0, err: 2, drift: new THREE.Vector2(), noFixT: 0, hist: [], warp: 1, solution: 'GNSS'
  };
  const KM = 1 / 200;  // scene units to km (1 unit = 5 m)
  const ORBIT = 360, ALT = 300, SPEED = 30; // units, units, m/s

  const $ = s => root.querySelector(s);
  root.querySelectorAll('[data-sw]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.sw; S[k] = !S[k]; b.setAttribute('aria-pressed', S[k]);
  }));
  const rng = (k, fn) => { const el = $(`[data-r=${k}]`); if (!el) return; const o = el.parentElement.querySelector('output'); const go = () => { fn(+el.value); if (o) o.textContent = fmt[k](+el.value); }; el.addEventListener('input', go); go(); };
  const fmt = { power: v => v + ' dBW · ' + (10 ** (v / 10) >= 1000 ? (10 ** (v / 10) / 1000).toFixed(1) + ' kW' : Math.round(10 ** (v / 10)) + ' W'), jdist: v => v.toFixed(1) + ' km' };
  rng('power', v => S.power = v);
  rng('jdist', v => S.jdist = v);
  root.querySelectorAll('[data-warp]').forEach(b => b.addEventListener('click', () => {
    S.warp = +b.dataset.warp; root.querySelectorAll('[data-warp]').forEach(x => x.setAttribute('aria-pressed', x === b));
  }));

  // antenna gain (dB) toward a unit direction, in aircraft-local frame (y up)
  const JAM_DIR = new THREE.Vector3();
  const gain = (d, shield) => {
    const up = Math.max(0, d.y);
    let g = -6 + 9 * Math.sqrt(up) - (d.y < 0 ? 12 * -d.y : 0); // fixed patch antenna, falls off at the horizon and below
    if (shield && S.jammer) {
      const ang = Math.acos(Math.max(-1, Math.min(1, d.dot(JAM_DIR))));
      g -= 38 * Math.exp(-(ang * ang) / (2 * .16 * .16));    // anti-jam rejection toward the jammer (illustrative)
    }
    return g;
  };

  const spark = $('canvas.fhist'), sctx = spark.getContext('2d');
  const bars = $('.fsats');
  bars.innerHTML = SATS.map((_, i) => `<div><i></i><span>G${String(i + 1).padStart(2, '0')}</span></div>`).join('');
  const barEls = [...bars.children];

  const acPos = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  stage(view, cam, scene, (dt, now) => {
    const h = dt * S.warp; S.t += h; S.tick = (S.tick || 0) + 1;
    // aircraft on an orbit
    const a = S.t * SPEED / 5 / ORBIT;
    acPos.set(Math.cos(a) * ORBIT, ALT, Math.sin(a) * ORBIT);
    ac.position.copy(acPos);
    ac.rotation.set(0, -a - Math.PI, 0); ac.rotateX(-.22);
    ac.userData.prop.rotation.x += dt * 40;
    jam.position.set(S.jdist / KM, 0, 0);
    jam.visible = true;
    shells.forEach(s => {
      const ph = (now * .45 + s.userData.phase) % 1;
      s.visible = S.jammer; s.scale.setScalar(30 + ph * 900 * (.5 + (S.power + 10) / 80));
      s.material.opacity = .2 * (1 - ph) * (S.power + 10) / 50;
    });
    tip.material.color.set(S.jammer ? C.signal : 0x444444);
    veh.userData.face.material.color.set(S.jammer ? C.signal : 0x333333);
    // the jammer's panel antenna tracks the aircraft
    jhead.rotation.y = Math.atan2(-(acPos.z - jam.position.z), acPos.x - jam.position.x) - veh.rotation.y;

    // link budget: jammer power at the antenna vs the GNSS signal (-160 dBW)
    tmp.subVectors(jam.position.clone().setY(119), acPos);
    const dkm = tmp.length() * KM;
    JAM_DIR.copy(tmp).normalize();
    const fspl = 20 * Math.log10(Math.max(.05, dkm)) + 96.4;            // L1, 1575.42 MHz
    const jsRaw = S.power - fspl + 160;                                   // J/S, isotropic
    const jsAnt = jsRaw + gain(JAM_DIR, false);
    const jsEff = S.jammer ? jsRaw + gain(JAM_DIR, S.shield) : -99;
    let n = 0;
    SATS.forEach((s, i) => {
      const gs = gain(s.dir, S.shield) - gain(s.dir, false);                 // what the rejection costs this satellite
      const cn0 = 45 + Math.min(0, gs);
      const q = 10 ** (-cn0 / 10) + (S.jammer ? 10 ** (jsEff / 10) / 1.023e6 : 0);
      s.cn0 = -10 * Math.log10(q);
      s.lock = s.cn0 > 28;
      if (s.lock) n++;
      const la = s.line.geometry.attributes.position; la.setXYZ(1, acPos.x, acPos.y, acPos.z); la.needsUpdate = true;
      if (S.tick % 6 === 0) s.line.computeLineDistances();
      s.line.material.color.set(s.lock ? C.lock : C.signal);
      s.line.material.opacity = s.lock ? .75 : .18;
      s.m.material.color.set(s.lock ? C.lock : 0x5a2a1a);
      const pct = Math.max(0, Math.min(1, (s.cn0 - 20) / 30));
      barEls[i].firstChild.style.height = (pct * 100) + '%';
      barEls[i].classList.toggle('lost', !s.lock);
    });
    const fix = n >= 4;

    // navigation solution
    let sol, grow = 0;
    if (fix) { sol = S.ins ? 'GNSS + INS FUSED' : 'GNSS ONLY'; S.noFixT = 0; }
    else {
      S.noFixT += h;
      if (!S.ins && !S.vo) sol = 'NO SOLUTION';
      else if (S.ins) {
        sol = 'INS' + (S.vo ? ' + VISUAL ODOM' : '') + (S.baro ? ' + BARO' : '') + (S.mag ? ' + MAG' : '');
        // free inertial drift grows ~quadratically; aiding bounds it to slow linear growth
        const k = S.mag ? .6 : 1;
        grow = S.vo ? (.25 * k) : (.02 * k * S.noFixT);
      } else { sol = 'VISUAL ODOM ONLY'; grow = .9; }
    }
    const goal = fix ? (2 + 6 / n) * (S.ins ? .7 : 1) : null;
    if (sol === 'NO SOLUTION') S.err = Infinity;
    else if (fix) S.err = isFinite(S.err) ? S.err + (goal - S.err) * Math.min(1, h * 1.5) : goal;
    else S.err = (isFinite(S.err) ? S.err : 2) + grow * h;
    S.solution = sol;

    // drift direction wanders; marker shows where the aircraft THINKS it is
    S.drift.rotateAround(new THREE.Vector2(), (Math.sin(now * .3) * .4) * dt);
    if (S.drift.lengthSq() < .1) S.drift.set(1, 0);
    S.drift.normalize();
    const e = isFinite(S.err) ? S.err : 0, vis = Math.min(400, e / 5 * 1); // metres -> units
    est.visible = isFinite(S.err);
    est.position.set(acPos.x + S.drift.x * vis, ALT, acPos.z + S.drift.y * vis);
    est.rotation.y += dt * 2;
    const col = fix ? C.lock : sol === 'NO SOLUTION' ? C.signal : 0xf3c04a;
    est.material.color.set(col);
    ring.position.set(est.position.x, 2, est.position.z);
    const rr = Math.max(12, isFinite(S.err) ? S.err / 5 * 2 : 300);
    ring.scale.setScalar(Math.min(600, rr)); ring.material.color.set(col);

    // MX-SHIELD reception pattern around the antenna
    const P = patGeo.attributes.position.array, sc = 75;
    if (S.tick % 2 === 0) {
    for (let i = 0; i < P.length; i += 3) {
      tmp.set(patBase[i], patBase[i + 1], patBase[i + 2]);
      const g = gain(tmp, S.shield);
      const r = sc * Math.max(.04, 10 ** (g / 20));
      P[i] = tmp.x * r; P[i + 1] = tmp.y * r; P[i + 2] = tmp.z * r;
    }
    patGeo.attributes.position.needsUpdate = true;
    }
    pattern.position.copy(acPos).add(new THREE.Vector3(0, 18, 0));
    pattern.material.color.set(S.shield ? C.lock : C.mute);
    // shield overwhelmed (no fix): pattern fades out, INS takes over in yellow
    const insOn = !fix && S.ins;
    const k = Math.min(1, dt * 4);
    pattern.material.opacity += ((fix ? .22 : 0) - pattern.material.opacity) * k;
    pattern.visible = pattern.material.opacity > .01;
    insMat.opacity += ((insOn ? .9 : 0) - insMat.opacity) * k;
    insWire.opacity = insMat.opacity * .18; insLab.material.opacity = insMat.opacity;
    insG.visible = insMat.opacity > .01;
    insG.position.copy(acPos).add(new THREE.Vector3(0, 18, 0));
    insRings[0].rotation.z += dt * 1.6; insRings[1].rotation.z += dt * 1.1; insRings[2].rotation.x += dt * 1.3;
    insCore.rotation.y -= dt * .4;
    const pulse = 1 + Math.sin(now * 4) * .04; insG.scale.setScalar(pulse);
    rejLine.visible = S.shield && S.jammer && fix;
    { const ra = rejLine.geometry.attributes.position; ra.setXYZ(0, acPos.x, acPos.y, acPos.z); ra.setXYZ(1, jam.position.x, 119, jam.position.z); ra.needsUpdate = true; if (S.tick % 6 === 0) rejLine.computeLineDistances(); }

    // trail
    // ring buffer trail, no allocations
    trail.copyWithin(0, 3); trail[trail.length - 3] = acPos.x; trail[trail.length - 2] = acPos.y; trail[trail.length - 1] = acPos.z;
    if (!S.trailInit) { for (let q = 0; q < trail.length; q += 3) { trail[q] = acPos.x; trail[q + 1] = acPos.y; trail[q + 2] = acPos.z; } S.trailInit = true; }
    trailGeo.attributes.position.needsUpdate = true;

    // camera follows the orbit centre
    target.set(jam.position.x * .45, 180, 0);
    ctl.apply();

    // readouts (throttled)
    if (S.tick % 6) return;
    const set = (k, v) => { const el = root.querySelector(`[data-o=${k}]`); if (el) el.textContent = v; };
    set('js', S.jammer ? jsAnt.toFixed(0) + ' dB' : '—');
    set('jse', S.jammer ? (S.shield ? jsEff.toFixed(0) + ' dB' : 'off') : '—');
    set('sats', n + ' / 8');
    set('sol', sol);
    set('err', isFinite(S.err) ? (S.err < 10 ? S.err.toFixed(1) : Math.round(S.err)) + ' m' : 'LOST');
    set('dist', dkm.toFixed(1) + ' km');
    root.dataset.state = fix ? 'fix' : sol === 'NO SOLUTION' ? 'lost' : 'coast';
    S.hist.push(isFinite(S.err) ? S.err : 999); if (S.hist.length > 240) S.hist.shift();
    const w = spark.width = spark.clientWidth * 2, H = spark.height = spark.clientHeight * 2;
    sctx.clearRect(0, 0, w, H);
    const yOf = v => H - 6 - Math.log10(Math.max(1, Math.min(1000, v))) / 3 * (H - 12);
    sctx.strokeStyle = '#2A2C31'; sctx.lineWidth = 1; sctx.fillStyle = '#9A9DA3'; sctx.font = '18px JetBrains Mono, monospace';
    [1, 10, 100, 1000].forEach(v => { const y = yOf(v); sctx.beginPath(); sctx.moveTo(0, y); sctx.lineTo(w, y); sctx.stroke(); sctx.fillText(v + ' m', 4, y - 4); });
    sctx.lineWidth = 3; sctx.strokeStyle = fix ? '#7FD3A8' : '#F3C04A'; sctx.beginPath();
    S.hist.forEach((v, i) => { const x = i / 239 * w, y = yOf(v); i ? sctx.lineTo(x, y) : sctx.moveTo(x, y); });
    sctx.stroke();
  });
}
