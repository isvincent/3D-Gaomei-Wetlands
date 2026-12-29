// 海堤、木棧道、燈塔、遊客中心、景觀橋、風車、道路與聚落
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, glow, put, box, cyl, ball, rod, bake, dyn, canvasTex, FONT, rng, noise, groundH, walk, clamp, roundRect } from './util.js';

const wood = 0x9a7a58, woodD = 0x6f5640, conc = 0xb9b5ab, white = 0xf4f2ec, steel = 0x8d979c, red = 0xc8321f;

/** 文字告示牌貼圖 */
export function signTex(title, lines, o = {}) {
  const w = o.w ?? 512, h = o.h ?? 320;
  return canvasTex(w, h, g => {
    g.fillStyle = o.bg ?? '#14505a'; g.fillRect(0, 0, w, h);
    g.fillStyle = o.fg ?? '#fff'; g.textBaseline = 'top'; g.font = `900 ${o.ts ?? 54}px ${FONT}`; g.fillText(title, 30, 26);
    g.font = `500 ${o.ls ?? 30}px ${FONT}`; lines.forEach((l, i) => g.fillText(l, 30, (o.ts ?? 54) + 52 + i * (o.ls ?? 30) * 1.45));
  });
}
function board(parent, tex, w, h, x, y, z, ry, posts = true) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  put(g, box(w + 0.12, h + 0.12, 0.07), M(0x3d4a4c), 0, 1.1 + h / 2, 0);
  put(g, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }), 0, 1.1 + h / 2, 0.04);
  if (posts) for (const s of [-1, 1]) put(g, cyl(0.045, 0.045, 1.15, 8), M(0x3d4a4c), s * w * 0.4, 0.55, 0);
  return g;
}

