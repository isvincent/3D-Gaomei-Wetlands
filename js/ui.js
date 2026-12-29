// 介面：導覽卡、資訊面板、儀表板、場景標籤與對話
import * as THREE from 'three';
import { STOPS, PHOTO, TRANSPORT, TRANSPORT_NOTES, ZONES, RULES, PLACES, ROUTES, LINKS, CHECKED } from './data.js';
import { speech } from './speech.js';
import { audio, startAudio, setSound, sfx } from './audio.js';
import { openSlots, loadWeather } from './weather.js';
import { openMap, focusPlace, km } from './map.js';
import { hhmm, dirName, WX } from './world/screens.js';
import { clamp } from './world/util.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ico = n => `<svg><use href="#i-${n}"/></svg>`;
const ext = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const nav = p => `https://www.google.com/maps/dir/?api=1&destination=${p.c[1]},${p.c[0]}`;

export function initUI(W) {
  const { state, store } = W; let toastT = 0, panel = null;
  W.toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); };

  // ── 進場 ──
  const enter = tour => {
    document.body.classList.add('in'); startAudio().catch(() => W.toast('音效無法載入，導覽仍可正常使用'));
    if (tour) { W.tour.go(0, true); if (!speech.hasTW) setTimeout(() => W.toast(speech.voices.length ? '裝置沒有台灣語音，請到設定選擇其他語音' : '裝置沒有中文語音，將以字幕導覽'), 1200); } else W.toast('拖曳旋轉、滾輪或雙指縮放，點一下人物試試看');
  };
  $('#go-tour').onclick = () => enter(true); $('#go-free').onclick = () => enter(false);

  speech.onmute = () => W.toast('這個瀏覽器無法播放語音，已改用字幕導覽。建議使用 Edge 或 Chrome');

  // ── 站點列 ──
  $('#rail').innerHTML = STOPS.map((s, i) => `<li><button type="button" data-i="${i}">${i + 1}. ${s.name.replace('木棧道盡頭的', '').replace('景觀橋與海堤自行車道', '景觀橋與單車道').replace('雲林莞草與核心區', '雲林莞草').replace('公車站與停車場', '公車與停車')}</button></li>`).join('');
  $('#rail').onclick = e => { const b = e.target.closest('button'); if (b) W.tour.go(+b.dataset.i); };
  $('#rail').addEventListener('wheel', e => { $('#rail').scrollLeft += e.deltaY; }, { passive: true });

  // ── 導覽卡 ──
  W.renderGuide = () => {
    const t = W.tour, s = STOPS[t.i];
    if (W.shown !== t.i) {
      W.shown = t.i; $('#g-count').textContent = `第 ${t.i + 1} 站，共 ${STOPS.length} 站`; $('#g-name').textContent = s.name; $('#g-sub').textContent = s.sub;
      $('#g-text').replaceChildren(...t.lines[t.i].map((l, i) => { const e = document.createElement('span'); e.textContent = l; e.title = '點一下，從這句開始聽'; e.onclick = () => t.seek(i); return e; }));
      $('#g-facts').innerHTML = s.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); $('#g-tip').textContent = s.tip; $('#g-body').scrollTop = 0;
      $$('#rail button').forEach((b, i) => i === t.i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
      const c = $('#rail [aria-current]'), r = $('#rail'); r.scrollTo({ left: c.offsetLeft - r.clientWidth / 2 + c.offsetWidth / 2, behavior: 'smooth' });
    }
    $('#g-play').innerHTML = ico(t.playing ? 'pause' : 'play') + `<span>${t.playing ? '暫停' : t.line ? '繼續' : '播放語音'}</span>`; $('#g-auto').checked = t.auto; W.renderLine();
  };
  W.renderLine = () => {
    const t = W.tour, el = $('#g-text'); $('#g-line').textContent = t.lines[t.i][t.line];
    [...el.children].forEach((c, i) => c.classList.toggle('now', t.playing && i === t.line)); const n = el.children[t.line]; if (t.playing && n) $('#g-body').scrollTo({ top: n.offsetTop - $('#g-body').offsetTop - 60, behavior: 'smooth' });
  };
  $('#g-play').onclick = () => W.tour.toggle(); $('#g-next').onclick = () => W.tour.next(); $('#g-prev').onclick = () => W.tour.prev(); $('#g-replay').onclick = () => W.tour.replay();
  $('#g-auto').onchange = e => { W.tour.auto = e.target.checked; store.set('auto', e.target.checked); };
  $('#g-more').onclick = () => { const o = $('#guide').classList.toggle('g-open'); $('#g-more').setAttribute('aria-expanded', o); };

  // ── 工具列 ──
  W.syncTools = () => { const p = (id, v) => $(id).setAttribute('aria-pressed', v); p('#t-walk', W.mode === 'walk'); p('#t-scope', W.mode === 'scope'); p('#t-zone', W.zones.visible); p('#t-tag', W.labels); p('#t-sound', audio.on); $('#t-sound use').setAttribute('href', audio.on ? '#i-sound' : '#i-mute'); };
  W.onMode = () => W.syncTools();
  $('#t-home').onclick = $('#brand').onclick = () => { W.hideInfo(); W.home(); };
  $('#t-walk').onclick = () => { const on = W.mode !== 'walk'; W.walkMode(on); if (on) W.toast('拖曳看四周，按住箭頭或 W、S 前進後退'); };
  $('#t-scope').onclick = () => { const on = W.mode !== 'scope'; W.scope(on); if (on) W.toast('拖曳搜尋，滾輪或雙指調整倍率'); };
  $('#t-zone').onclick = () => { W.zones.visible = !W.zones.visible; W.syncTools(); W.toast(W.zones.visible ? '綠色核心區、紫色緩衝區、黃色永續利用區' : '已關閉分區圖層'); };
  $('#t-tag').onclick = () => { W.labels = !W.labels; W.syncTools(); };
  $('#t-sound').onclick = () => { setSound(!audio.on); W.syncTools(); };
  $('#t-full').onclick = () => { const d = document, r = d.documentElement; if (d.fullscreenElement) d.exitFullscreen(); else if (r.requestFullscreen) r.requestFullscreen().catch(() => {}); else W.toast('這個瀏覽器不支援全螢幕，可加入主畫面使用'); };
  for (const [id, v] of [['#p-f', 1], ['#p-b', -1]]) { const b = $(id); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); W.look.move = v; }; b.onpointerup = b.onpointercancel = () => { W.look.move = 0; }; b.oncontextmenu = e => e.preventDefault(); }
  $('#p-x').onclick = () => W.setMode('orbit');

  // ── 物件資訊與人物對話 ──
  const info = $('#info'); W.showInfo = p => { info.children[1].textContent = p.title; info.children[2].textContent = p.sub ?? ''; info.children[3].textContent = p.text ?? ''; info.hidden = false; }; W.hideInfo = () => { info.hidden = true; }; $('#info-x').onclick = W.hideInfo;
  const bub = $('#bubble'); let talk = null; const v = new THREE.Vector3();
  W.talk = (g, name, text, size = 1) => { talk = { g, h: 1.95 * size, t: 3 + text.length * 0.22 }; bub.children[0].textContent = name; bub.children[1].textContent = text; bub.hidden = false; if (!W.tour.playing) speech.play([text], { pitch: size < 0.8 ? 1.45 : 1 }); };

  // ── 站點標籤 ──
  const pins = STOPS.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = `${i + 1} ${s.name.split('與')[0].replace('木棧道盡頭的', '')}`; b.onclick = () => W.tour.go(i); if (['overview', 'night'].includes(s.id)) return null; $('#pins').append(b); const at = { visitor: [122, 12, 60], table: [116.5, 5.5, 66], lighthouse: [124, 38, -84], turbine: [6, 52, 200], bridge: [66, 19.500, 100], gate: [57, 9.5, -40], bus: [94.6, 6, 5], clean: [106, 4.5, 34], mirror: [-131, 5.500, -40], sedge: [16, 4, -26], crab: [-18, 3.2, -33], birds: [-62, 3.6, -22] }[s.id]; return { b, at: new THREE.Vector3(...at), i }; }).filter(Boolean);
  const project = p => { v.copy(p).project(W.camera); return v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 ? [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] : null; };

  let tick = 0;
  W.uiTick = dt => {
    if (talk) { talk.t -= dt; v.copy(talk.g.position); v.y += talk.h; const q = project(v.clone()); if (talk.t < 0 || !q || W.camera.position.distanceTo(talk.g.position) > 90) { if (talk.t < 0) talk = null; bub.style.opacity = 0; if (!talk) bub.hidden = true; } else { bub.style.opacity = 1; bub.style.transform = `translate(${clamp(q[0] - 125, 8, innerWidth - 258)}px,${Math.max(70, q[1] - bub.offsetHeight - 12)}px)`; } }
    const used = [], wide = innerWidth > 820, L = wide ? 490 : 50, B = innerHeight - (wide ? 75 : 250), hid = q => q[1] < 125 || q[1] > B || q[0] < L || q[0] > innerWidth - (wide ? 150 : 100);
    for (const p of pins) { const d = W.camera.position.distanceTo(p.at), q = W.labels && d > 34 && d < 330 && !(W.tour?.playing && d < 90) ? project(p.at) : null; const hit = q && (hid(q) || used.some(u => Math.abs(u[0] - q[0]) < 105 && Math.abs(u[1] - q[1]) < 36)); if (q && !hit) { used.push([...q]); p.b.style.display = ''; p.b.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%) translateY(-15px)`; } else p.b.style.display = 'none'; }
    if ((tick += dt) > 0.15) { tick = 0; if (panel === 'dash') dashTick(); }
  };

  // ── 螢幕放大 ──
  const dlg = $('#screen'); W.showScreen = (t, cv) => { dlg.querySelector('h2').textContent = t; dlg.querySelector('div').replaceChildren(cv); dlg.showModal(); }; dlg.querySelector('button').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };

  // ── 面板 ──
  const P = {
    photo: ['必拍亮點', () => `<div class="list">${PHOTO.map(p => `<button type="button" class="shot" data-stop="${p.stop}"><b>${p.t}</b><span>${p.when}</span><p>${p.how}</p></button>`).join('')}</div><p class="sm">點選任一項，鏡頭會飛到對應的位置。</p>`, b => b.querySelectorAll('[data-stop]').forEach(e => { e.onclick = () => W.goStop(e.dataset.stop); })],
    map: ['週邊地圖', () => { const w = PLACES[0].c; return `<div class="mapwrap"><div id="map"></div><div class="places"><h3>週邊景點</h3>${PLACES.map(p => `<button type="button" data-p="${p.id}"><b>${p.t}<small>${p.id === 'wet' ? '起點' : km(w, p.c).toFixed(1) + ' 公里'}</small></b><span>${p.d}　停留：${p.stay}</span></button><a href="${nav(p)}" target="_blank" rel="noopener">Google 地圖導航</a>`).join('')}<h3>建議路線</h3>${ROUTES.map(r => `<p><b>${r.t}</b></p><p class="sm" style="margin-bottom:10px">${r.d}</p>`).join('')}<p class="sm">距離為木棧道到各景點的直線距離，實際道路較長。</p></div></div>`; }, async b => {
      const sel = id => b.querySelectorAll('[data-p]').forEach(e => { const on = e.dataset.p === id; e.classList.toggle('on', on); if (on) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
      b.querySelectorAll('[data-p]').forEach(e => { e.onclick = () => { focusPlace(e.dataset.p); sel(e.dataset.p); if (innerWidth < 821) b.scrollTo({ top: 0, behavior: 'smooth' }); }; });
      if (!await openMap(b.querySelector('#map'), sel)) b.querySelector('#map').innerHTML = '<p class="fail">地圖需要網路連線。右側清單與導航連結仍可使用。</p>';
    }],
    go: ['交通方式', () => `<div class="list">${TRANSPORT.map(t => `<div class="way"><b>${t.t}</b><p>${t.d}</p><ol class="steps">${t.s.map(x => `<li>${x}</li>`).join('')}</ol></div>`).join('')}</div><h3>停車與提醒</h3><ul class="bul">${TRANSPORT_NOTES.map(x => `<li>${x}</li>`).join('')}</ul><div class="row"><a class="btn" style="display:grid;place-items:center;text-decoration:none" href="${nav(PLACES[0])}" target="_blank" rel="noopener">導航到木棧道</a><button type="button" class="btn alt" data-stop="bus">看公車站位置</button></div><p class="sm" style="margin-top:14px">資料整理於 ${CHECKED}，路線、票價與管制可能變動。</p>`, b => { b.querySelector('[data-stop]').onclick = () => W.goStop('bus'); }],
    rule: ['入園規範', () => `<div class="calc"><h3 style="margin:0 0 8px">木棧道開放時段試算</h3><div class="two"><label for="c-d">日期<input type="date" id="c-d"></label><label class="sw" style="align-self:end;margin:0"><input type="checkbox" id="c-s"><i></i><span>大潮日</span></label><label for="c-1">第一次滿潮<input type="time" id="c-1"></label><label for="c-2">第二次滿潮<input type="time" id="c-2"></label></div><div class="day" id="c-bar"></div><div class="hrs"><span>6:00</span><span>9:00</span><span>12:00</span><span>15:00</span><span>18:00</span></div><strong id="c-out" aria-live="polite"></strong><p class="sm">先到${ext(LINKS.tide, '中央氣象署清水區潮汐預報')}查當天的滿潮時間再填入。結果只依公告原則推算，實際開放以${ext(LINKS.board, '海岸資源漁業發展所')}公告與現場巡守人員為準。</p></div>
      <h3>開放原則</h3><ul class="bul"><li>木棧道最早上午 8:00 開放，日落關閉。</li><li>每次滿潮前後 1.5 小時、大潮前後 2 小時關閉。</li><li>每年會有數天維護停開，天候或海況不佳時也可能臨時調整。</li></ul>
      <h3>三種分區</h3>${ZONES.map(z => `<div class="zone"><i style="background:${z.c}"></i><div><b>${z.t}</b><br>${z.d}</div></div>`).join('')}<div class="row"><button type="button" class="btn alt" id="r-zone">在 3D 場景顯示分區</button></div>
      <h3>禁止事項</h3><ul class="bul no">${RULES.no.map(x => `<li>${x}</li>`).join('')}</ul><h3>請這樣做</h3><ul class="bul yes">${RULES.yes.map(x => `<li>${x}</li>`).join('')}</ul>
      <h3>罰則</h3><div class="fine"><b>5 萬至 25 萬元</b>${RULES.fine}</div>
      <h3>官方連結</h3><ul class="links"><li>${ext(LINKS.rules, '保護區公告管制事項與申請須知（市府 PDF）')}</li><li>${ext(LINKS.ocean, '臺中海域即時海象資訊網')}</li><li>${ext(LINKS.tourism, '觀光署：高美濕地')}</li><li>${ext(LINKS.lighthouse, '高美燈塔園區')}</li></ul><p class="sm">資料查證於 ${CHECKED}。</p>`, b => {
      const d = new Date(), q = s => b.querySelector(s); q('#c-d').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const run = () => {
        const [y, m, dd] = q('#c-d').value.split('-').map(Number); if (!y) return; const ts = ['#c-1', '#c-2'].map(i => q(i).value).filter(Boolean).map(x => { const [h, n] = x.split(':').map(Number); return h + n / 60; });
        const { slots, sunset } = openSlots(new Date(y, m - 1, dd), ts, q('#c-s').checked), X = h => clamp((h - 6) / 13 * 100, 0, 100); q('#c-bar').innerHTML = slots.map(([a, z]) => `<i style="left:${X(a)}%;width:${X(z) - X(a)}%"></i>`).join('');
        q('#c-out').textContent = !ts.length ? `當天日落約 ${hhmm(sunset)}。請填入滿潮時間。` : slots.length ? `約可通行：${slots.map(([a, z]) => `${hhmm(a)}–${hhmm(z)}`).join('、')}` : '當天可能全日不開放';
      }; b.querySelectorAll('.calc input').forEach(i => { i.oninput = run; }); run();
      q('#r-zone').onclick = () => { W.closePanel(); W.zones.visible = true; W.syncTools(); W.fly([40, 85, 40], [0, 0, -30]); };
    }],
    dash: ['即時儀表板', () => `<div class="status" id="d-st"><b></b><span></span></div><div class="gauges">${['風速', '潮位', '發電量'].map((n, i) => `<div><canvas width="300" height="240" id="d-g${i}" role="img" aria-label="${n}"></canvas></div>`).join('')}</div>
      <h3>調整場景</h3>${[['hour', '時刻', 0, 23.98, 0.02], ['tide', '潮位', 0, 1, 0.01], ['wind', '風速', 0, 30, 0.1], ['windDir', '風向', 0, 359, 1], ['cover', '雲量', 0, 1, 0.01]].map(([k, n, a, z, s]) => `<div class="field"><label for="d-${k}">${n}</label><input type="range" id="d-${k}" data-k="${k}" min="${a}" max="${z}" step="${s}"><output id="o-${k}"></output></div>`).join('')}
      <div class="row">${[['日出', 'r'], ['正午', 'n'], ['夕陽', 's'], ['夜晚', 'k']].map(([n, k]) => `<button type="button" class="btn alt" data-t="${k}">${n}</button>`).join('')}</div>
      <h3>風車控制</h3><div class="field"><label for="d-tb">選擇風車</label><select id="d-tb">${W.turbines.map(t => `<option value="${t.id - 1}">${t.id} 號</option>`).join('')}</select><button type="button" class="btn" id="d-on"></button></div><p id="d-ti" class="sm"></p><p class="sm">發電量為教學模型：3.5 公尺／秒啟動、12.5 滿載、25 停機。</p>
      <h3>現場天氣</h3><div class="wx" id="d-wx"></div><div class="row"><button type="button" class="btn alt" id="d-apply">套用到場景</button><button type="button" class="btn alt" id="d-re">重新整理</button></div><p class="sm" id="d-src" style="margin-top:8px"></p>
      <h3>淨灘互動區</h3><div class="row" style="margin:0"><button type="button" class="btn alt" id="d-cl">前往</button><button type="button" class="btn alt" id="d-rs">重新擺放</button></div>`, b => {
      const q = s => b.querySelector(s); b.querySelectorAll('[data-k]').forEach(i => { i.oninput = () => { gsap.killTweensOf(state); state[i.dataset.k] = +i.value; W.applyTime(); dashTick(); }; });
      b.querySelectorAll('[data-t]').forEach(e => { e.onclick = () => { const h = { r: state.sunrise + 0.35, n: 12, s: state.sunset - 0.25, k: state.sunset + 1.6 }[e.dataset.t]; gsap.killTweensOf(state); gsap.to(state, { hour: h, duration: 2.6, ease: 'power1.inOut', onUpdate: W.applyTime }); }; });
      q('#d-tb').onchange = e => { W.sel = W.turbines[+e.target.value]; dashTick(); }; q('#d-on').onclick = () => { W.sel.on = !W.sel.on; sfx('tap'); dashTick(); };
      q('#d-apply').onclick = () => { applyWx(); W.toast('已套用現場風速、風向與雲量'); }; q('#d-re').onclick = () => loadWeather(W); q('#d-cl').onclick = () => W.goStop('clean'); q('#d-rs').onclick = () => { W.resetClean?.(); W.goStop('clean'); }; W.onWeather(); dashTick();
    }],
    set: ['設定', () => `<h3>語音導覽</h3><div class="field"><label for="s-v">語音</label><select id="s-v"></select><button type="button" class="btn alt" id="s-t">試聽</button></div><p class="sm" id="s-n"></p><div class="field"><label for="s-r">語速</label><input type="range" id="s-r" min="0.7" max="1.5" step="0.05" value="${speech.rate}"><output id="s-ro"></output></div><label class="sw" style="margin:0"><input type="checkbox" id="s-on" ${speech.on ? 'checked' : ''}><i></i><span>播放語音（關閉時只顯示字幕）</span></label>
      <h3>聲音</h3><div class="field"><label for="s-m">背景音樂</label><input type="range" id="s-m" min="0" max="1" step="0.05" value="${audio.music}"><span></span></div><div class="field"><label for="s-a">環境音</label><input type="range" id="s-a" min="0" max="1" step="0.05" value="${audio.amb}"><span></span></div>
      <h3>畫質</h3><div class="field"><label for="s-q">畫面品質</label><select id="s-q"><option value="auto">自動</option><option value="high">高</option><option value="low">流暢</option></select><span></span></div><p class="sm">變更後會重新載入頁面。</p>
      <h3>操作方式</h3><ul class="bul"><li>電腦：左鍵拖曳旋轉、右鍵拖曳平移、滾輪縮放、雙擊地面前往。</li><li>手機：單指旋轉、雙指縮放與平移、點兩下地面前往。</li><li>鍵盤：W A S D 或方向鍵移動、空白鍵播放或暫停、N 下一站、P 上一站、H 回到全景、Esc 離開。</li></ul><div class="row" id="s-i"></div>`, b => {
      const q = s => b.querySelector(s), fill = () => { q('#s-v').replaceChildren(...(speech.voices.length ? speech.voices.map(x => { const o = document.createElement('option'); o.value = x.voiceURI; o.textContent = `${x.name.replace(/Microsoft |Online |\(Natural\)/g, '').trim()}（${x.lang}）`; o.selected = x === speech.voice; return o; }) : [new Option('裝置沒有中文語音')])); q('#s-n').textContent = speech.hasTW ? '已預設使用台灣中文語音。' : '目前找不到台灣語音（zh-TW）。Windows 可到「設定 › 時間與語言 › 語音」新增中文（台灣），或改用 Edge 瀏覽器。'; };
      speech.onvoices = () => panel === 'set' && fill(); fill(); const say = () => { W.tour.pause(); speech.play(['您好，歡迎來到台中高美濕地。']); };
      q('#s-v').onchange = e => { speech.setVoice(e.target.value); say(); }; q('#s-t').onclick = say; const ro = () => { q('#s-ro').textContent = speech.rate.toFixed(2) + ' 倍'; }; ro(); q('#s-r').oninput = e => { speech.rate = +e.target.value; store.set('rate', speech.rate); ro(); };
      q('#s-on').onchange = e => { speech.on = e.target.checked; store.set('voiceOn', speech.on); if (W.tour.playing) W.tour.seek(W.tour.line); }; q('#s-m').oninput = e => { audio.music = +e.target.value; store.set('music', audio.music); }; q('#s-a').oninput = e => { audio.amb = +e.target.value; store.set('ambient', audio.amb); };
      q('#s-q').value = store.get('quality', 'auto'); q('#s-q').onchange = e => { store.set('quality', e.target.value); location.reload(); };
      if (install) { const n = document.createElement('button'); n.className = 'btn'; n.type = 'button'; n.textContent = '安裝成 App'; n.onclick = async () => { install.prompt(); await install.userChoice; install = null; n.remove(); }; q('#s-i').append(n); }
    }]
  };
  let install = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; });
  const nodes = {};
  W.openPanel = k => {
    if (!P[k]) return; panel = k; const [t, html, init] = P[k], el = $('#panel'), body = $('#panel-b'); $('#panel-t').textContent = t;
    if (!nodes[k]) { const n = document.createElement('div'); if (k === 'map') n.style.height = '100%'; n.innerHTML = html(); nodes[k] = n; body.replaceChildren(n); el.hidden = false; el.classList.toggle('wide', k === 'map'); init(n); } else { body.replaceChildren(nodes[k]); el.hidden = false; el.classList.toggle('wide', k === 'map'); }
    body.scrollTop = 0; document.body.classList.add('panel-open'); document.body.classList.toggle('wide-open', k === 'map'); W.layout(); $$('#nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.panel === k)); W.hideInfo(); if (k === 'dash') { $('#d-tb').value = W.sel.id - 1; dashTick(); }
  };
  W.closePanel = () => { panel = null; $('#panel').hidden = true; document.body.classList.remove('panel-open', 'wide-open'); W.layout(); $$('#nav button').forEach(b => b.setAttribute('aria-pressed', false)); };
  $('#nav').onclick = e => { const b = e.target.closest('button'); if (b) panel === b.dataset.panel ? W.closePanel() : W.openPanel(b.dataset.panel); }; $('#panel-x').onclick = W.closePanel;

  // ── 儀表板更新 ──
  function gauge(cv, k, val, unit, label) {
    const g = cv.getContext('2d'), w = 300, cx = 150, cy = 142, A = x => Math.PI * (0.8 + x * 1.4); g.clearRect(0, 0, w, 240); g.lineWidth = 20; g.lineCap = 'round';
    g.strokeStyle = '#dde6e5'; g.beginPath(); g.arc(cx, cy, 104, A(0), A(1)); g.stroke(); g.strokeStyle = k > 0.8 ? '#c8321f' : '#1f6a73'; g.beginPath(); g.arc(cx, cy, 104, A(0), A(clamp(k, 0.005, 1))); g.stroke();
    g.fillStyle = '#12343b'; g.textAlign = 'center'; g.font = '900 52px "Noto Sans TC",sans-serif'; g.fillText(val, cx, cy + 14); g.font = '500 24px "Noto Sans TC",sans-serif'; g.fillStyle = '#4f6b70'; g.fillText(unit, cx, cy + 46); g.fillStyle = '#12343b'; g.font = '700 27px "Noto Sans TC",sans-serif'; g.fillText(label, cx, 228);
  }
  function dashTick() {
    const s = state, d = $('#d-st'); if (!d) return; d.classList.toggle('off', !s.open); d.children[0].textContent = s.open ? '木棧道開放' : '木棧道關閉'; d.children[1].textContent = `情境模擬 ${hhmm(s.hour)}，${s.why}`;
    gauge($('#d-g0'), s.wind / 30, s.wind.toFixed(1), 'm/s', '風速'); gauge($('#d-g1'), s.tide, Math.round(s.tide * 100), '%', '潮位'); gauge($('#d-g2'), s.kw / 22000, (s.kw / 1000).toFixed(1), 'MW', '發電量');
    const f = { hour: hhmm, tide: v => Math.round(v * 100) + '%', wind: v => v.toFixed(1) + ' m/s', windDir: dirName, cover: v => Math.round(v * 100) + '%' }; for (const k in f) { const i = $('#d-' + k); if (document.activeElement !== i) i.value = k === 'hour' ? (s.hour + 24) % 24 : s[k]; $('#o-' + k).textContent = f[k](s[k]); }
    const t = W.sel; $('#d-tb').value = t.id - 1; $('#d-on').textContent = t.on ? '停機' : '啟動'; $('#d-ti').textContent = `${t.id} 號風車：每分鐘 ${t.rpm.toFixed(1)} 轉，輸出 ${Math.round(t.kw)} kW`;
  }
  const applyWx = () => { const x = state.wx; gsap.to(state, { wind: x.wind, windDir: x.dir, cover: x.cloud / 100, duration: 2, onUpdate: W.applyTime }); };
  W.onWeather = () => { const x = state.wx, e = $('#d-wx'); if (x.live && !W.wxOnce) { W.wxOnce = true; state.windDir = x.dir; if (x.wind >= 4) state.wind = x.wind; } if (!e) return; e.innerHTML = [['氣溫', x.temp.toFixed(1) + '°C'], ['天氣', WX(x.code)], ['風速', x.wind.toFixed(1) + ' m/s'], ['濕度', Math.round(x.hum) + '%']].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join(''); $('#d-src').textContent = x.live ? `資料來源 Open-Meteo，${x.time} 更新（模式推估值，非測站觀測）。` : '目前無法連線，顯示的是模擬值。'; };
}
