// 進入點：建立渲染器、鏡頭、互動，並依序載入場景模組
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildEnv } from './world/env.js';
import { buildNature } from './world/nature.js';
import { buildBuildings } from './world/buildings.js';
import { buildPeople } from './world/people.js';
import { buildVehicles } from './world/vehicles.js';
import { buildScreens } from './world/screens.js';
import { buildClean } from './world/clean.js';
import { groundH, walk, clamp, bake, dyn } from './world/util.js';
import { STOPS, PLACES } from './data.js';
import { sunTimes, loadWeather } from './weather.js';
import { initUI } from './ui.js';
import { initTour } from './tour.js';
import { sfx, updateAudio } from './audio.js';
import { store } from './store.js';

const $ = s => document.querySelector(s);
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
const qSet = store.get('quality', 'auto');
const high = qSet === 'high' || (qSet === 'auto' && !mobile);
const Q = { high, mobile, shadow: high || !mobile, shadowSize: high ? 2048 : 1024, reflect: high ? 768 : 384 };

const canvas = $('#stage');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !high, powerPreference: 'high-performance' }); }
catch (e) { $('#boot-msg').textContent = '這台裝置無法啟用 WebGL，請改用新版 Chrome、Edge、Safari 或 Firefox，並開啟硬體加速。'; throw e; }
renderer.shadowMap.enabled = Q.shadow; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
// 內建顯示卡先用較輕的設定，畫面較不會卡頓；使用者選「高」時不受限制
const gl = renderer.getContext(), gi = gl.getExtension('WEBGL_debug_renderer_info'), gpu = gi ? String(gl.getParameter(gi.UNMASKED_RENDERER_WEBGL)) : '';
const light = qSet !== 'high' && /intel|uhd|iris|swiftshader|basic render|radeon\(tm\) graphics/i.test(gpu);
if (light) { Q.shadowSize = 1024; Q.reflect = 512; }
let ratio = Math.min(devicePixelRatio, light ? 1 : high ? 1.75 : 1.5);
renderer.shadowMap.autoUpdate = false; let frameN = 0;   // 陰影每三格更新一次
renderer.setPixelRatio(ratio);

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.15, 7000);
camera.layers.enable(1);
camera.position.set(190, 70, 110);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, minDistance: 1.6, maxDistance: 420, maxPolarAngle: Math.PI * 0.64, zoomToCursor: true, rotateSpeed: 0.55, autoRotateSpeed: 0.28 });
controls.target.set(20, 4, 0);

const today = sunTimes(new Date());
const state = { hour: today.sunset - 0.9, tide: 0.33, wind: 7.5, windDir: 25, cover: 0.45, sunrise: today.sunrise, sunset: today.sunset, night: 0, elev: 10, open: true, why: '', kw: 0, wx: { live: false, temp: 22, hum: 74, wind: 7.5, gust: 11, cloud: 40, dir: 25, code: null, time: '' } };

const W = window.GM = { scene, camera, renderer, controls, state, Q, tick: [], dragHits: [], places: PLACES, mode: 'orbit', labels: true, sfx, store, THREE };
const walkPts = walk.getSpacedPoints(160);
W.nearWalk = (x, z) => { let m = 1e9; for (const p of walkPts) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); };
W.near = (p, d) => camera.position.distanceTo(p) < d;

// ── 可點選物件：用隱形的簡化外形做射線檢測 ──
const hits = [], ghost = new THREE.MeshBasicMaterial({ visible: false });
W.addPick = (obj, o) => {
  const b = o.box, m = dyn(new THREE.Mesh(b ? new THREE.BoxGeometry(b[0], b[1], b[2]) : new THREE.SphereGeometry(o.r, 10, 8), ghost));
  if (b) m.position.set(b[3], b[4], b[5]); else m.position.y = o.y ?? 0;
  m.userData.pick = { ...o, obj }; obj.add(m); hits.push(m);
};
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const cast = (e, list) => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = 380; return ray.intersectObjects(list, false); };
const pickAt = e => { const r = cast(e, hits).filter(h => h.object.parent?.visible !== false); return r[0]; };

