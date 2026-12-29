// 導覽流程：自動播放、手動切換、字幕與語音同步
import { STOPS } from './data.js';
import { speech, split } from './speech.js';
import { audio } from './audio.js';

export function initTour(W) {
  const lines = STOPS.map(s => split(s.say)); let timer = 0;
  const t = W.tour = { i: 0, line: 0, playing: false, auto: W.store.get('auto', true), lines };
  const hourOf = v => typeof v === 'number' ? v : W.state.sunset + parseFloat(v.replace('sunset', ''));
  const sync = () => { W.touring = t.playing; audio.duck = t.playing && speech.on ? 0.32 : 1; W.renderGuide(); };

  function speak(from = 0) {
    clearTimeout(timer); t.playing = true; sync();
    speech.play(lines[t.i], {
      from, onLine: i => { t.line = i; W.renderLine(); },
      onEnd: () => {
        if (t.auto && t.i < STOPS.length - 1) timer = setTimeout(() => t.go(t.i + 1, true), 1400);
        else { t.playing = false; t.line = 0; sync(); if (t.auto) W.toast('導覽結束，現在可以自由探索。'); }
      }
    });
  }
  t.go = (i, play = t.playing) => {
    clearTimeout(timer); speech.stop(); t.i = (i + STOPS.length) % STOPS.length; t.line = 0; const s = STOPS[t.i];
    W.hideInfo?.(); W.zones.visible = !!s.zones; W.syncTools?.();
    W.fly(s.pos, s.tgt); gsap.killTweensOf(W.state); gsap.to(W.state, { hour: hourOf(s.hour), tide: s.tide, duration: 3.4, ease: 'power1.inOut', onUpdate: W.applyTime });
    if (play) speak(0); else { t.playing = false; sync(); }
  };
  t.next = () => t.go(t.i + 1); t.prev = () => t.go(t.i - 1);
  t.pause = () => { clearTimeout(timer); speech.stop(); t.playing = false; sync(); };
  t.toggle = () => { if (t.playing) t.pause(); else speak(t.line); };
  t.replay = () => speak(0);
  t.seek = i => speak(i);
  W.goStop = id => { const i = STOPS.findIndex(s => s.id === id); if (i >= 0) { W.closePanel(); t.go(i); } };
  sync();
}