export function buildBuildings(W) {
  const { scene, state, Q } = W, R = rng(31);
  const G = new THREE.Group(); scene.add(G);   // 靜態物件，最後一次合併
  W.G = G;

  // ── 海堤（在排水道處斷開，由景觀橋銜接）──
  const prof = new THREE.Shape([[45, -1.4], [58, 4], [70, 4], [79, 1.1], [79, -2], [45, -2]].map(p => new THREE.Vector2(...p)));
  const concT = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#b7b2a6'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 4200; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '70,66,58' : '225,221,210'},${R() * 0.13})`; g.fillRect(R() * w, R() * w, 1 + R() * 4, 1 + R() * 4); }
    g.strokeStyle = 'rgba(75,70,62,.55)'; g.lineWidth = 2; for (const k of [0, 128]) { g.strokeRect(k, 0, 128, 256); g.strokeRect(0, k, 256, 128); }
  }, { repeat: [0.16, 0.16] });
  const concM = new THREE.MeshStandardMaterial({ map: concT, roughness: 0.92 });
  for (const [a, b] of [[-320, 91], [109, 320]]) {
    const g = new THREE.ExtrudeGeometry(prof, { depth: b - a, bevelEnabled: false });
    put(G, g, concM, 0, 0, a).castShadow = false;
  }
  for (const [a, b] of [[-320, 88], [112, 320]]) {
    const L = b - a, z = (a + b) / 2;
    put(G, box(4.4, 0.03, L), M(0x7d4438, { roughness: 0.95 }), 66, 4.02, z);
    for (const x of [63.75, 68.25]) put(G, box(0.12, 0.035, L), M(white), x, 4.025, z);
  }
  for (const [a, b] of [[-320, -44], [-36, 88], [112, 320]]) put(G, box(0.4, 0.75, b - a), M(conc), 58.4, 4.37, (a + b) / 2);

  // 消波塊
  const tet = new THREE.Group();
  for (const d of [[0, 1, 0], [0.94, -0.33, 0], [-0.47, -0.33, 0.82], [-0.47, -0.33, -0.82]]) rod(tet, [0, 0, 0], d, 0.34, M(0x9b978d), 8);
  bake(tet);
  const tg = tet.children[0], tn = 190, tets = new THREE.InstancedMesh(tg.geometry, tg.material, tn), o = new THREE.Object3D();
  for (let i = 0; i < tn; i++) { const z = 113 + R() * 185; o.position.set(47.5 - R() * 6, 0.35 + R() * 0.7, z); o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.setScalar(0.95 + R() * 0.35); o.updateMatrix(); tets.setMatrixAt(i, o.matrix); }
  tets.castShadow = tets.receiveShadow = true; scene.add(tets);

  // ── 內陸地面與排水道 ──
  const field = canvasTex(1024, 1024, (g, w) => {
    g.fillStyle = '#7f8f58'; g.fillRect(0, 0, w, w);
    for (let y = 0; y < 26; y++) for (let x = 0; x < 20; x++) {
      const c = ['#8a9a55', '#70873f', '#a49a62', '#5f7d43', '#93a566', '#7c8b4a', '#b0a274', '#6d8a6a'][Math.floor(R() * 8)];
      g.fillStyle = c; g.fillRect(x * 52, y * 40, 49, 37);
      g.strokeStyle = 'rgba(40,60,20,.18)'; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(x * 52, y * 40 + k * 5.5); g.lineTo(x * 52 + 49, y * 40 + k * 5.5); g.stroke(); }
    }
  });
  const fieldM = new THREE.MeshStandardMaterial({ map: field, roughness: 1 });
  for (const [z0, z1] of [[-900, 92], [108, 900]]) {
    const g = new THREE.BoxGeometry(1500, 4, z1 - z0); const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1100 + 0.5, (p.getZ(i) + (z0 + z1) / 2) / 1100 + 0.5);
    put(G, g, fieldM, 78 + 750, -0.85, (z0 + z1) / 2).castShadow = false;
  }
  const hillG = new THREE.PlaneGeometry(500, 1700, 26, 80).rotateX(-Math.PI / 2), hp = hillG.attributes.position;
  for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i); hp.setY(i, Math.max(0, 1 - Math.abs(x) / 250) * (38 + noise(x * 0.012, z * 0.012 + 4) * 60) - 3); }
  hillG.computeVertexNormals();
  put(G, hillG, M(0x66805a, { roughness: 1 }), 1020, 0, 0).castShadow = false;

  // 鋪面、道路
  const pave = canvasTex(256, 256, (g, w) => { g.fillStyle = '#cfc6b4'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#d8d0bf', '#c6bca8', '#cdc2ad', '#bfb5a2'][Math.floor(R() * 4)]; g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30); } }, { repeat: [0.25, 0.25] });
  const paveM = new THREE.MeshStandardMaterial({ map: pave, roughness: 0.9 });
  const plate = (w, d, x, z, mat, y = 1.2) => { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); const m = put(G, g, mat, x, y, z); m.castShadow = false; return m; };
  plate(58, 48, 126, 60, paveM); plate(52, 46, 123, -84, paveM); plate(26, 30, 109, -43, paveM, 1.205);
  const asphalt = M(0x474a4d, { roughness: 0.95 });
  put(G, box(11, 0.5, 640), asphalt, 86.5, 1.0, 0).castShadow = false;
  put(G, box(58, 0.1, 42), asphalt, 127, 1.19, 3).castShadow = false;
  put(G, box(220, 0.1, 8), asphalt, 202, 1.18, 30).castShadow = false;
  for (let z = -316; z < 318; z += 8) put(G, box(0.16, 0.02, 3.4), M(0xf0c93c), 86.5, 1.26, z).castShadow = false;
  for (const x of [81.4, 91.6]) put(G, box(0.14, 0.02, 640), M(white), x, 1.26, 0).castShadow = false;
  for (const dz of [-1.2, 1.2]) put(G, box(11, 2.2, 0.3), M(conc), 86.5, 0.5, 100 + dz * 6.6);
  for (const z of [-30, 40]) for (let k = 0; k < 8; k++) put(G, box(0.65, 0.02, 3.4), M(white), 82 + k * 1.28, 1.262, z).castShadow = false;
  // 停車格
  for (let i = 0; i < 15; i++) for (const z of [-11, 17]) put(G, box(0.1, 0.02, 5), M(white), 104 + i * 2.9, 1.25, z).castShadow = false;
  board(G, signTex('停車場', ['小客車參考 50 元／次', '依現場公告為準'], { bg: '#1757a6', h: 240 }), 2, 0.95, 99, 1.2, -8, -Math.PI / 2);

  // 上堤階梯與坡道
  for (const z of [-40, 60]) {
    for (let i = 0; i < 14; i++) put(G, box(0.75, 0.21, 5), M(0xc9c3b6), 80.3 - i * 0.72, 1.3 + i * 0.2, z);
    for (const s of [-2.6, 2.6]) { rod(G, [80.4, 2.3, z + s], [70.4, 5.05, z + s], 0.045, M(steel)); for (let i = 0; i < 5; i++) rod(G, [80 - i * 2.4, 1.3 + i * 0.66, z + s], [80 - i * 2.4, 2.4 + i * 0.66, z + s], 0.035, M(steel)); }
  }

  // ── 解說木棧道 ──
  const L = walk.getLength(), N = Math.floor(L / 0.34), plank = new THREE.InstancedMesh(box(0.3, 0.07, 3), M(wood, { roughness: 0.75 }), N), c = new THREE.Color();
  const p0 = new THREE.Vector3(), t0 = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    walk.getPointAt(i / (N - 1), p0); walk.getTangentAt(i / (N - 1), t0);
    o.position.copy(p0).y -= 0.035; o.rotation.set(0, Math.atan2(-t0.z, t0.x), Math.asin(t0.y)); o.rotation.order = 'YZX'; o.scale.set(1, 1, 1); o.updateMatrix(); plank.setMatrixAt(i, o.matrix);
    plank.setColorAt(i, c.setHSL(0.075 + R() * 0.02, 0.1 + R() * 0.12, 0.72 + R() * 0.28));
  }
  plank.castShadow = plank.receiveShadow = true; plank.frustumCulled = false; scene.add(plank);
  const nP = Math.floor(L / 2.6), prev = [null, null];
  for (let i = 0; i <= nP; i++) {
    walk.getPointAt(i / nP, p0); walk.getTangentAt(i / nP, t0);
    const nx = -t0.z, nz = t0.x, k = 1 / Math.hypot(nx, nz);
    for (const s of [0, 1]) {
      const d = (s ? 1.52 : -1.52) * k, x = p0.x + nx * d, z = p0.z + nz * d;
      put(G, cyl(0.075, 0.085, p0.y + 2.1, 7), M(woodD), x, (p0.y + 0.6) / 2 - 0.45, z);
      const top = [x, p0.y + 0.55, z], low = [x, p0.y + 0.2, z];
      if (prev[s]) { rod(G, prev[s][0], top, 0.05, M(wood), 6); rod(G, prev[s][1], low, 0.022, M(0xd9d2c0), 5); }
      prev[s] = [top, low];
    }
    rod(G, [p0.x + nx * 1.5 * k, p0.y - 0.16, p0.z + nz * 1.5 * k], [p0.x - nx * 1.5 * k, p0.y - 0.16, p0.z - nz * 1.5 * k], 0.07, M(woodD), 6);
  }
  // 盡頭觀景平台
  const end = new THREE.Group(); end.position.set(-130, 2, -40); G.add(end);
  for (let i = 0; i < 38; i++) put(end, box(0.3, 0.08, 14), M(i % 3 ? wood : 0xa88962), 6 - i * 0.34, -0.04, 0);
  for (let x = -6; x <= 6; x += 3) for (let z = -6.5; z <= 6.5; z += 3.25) put(end, cyl(0.12, 0.13, 3.4, 8), M(woodD), x, -1.7, z);
  for (const z of [-6.9, 6.9]) { for (let x = -6.5; x <= 6; x += 2.5) put(end, cyl(0.06, 0.06, 0.65, 7), M(woodD), x, 0.3, z); rod(end, [-6.6, 0.6, z], [6, 0.6, z], 0.055, M(wood)); }
  for (let z = -6.9; z <= 7; z += 2.3) put(end, cyl(0.06, 0.06, 0.65, 7), M(woodD), -6.7, 0.3, z);
  rod(end, [-6.7, 0.6, -6.9], [-6.7, 0.6, 6.9], 0.055, M(wood));
  for (const z of [-4.6, 4.6]) { put(end, box(2.2, 0.1, 0.55), M(wood), 2.5, 0.48, z); for (const x of [-0.8, 0.8]) put(end, box(0.12, 0.45, 0.5), M(woodD), 2.5 + x, 0.23, z); }
  board(G, signTex('禁止下到泥灘', ['木棧道僅供上方通行', '日落後請立即離開'], { bg: '#b52a1b' }), 1.7, 1.05, -124.6, 2, -45.8, Math.PI * 0.62);
  board(G, signTex('雲林莞草區', ['核心區未經許可不得進入', '請勿踩踏與採摘'], { bg: '#2f6b3d' }), 1.5, 0.95, 30, 2.02, -40.3, 1.2);
  board(G, signTex('招潮蟹觀察點', ['放慢腳步・站著等', '禁止抓取與丟擲物品']), 1.5, 0.95, -13.4, 2, -44.6, 0.2);
  board(G, signTex('候鳥觀察點', ['請保持安靜與距離', '未經許可禁用空拍機']), 1.5, 0.95, -49.5, 2, -38, 0.25);

  // ── 入口閘門 ──
  const gate = new THREE.Group(); gate.position.set(57.4, 4, -40); G.add(gate);
  for (const s of [-1, 1]) { put(gate, box(0.42, 3.9, 0.42), M(woodD), 0, 1.95, s * 2.5); put(gate, box(0.7, 0.3, 0.7), M(conc), 0, 0.15, s * 2.5); }
  put(gate, box(0.5, 0.36, 6.4), M(woodD), 0, 3.95, 0); put(gate, box(0.9, 0.12, 7), M(wood), 0, 4.2, 0);
  put(gate, new THREE.PlaneGeometry(4.4, 0.85), new THREE.MeshStandardMaterial({ map: canvasTex(880, 170, (g, w, h) => { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, w, h); g.fillStyle = '#4b3625'; g.font = `900 104px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('高美濕地 木棧道', w / 2, h / 2 + 6); }) }), 0.27, 3.42, 0, 0, Math.PI / 2);
  const arms = [-1, 1].map(s => {
    const a = dyn(new THREE.Group()); a.position.set(0.3, 1.05, s * 2.28); gate.add(a);
    for (let i = 0; i < 6; i++) put(a, box(0.09, 0.13, 0.36), M(i % 2 ? white : red), 0, 0, -s * (0.2 + i * 0.36));
    return [bake(a), s];
  });
  W.tick.push(dt => { for (const [a, s] of arms) { const to = state.open ? s * 1.42 : 0; a.rotation.x += (to - a.rotation.x) * Math.min(1, dt * 2.4); } });
  board(G, signTex('入園規範', ['1. 依公告時間開放，日落關閉', '2. 只能走在木棧道上方', '3. 禁止採集、餵食與空拍', '4. 垃圾請自行帶走', '違者可罰 5 萬至 25 萬元'], { h: 420, ls: 32 }), 2.2, 1.8, 61.5, 4, -46.2, Math.PI / 2);

  // ── 高美燈塔（八角形，紅白橫紋）──
  const lh = new THREE.Group(); lh.position.set(124, 1.2, -84); lh.rotation.y = Math.PI / 8; G.add(lh);
  const bands = 9, H = 27, rad = y => 3.35 - y / H * 1.2;
  for (let i = 0; i < bands; i++) { const y = i * H / bands; put(lh, new THREE.CylinderGeometry(rad(y + H / bands), rad(y), H / bands, 8, 1), M(i % 2 ? white : red, { roughness: 0.55, flatShading: true }), 0, y + H / bands / 2, 0); }
  put(lh, cyl(4.3, 4.6, 0.7, 8), M(conc), 0, 0.35, 0);
  for (let i = 1; i < 5; i++) for (const a of [0, Math.PI / 2, Math.PI]) { const y = i * 5.2, d = rad(y) * 0.925; const q = put(lh, box(0.75, 1.2, 0.16), M(0x2b3c44, { roughness: 0.2, metalness: 0.4 }), Math.sin(a + Math.PI / 8) * d, y, Math.cos(a + Math.PI / 8) * d); q.rotation.y = a + Math.PI / 8; }
  put(lh, box(1.3, 2.4, 0.3), M(0x51626a), Math.sin(-Math.PI / 2 + Math.PI / 8) * 3.05, 1.5, Math.cos(-Math.PI / 2 + Math.PI / 8) * 3.05, 0, -Math.PI / 2 + Math.PI / 8);
  put(lh, cyl(3.3, 2.5, 0.9, 8), M(white), 0, H + 0.3, 0); put(lh, cyl(3.4, 3.4, 0.2, 8), M(white), 0, H + 0.8, 0);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; rod(lh, [Math.cos(a) * 3.2, H + 0.9, Math.sin(a) * 3.2], [Math.cos(a) * 3.2, H + 2, Math.sin(a) * 3.2], 0.04, M(white), 5); }
  for (const y of [1.45, 2]) put(lh, new THREE.TorusGeometry(3.2, 0.045, 6, 32), M(white), 0, H + y, 0, Math.PI / 2);
  put(lh, cyl(1.55, 1.7, 1.2, 8), M(white), 0, H + 1.5, 0);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe2ea, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.2 });
  put(lh, cyl(1.5, 1.5, 2.3, 8), glass, 0, H + 3.25, 0); put(lh, new THREE.ConeGeometry(2, 1.5, 8), M(red, { roughness: 0.5 }), 0, H + 5.1, 0); put(lh, ball(0.28), M(steel), 0, H + 6, 0); rod(lh, [0, H + 6, 0], [0, H + 7.6, 0], 0.04, M(steel));
  const lamp = dyn(new THREE.Group()); lamp.position.y = H + 3.2; lh.add(lamp);
  const bulb = put(lamp, cyl(0.45, 0.45, 1.1, 14), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffdf95, emissiveIntensity: 0.2 })); bulb.castShadow = false;
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform float k;void main(){gl_FragColor=vec4(1.,.9,.66,k*pow(max(y,0.),2.2)*.34);}' });
  for (const s of [0, Math.PI]) { const g = new THREE.CylinderGeometry(0.5, 8.5, 150, 20, 1, true).translate(0, -75, 0).rotateX(-Math.PI / 2 + 0.03); const b = put(lamp, g, beamM); b.rotation.y = s; b.castShadow = b.receiveShadow = false; b.layers.set(1); }
  W.tick.push(dt => { lamp.rotation.y += dt * 0.55; beamM.uniforms.k.value += (state.night - beamM.uniforms.k.value) * dt * 2; bulb.material.emissiveIntensity = 0.2 + state.night * 6; });
  // 燈塔園區舊宿舍
  const house = (x, z, w, d, h, ry, roof = 0xa9482f, wall = white, parent = G) => {
    const g = new THREE.Group(); g.position.set(x, 1.2, z); g.rotation.y = ry; parent.add(g);
    put(g, box(w, h, d), M(wall), 0, h / 2, 0);
    const s = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.5, 0), new THREE.Vector2(0, 1.8), new THREE.Vector2(d / 2 + 0.5, 0)]);
    put(g, new THREE.ExtrudeGeometry(s, { depth: w + 0.8, bevelEnabled: false }), M(roof), -w / 2 - 0.4, h, 0, 0, Math.PI / 2);
    const win = M(0x2f444d, { roughness: 0.15, metalness: 0.5, emissive: 0xffb757, emissiveIntensity: 0 });
    for (let i = 0; i < Math.floor(w / 2.6); i++) for (const s of [1, -1]) if (!(s > 0 && i === 1)) put(g, box(1.15, 1.2, 0.08), win, -w / 2 + 1.6 + i * 2.6, h * 0.52, s * d / 2);
    put(g, box(1.05, 2.1, 0.1), M(0x5a4031), -w / 2 + 4.2, 1.05, d / 2);
    return g;
  };
  house(139, -96, 14, 6.5, 3.3, -Math.PI / 2, 0x5c6a6e); house(125, -101, 13, 6, 3.3, 0, 0x5c6a6e);
  W.windowMat = M(0x2f444d, { roughness: 0.15, metalness: 0.5, emissive: 0xffb757, emissiveIntensity: 0 });
  for (const [x, z] of [[104, -92], [104, -76], [112, -70], [138, -72]]) { put(G, box(3.4, 0.45, 1.5), M(conc), x, 1.42, z); for (let i = 0; i < 9; i++) put(G, ball(0.38, 8, 6), M(i % 3 ? 0x55773c : 0xc85a78), x - 1.4 + i * 0.35, 1.8, z + (R() - 0.5) * 0.7); }
  board(G, signTex('高美燈塔', ['1967 年興建・塔高 34.4 公尺', '八角形鋼筋混凝土結構', '2018 年公告為歷史建築'], { bg: '#a92818' }), 2, 1.25, 113, 1.2, -78, -Math.PI / 2 + 0.3);

  // ── 遊客服務中心（面向西側開放的監測展廳）──
  const vc = new THREE.Group(); vc.position.set(124, 1.2, 60); G.add(vc);
  put(vc, box(38, 0.24, 36), M(0xd8d3c6), 0, 0.1, 0); put(vc, box(34, 0.05, 32), M(0xa89c88, { roughness: 0.72 }), 0.5, 0.24, 0);
  put(vc, box(0.4, 6.4, 32), M(0x22404a), 17, 3.3, 0); for (const s of [-1, 1]) { put(vc, box(20, 6.4, 0.35), M(white), 7, 3.3, s * 16); put(vc, box(13, 5.2, 0.1), glass, -9.6, 2.8, s * 16); }
  const roofS = new THREE.Shape(); roofS.moveTo(-20, 5.6); roofS.quadraticCurveTo(-4, 9.4, 19, 6.4); roofS.lineTo(19, 6.8); roofS.quadraticCurveTo(-4, 9.9, -20, 5.95);
  put(vc, new THREE.ExtrudeGeometry(roofS, { depth: 36, bevelEnabled: false, curveSegments: 20 }), M(0xe9e4d8, { roughness: 0.5 }), 0, 0, -18);
  for (let i = 0; i < 9; i++) put(vc, box(26, 0.12, 0.35), M(0xb98c5a), 2, 6.55, -14 + i * 3.5, 0, 0, -0.02);
  for (const z of [-15, -5, 5, 15]) put(vc, cyl(0.22, 0.22, 5.9, 14), M(white), -16, 3.05, z);
  const stripM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d8, emissiveIntensity: 0.75 });
  for (const z of [-9, 0, 9]) put(vc, box(20, 0.06, 0.18), stripM, 4, 6.3, z).castShadow = false;
  put(vc, new THREE.PlaneGeometry(15, 1.5), new THREE.MeshStandardMaterial({ transparent: true, map: canvasTex(1200, 120, (g, w, h) => { g.fillStyle = '#c8321f'; g.font = `900 92px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('高美濕地遊客服務中心', w / 2, h / 2 + 4); }) }), -19.9, 6.7, 0, 0, -Math.PI / 2);
  put(vc, box(0.12, 1.3, 14), M(white), -19.75, 6.6, 0);
  const inL = new THREE.PointLight(0xffe7c6, 30, 34, 1.5); inL.position.set(122, 5.2, 60); scene.add(inL);
  // 服務台
  put(vc, new RoundedBoxGeometry(1.1, 1.1, 6, 3, 0.12), M(0xd9b88c), 8, 0.8, -12.4); put(vc, box(1.3, 0.07, 6.3), M(white), 8, 1.38, -12.4);
  for (const z of [-14, -11]) { put(vc, box(0.05, 0.42, 0.66), M(0x20262a), 8.1, 1.75, z); put(vc, box(0.2, 0.2, 0.06), M(0x20262a), 8.1, 1.48, z); }
  for (const [x, z] of [[-9, 11], [-9, 13.4], [-6, 13.4]]) { put(vc, new RoundedBoxGeometry(2, 0.45, 0.7, 2, 0.1), M(0x2f7f86), x, 0.5, z); }
  for (const [x, z] of [[-17.8, -17], [-17.8, 17], [15, -14.5]]) { put(vc, cyl(0.55, 0.42, 0.75, 14), M(0x7a5a43), x, 0.6, z); for (let i = 0; i < 7; i++) { const l = put(vc, new THREE.ConeGeometry(0.16, 1.5, 5), M(0x3f7a3b), x + Math.cos(i) * 0.24, 1.55, z + Math.sin(i) * 0.24); l.rotation.set(Math.sin(i) * 0.5, 0, -Math.cos(i) * 0.5); } }
  // 屋頂太陽能板
  for (let i = 0; i < 5; i++) put(vc, box(4.6, 0.1, 5.6), M(0x16294a, { roughness: 0.2, metalness: 0.5 }), 9, 7.95, -12.5 + i * 6.2, 0, 0, -0.13);

  // 沙盤桌
  const table = new THREE.Group(); table.position.set(116.5, 1.44, 60); scene.add(table); W.table = table;
  put(table, new RoundedBoxGeometry(5, 0.85, 6.6, 3, 0.1), M(0x4a3527), 0, 0.42, 0);
  put(table, box(4.6, 0.06, 6.2), M(0xcdbd97), 0, 0.87, 0);
  // 沙盤座標：x 向東、z 向南，1 公里約 0.58 單位
  const K = (lng, lat) => [(lng - 120.549) * 101.4 * 0.58, 0.9, -(lat - 24.2855) * 110.8 * 0.58 * 1.45];
  const seaS = new THREE.Shape([[-2.3, -3.1], [-0.25, -3.1], [-0.05, -2.5], [-0.35, -1.6], [-0.9, -0.9], [-1.4, -0.4], [-1.55, 0.8], [-1.75, 3.1], [-2.3, 3.1]].map(([x, z]) => new THREE.Vector2(x, -z)));
  put(table, new THREE.ShapeGeometry(seaS).rotateX(-Math.PI / 2), M(0x3f93a6, { roughness: 0.12 }), 0, 0.905, 0);
  for (let i = 0; i < 26; i++) put(table, new THREE.ConeGeometry(0.2 + R() * 0.2, 0.18 + R() * 0.3, 7), M(0x6e8f52), 1.95 + (R() - 0.3) * 0.5, 0.98, -2.6 + R() * 5.3);
  rod(table, [...K(120.5692, 24.318)], [...K(120.5692, 24.255)], 0.018, M(0x333333)); rod(table, [...K(120.552, 24.318)], [...K(120.527, 24.255)], 0.022, M(0xe8a33a));
  const minis = {
    lh: g => { for (let i = 0; i < 5; i++) put(g, cyl(0.055, 0.06, 0.1, 8), M(i % 2 ? white : red), 0, 0.05 + i * 0.1, 0); put(g, new THREE.ConeGeometry(0.06, 0.08, 8), M(red), 0, 0.54, 0); },
    wet: g => { for (let i = 0; i < 9; i++) put(g, box(0.05, 0.02, 0.12), M(wood), -0.1 - i * 0.055, 0.05, 0); },
    vc: g => { put(g, box(0.22, 0.12, 0.26), M(white), 0, 0.06, 0); put(g, box(0.28, 0.03, 0.32), M(0x2f7f86), 0, 0.13, 0); },
    aq: g => { put(g, cyl(0.16, 0.19, 0.16, 20), M(0x2a7fb8), 0, 0.08, 0); put(g, ball(0.14), M(0x9fdcf0, { roughness: 0.1 }), 0, 0.17, 0).scale.y = 0.55; },
    port: g => { put(g, box(0.3, 0.09, 0.14), M(0xe0ddd2), 0.05, 0.05, 0); for (const z of [0.14, 0.24]) { put(g, box(0.18, 0.05, 0.06), M(0x2b66b1), -0.12, 0.03, z); put(g, box(0.05, 0.07, 0.04), M(white), -0.1, 0.08, z); } },
    mall: g => { put(g, box(0.34, 0.1, 0.26), M(0xf0e2c8), 0, 0.05, 0); const w = put(g, new THREE.TorusGeometry(0.16, 0.014, 6, 24), M(0xe05a86), -0.06, 0.28, 0.2); for (let i = 0; i < 6; i++) rod(g, [-0.06, 0.28, 0.2], [-0.06 + Math.cos(i) * 0.16, 0.28 + Math.sin(i) * 0.16, 0.2], 0.005, M(white), 4); },
    ao: g => { put(g, new THREE.ConeGeometry(0.34, 0.26, 12), M(0x5d8a46), 0, 0.13, 0); put(g, box(0.16, 0.04, 0.16), M(white), 0, 0.28, 0); },
    zi: g => { put(g, box(0.24, 0.12, 0.18), M(0xb23a2a), 0, 0.06, 0); put(g, new THREE.ConeGeometry(0.21, 0.12, 4), M(0xe59a2c), 0, 0.18, 0, 0, Math.PI / 4); },
    st: g => { put(g, box(0.3, 0.1, 0.12), M(0xc99a6a), 0, 0.05, 0); put(g, box(0.4, 0.05, 0.05), M(0x2452a0), 0.02, 0.03, 0.13); },
    art: g => { put(g, box(0.2, 0.08, 0.18), M(0xe9ddc6), 0, 0.04, 0); put(g, new THREE.ConeGeometry(0.17, 0.09, 4), M(0x8c4a34), 0, 0.12, 0, 0, Math.PI / 4); }
  };
  W.places.forEach((p, i) => {
    if (!minis[p.id]) return;
    const g = new THREE.Group(); minis[p.id](g); g.position.set(...K(...p.c)); g.scale.setScalar(1.35);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(320, 64, (c, w, h) => { c.fillStyle = '#ffffff'; roundRect(c, 2, 2, w - 4, h - 4, 14); c.fill(); c.fillStyle = '#12343b'; c.font = `700 32px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.t.replace('高美濕地', '').replace('台鐵', '').slice(0, 9) || p.t, w / 2, h / 2 + 2); }), depthTest: true }));
    tag.scale.set(0.72, 0.144, 1); tag.position.y = 0.5 + (i % 3) * 0.19; dyn(tag); g.add(tag); table.add(g);
    W.addPick(g, { r: 0.3, y: 0.2, title: p.t, sub: p.k + '｜建議停留 ' + p.stay, text: p.d, on: () => W.sfx('tap') });
  });
  bake(table);

  // ── 高美濕地景觀橋（斜張）──
  const br = new THREE.Group(); br.position.set(66, 4, 100); G.add(br);
  put(br, box(4.6, 0.32, 25), M(0xe7e3d9), 0, -0.14, 0); put(br, box(3.4, 0.04, 25), M(0x7d4438), 0, 0.04, 0);
  for (const s of [-1, 1]) {
    rod(br, [s * 2.7, -4, 0], [s * 1.1, 13.5, 0], 0.26, M(white), 12);
    for (let i = 1; i <= 5; i++) for (const d of [-1, 1]) rod(br, [s * (1.1 + (13 - (12.9 - i * 0.7)) * 0.1), 12.9 - i * 0.7, 0], [s * 2.25, 0.1, d * (13 - i * 2) * 0.98], 0.035, M(0xf5f5f5), 5);
    rod(br, [s * 2.2, 1.1, -12.5], [s * 2.2, 1.1, 12.5], 0.05, M(0x2f7f86)); rod(br, [s * 2.2, 0.6, -12.5], [s * 2.2, 0.6, 12.5], 0.03, M(0x2f7f86));
    for (let z = -12.5; z <= 12.5; z += 1.56) rod(br, [s * 2.2, 0, z], [s * 2.2, 1.1, z], 0.035, M(0x2f7f86), 5);
  }
  rod(br, [-1.15, 13.2, 0], [1.15, 13.2, 0], 0.2, M(white), 10); put(br, box(6.6, 0.6, 1.2), M(conc), 0, -4, 0);

  // ── 聚落 ──
  const walls = [0xe8e0d0, 0xd9cdb8, 0xcfd6d4, 0xe4d3c0, 0xc9bfae], roofs = [0xa9482f, 0x7a3b31, 0x5c6a6e, 0x8a5a3c];
  for (let i = 0; i < 46; i++) { const x = 172 + R() * 210, z = -230 + R() * 440; if (Math.abs(z - 30) < 12 || Math.abs(z - 100) < 16) continue; house(x, z, 8 + R() * 6, 6 + R() * 2.5, 3 + Math.floor(R() * 3) * 2.8, Math.floor(R() * 4) * Math.PI / 2, roofs[Math.floor(R() * 4)], walls[Math.floor(R() * 5)]); }

  // ── 路燈 ──
  const lampM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd08a, emissiveIntensity: 0 });
  const poolM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, map: canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#ffcf8a'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }) });
  const lampAt = (x, y, z, dx) => { rod(G, [x, y, z], [x, y + 5, z], 0.07, M(0x3d4a4c)); rod(G, [x, y + 5, z], [x + dx, y + 5.2, z], 0.05, M(0x3d4a4c)); put(G, box(0.7, 0.1, 0.26), lampM, x + dx, y + 5.14, z).castShadow = false; const p = put(G, new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), poolM, x + dx, y + 0.09, z); p.castShadow = false; };
  for (let z = -250; z <= 250; z += 25) if (Math.abs(z - 100) > 14) lampAt(69.2, 4, z, -1);
  for (let z = -240; z <= 250; z += 30) lampAt(93.2, 1.25, z, -1.6);
  for (const [x, z] of [[104, 38], [104, 82], [150, 40], [112, -58], [100, -56]]) lampAt(x, 1.2, z, 1);
  W.tick.push(() => { const k = state.night; lampM.emissiveIntensity = k * 5; poolM.opacity = k * 0.85; W.windowMat.emissiveIntensity = k * 1.4; inL.intensity = 24 + k * 30; });

  // ── 公車站 ──
  const bs = new THREE.Group(); bs.position.set(94.6, 1.22, 5); G.add(bs);
  put(bs, box(2.4, 0.14, 7), M(0x2f7f86), 0, 2.75, 0); for (const z of [-3, 3]) for (const x of [-0.9, 0.9]) put(bs, box(0.1, 2.7, 0.1), M(steel), x, 1.35, z);
  put(bs, box(0.05, 1.9, 6), glass, 0.95, 1.45, 0); put(bs, box(0.5, 0.08, 4), M(wood), 0.5, 0.5, 0.6); for (const z of [-0.8, 2]) put(bs, box(0.4, 0.5, 0.08), M(steel), 0.5, 0.25, z);
  W.busStop = bs;

  // ── 攤車 ──
  const ft = new THREE.Group(); ft.position.set(103, 1.22, -38); ft.rotation.y = -Math.PI / 2; G.add(ft);
  put(ft, new RoundedBoxGeometry(4.4, 2, 2, 3, 0.18), M(0xf2b134), 0, 1.5, 0); put(ft, box(2.7, 0.95, 0.06), M(0x40281c), -0.4, 1.9, 1.0); put(ft, box(2.9, 0.07, 0.6), M(white), -0.4, 1.38, 1.25);
  for (let i = 0; i < 8; i++) put(ft, box(0.4, 0.05, 1.1), M(i % 2 ? white : red), -1.8 + i * 0.4, 2.62, 1.45, 0.32);
  for (const x of [-1.4, 1.4]) for (const z of [-0.9, 0.9]) put(ft, cyl(0.34, 0.34, 0.22, 16), M(0x1f1f1f), x, 0.34, z, Math.PI / 2);
  for (let i = 0; i < 5; i++) put(ft, cyl(0.06, 0.05, 0.2, 10), M([0xb5552d, 0xe8d6b0, 0x7a3a1c][i % 3]), -1.3 + i * 0.4, 1.52, 1.3);
  put(ft, new THREE.PlaneGeometry(1.9, 0.5), new THREE.MeshStandardMaterial({ map: signTex('冬瓜茶・烤魷魚', [], { bg: '#7a2a14', w: 560, h: 130, ts: 72 }) }), -0.4, 0.95, 1.02);
  for (const [x, z] of [[-3, 3.6], [0.3, 4.4]]) { put(ft, cyl(0.55, 0.55, 0.05, 20), M(white), x, 0.75, z); put(ft, cyl(0.04, 0.04, 0.75, 8), M(steel), x, 0.37, z); rod(ft, [x, 0.7, z], [x, 2.4, z], 0.03, M(white)); put(ft, new THREE.ConeGeometry(1.4, 0.5, 10), M(x < 0 ? red : 0x2f7f86), x, 2.5, z); for (const a of [0, 2, 4]) put(ft, cyl(0.17, 0.15, 0.44, 10), M(0xe8703a), x + Math.cos(a) * 0.9, 0.22, z + Math.sin(a) * 0.9); }

  // 投幣式望遠鏡
  W.scopes = [[59.6, 4, -28, 0], [59.6, 4, -52, 0], [-134.5, 2, -36, 0]].map(([x, y, z]) => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    put(g, cyl(0.16, 0.22, 0.14, 12), M(0x39474a)); put(g, cyl(0.06, 0.08, 1.2, 10), M(0x39474a), 0, 0.6, 0);
    const h = dyn(new THREE.Group()); h.position.y = 1.35; g.add(h);
    for (const s of [-0.09, 0.09]) { put(h, cyl(0.08, 0.06, 0.56, 14), M(0x2f7f86), 0, 0, s, 0, 0, Math.PI / 2); put(h, cyl(0.065, 0.065, 0.02, 14), M(0x0d1a20, { roughness: 0.05, metalness: 0.6 }), -0.285, 0, s, 0, 0, Math.PI / 2); }
    bake(h); bake(g); W.tick.push((dt, t) => { h.rotation.y = Math.sin(t * 0.25 + z) * 0.35; });
    W.addPick(g, { r: 0.7, y: 1.2, title: '觀景望遠鏡', sub: '點一下就能試用', text: '畫面會切換成長鏡頭。拖曳可以搜尋目標，再按一次「望遠鏡」就會離開。', on: () => W.scope(true, g.position) });
    return g;
  });

  // ── 風車 ──
  const blade = new THREE.Shape(); blade.moveTo(-0.42, 0); blade.bezierCurveTo(-1.25, 4, -0.75, 9, -0.12, 25); blade.lineTo(0.16, 25); blade.bezierCurveTo(0.45, 12, 0.7, 4, 0.42, 0);
  const bladeG = new THREE.ExtrudeGeometry(blade, { depth: 0.16, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 14 });
  const tw = M(0xf3f4f2, { roughness: 0.45 }), warn = new THREE.MeshStandardMaterial({ color: 0x661111, emissive: 0xff2010, emissiveIntensity: 0 });
  W.turbines = [];
  for (let i = 0; i < 11; i++) {
    const x = 74 - i * 34, z = 196 + Math.sin(i * 0.9) * 9 + i * 2, y0 = Math.max(-1.4, groundH(Math.min(x, 50), z) - 1);
    const g = new THREE.Group(); g.position.set(x, y0, z); scene.add(g);
    put(g, cyl(2.6, 3, 2.6, 20), M(conc), 0, 1.2, 0); put(g, cyl(0.95, 1.85, 44, 22), tw, 0, 23, 0); put(g, box(0.9, 1.9, 0.15), M(0x5f6b70), 0, 3.4, 1.78);
    for (const y of [2.8, 3.3]) put(g, cyl(1.86, 1.88, 0.18, 22), M(red), 0, y + 3.4, 0);
    const nac = dyn(new THREE.Group()); nac.position.y = 45.6; g.add(nac);
    put(nac, new RoundedBoxGeometry(2.4, 2.5, 6.4, 4, 0.7), tw, 0, 0, -0.9); put(nac, box(0.35, 0.35, 0.35), warn, 0, 1.45, -3.2).castShadow = false; rod(nac, [0.5, 1.2, -3], [0.5, 2.4, -3], 0.05, M(steel));
    const rot = dyn(new THREE.Group()); rot.position.z = 3; nac.add(rot);
    put(rot, ball(1.05, 18, 12), tw, 0, 0, 0.1).scale.z = 1.35;
    for (let k = 0; k < 3; k++) { const b = put(rot, bladeG, tw, 0, 0, 0.2); b.rotation.z = k * 2.0944; b.rotateY(0.22); b.translateY(0.7); }
    bake(rot); bake(nac); bake(g); rot.rotation.z = R() * 6;
    const T = { g, nac, rot, on: true, rpm: 0, kw: 0, id: i + 1 };
    W.turbines.push(T);
    W.addPick(g, { r: 5, y: 45, box: [6, 50, 6, 0, 22, 0], title: `${i + 1} 號風車`, sub: '教學模型', text: '已開啟風力儀表板，可以調整風速，或讓這座風車停機、啟動。', on: () => { W.sel = T; W.openPanel('dash'); } });
  }
  W.sel = W.turbines[2];
  W.power = v => v < 3.5 || v > 25 ? 0 : v >= 12.5 ? 2000 : 2000 * ((v ** 3 - 42.9) / (1953 - 42.9));
  W.tick.push((dt, t) => {
    const v = state.wind; state.kw = 0;
    for (const T of W.turbines) {
      const run = T.on && v >= 3.5 && v <= 25, target = run ? clamp(7 + (v - 3.5) * 1.5, 7, 19) : 0;
      T.rpm += (target - T.rpm) * Math.min(1, dt * 0.5); T.kw = run ? W.power(v) * T.rpm / Math.max(target, 1) : 0; state.kw += T.kw;
      T.rot.rotation.z -= T.rpm / 60 * 6.2832 * dt;
      const yaw = state.windDir * Math.PI / 180; const d = Math.atan2(Math.sin(Math.PI - yaw - T.nac.rotation.y), Math.cos(Math.PI - yaw - T.nac.rotation.y)); T.nac.rotation.y += d * Math.min(1, dt * 0.3);
    }
    warn.emissiveIntensity = state.night * (Math.sin(t * 2.6) > 0 ? 9 : 0.4);
  });
}
