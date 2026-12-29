// 遊客與工作人員：由幾何模型組成，具有關節動畫與對話
import * as THREE from 'three';
import { M, put, box, cyl, ball, pill, rod, bake, dyn, walk, clamp } from './util.js';
import { PEOPLE_LINES } from '../data.js';

const SKIN = [0xe9b996, 0xdca57f, 0xc98d66, 0xf0c7a6];

export function makePerson(o) {
  const g = new THREE.Group(), J = {}, sk = M(o.skin ?? SKIN[0], { roughness: 0.65 }), sh = M(o.shirt), pt = M(o.pants), hr = M(o.hair ?? 0x221a17, { roughness: 0.55 });
  const body = dyn(new THREE.Group()); g.add(body); J.body = body;
  // 軀幹
  put(body, pill(0.155, 0.3, 5, 14), sh, 0, 1.18, 0).scale.set(1.18, 1, 0.78);
  put(body, pill(0.135, 0.08, 4, 14), pt, 0, 0.93, 0).scale.set(1.18, 1, 0.85);
  put(body, cyl(0.052, 0.06, 0.12, 10), sk, 0, 1.44, 0);
  put(body, new THREE.TorusGeometry(0.075, 0.018, 6, 14), sh, 0, 1.4, 0, Math.PI / 2);
  if (o.skirt) put(body, cyl(0.16, 0.3, 0.46, 16), pt, 0, 0.76, 0);
  // 頭部
  const head = dyn(new THREE.Group()); head.position.y = 1.57; body.add(head); J.head = head;
  put(head, ball(0.108, 18, 14), sk).scale.set(0.9, 1.14, 0.98);
  put(head, ball(0.017, 8, 6), sk, 0, -0.012, 0.108).scale.set(0.8, 1.3, 1);
  for (const s of [-1, 1]) {
    put(head, ball(0.021, 8, 6), sk, s * 0.1, -0.005, 0).scale.x = 0.5;
    put(head, ball(0.0135, 8, 6), M(0xffffff, { roughness: 0.3 }), s * 0.038, 0.016, 0.0925).scale.z = 0.5;
    put(head, ball(0.0085, 8, 6), M(0x1a1210, { roughness: 0.2 }), s * 0.038, 0.016, 0.0985).scale.z = 0.5;
    put(head, box(0.032, 0.006, 0.008), hr, s * 0.038, 0.045, 0.097, 0, 0, -s * 0.12);
  }
  put(head, box(0.036, 0.007, 0.006), M(0xb05a52), 0, -0.052, 0.094);
  put(head, new THREE.SphereGeometry(0.117, 18, 12, 0, 6.2832, 0, 1.75), hr, 0, 0.022, -0.016, -0.38).scale.set(0.96, 1.08, 1);
  if (o.long) put(head, pill(0.085, 0.16, 4, 12), hr, 0, -0.08, -0.06).scale.set(1.12, 1, 0.55);
  if (o.hat === 'sun') { put(head, cyl(0.21, 0.22, 0.012, 22), M(0xe6cf9e), 0, 0.075, 0); put(head, ball(0.118, 14, 10), M(0xe6cf9e), 0, 0.085, 0).scale.y = 0.72; put(head, cyl(0.119, 0.119, 0.025, 18), M(0x7a3b2b), 0, 0.09, 0); }
  if (o.hat === 'cap') { put(head, new THREE.SphereGeometry(0.121, 16, 10, 0, 6.2832, 0, 1.5), M(o.capC ?? 0x24516b), 0, 0.035, 0); put(head, box(0.14, 0.012, 0.11), M(o.capC ?? 0x24516b), 0, 0.045, 0.145, 0.12); }
  if (o.hat === 'bamboo') put(head, new THREE.ConeGeometry(0.25, 0.15, 18), M(0xd9b96f), 0, 0.13, 0);
  if (o.hat === 'helmet') put(head, ball(0.13, 14, 10), M(o.capC ?? 0xd9442e, { roughness: 0.35 }), 0, 0.05, -0.01).scale.set(0.95, 0.85, 1.15);
  if (o.pack) { put(body, pill(0.13, 0.18, 4, 10), M(o.pack), 0, 1.2, -0.2).scale.z = 0.7; }
  if (o.vest) put(body, pill(0.162, 0.2, 5, 14), M(o.vest), 0, 1.2, 0).scale.set(1.2, 1, 0.82);
  if (o.badge) put(body, box(0.07, 0.045, 0.01), M(0xffffff), 0.08, 1.28, 0.135);
  // 四肢
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    const ua = dyn(new THREE.Group()); ua.position.set(s * 0.205, 1.35, 0); body.add(ua);
    put(ua, pill(0.045, 0.2, 4, 10), sh, 0, -0.12, 0); const la = dyn(new THREE.Group()); la.position.y = -0.26; ua.add(la);
    put(la, pill(0.034, 0.18, 4, 10), o.sleeve ? sh : sk, 0, -0.11, 0); put(la, ball(0.042, 10, 8), sk, 0, -0.255, 0.008).scale.set(0.7, 1.15, 0.9);
    const ul = dyn(new THREE.Group()); ul.position.set(s * 0.088, 0.88, 0); body.add(ul);
    put(ul, pill(0.068, 0.3, 4, 10), o.skirt ? sk : pt, 0, -0.19, 0); const ll = dyn(new THREE.Group()); ll.position.y = -0.42; ul.add(ll);
    put(ll, pill(0.05, 0.28, 4, 10), o.shorts || o.skirt ? sk : pt, 0, -0.18, 0); put(ll, pill(0.046, 0.12, 4, 10), M(o.shoe ?? 0xf0efe9), 0, -0.415, 0.05, Math.PI / 2).scale.set(1, 1, 0.85);
    Object.assign(J, { ['ua' + k]: ua, ['la' + k]: la, ['ul' + k]: ul, ['ll' + k]: ll });
  }
  if (o.held) o.held(J, g);
  for (const j of Object.values(J)) bake(j);
  g.scale.setScalar(o.size ?? 1);
  return { g, J };
}

