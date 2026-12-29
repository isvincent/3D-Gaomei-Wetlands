// 語音導覽：使用瀏覽器內建語音合成，預設台灣中文（zh-TW）
import { store } from './store.js';

const syn = window.speechSynthesis;
// 依自然度排序的常見台灣語音
const PREFER = [/hsiaochen/i, /hsiaoyu/i, /yunjhe/i, /曉臻|晓臻/, /曉雨|晓雨/, /雲哲|云哲/, /google.*(臺灣|台灣|taiwan)/i, /mei-?jia|美佳/i, /hanhan/i, /yating/i, /zhiwei/i];
export const speech = { voices: [], voice: null, rate: store.get('rate', 1), on: store.get('voiceOn', true), volume: 1, busy: false, mute: 0 };
const isTW = v => /^zh[-_]TW/i.test(v.lang) || /taiwan|臺灣|台灣/i.test(v.name);
const rank = v => { const i = PREFER.findIndex(r => r.test(v.name)); return i < 0 ? 50 : i; };

function load() {
  const all = syn?.getVoices() ?? [];
  const tw = all.filter(isTW).sort((a, b) => rank(a) - rank(b)), other = all.filter(v => /^(zh|cmn|yue|nan)/i.test(v.lang) && !isTW(v));
  speech.voices = [...tw, ...other]; speech.hasTW = tw.length > 0;
  const saved = store.get('voice', null);
  speech.voice = speech.voices.find(v => v.voiceURI === saved) ?? tw[0] ?? null;   // 沒有台灣語音時不會擅自改用其他口音
  speech.onvoices?.();
}
if (syn) { load(); syn.addEventListener?.('voiceschanged', load); setTimeout(load, 900); }
speech.setVoice = uri => { speech.voice = speech.voices.find(v => v.voiceURI === uri) ?? null; store.set('voice', uri); };

/** 切成句子，避免部分瀏覽器在長句中途停止 */
export const split = t => (t.match(/[^。！？]+[。！？]?/g) ?? [t]).flatMap(s => s.length <= 70 ? [s] : (s.match(/.{1,60}[，；、。！？]|.+$/g) ?? [s])).map(s => s.trim()).filter(Boolean);

let token = 0, keep = [];
speech.stop = () => { token++; speech.busy = false; keep = []; try { syn?.cancel(); } catch { /* 忽略 */ } };

/** 朗讀整段文字；from 為起始句。無語音時改用估計時間推進字幕。 */
speech.play = (sentences, { from = 0, onLine, onEnd, pitch = 1 } = {}) => {
  speech.stop(); const me = token; speech.busy = true;
  const next = (i, retry) => {
    if (me !== token) return;
    if (i >= sentences.length) { speech.busy = false; onEnd?.(); return; }
    onLine?.(i); const s = sentences[i], est = (s.length * 235 + 500) / speech.rate; let done = false;
    const go = () => { if (done || me !== token) return; done = true; clearTimeout(wd); next(i + 1); };
    let wd;
    if (!speech.on || !syn || !speech.voices.length) { wd = setTimeout(go, est); return; }
    const u = new SpeechSynthesisUtterance(s); u.lang = speech.voice?.lang ?? 'zh-TW'; if (speech.voice) u.voice = speech.voice;
    u.rate = speech.rate; u.pitch = pitch; u.volume = speech.volume;
    // 有些內嵌瀏覽器沒有發聲就立刻回報結束，這時改以估計時間推進字幕
    const t0 = performance.now(); let started = false; u.onstart = () => { started = true; };
    u.onend = () => { if (me !== token) return; const used = performance.now() - t0; if (used > est * 0.2 || (started && used > 400)) { speech.mute = 0; go(); } else { if (++speech.mute === 2) speech.onmute?.(); clearTimeout(wd); wd = setTimeout(go, Math.max(0, est - used)); } };
    u.onerror = e => { if (me !== token) return; if (e.error === 'synthesis-failed' && !retry) { clearTimeout(wd); done = true; setTimeout(() => next(i, true), 350); return; } if (e.error !== 'canceled' && e.error !== 'interrupted') { clearTimeout(wd); wd = setTimeout(go, est); } };
    keep = [u]; wd = setTimeout(go, est * 2.4 + 5000);   // 語音引擎沒有回應時的保險
    syn.speak(u);
  };
  setTimeout(() => next(from), 60);
};
addEventListener('pagehide', () => syn?.cancel());
