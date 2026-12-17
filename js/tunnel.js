/* Maxbalk digital wind tunnel
   2D lattice-Boltzmann (D2Q9, BGK) flow solver running in the browser.
   Low Reynolds number and two-dimensional: illustrative, not a design tool. */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EX = [0, 1, 0, -1, 0, 1, -1, -1, 1];
  const EY = [0, 0, 1, 0, -1, 1, 1, -1, -1];
  const W = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
  const OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6];

  // colour ramps: void → indigo → violet → bone → signal
  const ramp = (stops) => {
    const lut = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const t = i / 255 * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(t)), f = t - k;
      for (let c = 0; c < 3; c++) lut[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f;
    }
    return lut;
  };
  const SPEED = ramp([[10, 10, 11], [34, 28, 92], [108, 96, 240], [237, 234, 227], [255, 91, 31]]);
  const DIVERGE = ramp([[108, 96, 240], [34, 28, 92], [10, 10, 11], [120, 40, 12], [255, 91, 31]]);

  // shapes, in chord coordinates (x 0..1 along chord), tested per cell
  const naca = (m, p, t) => (x, y) => {
    if (x < 0 || x > 1) return false;
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = m === 0 ? 0 : x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * ((1 - 2 * p) + 2 * p * x - x * x);
    return Math.abs(y - yc) <= yt;
  };
  const nacaOutline = (m, p, t) => {
    const up = [], lo = [];
    for (let n = 0; n <= 60; n++) {
      const x = (1 - Math.cos(Math.PI * n / 60)) / 2;
      const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
      const yc = x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * ((1 - 2 * p) + 2 * p * x - x * x);
      up.push([x, yc + yt]); lo.unshift([x, yc - yt]);
    }
    return up.concat(lo);
  };
  // NACA 2412: 2% camber at 40% chord, 12% thick. The section used on Maxbalk wings.
  const SHAPES = {
    n2412: { label: 'NACA 2412', test: naca(0.02, 0.4, 0.12), outline: nacaOutline(0.02, 0.4, 0.12), chord: .3, x0: .2, aoa: 4 }
  };

  class Tunnel {
    constructor(root) {
      this.root = root;
      this.compact = root.hasAttribute('data-compact'); root._tunnel = this;
      this.cv = root.querySelector('canvas.field');
      this.ov = root.querySelector('canvas.smoke');
      this.ctx = this.cv.getContext('2d');
      this.octx = this.ov.getContext('2d');
      this.mode = 'smoke'; this.shape = 'n2412';
      this.u0 = 0.1; this.aoa = 4; this.nu = 0.016;
      this.bodyCv = document.createElement('canvas'); this.bodyCv.className = 'body'; this.bodyCv.setAttribute('aria-hidden', 'true');
      this.ov.before(this.bodyCv); this.bctx = this.bodyCv.getContext('2d');
      this.playing = !reduce; this.visible = false;
      this.hist = [];
      this.setup();
      this.bind();
      new ResizeObserver(() => this.resizeOverlay()).observe(this.ov);
      new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.loop(); }).observe(root);
    }
    setup() {
      const wide = this.root.clientWidth;
      this.NX = this.compact ? 340 : wide < 700 ? 300 : 560;
      const st = this.root.querySelector('.stage'), ratio = (st.clientHeight / Math.max(1, st.clientWidth)) || .4;
      this.NY = Math.max(60, Math.round(this.NX * Math.min(.7, ratio)));
      const N = this.NX * this.NY;
      this.f = new Float32Array(9 * N); this.g = new Float32Array(9 * N);
      this.rho = new Float32Array(N); this.ux = new Float32Array(N); this.uy = new Float32Array(N);
      this.solid = new Uint8Array(N); this.nb = new Int32Array(9 * N);
      this.cv.width = this.NX; this.cv.height = this.NY;
      this.img = this.ctx.createImageData(this.NX, this.NY);
      for (let i = 0; i < N; i++) this.equil(i, 1, this.u0, 0, this.f);
      this.buildMask();
      this.parts = []; this.seed();
      this.fx = 0; this.fy = 0; this.steps = 0; this.hist = [];
      this.resizeOverlay();
    }
    equil(i, r, ux, uy, arr) {
      const usq = 1.5 * (ux * ux + uy * uy);
      for (let k = 0; k < 9; k++) {
        const eu = 3 * (EX[k] * ux + EY[k] * uy);
        arr[k * this.NX * this.NY + i] = W[k] * r * (1 + eu + 0.5 * eu * eu - usq);
      }
    }
    frame() {
      const sh = SHAPES[this.shape], NX = this.NX;
      const chord = NX * sh.chord, x0 = NX * (sh.x0 || .22), cy = this.NY * .5;
      const a = (sh.fixed ? 0 : this.aoa) * Math.PI / 180;
      return { sh, chord, x0, cy, pivot: x0 + chord * .25, ca: Math.cos(a), sa: Math.sin(a) };
    }
    buildMask() {
      const { NX, NY } = this, N = NX * NY, { sh, chord, cy, pivot, ca, sa } = this.frame();
      const was = this.solid.slice();
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
        // rotate the cell into the chord frame (nose-up positive), screen y points down
        const dx = x + .5 - pivot, dy = -(y + .5 - cy);
        const rx = dx * ca - dy * sa, ry = dx * sa + dy * ca;
        const i = y * NX + x;
        this.solid[i] = sh.test((rx + chord * .25) / chord, ry / chord) ? 1 : 0;
        if (was[i] && !this.solid[i]) this.equil(i, 1, this.u0 * .3, 0, this.f);
      }
      // pull-streaming table: where each population comes from (-1 = bounce off the body)
      const nb = this.nb, solid = this.solid;
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
        const i = y * NX + x;
        for (let k = 0; k < 9; k++) {
          let sx = x - EX[k], sy = y - EY[k];
          if (sx < 0 || sx >= NX || sy < 0 || sy >= NY) { nb[k * N + i] = i; continue; }
          const j = sy * NX + sx;
          nb[k * N + i] = solid[j] ? -1 : j;
        }
      }
      this.chordCells = chord;
      this.drawBody();
    }
    drawBody() {
      const c = this.bodyCv, r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (!r.width) return;
      c.width = r.width * dpr; c.height = r.height * dpr;
      const x = this.bctx, s = c.width / this.NX, sy = c.height / this.NY, { sh, chord, cy, pivot, ca, sa } = this.frame();
      x.clearRect(0, 0, c.width, c.height);
      x.beginPath();
      sh.outline.forEach(([u, v], n) => {
        // chord frame -> grid (inverse of the mask rotation)
        const rx = u * chord - chord * .25, ry = v * chord;
        const dx = rx * ca + ry * sa, dy = -rx * sa + ry * ca;
        const gx = (pivot + dx) * s, gy = (cy - dy) * sy;
        n ? x.lineTo(gx, gy) : x.moveTo(gx, gy);
      });
      x.closePath();
      const g = x.createLinearGradient(0, (cy - chord * .1) * sy, 0, (cy + chord * .1) * sy);
      g.addColorStop(0, '#F4F1EA'); g.addColorStop(1, '#BDB9B0');
      x.fillStyle = g; x.fill();
      x.lineWidth = Math.max(1, dpr); x.strokeStyle = 'rgba(10,10,11,.5)'; x.stroke();
    }
    step() {
      const { NX, NY, f, g, solid, rho, ux, uy, nb } = this, N = NX * NY;
      const om = 1 / (3 * Math.max(this.nu, .008) + 0.5), u0 = this.u0;
      const o1 = 1 * N; const o2 = 2 * N; const o3 = 3 * N; const o4 = 4 * N; const o5 = 5 * N; const o6 = 6 * N; const o7 = 7 * N; const o8 = 8 * N;
      let Fx = 0, Fy = 0;
      for (let i = 0; i < N; i++) {
        if (solid[i]) continue;
        let j;
        const v0 = f[i];
        j = nb[o1 + i]; let v1; if (j < 0) { v1 = f[o3 + i]; Fx -= 2 * v1; } else v1 = f[o1 + j];
        j = nb[o2 + i]; let v2; if (j < 0) { v2 = f[o4 + i]; Fy -= 2 * v2; } else v2 = f[o2 + j];
        j = nb[o3 + i]; let v3; if (j < 0) { v3 = f[o1 + i]; Fx += 2 * v3; } else v3 = f[o3 + j];
        j = nb[o4 + i]; let v4; if (j < 0) { v4 = f[o2 + i]; Fy += 2 * v4; } else v4 = f[o4 + j];
        j = nb[o5 + i]; let v5; if (j < 0) { v5 = f[o7 + i]; Fx -= 2 * v5; Fy -= 2 * v5; } else v5 = f[o5 + j];
        j = nb[o6 + i]; let v6; if (j < 0) { v6 = f[o8 + i]; Fx += 2 * v6; Fy -= 2 * v6; } else v6 = f[o6 + j];
        j = nb[o7 + i]; let v7; if (j < 0) { v7 = f[o5 + i]; Fx += 2 * v7; Fy += 2 * v7; } else v7 = f[o7 + j];
        j = nb[o8 + i]; let v8; if (j < 0) { v8 = f[o6 + i]; Fx -= 2 * v8; Fy += 2 * v8; } else v8 = f[o8 + j];
        const r = v0 + v1 + v2 + v3 + v4 + v5 + v6 + v7 + v8;
        const vx = (v1 - v3 + v5 - v6 - v7 + v8) / r, vy = (v2 - v4 + v5 + v6 - v7 - v8) / r;
        rho[i] = r; ux[i] = vx; uy[i] = vy;
        const usq = 1.5 * (vx * vx + vy * vy), a = om * r;
        g[i] = v0 + a * 4/9 * (1 - usq) - om * v0;
        { const e = 3 * (vx); g[o1 + i] = v1 + a * 1/9 * (1 + e + .5 * e * e - usq) - om * v1; }
        { const e = 3 * (vy); g[o2 + i] = v2 + a * 1/9 * (1 + e + .5 * e * e - usq) - om * v2; }
        { const e = 3 * (-vx); g[o3 + i] = v3 + a * 1/9 * (1 + e + .5 * e * e - usq) - om * v3; }
        { const e = 3 * (-vy); g[o4 + i] = v4 + a * 1/9 * (1 + e + .5 * e * e - usq) - om * v4; }
        { const e = 3 * (vx + vy); g[o5 + i] = v5 + a * 1/36 * (1 + e + .5 * e * e - usq) - om * v5; }
        { const e = 3 * (-vx + vy); g[o6 + i] = v6 + a * 1/36 * (1 + e + .5 * e * e - usq) - om * v6; }
        { const e = 3 * (-vx - vy); g[o7 + i] = v7 + a * 1/36 * (1 + e + .5 * e * e - usq) - om * v7; }
        { const e = 3 * (vx - vy); g[o8 + i] = v8 + a * 1/36 * (1 + e + .5 * e * e - usq) - om * v8; }
      }
      this.f = g; this.g = f;
      // far field: uniform flow on inlet, top and bottom; zero-gradient outlet
      for (let y = 0; y < NY; y++) {
        this.equil(y * NX, 1, u0, 0, this.f);
        for (let k = 0; k < 9; k++) this.f[k * N + y * NX + NX - 1] = this.f[k * N + y * NX + NX - 2];
      }
      for (let x = 0; x < NX; x++) { this.equil(x, 1, u0, 0, this.f); this.equil((NY - 1) * NX + x, 1, u0, 0, this.f); }
      const a = .02;
      this.fx = this.fx * (1 - a) + Fx * a; this.fy = this.fy * (1 - a) + Fy * a;
      this.steps++;
    }
    coeffs() {
      const q = 0.5 * this.u0 * this.u0 * this.chordCells;
      // forces are in grid axes (x downstream, y down); lift is up and normal to the flow
      return { cl: -this.fy / q, cd: this.fx / q, re: this.u0 * this.chordCells / this.nu };
    }
    sample(arr, x, y) {
      const { NX, NY } = this;
      x = Math.max(0, Math.min(NX - 1.001, x)); y = Math.max(0, Math.min(NY - 1.001, y));
      const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * NX + x0;
      return (arr[i] * (1 - fx) + arr[i + 1] * fx) * (1 - fy) + (arr[i + NX] * (1 - fx) + arr[i + NX + 1] * fx) * fy;
    }
    renderField() {
      const { NX, NY, ux, uy, rho, solid } = this, d = this.img.data, u0 = this.u0;
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
        const i = y * NX + x, o = i * 4;
        if (solid[i]) { d[o] = 10; d[o + 1] = 10; d[o + 2] = 11; d[o + 3] = 255; continue; }
        let t;
        if (this.mode === 'speed') t = Math.min(1, Math.hypot(ux[i], uy[i]) / (u0 * 1.9));
        else if (this.mode === 'vort') {
          const xl = x > 0 ? i - 1 : i, xr = x < NX - 1 ? i + 1 : i, yu = y > 0 ? i - NX : i, yd = y < NY - 1 ? i + NX : i;
          const w = (uy[xr] - uy[xl]) - (ux[yd] - ux[yu]);
          t = Math.max(0, Math.min(1, .5 + w / (u0 * .5)));
        } else if (this.mode === 'press') t = Math.max(0, Math.min(1, .5 + (rho[i] - 1) / (u0 * u0 * 2)));
        else t = Math.min(1, Math.hypot(ux[i], uy[i]) / (u0 * 1.9)) * .32;
        const lut = this.mode === 'vort' || this.mode === 'press' ? DIVERGE : SPEED, c = (t * 255) | 0;
        d[o] = lut[c * 3]; d[o + 1] = lut[c * 3 + 1]; d[o + 2] = lut[c * 3 + 2]; d[o + 3] = 255;
      }
      this.ctx.putImageData(this.img, 0, 0);
    }
    resizeOverlay() {
      const r = this.ov.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      this.ov.width = Math.max(1, r.width * dpr); this.ov.height = Math.max(1, r.height * dpr);
      this.sx = this.ov.width / this.NX; this.sy = this.ov.height / this.NY;
      this.drawBody && this.bodyCv && this.drawBody();
    }
    seed() {
      // fill the tunnel with tracers so streaks show at once instead of growing from the inlet
      const { NX, NY } = this, rows = this.compact ? 12 : 21;
      this.parts = [];
      for (let r = 0; r < rows; r++) for (let x = 1; x < NX - 2; x += 1.5) {
        const y = NY * (.08 + .84 * r / (rows - 1)), i = (y | 0) * NX + (x | 0);
        if (!this.solid[i]) this.parts.push({ x, y, px: x, py: y, age: 0 });
      }
    }
    smoke(n) {
      const { NY } = this, rows = this.compact ? 12 : 21;
      for (let r = 0; r < rows; r++) {
        const y = NY * (.08 + .84 * r / (rows - 1));
        if (Math.random() < n) this.parts.push({ x: 1, y: y + (Math.random() - .5) * .6, px: 1, py: y, age: 0 });
      }
      if (this.parts.length > 9000) this.parts.splice(0, this.parts.length - 9000);
    }
    advect(stepsDone) {
      const o = this.octx, sx = this.sx, sy = this.sy;
      o.globalCompositeOperation = 'destination-out';
      o.fillStyle = `rgba(0,0,0,${this.mode === 'smoke' ? .09 : .2})`;
      o.fillRect(0, 0, this.ov.width, this.ov.height);
      o.globalCompositeOperation = 'lighter';
      o.lineWidth = Math.max(1.2, sx * .42); o.lineCap = 'round';
      o.strokeStyle = this.mode === 'smoke' ? 'rgba(190,182,255,.42)' : 'rgba(237,234,227,.35)';
      o.beginPath();
      const keep = [];
      for (const p of this.parts) {
        p.px = p.x; p.py = p.y;
        const vx = this.sample(this.ux, p.x, p.y), vy = this.sample(this.uy, p.x, p.y);
        const k = Math.max(stepsDone, 4) * 2.5;   // visual tracer runs faster than the lattice so streaks span the tunnel
        p.x += vx * k; p.y += vy * k; p.age++;
        if (vx * vx + vy * vy < this.u0 * this.u0 * .04) continue;   // stalled in the boundary layer: drop it
        const i = (p.y | 0) * this.NX + (p.x | 0);
        if (p.x < this.NX - 1 && p.y > 0 && p.y < this.NY - 1 && !this.solid[i] && p.age < 1400) {
          o.moveTo(p.px * sx, p.py * sy); o.lineTo(p.x * sx, p.y * sy); keep.push(p);
        }
      }
      o.stroke();
      this.parts = keep;
    }
    readouts() {
      const c = this.coeffs(), R = k => this.root.querySelector(`[data-t=${k}]`);
      const set = (k, v) => { const el = R(k); if (el) el.textContent = v; };
      const ok = Number.isFinite(c.cl);
      set('cl', ok ? c.cl.toFixed(2) : '–'); set('cd', ok ? c.cd.toFixed(3) : '–');
      set('ld', ok && Math.abs(c.cd) > 1e-3 ? (c.cl / c.cd).toFixed(1) : '–');
      set('re', Math.round(c.re / 10) * 10);
      set('aoa', SHAPES[this.shape].fixed ? '—' : this.aoa + '°');
      const chart = this.root.querySelector('canvas.hist');
      if (!chart || this.steps % 4) return;
      this.hist.push([c.cl, c.cd]); if (this.hist.length > 160) this.hist.shift();
      const x = chart.getContext('2d'), w = chart.width = chart.clientWidth * 2, h = chart.height = chart.clientHeight * 2;
      x.clearRect(0, 0, w, h);
      x.strokeStyle = '#2A2C31'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
      const draw = (idx, col, scale) => {
        x.strokeStyle = col; x.lineWidth = 3; x.beginPath();
        this.hist.forEach((v, n) => { const px = n / 159 * w, py = h / 2 - Math.max(-1, Math.min(1, v[idx] / scale)) * h * .45; n ? x.lineTo(px, py) : x.moveTo(px, py); });
        x.stroke();
      };
      draw(1, '#9A9DA3', 2); draw(0, '#FF5B1F', 2);
    }
    loop() {
      if (this.raf) return;
      const tick = () => {
        this.raf = null;
        if (!this.visible) return;
        let done = 0;
        if (this.playing) {
          const t0 = performance.now(), budget = this.compact ? 8 : 13;
          while (performance.now() - t0 < budget && done < 20) { this.step(); done++; }
          if (!Number.isFinite(this.fx)) { this.setup(); return this.loop(); }   // recover from an unstable setting
          this.smoke(this.mode === 'smoke' ? .9 : .35);
        }
        this.renderField();
        this.advect(done);
        this.readouts();
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }
    bind() {
      const q = s => this.root.querySelector(s);
      const on = (s, ev, fn) => { const el = q(s); if (el) el.addEventListener(ev, fn); };
      const seg = (attr, fn) => this.root.querySelectorAll(`[${attr}]`).forEach(b => b.addEventListener('click', () => {
        this.root.querySelectorAll(`[${attr}]`).forEach(x => x.setAttribute('aria-pressed', x === b));
        fn(b.getAttribute(attr));
      }));
      seg('data-view', v => { this.mode = v; this.octx.clearRect(0, 0, this.ov.width, this.ov.height); });
      seg('data-shape', v => { this.shape = v; this.syncAoa(); this.buildMask(); this.seed(); this.hist = []; q('.aoa-row') && q('.aoa-row').toggleAttribute('hidden', !!SHAPES[v].fixed); });
      const range = (sel, fn, fmt) => on(sel, 'input', e => { fn(+e.target.value); const o = e.target.parentElement.querySelector('output'); if (o) o.textContent = fmt(+e.target.value); });
      range('[data-k=aoa]', v => { this.aoa = v; this.buildMask(); }, v => v + '°');
      range('[data-k=speed]', v => { this.u0 = v / 1000; }, v => v + '%');
      range('[data-k=visc]', v => { this.nu = v / 1000; }, v => (v / 1000).toFixed(3));
      on('[data-k=play]', 'click', e => { this.playing = !this.playing; e.currentTarget.textContent = this.playing ? '❚❚' : '▶'; e.currentTarget.setAttribute('aria-label', this.playing ? 'Pause' : 'Play'); });
      on('[data-k=reset]', 'click', () => { this.setup(); this.octx.clearRect(0, 0, this.ov.width, this.ov.height); });
      // stir the air with a pointer
      let last = null;
      this.ov.addEventListener('pointerdown', e => { last = this.toGrid(e); this.ov.setPointerCapture(e.pointerId); });
      this.ov.addEventListener('pointermove', e => {
        if (!last) return;
        const p = this.toGrid(e), dx = p.x - last.x, dy = p.y - last.y;
        this.push(p.x, p.y, dx, dy); last = p;
      });
      const up = () => { last = null; };
      this.ov.addEventListener('pointerup', up); this.ov.addEventListener('pointercancel', up);
    }
    syncAoa() {
      const sh = SHAPES[this.shape], a = sh.aoa ?? 6, el = this.root.querySelector('[data-k=aoa]');
      this.aoa = a;
      if (el) { el.value = a; const o = el.parentElement.querySelector('output'); if (o) o.textContent = a + '°'; }
    }
    toGrid(e) { const r = this.ov.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * this.NX, y: (e.clientY - r.top) / r.height * this.NY }; }
    push(cx, cy, dx, dy) {
      const { NX, NY } = this, R = 5, s = .02;
      const vx = Math.max(-.12, Math.min(.12, dx * s)), vy = Math.max(-.12, Math.min(.12, dy * s));
      for (let y = Math.max(1, cy - R | 0); y < Math.min(NY - 1, cy + R); y++) for (let x = Math.max(1, cx - R | 0); x < Math.min(NX - 1, cx + R); x++) {
        const i = y * NX + x;
        if (this.solid[i] || (x - cx) ** 2 + (y - cy) ** 2 > R * R) continue;
        this.equil(i, this.rho[i] || 1, (this.ux[i] + vx) * .5 + vx * .5, (this.uy[i] + vy) * .5 + vy * .5, this.f);
      }
    }
  }
  document.querySelectorAll('.tunnel').forEach(el => new Tunnel(el));
}