const rest = J => { for (const k of ['uaL', 'uaR', 'laL', 'laR', 'ulL', 'ulR', 'llL', 'llR']) J[k].rotation.set(0, 0, 0); J.uaL.rotation.z = -0.09; J.uaR.rotation.z = 0.09; J.laL.rotation.x = J.laR.rotation.x = -0.18; J.body.position.y = 0; J.body.rotation.set(0, 0, 0); };
const POSE = {
  idle(J, t) { J.body.rotation.y = Math.sin(t * 0.5) * 0.08; J.head.rotation.y = Math.sin(t * 0.37) * 0.45; J.uaL.rotation.x = Math.sin(t) * 0.04; },
  walk(J, t, s = 1) { const w = t * 5.4 * s, a = Math.sin(w); J.ulL.rotation.x = a * 0.5; J.ulR.rotation.x = -a * 0.5; J.llL.rotation.x = Math.max(0, -Math.cos(w)) * 0.75; J.llR.rotation.x = Math.max(0, Math.cos(w)) * 0.75; J.uaL.rotation.x = -a * 0.42; J.uaR.rotation.x = a * 0.42; J.laL.rotation.x = J.laR.rotation.x = -0.35; J.body.position.y = Math.abs(Math.cos(w)) * 0.03 - 0.015; J.head.rotation.y = Math.sin(t * 0.6) * 0.25; },
  photo(J, t) { J.uaL.rotation.set(-1.25, 0, 0.32); J.uaR.rotation.set(-1.25, 0, -0.32); J.laL.rotation.x = J.laR.rotation.x = -1.15; J.head.rotation.x = 0.06; J.body.rotation.y = Math.sin(t * 0.3) * 0.18; },
  tripod(J, t) { J.uaR.rotation.set(-0.95, 0, -0.2); J.laR.rotation.x = -0.75; J.uaL.rotation.x = -0.5; J.laL.rotation.x = -0.5; J.body.rotation.x = 0.1; J.head.rotation.x = 0.12 + Math.sin(t * 0.7) * 0.06; },
  point(J, t) { J.uaR.rotation.set(-1.35, 0, -0.25 + Math.sin(t * 0.8) * 0.18); J.laR.rotation.x = -0.1; J.head.rotation.y = -0.2 + Math.sin(t * 0.8) * 0.2; },
  squat(J, t) { J.body.position.y = -0.42; for (const k of ['L', 'R']) { J['ul' + k].rotation.x = -1.75; J['ll' + k].rotation.x = 2.05; } J.body.rotation.x = 0.28; J.uaR.rotation.x = -1 + Math.sin(t * 1.4) * 0.2; J.uaL.rotation.x = -0.8; J.ulL.rotation.x = J.ulR.rotation.x = -1.9; },
  ride(J, t, s = 1) { const w = t * 6 * s; J.body.rotation.x = 0.28; J.uaL.rotation.x = J.uaR.rotation.x = -1.2; for (const [k, p] of [['L', 0], ['R', Math.PI]]) { J['ul' + k].rotation.x = -1.35 + Math.sin(w + p) * 0.38; J['ll' + k].rotation.x = 1.25 + Math.cos(w + p) * 0.4; } },
  desk(J, t) { J.uaL.rotation.x = -0.75 + Math.sin(t * 3) * 0.05; J.uaR.rotation.x = -0.75 + Math.cos(t * 3.4) * 0.05; J.laL.rotation.x = J.laR.rotation.x = -0.75; J.head.rotation.x = 0.16; },
  wave(J, t) { J.uaR.rotation.set(0, 0, 2.65); J.laR.rotation.set(0, 0, 0.35 + Math.sin(t * 9) * 0.42); J.head.rotation.set(-0.05, 0, 0); }
};
export { POSE, rest };

