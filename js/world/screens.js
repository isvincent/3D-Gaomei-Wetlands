// 場景中的儀表板、LED 看板與指針儀表（以 Canvas 即時繪製）
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, put, box, cyl, bake, dyn, canvasTex, FONT, roundRect, clamp, tideY } from './util.js';
import { SPECIES } from '../data.js';

export const hhmm = h => { h = (h + 24) % 24; let m = Math.round(h * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
export const dirName = d => DIRS[Math.round(d / 45) % 8] + '風';
export const WX = c => c == null ? '模擬天氣' : c === 0 ? '晴' : c < 3 ? '晴時多雲' : c === 3 ? '陰' : c < 50 ? '有霧' : c < 60 ? '毛毛雨' : c < 70 ? '下雨' : c < 80 ? '降雪' : c < 90 ? '陣雨' : '雷雨';

const BG = '#0d3038', INK = '#f3f7f5', MUT = '#9cc0c1', RED = '#ff6a4d', YEL = '#ffd166', GRN = '#6fd68b', CY = '#69d2e0';

function frame(g, w, h, title, note) {
  g.fillStyle = BG; g.fillRect(0, 0, w, h);
  g.fillStyle = '#15454f'; g.fillRect(0, 0, w, 78);
  g.fillStyle = INK; g.font = `900 40px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(title, 34, 41);
  g.font = `500 26px ${FONT}`; g.textAlign = 'right'; g.fillStyle = MUT; g.fillText(note, w - 34, 42); g.textAlign = 'left';
}
const txt = (g, s, x, y, size, c = INK, wt = 700, al = 'left') => { g.font = `${wt} ${size}px ${FONT}`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); g.textAlign = 'left'; };

function wrap(g, s, x, y, max, lh) { let l = ''; for (const c of s) { if (g.measureText(l + c).width > max) { g.fillText(l, x, y); y += lh; l = c; } else l += c; } g.fillText(l, x, y); return y + lh; }

export const DRAW = {
  tide(g, w, h, s) {
    frame(g, w, h, '潮汐與木棧道狀態', '情境模擬');
    const c = s.open ? GRN : RED; g.fillStyle = c; roundRect(g, 34, 104, 400, 116, 14); g.fill();
    txt(g, s.open ? '開放通行' : '暫停開放', 234, 182, 60, '#0d2228', 900, 'center');
    txt(g, s.why, 462, 150, 32, INK, 700); txt(g, `情境時刻 ${hhmm(s.hour)}　日落 ${hhmm(s.sunset)}`, 462, 200, 30, MUT, 500);
    const x0 = 60, x1 = w - 40, y0 = 270, y1 = h - 66;
    g.fillStyle = 'rgba(255,106,77,.2)'; g.fillRect(x0, y0, x1 - x0, (y1 - y0) * 0.38);
    txt(g, '管制水位', x0 + 12, y0 + 32, 24, '#ffb3a2', 500);
    const Y = t => y1 - t * (y1 - y0);
    g.beginPath(); g.moveTo(x0, y1);
    const ph = Math.asin(clamp(s.tide * 2 - 1, -1, 1));
    for (let i = 0; i <= 120; i++) g.lineTo(x0 + (x1 - x0) * i / 120, Y((Math.sin((i / 120 - 0.5) * 12.6 + ph) + 1) / 2));
    g.lineTo(x1, y1); g.closePath(); g.fillStyle = 'rgba(105,210,224,.38)'; g.fill(); g.strokeStyle = CY; g.lineWidth = 5; g.stroke();
    const mx = (x0 + x1) / 2; g.strokeStyle = YEL; g.lineWidth = 3; g.beginPath(); g.moveTo(mx, y0); g.lineTo(mx, y1); g.stroke();
    g.fillStyle = YEL; g.beginPath(); g.arc(mx, Y(s.tide), 12, 0, 7); g.fill(); txt(g, `潮位 ${Math.round(s.tide * 100)}%`, mx + 20, Y(s.tide) - 14, 32, YEL, 900);
    txt(g, '12 小時前', x0, h - 26, 22, MUT, 500); txt(g, '現在', mx, h - 26, 22, YEL, 700, 'center'); txt(g, '12 小時後', x1, h - 26, 22, MUT, 500, 'right');
  },
  wind(g, w, h, s, W) {
    frame(g, w, h, '風力發電監控', '教學模型，非台電資料');
    txt(g, s.wind.toFixed(1), 40, 210, 110, INK, 900); txt(g, '公尺／秒', 260, 208, 30, MUT, 500);
    txt(g, (s.kw / 1000).toFixed(1), 520, 210, 110, YEL, 900); txt(g, 'MW 總發電', 740, 208, 30, MUT, 500);
    const T = W.turbines, bw = (w - 80) / T.length;
    T.forEach((t, i) => { const x = 40 + i * bw, H = 190, k = t.kw / 2000; g.fillStyle = '#1b4a54'; g.fillRect(x, 262, bw - 14, H); g.fillStyle = !t.on ? RED : t === W.sel ? YEL : GRN; g.fillRect(x, 262 + H * (1 - k), bw - 14, H * k); txt(g, t.on ? t.rpm.toFixed(0) : '停', x + (bw - 14) / 2, 492, 28, t.on ? INK : RED, 700, 'center'); txt(g, `${t.id}`, x + (bw - 14) / 2, 528, 24, MUT, 500, 'center'); });
    txt(g, '柱高為發電量，數字為每分鐘轉速', 40, h - 28, 26, MUT, 500); txt(g, dirName(s.windDir), w - 40, h - 28, 30, INK, 700, 'right');
  },
  weather(g, w, h, s) {
    const x = s.wx; frame(g, w, h, '即時氣象', x.live ? `Open-Meteo ${x.time}` : '離線模擬值');
    txt(g, `${x.temp.toFixed(1)}°`, 40, 240, 150, INK, 900); txt(g, WX(x.code), 440, 160, 56, YEL, 900); txt(g, `體感受風影響，請備防風外套`, 440, 220, 30, MUT, 500);
    [['濕度', `${Math.round(x.hum)}%`, x.hum / 100, CY], ['平均風速', `${x.wind.toFixed(1)} m/s`, x.wind / 20, GRN], ['最大陣風', `${x.gust.toFixed(1)} m/s`, x.gust / 30, RED], ['雲量', `${Math.round(x.cloud)}%`, x.cloud / 100, MUT]].forEach(([n, v, k, c], i) => {
      const y = 300 + i * 68; txt(g, n, 40, y + 28, 32, INK, 500); g.fillStyle = '#1b4a54'; roundRect(g, 200, y, 540, 34, 17); g.fill(); g.fillStyle = c; roundRect(g, 200, y, Math.max(34, 540 * clamp(k, 0, 1)), 34, 17); g.fill(); txt(g, v, w - 40, y + 30, 36, INK, 900, 'right');
    });
  },
  species(g, w, h, s, W, t) {
    const i = Math.floor(t / 7) % SPECIES.length, sp = SPECIES[i]; frame(g, w, h, '濕地物種圖鑑', `${i + 1}／${SPECIES.length}`);
    const hue = [200, 340, 35, 28, 14, 150, 95, 265][i]; g.fillStyle = `hsl(${hue} 45% 42%)`; roundRect(g, 40, 116, 330, 400, 20); g.fill();
    g.fillStyle = `hsl(${hue} 60% 82%)`; ICON[sp.id](g, 205, 330);
    txt(g, sp.t, 410, 190, 68, INK, 900); txt(g, sp.l, 412, 240, 28, YEL, 500); g.font = `500 35px ${FONT}`; g.fillStyle = INK; wrap(g, sp.d, 410, 306, w - 450, 54);
    g.fillStyle = '#1b4a54'; g.fillRect(40, h - 40, w - 80, 10); g.fillStyle = YEL; g.fillRect(40, h - 40, (w - 80) * ((t / 7) % 1), 10);
  }
};
// 物種剪影
const leg = (g, x, y, l) => { g.fillRect(x, y, 6, l); };
const birdIcon = (neck, legs, bill) => (g, x, y) => { g.beginPath(); g.ellipse(x - 10, y, 78, 42, -0.15, 0, 7); g.fill(); leg(g, x - 26, y + 20, legs); leg(g, x + 4, y + 20, legs); g.lineWidth = 20; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x + 48, y - 14); g.quadraticCurveTo(x + 88, y - 14 - neck * 0.5, x + 56, y - 20 - neck); g.stroke(); g.beginPath(); g.arc(x + 58, y - 24 - neck, 19, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.moveTo(x + 70, y - 24 - neck); g.quadraticCurveTo(x + 100 + bill, y - 24 - neck, x + 96 + bill, y - 20 - neck + bill * 0.7); g.stroke(); };
const ICON = {
  egret: birdIcon(110, 130, 6), stilt: birdIcon(46, 160, 2), plover: birdIcon(12, 60, -18), curlew: birdIcon(56, 110, 46),
  crab(g, x, y) { g.beginPath(); g.ellipse(x, y, 82, 48, 0, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = g.fillStyle; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + s * 60, y + k * 10); g.lineTo(x + s * (104 + k * 5), y - 6 + k * 18); g.lineTo(x + s * (118 + k * 3), y + 40 + k * 20); g.stroke(); } g.beginPath(); g.ellipse(x + 78, y - 78, 54, 26, -0.6, 0, 7); g.fill(); g.fillRect(x - 24, y - 76, 7, 34); g.fillRect(x + 14, y - 76, 7, 34); },
  skipper(g, x, y) { g.beginPath(); g.ellipse(x - 6, y, 112, 30, -0.08, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 100, y); g.lineTo(x - 146, y - 34); g.lineTo(x - 140, y + 30); g.fill(); g.beginPath(); g.moveTo(x - 30, y - 22); g.lineTo(x - 4, y - 92); g.lineTo(x + 44, y - 26); g.fill(); g.beginPath(); g.arc(x + 74, y - 38, 16, 0, 7); g.fill(); },
  sedge(g, x, y) { g.lineWidth = 9; g.strokeStyle = g.fillStyle; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(x + i * 9, y + 160); g.quadraticCurveTo(x + i * 14, y - 20, x + i * 25, y - 150 + Math.abs(i) * 17); g.stroke(); } },
  hygro(g, x, y) { for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * 50, y - 40 + Math.sin(k * 1.257) * 50, 40, 26, k * 1.257, 0, 7); g.fill(); } g.fillRect(x - 5, y, 10, 160); g.beginPath(); g.ellipse(x + 44, y + 90, 48, 17, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 44, y + 116, 48, 17, 0.5, 0, 7); g.fill(); }
};

export function buildScreens(W) {
  const { scene, state, Q, G } = W, list = [];
  const face = tex => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const make = (key, w, h, draw, every = 1) => { const tex = canvasTex(w, h, g => { g.fillStyle = BG; g.fillRect(0, 0, w, h); }); const s = { key, tex, draw, every, next: Math.random() * 0.5 }; list.push(s); return s; };

  // 展廳主牆五面螢幕
  const wall = new THREE.Group(); wall.position.set(140.72, 5.15, 60); wall.rotation.y = -Math.PI / 2; scene.add(wall);
  const names = { tide: '潮汐與木棧道狀態', wind: '風力發電監控', weather: '即時氣象', species: '濕地物種圖鑑' };
  ['tide', 'wind', 'weather', 'species', 'live'].forEach((k, i) => {
    const x = (i - 2) * 5.75; put(wall, box(5.5, 3.42, 0.14), M(0x11191c), x, 0, 0);
    if (k === 'live') {
      const rt = new THREE.WebGLRenderTarget(512, 304, { samples: Q.high ? 2 : 0 }), cam = new THREE.PerspectiveCamera(48, 512 / 304, 1, 900); cam.position.set(-92, 9, -30); cam.lookAt(-134, 2, -42);
      const m = put(wall, new THREE.PlaneGeometry(5.3, 3.22), new THREE.MeshBasicMaterial({ map: rt.texture }), x, 0, 0.09); m.castShadow = false;
      const lab = put(wall, new THREE.PlaneGeometry(2.6, 0.36), face(canvasTex(520, 72, (g, w, h) => { g.fillStyle = '#c8321f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 38px ${FONT}`; g.textBaseline = 'middle'; g.fillText('● 場景攝影機　觀景平台', 18, h / 2 + 2); })), x - 1.3, 1.4, 0.1); lab.castShadow = false;
      let f = 0; W.liveCam = r => { if (++f % (Q.high ? 4 : 10) || W.camera.position.distanceTo(wall.position) > 45) return; const v = W.water.visible, sh = r.shadowMap.autoUpdate; W.water.visible = true; r.shadowMap.autoUpdate = false; wall.visible = false; r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(null); wall.visible = true; W.water.visible = v; r.shadowMap.autoUpdate = sh; };
      W.addPick(m, { box: [5.3, 3.2, 0.3, 0, 0, 0], title: '場景即時影像', sub: '觀景平台攝影機', text: '這是場景裡另一台攝影機拍到的畫面，不是現場的網路攝影機。', on: () => W.goStop('mirror') });
      return;
    }
    const s = make(k, 1024, 608, DRAW[k], k === 'species' ? 0.2 : 0.6), m = put(wall, new THREE.PlaneGeometry(5.3, 3.15), face(s.tex), x, 0, 0.09); m.castShadow = false;
    W.addPick(m, { box: [5.3, 3.2, 0.3, 0, 0, 0], title: names[k], silent: true, on: () => { W.showScreen(names[k], s.tex.image); W.sfx('tap'); } });
  });
  bake(wall);
  const spill = new THREE.PointLight(0x9fe0e8, 9, 16, 1.8); spill.position.set(136, 5, 60); scene.add(spill);

  // 控制台與三個指針儀表
  const desk = new THREE.Group(); desk.position.set(136.4, 1.44, 60); desk.rotation.y = -Math.PI / 2; scene.add(desk);
  put(desk, new RoundedBoxGeometry(7.6, 0.9, 1.1, 3, 0.08), M(0x22404a), 0, 0.45, 0); const top = new THREE.Group(); top.position.set(0, 1.18, 0.1); top.rotation.x = -0.62; desk.add(top); put(top, box(7.4, 1.5, 0.12), M(0xe9e4d8), 0, 0, 0);
  const dials = [['風速 m/s', 30, () => state.wind], ['潮位 %', 100, () => state.tide * 100], ['發電 MW', 22, () => state.kw / 1000]].map(([name, max, get], i) => {
    const x = (i - 1) * 2.3, tex = canvasTex(256, 256, (g, w) => {
      g.fillStyle = '#fdfcf7'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.lineWidth = 12;
      const A = k => Math.PI * (0.78 + k * 1.44); for (const [a, b, c] of [[0, 0.6, '#3f9b6a'], [0.6, 0.83, '#f0b429'], [0.83, 1, '#d6402a']]) { g.strokeStyle = c; g.beginPath(); g.arc(128, 128, 106, A(a), A(b)); g.stroke(); }
      g.fillStyle = '#12343b'; g.textAlign = 'center'; g.font = `700 21px ${FONT}`; for (let k = 0; k <= 5; k++) { const a = A(k / 5); g.fillText(Math.round(max * k / 5), 128 + Math.cos(a) * 80, 135 + Math.sin(a) * 80); } g.font = `900 26px ${FONT}`; g.fillText(name, 128, 216);
    });
    put(top, cyl(0.68, 0.68, 0.08, 36), M(0x2c3437), x, 0, 0.08, Math.PI / 2); put(top, new THREE.CircleGeometry(0.62, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), x, 0, 0.125);
    const n = dyn(new THREE.Group()); n.position.set(x, 0, 0.14); top.add(n); put(n, box(0.5, 0.035, 0.02), M(0xc8321f), 0.2, 0, 0); put(n, cyl(0.06, 0.06, 0.05, 14), M(0x22282a), 0, 0, 0.01, Math.PI / 2); bake(n); return { n, max, get };
  });
  const btns = [0xd6402a, 0xf0b429, 0x3f9b6a, 0x3d7fb0].map((c, i) => put(top, cyl(0.07, 0.07, 0.06, 14), dynMat(c), -3.5 + (i % 2) * 0.24 + (i > 1 ? 6.76 : 0), -0.3, 0.09, Math.PI / 2)); btns.forEach(dyn);
  bake(desk);
  W.tick.push((dt, t) => { for (const d of dials) { const k = clamp(d.get() / d.max, 0, 1) + Math.sin(t * 7 + d.max) * 0.004; const to = -Math.PI * (0.78 + k * 1.44); d.n.rotation.z += (to - d.n.rotation.z) * Math.min(1, dt * 3); } btns.forEach((b, i) => { b.material.emissiveIntensity = Math.sin(t * (1.4 + i * 0.7) + i) > 0 ? 1.6 : 0.1; }); });

  // 入口 LED 看板
  const led = make('led', 768, 384, (g, w, h, s) => {
    g.fillStyle = '#0a0d0c'; g.fillRect(0, 0, w, h); const c = s.open ? '#4dff88' : '#ff4a36'; txt(g, s.open ? '木棧道 開放中' : '木棧道 關閉', w / 2, 116, 88, c, 900, 'center');
    txt(g, s.why, w / 2, 196, 44, '#ffc93d', 700, 'center'); txt(g, `潮位 ${Math.round(s.tide * 100)}%　風速 ${s.wind.toFixed(1)} m/s`, w / 2, 272, 42, '#ffe9b0', 700, 'center'); txt(g, `情境時刻 ${hhmm(s.hour)}　日落 ${hhmm(s.sunset)}`, w / 2, 340, 40, '#8fd7ff', 700, 'center');
  }, 0.4);
  const lg = new THREE.Group(); lg.position.set(61.6, 4, -34.6); lg.rotation.y = Math.PI / 2; scene.add(lg); put(lg, box(3.5, 1.9, 0.2), M(0x1d2426), 0, 2.5, 0); for (const s of [-1.2, 1.2]) put(lg, cyl(0.07, 0.07, 1.7, 10), M(0x1d2426), s, 0.8, 0); put(lg, new THREE.PlaneGeometry(3.3, 1.65), face(led.tex), 0, 2.5, 0.11); W.addPick(lg, { box: [3.5, 1.9, 0.4, 0, 2.5, 0], title: '木棧道電子看板', silent: true, on: () => W.showScreen('木棧道電子看板', led.tex.image) }); bake(lg);

  // 公車站 LED 動態看板
  const bus = make('bus', 768, 300, (g, w, h, s, W, t) => {
    g.fillStyle = '#0a0d0c'; g.fillRect(0, 0, w, h); txt(g, '高美濕地　公車路線示意', 24, 50, 36, '#8fd7ff', 700); const m = W.busEta ?? 3;
    [['178', '清水車站', m], ['179', '清水車站', m + 14], ['309', '台中車站（三順路）', m + 26]].forEach(([r, d, e], i) => { const y = 118 + i * 72; txt(g, r, 24, y, 58, '#ffc93d', 900); txt(g, d, 160, y - 4, 42, '#ffe9b0', 700); txt(g, e < 1 ? '進站中' : `${Math.round(e)} 分`, w - 24, y, 46, e < 1 ? (Math.sin(t * 6) > 0 ? '#ff4a36' : '#5a1a14') : '#4dff88', 900, 'right'); });
  }, 0.4);
  const bg = new THREE.Group(); bg.position.set(94.2, 3.45, 5); bg.rotation.y = -Math.PI / 2; scene.add(bg); put(bg, box(3.4, 1.4, 0.16), M(0x1d2426), 0, 0, 0); put(bg, new THREE.PlaneGeometry(3.25, 1.27), face(bus.tex), 0, 0, 0.09); W.addPick(bg, { box: [3.4, 1.4, 0.3, 0, 0, 0], title: '公車動態看板', sub: '示意畫面', text: '時間為場景模擬，不是實際班次。出發前請查詢台中公車即時動態。', on: () => W.showScreen('公車動態看板（示意）', bus.tex.image) }); bake(bg);

  // 淨灘計數看板
  const cl = make('clean', 640, 300, (g, w, h, s) => { g.fillStyle = '#0a0d0c'; g.fillRect(0, 0, w, h); const [a, b] = W.cleanCount ?? [0, 10]; txt(g, '淨灘任務', 28, 60, 44, '#8fd7ff', 700); txt(g, `${a}`, 60, 212, 160, '#4dff88', 900); txt(g, `／${b} 件`, 60 + (a > 9 ? 200 : 110), 208, 64, '#ffe9b0', 700); txt(g, a >= b ? '完成，謝謝您！' : '拖進藍色回收箱', 30, 274, 38, '#ffc93d', 700); }, 0.3);
  const cg = new THREE.Group(); cg.position.set(112.8, 1.2, 39.4); cg.rotation.y = -2.5; scene.add(cg); put(cg, box(3, 1.45, 0.16), M(0x1d2426), 0, 2.2, 0); for (const s of [-1.1, 1.1]) put(cg, cyl(0.06, 0.06, 1.6, 8), M(0x1d2426), s, 0.8, 0); put(cg, new THREE.PlaneGeometry(2.85, 1.32), face(cl.tex), 0, 2.2, 0.09); bake(cg);

  W.tick.push((dt, t) => { for (const s of list) { s.next -= dt; if (s.next > 0) continue; s.next = s.every; const { g, w, h } = s.tex.userData; s.draw(g, w, h, state, W, t); s.tex.needsUpdate = true; break; } });
}
const dynMat = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5 });