// ── 鏡頭飛行 ──
let flight = null;
W.fly = (pos, tgt, dur = 3.2) => {
  W.setMode('orbit'); flight?.kill(); controls.enabled = false; controls.autoRotate = false;
  const a = camera.position.clone(), b = new THREE.Vector3(...pos), ta = controls.target.clone(), tb = new THREE.Vector3(...tgt);
  if (camera.aspect < 1) b.sub(tb).multiplyScalar(1.22).add(tb);
  const d = a.distanceTo(b), mid = a.clone().lerp(b, 0.5); mid.y = Math.max(a.y, b.y) + Math.min(45, d * 0.22);
  const o = { t: 0 }, q = new THREE.QuadraticBezierCurve3(a, mid, b);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) dur = 0.01;
  flight = gsap.to(o, { t: 1, duration: d < 3 ? 0.8 : dur, ease: 'power2.inOut', onUpdate() { q.getPoint(o.t, camera.position); controls.target.lerpVectors(ta, tb, o.t); }, onComplete() { controls.enabled = W.mode === 'orbit'; controls.autoRotate = !!W.touring; flight = null; } });
};
W.home = () => W.fly(STOPS[0].pos, STOPS[0].tgt, 2.6);

// ── 第一人稱：步行與望遠鏡 ──
const look = { yaw: Math.PI / 2, pitch: 0, fov: 60, u: 0.05, move: 0 };
W.look = look;
W.setMode = m => {
  if (W.mode === m) return; const was = W.mode; W.mode = m; look.move = 0;
  document.body.dataset.mode = m; controls.enabled = m === 'orbit' && !flight;
  if (m === 'orbit' && was !== 'orbit') { const d = camera.getWorldDirection(new THREE.Vector3()); controls.target.copy(camera.position).addScaledVector(d, 9); resize(); }
  W.layout(); W.onMode?.(m);
};
W.walkMode = on => { if (!on) return W.setMode('orbit'); flight?.kill(); flight = null; W.setMode('walk'); look.fov = camera.aspect < 1 ? 74 : 62; look.yaw = Math.PI / 2; look.pitch = -0.04; let best = 0, bd = 1e9; walkPts.forEach((p, i) => { const d = p.distanceTo(camera.position); if (d < bd) { bd = d; best = i; } }); look.u = bd < 40 ? best / 160 : 0.06; };
W.scope = (on, at) => {
  if (!on) return W.setMode('orbit'); flight?.kill(); flight = null; W.setMode('scope');
  const p = at ?? W.scopes[1].position; camera.position.set(p.x, p.y + 1.55, p.z); look.fov = 11;
  const t = at && at.x < 0 ? new THREE.Vector3(-330, 3, -100) : new THREE.Vector3(-64, 1.5, -20), d = t.sub(camera.position).normalize(); look.yaw = Math.atan2(-d.x, -d.z); look.pitch = Math.asin(d.y);
};

