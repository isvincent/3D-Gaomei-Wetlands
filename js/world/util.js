import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cache = new Map();
/** 共用材質：同樣的顏色與參數只建立一次 */
export function M(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }));
  return cache.get(key);
}
export const glow = (color, k = 1) => M(color, { emissive: color, emissiveIntensity: k, roughness: 0.4 });

export function put(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s);
export const ball = (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
export const pill = (r, l, c = 4, s = 10) => new THREE.CapsuleGeometry(r, l, c, s);

/** 兩點之間的圓桿 */
export function rod(parent, a, b, r, mat, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const m = put(parent, cyl(r, r, A.distanceTo(B), seg), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return m;
}

const vcMats = new Map();
const vcMat = rough => {
  const r = Math.round(rough * 4) / 4;
  if (!vcMats.has(r)) vcMats.set(r, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r }));
  return vcMats.get(r);
};
/**
 * 合併群組裡的靜態網格以減少繪製次數。
 * 純色材質會轉成頂點顏色並共用同一材質；標記 userData.dyn 的子樹保持獨立，可以繼續做動畫。
 */
export function bake(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const buckets = new Map(), gone = [];
  (function walk(o) {
    for (const c of o.children) {
      if (c.userData.dyn || c.isLight) continue;
      if (c.isMesh && !c.isInstancedMesh) {
        const m = c.material;
        const plain = !m.map && !m.transparent && !m.metalness && m.emissive?.getHex() === 0 && m.side === THREE.FrontSide && !m.flatShading && m.isMeshStandardMaterial;
        const mat = plain ? vcMat(m.roughness) : m;
        let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld));
        if (plain) {
          const n = g.attributes.position.count, a = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) m.color.toArray(a, i * 3);
          g.setAttribute('color', new THREE.BufferAttribute(a, 3));
          g.deleteAttribute('uv');
        }
        if (!buckets.has(mat)) buckets.set(mat, { g: [], cast: false });
        const b = buckets.get(mat);
        b.g.push(g); b.cast ||= c.castShadow;
        gone.push(c);
      }
      walk(c);
    }
  })(group);
  for (const c of gone) {
    // 若底下還有動態子物件，保留節點但清空幾何
    if (c.children.length) { c.geometry = new THREE.BufferGeometry(); c.material = M(0xffffff); c.castShadow = false; } else c.removeFromParent();
  }
  for (const [mat, b] of buckets) {
    const m = new THREE.Mesh(mergeGeometries(b.g), mat);
    m.castShadow = b.cast && !mat.transparent; m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

export const dyn = o => { o.userData.dyn = true; return o; };

export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  t.userData = { g, w, h };
  return t;
}
export const FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';

/** 固定亂數，讓每次載入的場景都一樣 */
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;
export const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;

/** 泥灘高度：愈往西（海）愈低，中間有潮溝 */
export function groundH(x, z) {
  let h = 0.4 - (50 - x) * 0.0042 + (fbm(x * 0.06 + 40, z * 0.06 + 9) - 0.5) * 0.75;
  const creek = Math.abs(z - (28 + Math.sin(x * 0.032) * 17));
  h -= 0.75 * (1 - smooth(creek, 1.5, 8));
  const drain = Math.abs(z - 100 - Math.sin(x * 0.02) * 6 * smooth(-x, -40, 40));
  h -= 1.3 * (1 - smooth(drain, 4, 9));
  return h;
}
export const tideY = t => lerp(-0.45, 1.05, t);

/** 木棧道中線 */
export const walk = new THREE.CatmullRomCurve3([
  [60, 4.02, -40], [55, 4.0, -40], [48, 3.0, -40], [41, 2.1, -40], [20, 2, -37], [-12, 2, -43], [-50, 2, -36], [-92, 2, -43], [-124, 2, -40]
].map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.4);

export function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
