'use strict';
// ================= звук: эмбиент как в «Муршруте» + тихие эффекты =================
const S = { on: true, ac: null, beat: 0, nextT: 0, timer: null };
try { S.on = localStorage.getItem('rgby.winter.mute') !== '1'; } catch (e) {}
// своя тема: F–G–Em–Am («восходящая» гармония), мелодия через цикл; с каждым уровнем тональность чуть поднимается
const CHORDS = [[174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 196, 246.94], [220, 261.63, 329.63]];
const MELODY = [659.25, 0, 783.99, 0, 880, 783.99, 0, 0, 783.99, 0, 880, 0, 1046.5, 0, 1174.66, 0, 987.77, 0, 783.99, 0, 659.25, 0, 783.99, 0, 880, 0, 0, 0, 0, 0, 0, 0];
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
function sInit() {
  if (S.ac) { S.ac.resume && S.ac.resume(); return; }
  try { S.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const ac = S.ac;
  S.master = ac.createGain(); S.master.gain.value = S.on ? 0.7 : 0; S.master.connect(ac.destination);
  S.bus = ac.createGain(); S.bus.connect(S.master);
  const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
  dl.delayTime.value = 0.27; fb.gain.value = 0.35; lp.type = 'lowpass'; lp.frequency.value = 1300; wet.gain.value = 0.3;
  S.bus.connect(wet); wet.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(S.master);
  S.mf = ac.createBiquadFilter(); S.mf.type = 'lowpass'; S.mf.frequency.value = 1100;
  S.mg = ac.createGain(); S.mg.gain.value = 0; S.mf.connect(S.mg); S.mg.connect(S.bus);
  const n = 24, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * 0.25) * Math.pow(0.82, k);
  S.pulse = ac.createPeriodicWave(re, im);
}
function sNote(type, f, t, dur, vol, cutoff, attack, dest) {
  if (!S.ac || !f) return; const ac = S.ac;
  const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  if (type === 'pulse') o.setPeriodicWave(S.pulse); else o.type = type;
  o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cutoff || 2000;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp); lp.connect(g); g.connect(dest || S.bus); o.start(t); o.stop(t + dur + 0.05);
}
function sSchedule() {
  const lvl = G ? G.level : 1, e8 = 60 / (84 + Math.min(lvl, 15) * 1.2) / 2, tr = Math.pow(2, ((lvl - 1) % 3) * 2 / 12);
  while (S.nextT < S.ac.currentTime + 0.25) {
    const ch = CHORDS[Math.floor(S.beat / 8) % 4], pos = S.beat % 8, t = S.nextT;
    sNote('pulse', ch[[0, 2, 1, 2][pos % 4]] * 2 * tr, t, 0.28, 0.02, 2200, 0.01, S.mf);
    if (pos === 0) sNote('triangle', ch[0] / 2 * tr, t, 0.8, 0.07, 900, 0.01, S.mf);
    if (pos === 4) sNote('triangle', ch[0] * tr, t, 0.5, 0.045, 900, 0.01, S.mf);
    const m = MELODY[S.beat % 32];
    if (m && Math.floor(S.beat / 32) % 2 === 1) sNote('sine', m * tr, t, 0.55, 0.02, 2600, 0.03, S.mf);
    S.nextT += e8; S.beat++;
  }
}
function sMusic(level) {
  if (!S.ac) return; const t = S.ac.currentTime;
  S.mg.gain.cancelScheduledValues(t); S.mg.gain.setTargetAtTime(level, t, level ? 0.6 : 0.3);
  clearTimeout(S.offAt);
  if (level && !S.timer) { S.nextT = t + 0.05; S.timer = setInterval(sSchedule, 50); }
  if (!level) S.offAt = setTimeout(() => { clearInterval(S.timer); S.timer = null; }, 1500);
}
function sMute(on) { S.on = on; if (S.master) S.master.gain.setTargetAtTime(on ? 0.7 : 0, S.ac.currentTime, 0.05); try { localStorage.setItem('rgby.winter.mute', on ? '0' : '1'); } catch (e) {} }
const acNow = () => S.ac ? S.ac.currentTime : 0;
const SFX = {
  catch: n => { const f = PENTA[Math.min(n, PENTA.length - 1)], t = acNow(); sNote('sine', f, t, 0.35, 0.03, 2400, 0.008); sNote('sine', f * 2, t + 0.02, 0.2, 0.008, 3000); },
  rare: () => [784, 988, 1175, 1568].forEach((f, i) => sNote('sine', f, acNow() + i * 0.07, 0.3, 0.025, 2600)),
  miss: () => sNote('sine', 262, acNow(), 0.25, 0.012, 900),
  hit: () => {
    if (!S.ac) return; const ac = S.ac, t = ac.currentTime + 0.01, k = 0.9 + Math.random() * 0.2;
    const o = ac.createOscillator(); o.setPeriodicWave(S.pulse);
    o.frequency.setValueAtTime(520 * k, t); o.frequency.linearRampToValueAtTime(760 * k, t + 0.04); o.frequency.exponentialRampToValueAtTime(330 * k, t + 0.16);
    const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 2.5; f1.frequency.setValueAtTime(1300, t); f1.frequency.linearRampToValueAtTime(800, t + 0.16);
    const env = ac.createGain(); env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(0.16, t + 0.02); env.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(f1); f1.connect(env); env.connect(S.bus); o.start(t); o.stop(t + 0.25);
  },
  // уровень пройден: тихий подъём, а джингл — из нот текущего аккорда темы, ровно на следующую долю; музыку на это время приглушаем
  rise: () => { const t = acNow(); sNote('sine', 392, t, 0.5, 0.012, 1800, 0.08); sNote('sine', 587, t + 0.12, 0.5, 0.01, 1800, 0.08); },
  award: () => {
    if (!S.ac) return;
    const lvl = G ? G.level - 1 : 1, tr = Math.pow(2, ((lvl - 1) % 3) * 2 / 12), e8 = 60 / (84 + Math.min(lvl, 15) * 1.2) / 2;
    const ch = CHORDS[Math.floor(S.beat / 8) % 4], t0 = S.timer ? S.nextT : acNow() + 0.02;
    [ch[0] * 2, ch[1] * 2, ch[2] * 2, ch[0] * 4].forEach((f, i) => sNote('sine', f * tr, t0 + i * e8, 0.45, 0.028, 2600, 0.01));
    sNote('sine', ch[2] * 4 * tr, t0 + 4 * e8, 1.1, 0.02, 3000, 0.02);
    const g = S.mg.gain, now = S.ac.currentTime; g.cancelScheduledValues(now); g.setTargetAtTime(0.12, now, 0.05); g.setTargetAtTime(0.5, t0 + 6 * e8, 0.4);
  },
  growl: (k = 1) => {     // низкий рык кайдзю: мягкий «квадрат» вниз по высоте через фильтр, без шума
    if (!S.ac) return; const ac = S.ac, t = ac.currentTime + 0.01;
    const o = ac.createOscillator(); o.setPeriodicWave(S.pulse); o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(140, t + 0.12); o.frequency.exponentialRampToValueAtTime(55, t + 0.7);
    const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 18; vg.gain.value = 9; vib.connect(vg); vg.connect(o.frequency);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const env = ac.createGain(); env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(0.22 * k, t + 0.06); env.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    o.connect(lp); lp.connect(env); env.connect(S.bus); o.start(t); vib.start(t); o.stop(t + 0.8); vib.stop(t + 0.8);
  },
  over: () => [523, 440, 349, 262].forEach((f, i) => sNote('sine', f, acNow() + i * 0.18, 0.4, 0.03, 1800)),
};

function bells(){
  if(!S.ac)return;
  for(let n=0;n<3;n++) [660,1324,1992,2780].forEach((f,i)=>sNote('sine',f,acNow()+.48*n,1.3,.047/(i+1),4800));
}
