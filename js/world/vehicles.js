// 公車、汽車與船隻
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, put, box, cyl, rod, bake, dyn, canvasTex, FONT, rng, clamp } from './util.js';
import { makePerson, POSE, rest } from './people.js';

export function buildVehicles(W) {
  const { scene, state, Q } = W, R = rng(8);
  const glassM = M(0x1d2c33, { roughness: 0.1, metalness: 0.5 }), tire = M(0x17181a), hub = M(0xb8bcbe);
  const headM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1cf, emissiveIntensity: 0.1 }), tailM = new THREE.MeshStandardMaterial({ color: 0x8a1712, emissive: 0xff2414, emissiveIntensity: 0.1 });
  W.tick.push(() => { headM.emissiveIntensity = 0.1 + state.night * 6; tailM.emissiveIntensity = 0.1 + state.night * 3; });
  const wheel = (p, x, z, r) => { const w = dyn(new THREE.Group()); w.position.set(x, r, z); put(w, cyl(r, r, 0.24, 20), tire, 0, 0, 0, 0, 0, Math.PI / 2); put(w, cyl(r * 0.55, r * 0.55, 0.26, 12), hub, 0, 0, 0, 0, 0, Math.PI / 2); put(w, box(0.27, r * 0.9, 0.07), tire, 0, 0, 0); bake(w); p.add(w); return w; };

  // 車頭朝 -z
  const car = (color, suv) => {
    const g = new THREE.Group(), h = suv ? 0.25 : 0;
    put(g, new RoundedBoxGeometry(1.76, 0.68, 4.3, 4, 0.2), M(color, { roughness: 0.3 }), 0, 0.68, 0); put(g, new RoundedBoxGeometry(1.52, 0.62 + h, suv ? 2.7 : 2.2, 4, 0.22), glassM, 0, 1.22 + h / 2, 0.2); put(g, new RoundedBoxGeometry(1.4, 0.09, suv ? 2.3 : 1.6, 2, 0.04), M(color, { roughness: 0.3 }), 0, 1.53 + h, 0.25);
    for (const s of [-1, 1]) { put(g, box(0.36, 0.14, 0.06), headM, s * 0.6, 0.78, -2.14); put(g, box(0.34, 0.14, 0.06), tailM, s * 0.62, 0.8, 2.14); put(g, box(0.18, 0.12, 0.1), M(color, { roughness: 0.3 }), s * 0.95, 1.08, -0.75); }
    put(g, box(0.5, 0.15, 0.03), M(0xffffff), 0, 0.55, -2.16);
    const ws = [[-0.8, -1.32], [0.8, -1.32], [-0.8, 1.32], [0.8, 1.32]].map(([x, z]) => wheel(g, x, z, 0.34)); return { g: bake(g), ws };
  };
  const cols = [0xc8321f, 0xf1efe9, 0x2b3338, 0x9aa3a8, 0x2a5d86, 0xe0b23c, 0x3f6b58];
  // 停車場
  for (let i = 0; i < 14; i++) if (R() < 0.72) for (const z of [-11, 17]) if (R() < 0.8) { const c = car(cols[Math.floor(R() * 7)], R() < 0.4); for (const w of c.ws) { w.userData.dyn = false; } bake(c.g); c.g.position.set(105.45 + i * 2.9, 1.24, z); c.g.rotation.y = R() < 0.5 ? 0 : Math.PI; scene.add(c.g); }

  // 道路行駛
  const movers = [];
  const cars = Q.high ? 6 : 3;
  for (let i = 0; i < cars; i++) { const c = car(cols[(i * 3) % 7], i % 2), south = i % 2 === 0; c.g.rotation.y = south ? Math.PI : 0; c.g.position.set(south ? 84 : 89.2, 1.26, -280 + i * 95); scene.add(c.g); movers.push({ ...c, d: south ? 1 : -1, v: 0, max: 8 + R() * 2.5, r: 0.34 }); W.addPick(c.g, { r: 1.8, y: 0.9, title: '行經車輛', sub: '海堤旁道路', text: '假日下午車流量大，請禮讓行人，也不要在路邊並排停車。', on: () => W.sfx('horn') }); }

  // 公車
  const bus = new THREE.Group(), LEN = 10.6;
  put(bus, new RoundedBoxGeometry(2.5, 2.65, LEN, 4, 0.16), M(0xf4f3ee, { roughness: 0.4 }), 0, 1.72, 0); put(bus, box(2.53, 0.6, LEN - 0.3), M(0x2f8f6b, { roughness: 0.4 }), 0, 0.85, 0); put(bus, box(2.54, 0.12, LEN - 0.3), M(0xf2b134), 0, 1.24, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (!(s > 0 && (i === 0 || i === 3))) put(bus, box(0.05, 1.05, 1.42), glassM, s * 1.25, 2.05, -4.1 + i * 1.63);
  put(bus, box(2.2, 1.35, 0.05), glassM, 0, 1.95, -LEN / 2 - 0.01); put(bus, box(2.1, 0.8, 0.05), glassM, 0, 2.15, LEN / 2 + 0.01); put(bus, new RoundedBoxGeometry(1.8, 0.3, 3.4, 2, 0.1), M(0xdcdad3), 0, 3.15, 1.6);
  for (const s of [-1, 1]) { put(bus, box(0.4, 0.2, 0.05), headM, s * 0.9, 0.85, -LEN / 2 - 0.02); put(bus, box(0.24, 0.4, 0.05), tailM, s * 1, 1.15, LEN / 2 + 0.02); rod(bus, [s * 1.25, 2.7, -5], [s * 1.5, 2.3, -5.35], 0.03, M(0x222222)); put(bus, box(0.12, 0.42, 0.22), M(0x222222), s * 1.5, 2.1, -5.35); }
  const led = (w, h, txt, size) => new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(w, h, g => { g.fillStyle = '#0a0a08'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb01f'; g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 3); }) });
  put(bus, new THREE.PlaneGeometry(2, 0.36), led(512, 92, '178 高美濕地', 66), 0, 2.82, -LEN / 2 - 0.03, 0, Math.PI); put(bus, new THREE.PlaneGeometry(2.3, 0.34), led(600, 88, '178 清水車站→高美濕地', 48), 1.275, 2.78, -2.4, 0, Math.PI / 2); put(bus, new THREE.PlaneGeometry(0.8, 0.36), led(200, 92, '178', 74), 0, 2.78, LEN / 2 + 0.04);
  const inside = new THREE.MeshStandardMaterial({ color: 0x2b2f31, emissive: 0xffe6b8, emissiveIntensity: 0.3 });
  const doors = [-4.1, 0.79].map(z => { put(bus, box(0.05, 2.1, 1.3), inside, 1.24, 1.5, z); return [-1, 1].map(s => { const d = dyn(new THREE.Group()); d.position.set(1.28, 1.5, z + s * 0.33); put(d, box(0.05, 2.1, 0.64), M(0x2f8f6b)); put(d, box(0.06, 1.5, 0.46), glassM, 0.004, 0.18, 0); bake(d); bus.add(d); return [d, z, s]; }); }).flat();
  const bw = [[-1.1, -3.3], [1.1, -3.3], [-1.1, 3], [1.1, 3]].map(([x, z]) => wheel(bus, x, z, 0.48)); bake(bus);
  bus.position.set(89.4, 1.26, 90); scene.add(bus);
  const B = { g: bus, ws: bw, d: -1, v: 7, max: 8.5, r: 0.48, wait: 0, bus: true }; movers.push(B);
  W.addPick(bus, { box: [2.8, 3.2, 10.8, 0, 1.7, 0], title: '178 路公車', sub: '清水車站－高美濕地', text: '到「高美濕地」站下車後，步行約 5 分鐘就到木棧道。上下車都要刷電子票證，實際班次請查台中公車動態。', on: () => W.sfx('horn') });
  // 駕駛
  const drv = makePerson({ shirt: 0x9cc4dd, pants: 0x27333c, hat: 'cap', sleeve: 1 }); rest(drv.J); POSE.ride(drv.J, 0); drv.g.rotation.y = Math.PI; drv.g.position.set(-0.55, 0.65, -4.3); bus.add(drv.g);

  W.tick.push(dt => {
    for (const m of movers) {
      const p = m.g.position; let tv = m.max;
      if (m.bus) {
        const dz = p.z - 5;
        if (m.wait > 0) { m.wait -= dt; tv = 0; if (m.wait <= 0) m.passed = true; } else if (!m.passed && dz > 0 && dz < 22) { tv = Math.max(0.5, dz * 0.42); if (dz < 0.25) { m.wait = 11; m.v = 0; tv = 0; W.near(p, 45) && W.sfx('door'); } }
        if (p.z < -200) m.passed = false;
        W.busEta = m.wait > 0 ? 0 : dz > 0 && !m.passed ? Math.max(1, dz / 45) : (dz + 560) / 45;
      }
      // 與同車道前車保持距離
      for (const q of movers) if (q !== m && q.d === m.d) { const gap = (q.g.position.z - p.z) * m.d; if (gap > 0 && gap < (q.bus || m.bus ? 16 : 11)) tv = Math.min(tv, gap < 9 ? 0 : q.v); }
      m.v += clamp(tv - m.v, -dt * 6, dt * 2.6); p.z += m.d * m.v * dt; for (const w of m.ws) w.rotation.x -= m.v * dt / m.r;
      if (p.z > 290) p.z = -290; if (p.z < -290) p.z = 290;
    }
    const open = B.wait > 1 && B.wait < 10.4 ? 1 : 0;
    for (const [d, z, s] of doors) { const to = z + s * (0.33 + open * 0.5); d.position.z += (to - d.position.z) * Math.min(1, dt * 4); d.position.x = 1.28 + Math.abs(d.position.z - z - s * 0.33) * 0.12; }
  });

  // 船隻
  const ship = new THREE.Group(); put(ship, box(96, 9, 15), M(0x7a2f28), 0, 2, 0); put(ship, box(10, 16, 13), M(0xf0eee6), 38, 14, 0); put(ship, box(5, 5, 5), M(0x2a5d86), 40, 24, 0);
  for (let x = 0; x < 6; x++) for (let y = 0; y < 3 + (x % 2); y++) for (let z = 0; z < 2; z++) put(ship, box(12, 3.4, 5.6), M([0x2a5d86, 0xc8562f, 0x3f7a5a, 0xd8b64a, 0x8a8f92][(x * 3 + y * 2 + z) % 5]), -40 + x * 12.6, 8.4 + y * 3.5, -3 + z * 6);
  bake(ship); ship.position.set(-820, 0, 160); ship.rotation.y = 1.3; scene.add(ship);
  const boats = [[-330, -120, 0], [-390, 60, 2]].map(([x, z, a]) => {
    const g = new THREE.Group(), hull = new THREE.Shape([[-5, 0], [-4.2, -1.4], [3.6, -1.4], [6, 0.7], [-5, 0.3]].map(p => new THREE.Vector2(...p)));
    put(g, new THREE.ExtrudeGeometry(hull, { depth: 2.8, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.4, bevelSegments: 2 }), M(0x2b66b1), 0, 1.2, -1.4); put(g, box(2.6, 2.1, 2.2), M(0xf4f2ec), -1.6, 2.5, 0); put(g, box(2.4, 0.7, 2.24), glassM, -1.5, 2.9, 0); rod(g, [0.6, 1.4, 0], [0.6, 6, 0], 0.07, M(0xeeeeee)); rod(g, [0.6, 5.6, 0], [5.6, 2, 0], 0.03, M(0x333333)); for (let i = 0; i < 5; i++) put(g, new THREE.SphereGeometry(0.16, 8, 6), headM, 0.6 + i, 5.5 - i * 0.72, 0);
    bake(g); g.scale.setScalar(1.5); scene.add(g); W.addPick(g, { r: 9, y: 2, title: '近海漁船', sub: '梧棲漁港', text: '梧棲漁港的漁船常在日落前後出入港，市場裡可以買到當天的漁獲。', on: () => W.sfx('horn') }); return { g, x, z, a };
  });
  W.tick.push((dt, t) => { ship.position.z = 160 - (t * 1.6) % 700; boats.forEach((b, i) => { const k = t * 0.018 + b.a; b.g.position.set(b.x + Math.cos(k) * 40, W.water.position.y - 0.2 + Math.sin(t * 1.1 + i) * 0.14, b.z + Math.sin(k) * 70); b.g.rotation.set(Math.sin(t * 0.9 + i) * 0.04, Math.atan2(-Math.cos(k) * 70, -Math.sin(k) * 40), Math.sin(t * 1.2 + i) * 0.03); }); });
}
