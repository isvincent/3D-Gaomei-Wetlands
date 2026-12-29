// Tone.js 音訊：風聲、潮聲、鳥鳴、背景音樂與互動音效，全部即時合成，不需音檔
import { store } from './store.js';
import { clamp } from './world/util.js';

let T = null, N = null, birdT = 4, ready = false;
export const audio = { on: store.get('soundOn', true), music: store.get('music', 0.5), amb: store.get('ambient', 0.7), duck: 1 };

export async function startAudio() {
  if (ready || !audio.on) return;
  if (!window.Tone) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = './vendor/tone/Tone.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  T = window.Tone; await T.start();
  if (ready) return; ready = true;
  const master = new T.Gain(1).toDestination(), rev = new T.Reverb({ decay: 5, wet: 1 }).connect(master);
  const amb = new T.Gain(0).connect(master), mus = new T.Gain(0).connect(master), fx = new T.Gain(0.5).connect(master); mus.connect(new T.Gain(0.5).connect(rev)); fx.connect(new T.Gain(0.16).connect(rev));
  // 風
  const wf = new T.Filter(420, 'bandpass').connect(amb), wg = new T.Gain(0.1).connect(wf); wf.Q.value = 0.6; new T.Noise('pink').connect(wg).start(); new T.LFO(0.11, 260, 680).connect(wf.frequency).start();
  // 潮水
  const sg = new T.Gain(0.1).connect(amb), sl = new T.Gain(0.5).connect(sg), sf = new T.Filter(620, 'lowpass').connect(sl); new T.Noise('brown').connect(sf).start(); new T.LFO(0.13, 0.12, 0.9).connect(sl.gain).start(); new T.LFO(0.13, 320, 1200).connect(sf.frequency).start();
  // 風車低頻
  const tg = new T.Gain(0).connect(amb), tl = new T.Gain(0.5).connect(tg), tf = new T.Filter(240, 'lowpass').connect(tl); new T.Noise('pink').connect(tf).start(); const tlfo = new T.LFO(0.8, 0.1, 1).connect(tl.gain).start();
  // 音樂：五聲音階的緩慢撥奏與長音
  const pad = new T.PolySynth(T.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 2.4, decay: 1, sustain: 0.6, release: 4 }, volume: -20 }).connect(mus);
  const pl = new T.PolySynth(T.FMSynth, { harmonicity: 2, modulationIndex: 1.4, envelope: { attack: 0.01, decay: 1.1, sustain: 0, release: 1.4 }, volume: -17 }).connect(mus);
  const ch = [['D3', 'A3', 'F#4'], ['B2', 'F#3', 'D4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4']], sc = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5']; let b = 0, k = 3;
  T.getTransport().bpm.value = 58;
  new T.Loop(t => { if (b % 8 === 0) pad.triggerAttackRelease(ch[(b / 8) % 4], 6.5, t); if (Math.random() < 0.52) { k = clamp(k + Math.round((Math.random() - 0.5) * 4), 0, 7); pl.triggerAttackRelease(sc[k], 0.8, t, 0.25 + Math.random() * 0.35); } b++; }, '4n').start(0);
  T.getTransport().start();
  const syn = new T.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.004, decay: 0.12, sustain: 0, release: 0.1 }, volume: -10 }).connect(fx);
  const chirp = new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 0.09, sustain: 0.05, release: 0.05 }, volume: -16 }).connect(fx);
  const bell = new T.PolySynth(T.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.5, sustain: 0, release: 0.6 }, volume: -12 }).connect(fx);
  const horn = new T.PolySynth(T.Synth, { oscillator: { type: 'sawtooth' }, envelope: { attack: 0.03, decay: 0.1, sustain: 0.7, release: 0.12 }, volume: -26 }).connect(fx);
  const nf = new T.Filter(900, 'bandpass').connect(fx), hit = new T.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 0.004, decay: 0.1, sustain: 0 }, volume: -8 }).connect(nf);
  N = { master, amb, mus, wg, sg, tg, tlfo, syn, chirp, bell, horn, hit, nf };
}

const bird = (k = 1) => { let t = T.now() + 0.02; const n = 2 + Math.floor(Math.random() * 4), f = 1900 + Math.random() * 1500; for (let i = 0; i < n; i++) { N.chirp.triggerAttackRelease(f * (1 + Math.random() * 0.12), 0.07, t, 0.5 * k); N.chirp.frequency.exponentialRampTo(f * 1.35, 0.06, t + 0.01); t += 0.13 + Math.random() * 0.09; } };
export function sfx(name) {
  if (!ready || !audio.on) return; const t = T.now() + 0.01;
  try {
    ({
      tap: () => N.syn.triggerAttackRelease('A5', 0.05, t), good: () => N.bell.triggerAttackRelease(['D5', 'A5'], 0.3, t),
      win: () => ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => N.bell.triggerAttackRelease(n, 0.4, t + i * 0.13)),
      bird: () => bird(1.6), crab: () => { for (let i = 0; i < 4; i++) N.hit.triggerAttackRelease(0.03, t + i * 0.07, 0.5); }, step: () => { N.nf.frequency.value = 380 + Math.random() * 160; N.hit.triggerAttackRelease(0.05, t, 0.4); },
      horn: () => N.horn.triggerAttackRelease(['F#4', 'A4'], 0.35, t), door: () => { N.nf.frequency.value = 1700; N.hit.triggerAttackRelease(0.4, t, 0.35); }
    })[name]?.();
  } catch { /* 觸發時間重疊時略過 */ }
}
export function setSound(on) { audio.on = on; store.set('soundOn', on); if (on) return ready ? T.getContext().resume() : startAudio().catch(() => {}); if (ready) N.master.gain.rampTo(0, 0.2); }
export function updateAudio(W, dt) {
  if (!ready) return; const s = W.state, c = W.camera.position; audio.t = (audio.t ?? 0) + dt; birdT -= dt;
  if (birdT < 0 && audio.on) { birdT = 3 + Math.random() * 9; if (s.night < 0.5 && c.x < 90 && audio.amb > 0) try { bird(clamp(1 - Math.hypot(c.x + 50, c.z + 25) / 260, 0.15, 0.8) * audio.amb); } catch { /* 略過 */ } }
  if (audio.t < 0.25) return; audio.t = 0; const d = audio.duck, sea = clamp(1 - (c.x + 60) / 260, 0.1, 1), inside = c.x > 106 && c.x < 141 && Math.abs(c.z - 60) < 16 ? 0.25 : 1;
  let near = 1e9; for (const t of W.turbines ?? []) near = Math.min(near, t.g.position.distanceTo(c));
  N.master.gain.rampTo(audio.on ? 1 : 0, 0.3); N.amb.gain.rampTo(audio.amb * d * inside, 0.4); N.mus.gain.rampTo(audio.music * d * 0.8, 0.4);
  N.wg.gain.rampTo(clamp(s.wind / 20, 0.03, 0.9) * 0.9, 0.4); N.sg.gain.rampTo(sea * (0.35 + s.tide * 0.75), 0.4); const r = W.sel?.rpm ?? 0; N.tg.gain.rampTo(clamp(1 - near / 110, 0, 1) * r / 16, 0.4); N.tlfo.frequency.rampTo(Math.max(0.1, r / 20), 0.5);
}
