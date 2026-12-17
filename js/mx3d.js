/* Shared 3D helpers for the Maxbalk interactive sections (three.js, MIT licence). */
import * as THREE from './vendor/three.module.min.js';
export { THREE };

export const C = {
  void: 0x0a0a0b, graphite: 0x16171a, line: 0x2a2c31, bone: 0xedeae3,
  signal: 0xff5b1f, lock: 0x7fd3a8, mute: 0x9a9da3, violet: 0x6c60f0
};

/* Low-poly MX Raider: blended delta wing, slim fuselage, tip fins, pusher prop.
   Nose points along +X, up is +Y. Span about 1.2 units. */
export function makeRaider(scale = 1) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: .55, metalness: .1, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1d21, roughness: .6, flatShading: true });

  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .62, 4, 10), skin);
  fus.rotation.z = Math.PI / 2; fus.position.x = .08; g.add(fus);

  const wing = new THREE.Shape();
  wing.moveTo(.18, 0); wing.lineTo(-.28, .6); wing.lineTo(-.4, .6); wing.lineTo(-.32, 0);
  wing.lineTo(-.4, -.6); wing.lineTo(-.28, -.6); wing.closePath();
  const wg = new THREE.ExtrudeGeometry(wing, { depth: .025, bevelEnabled: true, bevelThickness: .008, bevelSize: .01, bevelSegments: 1 });
  wg.rotateX(Math.PI / 2); wg.translate(0, .012, 0);
  g.add(new THREE.Mesh(wg, skin));

  for (const s of [1, -1]) {
    const fin = new THREE.Shape();
    fin.moveTo(0, 0); fin.lineTo(-.14, 0); fin.lineTo(-.2, .16); fin.lineTo(-.12, .16); fin.closePath();
    const fg = new THREE.ExtrudeGeometry(fin, { depth: .012, bevelEnabled: false });
    const m = new THREE.Mesh(fg, dark);
    m.position.set(-.26, 0, .6 * s - .006); g.add(m);
  }
  const hub = new THREE.Mesh(new THREE.ConeGeometry(.04, .08, 10), dark);
  hub.rotation.z = Math.PI / 2; hub.position.x = -.36; g.add(hub);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(.01, .32, .03), dark);
  prop.position.x = -.4; g.add(prop);
  g.userData.prop = prop;
  g.scale.setScalar(scale);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function makeLabel(text, color = '#EDEAE3', size = 28) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  x.font = `700 ${size}px "JetBrains Mono", monospace`;
  const w = Math.ceil(x.measureText(text).width) + 24;
  c.width = w; c.height = size + 18;
  x.font = `700 ${size}px "JetBrains Mono", monospace`;
  x.fillStyle = 'rgba(10,10,11,.78)'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 12, c.height / 2 + 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.renderOrder = 10;
  s.userData.aspect = c.width / c.height;
  s.setH = h => s.scale.set(h * s.userData.aspect, h, 1);
  return s;
}

/* Renderer that sizes itself to its container, renders only while visible,
   and calls tick(dt, t) every frame. */
export function stage(el, camera, scene, tick) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  r.setClearColor(C.void);
  r.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(r.domElement);
  const fit = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(fit).observe(el); fit();
  let visible = false, raf = 0, last = 0;
  const loop = t => {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    tick(dt, t / 1000);
    r.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(loop); }
  }, { rootMargin: '100px' }).observe(el);
  return r;
}

/* Minimal orbit control: drag to rotate, wheel or pinch to zoom. */
export function orbit(dom, camera, target, opts = {}) {
  const st = { az: opts.az ?? .8, el: opts.el ?? .55, dist: opts.dist ?? 10, min: opts.min ?? 3, max: opts.max ?? 40 };
  const apply = () => {
    st.el = Math.max(.08, Math.min(1.45, st.el)); st.dist = Math.max(st.min, Math.min(st.max, st.dist));
    camera.position.set(target.x + st.dist * Math.cos(st.el) * Math.cos(st.az), target.y + st.dist * Math.sin(st.el), target.z + st.dist * Math.cos(st.el) * Math.sin(st.az));
    camera.lookAt(target);
  };
  let p = null, pinch = null, moved = 0;
  const pts = new Map();
  dom.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); p = { x: e.clientX, y: e.clientY }; moved = 0; });
  dom.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, e);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinch) { st.dist *= pinch / d; apply(); }
      pinch = d; return;
    }
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
    st.az += dx * .006; st.el += dy * .005; p = { x: e.clientX, y: e.clientY }; apply();
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) p = null; };
  dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
  dom.addEventListener('wheel', e => { e.preventDefault(); st.dist *= Math.exp(e.deltaY * .001); apply(); }, { passive: false });
  apply();
  return { st, apply, wasDrag: () => moved > 6 };
}