// ── 指標操作 ──
let down = null, dragItem = false; const ptr = new Map(); let pinch = 0;
canvas.addEventListener('pointerdown', e => {
  ptr.set(e.pointerId, e); down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, multi: ptr.size > 1 };
  if (W.mode === 'orbit' && ptr.size === 1 && W.dragStart) { const h = cast(e, W.dragHits)[0]; if (h && h.distance < 45 && !h.object.userData.item.done) { dragItem = true; controls.enabled = false; W.dragStart(h.object.userData.item); canvas.setPointerCapture(e.pointerId); } }
}, true);
canvas.addEventListener('pointermove', e => {
  const old = ptr.get(e.pointerId); if (old) ptr.set(e.pointerId, e);
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) down.moved = true;
  if (dragItem) { cast(e, []); W.dragMove(ray.ray); return; }
  if (W.mode !== 'orbit' && old) {
    if (ptr.size === 1) { const k = camera.fov / innerHeight * 0.0262; look.yaw += (e.clientX - old.clientX) * k; look.pitch = clamp(look.pitch + (e.clientY - old.clientY) * k, -1.1, 1.1); }
    else { const [a, b] = [...ptr.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) setFov(look.fov * pinch / d); pinch = d; }
  }
  if (!old && e.pointerType === 'mouse') hover(e);
});
const up = e => {
  ptr.delete(e.pointerId); pinch = 0;
  if (dragItem) { dragItem = false; W.dragEnd(); controls.enabled = W.mode === 'orbit'; down = null; return; }
  if (down && !down.moved && !down.multi && performance.now() - down.t < 450 && e.type === 'pointerup') { const h = pickAt(e); if (h) { const p = h.object.userData.pick; p.on?.(); if (!p.silent) W.showInfo?.(p); } else W.hideInfo?.(); }
  if (!ptr.size) down = null;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
const setFov = f => { look.fov = clamp(f, W.mode === 'scope' ? 3 : 32, W.mode === 'scope' ? 26 : 80); };
canvas.addEventListener('wheel', e => { if (W.mode !== 'orbit') { e.preventDefault(); setFov(look.fov * (1 + Math.sign(e.deltaY) * 0.09)); } }, { passive: false });
let hv = 0; const tipEl = $('#tip');
function hover(e) { const n = performance.now(); if (n - hv < 70) return; hv = n; const d = W.dragStart && W.mode === 'orbit' && cast(e, W.dragHits)[0], h = d && d.distance < 45 ? null : pickAt(e); canvas.style.cursor = d && d.distance < 45 ? 'grab' : h ? 'pointer' : ''; const t = d && d.distance < 45 ? d.object.userData.item.name : h?.object.userData.pick.title; tipEl.hidden = !t; if (t) { tipEl.textContent = t; tipEl.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - 150)}px,${e.clientY + 16}px)`; } }
canvas.addEventListener('pointerleave', () => { tipEl.hidden = true; });
// 雙擊地面移動到該處
canvas.addEventListener('dblclick', e => {
  if (W.mode !== 'orbit') return; cast(e, []); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.01) return;
  for (let t = 1; t < 500; t += 0.8) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < floorY(x, z)) { const dir = new THREE.Vector3(-d.x, 0, -d.z).normalize().multiplyScalar(11); W.fly([x + dir.x, y + 4.5, z + dir.z], [x, y + 1.3, z], 1.8); return; } }
});
const keys = new Set();
addEventListener('keydown', e => {
  if (e.target.closest('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); }
  if (k === 'escape') { W.setMode('orbit'); W.closePanel?.(); } if (k === 'h') W.home(); if (k === 'n') W.tour?.next(); if (k === 'p') W.tour?.prev();
  if (k === ' ' && !e.target.closest('button,a')) { e.preventDefault(); W.tour?.toggle(); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

/** 各區域的地面高度，避免鏡頭鑽進地底 */
export function floorY(x, z) {
  if (x > 79) return 1.25; if (x > 70) return 4 - (x - 70) / 9 * 2.75; if (x > 58) return 4; if (x > 48) return 4 - (58 - x) * 0.42;
  return Math.max(groundH(x, z), W.water?.position.y ?? 0);
}

// ── 畫面尺寸與後製 ──
let composer = null, bloom = null;
if (high) {
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: light ? 2 : 4 }));
  composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.55, 1.05); composer.addPass(bloom); if (light) { const f = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => f(w / 2, h / 2); } composer.addPass(new OutputPass());
}
/** 導覽卡會擋住部分畫面，因此把構圖中心移到沒有被遮住的區域 */
W.layout = () => {
  const w = innerWidth, h = innerHeight; let x = 0, y = 0;
  if (W.mode !== 'scope') { if (w > 820) { const g = 424, p = document.body.classList.contains('panel-open') ? 486 : 0; x = -(g - p) / 2; if (w < 1180 && p) x = 0; } else if (W.mode === 'orbit') y = h > 500 ? 95 : 0; }
  if (x || y) camera.setViewOffset(w, h, x, y, w, h); else { camera.clearViewOffset(); camera.updateProjectionMatrix(); }
};
function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; camera.aspect = w / h; if (W.mode === 'orbit') camera.fov = camera.aspect < 0.8 ? 64 : camera.aspect < 1.2 ? 56 : 48; W.layout(); renderer.setSize(w, h, false); if (composer) { composer.setPixelRatio(ratio); composer.setSize(w, h); } }
addEventListener('resize', resize);

function gateState() {
  const s = state; const early = s.hour < 8, late = s.hour >= s.sunset, highT = s.tide > 0.62;
  s.open = !(early || late || highT); s.why = late ? '日落後禁止進入' : early ? '最早上午 8:00 開放' : highT ? '滿潮管制，請勿進入' : '請依巡守人員指示通行';
}

let prev = performance.now(), T = 0, fpsT = 0, fpsN = 0, slow = 0, paused = false;
document.addEventListener('visibilitychange', () => { paused = document.hidden; prev = performance.now(); });
const mv = new THREE.Vector3(), rt = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame); if (paused) return;
  const dt = Math.min((now - prev) / 1000, 0.1); prev = now; T += dt;
  step(dt); fpsT += dt; fpsN++;
  // 自動降低解析度以維持流暢
  if (fpsT > 1.6) { const f = fpsN / fpsT; W.fps = f; fpsT = fpsN = 0; if (f < 30 && ratio > 0.62 && T > 4) { if (++slow > 1) { ratio = Math.max(0.62, ratio * 0.85); renderer.setPixelRatio(ratio); resize(); slow = 0; } } else slow = 0; }
}
function step(dt) {
  const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0), r = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  if (W.mode === 'orbit') {
    if ((f || r) && !flight) { camera.getWorldDirection(mv).setY(0).normalize(); rt.set(-mv.z, 0, mv.x); const s = clamp(camera.position.distanceTo(controls.target) * 0.8, 5, 60) * dt; mv.multiplyScalar(f * s).addScaledVector(rt, r * s); camera.position.add(mv); controls.target.add(mv); }
    const t = controls.target; t.x = clamp(t.x, -420, 420); t.z = clamp(t.z, -300, 300); t.y = clamp(t.y, 0, 60);
    controls.update(dt); const c = camera.position, y = floorY(c.x, c.z) + 0.55; if (c.y < y) c.y = y;
  } else {
    if (W.mode === 'walk') {
      const m = look.move || f; const tan = walk.getTangentAt(clamp(look.u, 0, 1)), face = -Math.sin(look.yaw) * tan.x - Math.cos(look.yaw) * tan.z >= 0 ? 1 : -1;
      look.u = clamp(look.u + m * face * dt * 3.2 / 186, 0, 1.03); look.yaw -= r * dt * 1.4;
      walk.getPointAt(Math.min(1, look.u), mv); if (look.u > 1) mv.x -= (look.u - 1) * 330; const bob = m ? Math.sin(T * 9) * 0.025 : 0; mv.y += 1.62 + bob; camera.position.lerp(mv, Math.min(1, dt * 7));
      if (m) { W.stepT = (W.stepT ?? 0) + dt; if (W.stepT > 0.42) { W.stepT = 0; sfx('step'); } }
    }
    camera.rotation.order = 'YXZ'; camera.rotation.set(look.pitch, look.yaw, 0); if (Math.abs(camera.fov - look.fov) > 0.01) { camera.fov += (look.fov - camera.fov) * Math.min(1, dt * 7); camera.updateProjectionMatrix(); }
  }
  gateState(); for (const fn of W.tick) fn(dt, T);
  updateAudio(W, dt); W.uiTick?.(dt, T);
  W.liveCam?.(renderer);
  if (frameN++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
  if (composer) composer.render(); else renderer.render(scene, camera);
}
W.step = step;

const bar = $('#boot-bar'), msg = $('#boot-msg'), rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; setTimeout(() => c.port2.postMessage(0), 16); });
async function boot() {
  const steps = [['鋪上天空與潮水', () => buildEnv(W)], ['搭建燈塔、木棧道與風車', () => buildBuildings(W)], ['種下雲林莞草、喚來候鳥', () => buildNature(W)], ['安排遊客與巡守員', () => buildPeople(W)], ['發動公車與漁船', () => buildVehicles(W)], ['點亮儀表板', () => buildScreens(W)], ['計算光影', () => { W.applyTime(); bake(W.G); resize(); }]];
  for (let i = 0; i < steps.length; i++) { msg.textContent = steps[i][0] + '⋯'; bar.style.width = `${(i + 0.4) / steps.length * 100}%`; await rest(); steps[i][1](); }
  initUI(W); initTour(W); W.fly(STOPS[0].pos, STOPS[0].tgt, 5);
  bar.style.width = '100%'; document.body.classList.add('ready'); requestAnimationFrame(frame);
  loadWeather(W); buildClean(W).catch(e => console.warn('物理引擎未載入，淨灘區停用', e));
}
boot().catch(e => { console.error(e); msg.textContent = '場景載入失敗，請重新整理頁面。'; });

if ('serviceWorker' in navigator && !location.search.includes('nosw')) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