export function buildPeople(W) {
  const { scene, Q } = W, folk = [];
  const NAME = { guide: '濕地解說員', ranger: '保護區巡守員', photo: '攝影愛好者', birder: '賞鳥人', mom: '帶孩子的媽媽', kid: '小朋友', couple: '情侶遊客', biker: '單車騎士', staff: '服務台人員', vendor: '攤車老闆', farmer: '在地瓜農', student: '調查隊學生' };
  const pick = (p, role) => W.addPick(p.g, { r: 0.75, y: 1, title: NAME[role], silent: true, on: () => { p.wave = 3.2; const L = PEOPLE_LINES[role]; p.i = ((p.i ?? -1) + 1) % L.length; W.talk(p.g, NAME[role], L[p.i], p.size); W.sfx('tap'); } });
  const stand = (role, opt, x, y, z, ry, pose) => { const p = { ...makePerson(opt), role, pose, ry, t: Math.random() * 9, size: opt.size ?? 1 }; p.g.position.set(x, y, z); p.g.rotation.y = ry; scene.add(p.g); folk.push(p); pick(p, role); return p; };
  const move = (role, opt, path, speed, u = 0, pose = 'walk') => { const p = { ...makePerson(opt), role, path, speed, u, dir: 1, pose, t: Math.random() * 9, size: opt.size ?? 1 }; scene.add(p.g); folk.push(p); pick(p, role); return p; };
  const cam = J => { const g = J.laR; put(g, box(0.13, 0.09, 0.07), M(0x1d1f22), 0.02, -0.3, 0.05); put(g, cyl(0.032, 0.036, 0.09, 12), M(0x2a2d31), 0.02, -0.38, 0.05); };
  const phone = J => put(J.laR, box(0.075, 0.012, 0.15), M(0x15181c, { roughness: 0.2 }), 0.02, -0.29, 0.03);
  const tripod = (x, y, z, ry, long) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    for (const a of [0.5, 2.6, 4.7]) rod(g, [0, 1.2, 0], [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], 0.016, M(0x23262a));
    put(g, box(0.14, 0.1, 0.09), M(0x17191c), 0, 1.3, 0); put(g, cyl(0.045, 0.04, long ? 0.42 : 0.16, 14), M(long ? 0xe6e3da : 0x2a2d31), 0, 1.3, long ? 0.24 : 0.12, Math.PI / 2); return bake(g);
  };
  const lane = off => (u, v) => { walk.getPointAt(clamp(u, 0, 1), v); const t = walk.getTangentAt(clamp(u, 0, 1)); v.x += -t.z * off; v.z += t.x * off; return v; };
  const line = (...pts) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.1); const f = (u, v) => c.getPointAt(clamp(u, 0, 1), v); f.len = c.getLength(); return f; };
  const wl = off => { const f = lane(off); f.len = walk.getLength(); return f; };

  // 工作人員
  stand('guide', { shirt: 0x2f7f86, pants: 0x4d4a3f, hat: 'sun', badge: 1, sleeve: 1, long: 1 }, 22, 2, -38.5, 0.35, 'point');
  stand('ranger', { shirt: 0x6b7a4a, pants: 0x3c4032, hat: 'cap', capC: 0x4d5a34, vest: 0xe8762c, badge: 1, sleeve: 1, skin: SKIN[2] }, 61, 4.02, -37, 1.4, 'idle');
  stand('ranger', { shirt: 0x6b7a4a, pants: 0x3c4032, hat: 'cap', capC: 0x4d5a34, vest: 0xe8762c, badge: 1, sleeve: 1, skin: SKIN[1] }, -126, 2, -35.4, 1.9, 'idle');
  stand('staff', { shirt: 0xf2f0ea, pants: 0x2b3a44, vest: 0x2f7f86, badge: 1, long: 1, sleeve: 1 }, 133.2, 1.48, 47.6, -Math.PI / 2, 'desk');
  stand('staff', { shirt: 0xf2f0ea, pants: 0x2b3a44, vest: 0x2f7f86, badge: 1, sleeve: 1, skin: SKIN[1] }, 127.5, 1.48, 64.5, -2, 'point');
  stand('vendor', { shirt: 0xd9442e, pants: 0x33302c, hat: 'cap', capC: 0xffffff, skin: SKIN[2] }, 101, 1.22, -37.4, -Math.PI / 2, 'desk');
  // 觀景平台
  stand('photo', { shirt: 0x3a3f46, pants: 0x55503f, hat: 'cap', capC: 0x1f2327, pack: 0x26313a, sleeve: 1 }, -134.6, 2, -43.4, -Math.PI / 2, 'tripod'); tripod(-135.4, 2, -43.4, -Math.PI / 2);
  stand('photo', { shirt: 0x7a4b3a, pants: 0x2f3338, hat: 'sun', long: 1, held: cam, skin: SKIN[3] }, -134.2, 2, -39.2, -1.4, 'photo');
  stand('couple', { shirt: 0xf0dcc0, pants: 0xc9604f, skirt: 1, long: 1, skin: SKIN[3], hat: 'sun' }, -132.6, 2, -36.2, -1.5, 'idle');
  stand('couple', { shirt: 0x496a8c, pants: 0xd8cbb0, shorts: 1 }, -132.9, 2, -35.6, -1.75, 'idle');
  // 生態觀察
  stand('birder', { shirt: 0x7f8456, pants: 0x55503c, hat: 'sun', pack: 0x3c4a34, sleeve: 1, skin: SKIN[1] }, -46.6, 2, -36.8, -0.9, 'tripod'); tripod(-47.1, 2, -36.2, -0.9, true);
  stand('kid', { shirt: 0xf2b134, pants: 0x3d6fa5, shorts: 1, size: 0.68, hat: 'cap', capC: 0xd9442e, skin: SKIN[3] }, -14.2, 2, -41.6, -0.3, 'squat');
  stand('mom', { shirt: 0xe79a93, pants: 0x40506b, long: 1, skin: SKIN[3], held: phone }, -12.7, 2, -42.2, -0.6, 'photo');
  stand('student', { shirt: 0x3d8a5f, pants: 0x3c4a55, hat: 'cap', capC: 0x3d8a5f, pack: 0x274b6d, sleeve: 1 }, 6, 2.02, -39.4, 2.6, 'point');
  stand('farmer', { shirt: 0xd8d3c4, pants: 0x4c5a66, hat: 'bamboo', skin: SKIN[2] }, 99, 1.22, -52, -1.2, 'idle');
  // 展廳與公車站
  stand('mom', { shirt: 0x6d8fb0, pants: 0x3a3f46, long: 1, hair: 0x4a2f22 }, 113, 1.48, 62.4, Math.PI / 2, 'point');
  stand('kid', { shirt: 0x6cb8a8, pants: 0x4b4f63, size: 0.72, long: 1, skirt: 1, skin: SKIN[3] }, 113.2, 1.48, 61.2, Math.PI / 2, 'idle');
  stand('couple', { shirt: 0xece7da, pants: 0x31404a, pack: 0xc8562f, held: phone }, 94.2, 1.24, 6.6, -Math.PI / 2, 'photo');
  // 行走的遊客
  const n = Q.high ? 1 : 0.6;
  move('couple', { shirt: 0xc8562f, pants: 0x2f3b4a, long: 1, skin: SKIN[3] }, wl(0.5), 0.95, 0.2);
  move('couple', { shirt: 0x31607a, pants: 0x6b624f, hat: 'cap', skin: SKIN[1] }, wl(-0.35), 0.95, 0.2);
  move('mom', { shirt: 0x8d6ca0, pants: 0x3a3f46, long: 1, hat: 'sun' }, wl(-0.7), 0.8, 0.55);
  if (n === 1) {
    move('photo', { shirt: 0x54605a, pants: 0x3a3630, pack: 0x1f2a30, held: cam }, wl(0.8), 1.1, 0.75);
    move('kid', { shirt: 0xe85a4f, pants: 0x3d4f6b, shorts: 1, size: 0.7 }, wl(0.3), 0.8, 0.56);
    move('farmer', { shirt: 0xb8c4c8, pants: 0x4a4a42, hat: 'sun', skin: SKIN[2] }, line([97, 1.22, -60], [97, 1.22, 36]), 1, 0.4);
    move('student', { shirt: 0x4c78a8, pants: 0x35383d, pack: 0xe8a33a, long: 1 }, line([60.4, 4.02, -34], [60.4, 4.02, 40], [60.8, 4.02, 80]), 1.15, 0.3);
    move('couple', { shirt: 0xdcc3a1, pants: 0x4b5d4a, hat: 'sun' }, line([60.6, 4.02, -140], [61, 4.02, -90], [60.8, 4.02, -48]), 1.05, 0.3);
  }
  // 單車騎士（經過景觀橋）
  const bikeM = [0xd9442e, 0x2f7f86, 0xf2b134];
  const ridePath = off => line([66 + off, 4.05, -210], [66 + off, 4.05, 85], [66 + off * 0.6, 4.08, 100], [66 + off, 4.05, 115], [66 + off, 4.05, 230]);
  [[1.1, 4.4, 0.35, 0xf0f0ea], [-1.1, 3.7, 0.62, 0x39617f], [1.1, 5, 0.12, 0xe8a33a]].slice(0, n === 1 ? 3 : 2).forEach(([off, sp, u, shirt], i) => {
    const p = move('biker', { shirt, pants: 0x25282d, shorts: 1, hat: 'helmet', capC: bikeM[i], skin: SKIN[i] }, ridePath(off), sp, u, 'ride');
    p.J.body.position.y = 0; const b = dyn(new THREE.Group()), f = M(bikeM[i], { roughness: 0.4 }), k = M(0x1c1d1f); p.seat = 0.16;
    p.wheels = [-0.52, 0.52].map(z => { const w = dyn(new THREE.Group()); w.position.set(0, 0.33, z); put(w, new THREE.TorusGeometry(0.31, 0.02, 7, 26), k, 0, 0, 0, 0, Math.PI / 2); for (let a = 0; a < 6; a++) rod(w, [0, 0, 0], [0, Math.sin(a * 1.047) * 0.3, Math.cos(a * 1.047) * 0.3], 0.004, M(0xbfc4c7), 4); bake(w); b.add(w); return w; });
    rod(b, [0, 0.33, -0.52], [0, 0.92, -0.2], 0.018, f); rod(b, [0, 0.33, -0.52], [0, 0.34, 0], 0.018, f); rod(b, [0, 0.34, 0], [0, 0.92, -0.2], 0.022, f); rod(b, [0, 0.34, 0], [0, 0.86, 0.38], 0.024, f); rod(b, [0, 0.86, -0.18], [0, 0.88, 0.38], 0.02, f); rod(b, [0, 0.33, 0.52], [0, 1.02, 0.36], 0.018, f); rod(b, [-0.24, 1.04, 0.38], [0.24, 1.04, 0.38], 0.014, k); put(b, box(0.12, 0.05, 0.24), k, 0, 0.95, -0.22); put(b, cyl(0.09, 0.09, 0.02, 16), k, 0.05, 0.34, 0, 0, 0, Math.PI / 2);
    bake(b); p.g.add(b);
  });

  const a = new THREE.Vector3(), b = new THREE.Vector3(), camP = W.camera.position;
  W.tick.push(dt => {
    for (const p of folk) {
      p.t += dt; rest(p.J);
      const far = p.g.position.distanceToSquared(camP) > 160 * 160;
      if (p.path) {
        const stop = p.wave > 0 && p.pose !== 'ride';
        if (!stop) { p.u += p.dir * p.speed * dt / p.path.len; if (p.u > 1 || p.u < 0) { p.dir *= -1; p.u = clamp(p.u, 0, 1); } }
        p.path(p.u, a); p.path(clamp(p.u + p.dir * 0.004, 0, 1), b); if (a.distanceToSquared(b) < 1e-7) { p.path(clamp(p.u - p.dir * 0.004, 0, 1), b); b.subVectors(a, b).add(a); }
        p.g.position.copy(a); p.ry = Math.atan2(b.x - a.x, b.z - a.z);
        if (p.wheels) { for (const w of p.wheels) w.rotation.x += p.speed * dt / 0.33; }
      }
      p.wave = Math.max(0, (p.wave ?? 0) - dt);
      let ry = p.ry;
      if (p.wave > 0 && p.pose !== 'ride') { ry = Math.atan2(camP.x - p.g.position.x, camP.z - p.g.position.z); POSE.wave(p.J, p.t); if (p.pose === 'squat') p.J.body.position.y = 0; }
      else if (!far) POSE[p.pose](p.J, p.t, p.path ? Math.min(1.3, p.speed) : 1);
      if (p.seat) p.J.body.position.y = p.seat;
      p.g.rotation.y += Math.atan2(Math.sin(ry - p.g.rotation.y), Math.cos(ry - p.g.rotation.y)) * Math.min(1, dt * 6);
    }
  });
  W.folk = folk;
}
