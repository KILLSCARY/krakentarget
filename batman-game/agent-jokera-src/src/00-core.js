// ====================================================================
//  CONSTANTS
// ====================================================================
let W = 960, H = 600;
const R = 14; // body radius of an agent in world units
const COLORS = [
  ['Красный', '#e5484d'], ['Синий', '#3e63dd'], ['Зелёный', '#30a46c'], ['Жёлтый', '#f5d90a'], ['Оранжевый', '#f76b15'],
  ['Фиолетовый', '#8e4ec6'], ['Розовый', '#e93d82'], ['Бирюзовый', '#12a594'], ['Белый', '#e8e8ee'], ['Чёрный', '#3a3a46'],
];
const TASKS_PER = 6, INF_CD = 28, SAB_CD = 45, SAB_TIME = 35, MEET_TIME = 75, INF_RANGE = 90, INF_TIME = 45;
const TRAP_CD = 35, TRAP_R = 40, VAC_RANGE = 95;
const VIS = { crew: 250, tr: 330, dark: 105 };
const isTouch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const $ = id => document.getElementById(id);
const pad = (s, n) => (s + ' '.repeat(n)).slice(0, Math.max(n, s.length));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = s => Array.from(String(s || '')).filter(ch => { const c = ch.codePointAt(0); return !(c < 32 || (c >= 127 && c < 160) || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || (c >= 0x2060 && c <= 0x206f)); }).join('');
const cleanName = s => strip(s).trim().slice(0, 14);
const TAU = Math.PI * 2;
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

// ====================================================================
//  AUDIO
// ====================================================================
let ac = null;
function audio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
function tone(f, d = .1, type = 'square', v = .04, slide = 0, delay = 0) {
  if (!ac) return;
  try {
    const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + d);
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + d + .02);
  } catch (e) {}
}
const sfx = {
  task: () => { tone(660, .1, 'triangle', .06); tone(990, .16, 'triangle', .06, 0, .09); },
  infect: () => { tone(240, .4, 'sine', .06, -160); tone(480, .2, 'square', .02, 300, .1); },
  siren: () => { for (let i = 0; i < 3; i++) tone(520, .3, 'sawtooth', .05, 380, i * .32); },
  vote: () => tone(880, .06, 'triangle', .05),
  eject: () => tone(400, 1.2, 'sine', .05, -320),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .06, 0, i * .14)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, .3, 'sawtooth', .04, 0, i * .2)),
  laugh: () => { for (let i = 0; i < 6; i++) tone(380 + (i % 2) * 110, .08, 'square', .03, -60, i * .09); },
  card: () => { tone(1300, .05, 'triangle', .04); tone(1700, .07, 'triangle', .04, 0, .05); },
  clue: () => [784, 988, 1175].forEach((f, i) => tone(f, .14, 'sine', .05, 0, i * .1)),
  click: () => tone(520, .04, 'triangle', .03, 200),
  shield: () => { tone(900, .12, 'sine', .05, 400); tone(1350, .2, 'sine', .04, 300, .08); },
};

