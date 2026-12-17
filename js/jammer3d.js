/* Low-poly ground jamming vehicle: 6-wheel truck with a cab, a equipment shelter,
   a mast and a rotating panel antenna. Long axis along X, about 10 x 4 x 9 units at scale 1. */
import { THREE, C } from './mx3d.js';

export function makeJammer(scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0x3a3d35, roughness: .8, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: .9, flatShading: true });
  const panel = new THREE.MeshStandardMaterial({ color: 0x8a8d86, roughness: .5, metalness: .3, flatShading: true });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: .2, metalness: .6 });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };

  box(10, .5, 3.4, dark, 0, 1.2, 0);                       // chassis
  box(2.6, 2.4, 3.2, body, 3.7, 2.6, 0);                   // cab
  box(.1, 1, 2.6, glass, 5.02, 3.1, 0);                    // windscreen
  box(6.4, 2.8, 3.4, body, -1.4, 2.85, 0);                 // equipment shelter
  for (const z of [-1.2, 1.2]) box(4.6, .14, .14, dark, -1.4, 4.3, z);   // roof rails
  const wheelG = new THREE.CylinderGeometry(.75, .75, .55, 14); wheelG.rotateX(Math.PI / 2);
  for (const x of [3.6, -1.2, -3.2]) for (const z of [-1.55, 1.55]) { const w = new THREE.Mesh(wheelG, dark); w.position.set(x, .75, z); g.add(w); }

  // mast and rotating antenna head
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.18, .26, 4.2, 8), panel); mast.position.set(-2.6, 6.3, 0); g.add(mast);
  const head = new THREE.Group(); head.position.set(-2.6, 8.5, 0); g.add(head);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(.3, 2.2, 3.6), panel); plate.position.x = .35; head.add(plate);
  const face = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.9, 3.3), new THREE.MeshBasicMaterial({ color: C.signal })); face.position.x = .53; head.add(face);
  const back = new THREE.Mesh(new THREE.BoxGeometry(.6, .7, .7), dark); head.add(back);
  // whip antennas and a small dish on the shelter
  for (const [x, z] of [[.8, -1.3], [.8, 1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 3, 5), dark); w.position.set(x, 5.7, z); g.add(w); }
  const dish = new THREE.Mesh(new THREE.SphereGeometry(.8, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2.6), panel);
  dish.rotation.z = Math.PI / 2.4; dish.position.set(-4, 4.9, 0); g.add(dish);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: C.signal })); beacon.position.set(-2.6, 9.9, 0); g.add(beacon);

  g.userData.head = head; g.userData.face = face; g.userData.beacon = beacon;
  g.userData.top = 9.9;
  g.scale.setScalar(scale);
  return g;
}
