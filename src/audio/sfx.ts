/** Efek suara sederhana via Web Audio API, tanpa file eksternal. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let rainSrc: AudioBufferSourceNode | null = null;
let rainGain: GainNode | null = null;
let rainWanted = false;

export function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  return ctx;
}

/** Dipanggil dari aksi pengguna (klik) agar browser mengizinkan audio. */
export function initAudio() {
  const c = getAudioCtx();
  if (c && c.state === 'suspended') {
    void c.resume().then(() => syncRainAmbience());
  } else {
    syncRainAmbience();
  }
}

export function setSfxEnabled(on: boolean) {
  enabled = on;
  syncRainAmbience();
}

function syncRainAmbience() {
  const active = enabled && rainWanted;
  const c = ctx;
  if (!active) {
    if (rainGain && c) {
      const now = c.currentTime;
      rainGain.gain.cancelScheduledValues(now);
      rainGain.gain.setTargetAtTime(0.0001, now, 0.16);
    }
    return;
  }
  if (!c || !master || c.state !== 'running') return;
  if (!rainSrc || !rainGain) {
    // Buffer derau hujan rintik hangat berulang mulus (2.5 detik)
    const len = Math.floor(c.sampleRate * 2.5);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      // Tambah rintik tetes lembut acak
      const drop = Math.random() < 0.0025 ? (Math.random() * 2 - 1) * 0.45 : 0;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 1.4 + drop));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = 1150;
    lp.Q.value = 0.55;
    const g = c.createGain();
    g.gain.value = 0.0001;
    src.connect(lp).connect(g).connect(master);
    src.start();
    rainSrc = src;
    rainGain = g;
  }
  const now = c.currentTime;
  rainGain.gain.cancelScheduledValues(now);
  rainGain.gain.setTargetAtTime(0.11, now, 0.25);
}

export function setRainAmbience(on: boolean) {
  rainWanted = on;
  syncRainAmbience();
}

interface ToneOpts {
  freq: number;
  dur: number;
  type?: OscillatorType;
  vol?: number;
  slideTo?: number;
  delay?: number;
  attack?: number;
}

function tone({ freq, dur, type = 'square', vol = 0.15, slideTo, delay = 0, attack = 0.005 }: ToneOpts) {
  if (!enabled) return;
  const c = getAudioCtx();
  if (!c || !master || c.state !== 'running') return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 0.12, delay = 0, filterFreq = 1200) {
  if (!enabled) return;
  const c = getAudioCtx();
  if (!c || !master || c.state !== 'running') return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

const N = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export const sfx = {
  click: () => tone({ freq: 880, dur: 0.05, vol: 0.08 }),
  hover: () => tone({ freq: 1320, dur: 0.03, vol: 0.03, type: 'triangle' }),
  step: (alt: boolean) => noise(0.05, 0.05, 0, alt ? 700 : 500),
  open: () => {
    tone({ freq: N(72), dur: 0.08, type: 'triangle', vol: 0.12 });
    tone({ freq: N(79), dur: 0.12, type: 'triangle', vol: 0.12, delay: 0.07 });
  },
  close: () => {
    tone({ freq: N(79), dur: 0.06, type: 'triangle', vol: 0.1 });
    tone({ freq: N(72), dur: 0.1, type: 'triangle', vol: 0.1, delay: 0.05 });
  },
  chime: () => {
    [76, 79, 84, 88].forEach((m, i) => tone({ freq: N(m), dur: 0.35, type: 'triangle', vol: 0.12, delay: i * 0.08 }));
  },
  key: () => {
    [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => tone({ freq: N(m), dur: 0.18, type: 'square', vol: 0.07, delay: i * 0.07 }));
  },
  locked: () => {
    tone({ freq: 160, dur: 0.08, type: 'square', vol: 0.1 });
    tone({ freq: 120, dur: 0.12, type: 'square', vol: 0.1, delay: 0.09 });
  },
  door: () => {
    noise(0.25, 0.1, 0, 400);
    tone({ freq: 220, dur: 0.2, type: 'triangle', vol: 0.08, slideTo: 330 });
  },
  doorOpen: () => {
    // Bunyi grendel kuningan + derit kayu hangat saat daun pintu berayun terbuka
    tone({ freq: 720, dur: 0.045, type: 'square', vol: 0.06, slideTo: 540 });
    noise(0.26, 0.08, 0.05, 520);
    tone({ freq: 215, dur: 0.28, type: 'triangle', vol: 0.075, slideTo: 325, delay: 0.06 });
    tone({ freq: 340, dur: 0.22, type: 'sine', vol: 0.04, slideTo: 420, delay: 0.12 });
  },
  doorClose: () => {
    // Bunyi ayunan lembut + klik kayu menutup
    noise(0.16, 0.065, 0, 460);
    tone({ freq: 260, dur: 0.16, type: 'triangle', vol: 0.065, slideTo: 155 });
    tone({ freq: 135, dur: 0.09, type: 'triangle', vol: 0.09, slideTo: 90, delay: 0.15 });
  },
  blow: () => {
    noise(0.7, 0.18, 0, 1800);
    noise(0.5, 0.1, 0.15, 900);
  },
  confetti: () => {
    [84, 88, 91, 96].forEach((m, i) => tone({ freq: N(m), dur: 0.12, type: 'square', vol: 0.05, delay: 0.4 + i * 0.05 }));
  },
  talk: () => tone({ freq: 520 + Math.random() * 120, dur: 0.03, type: 'square', vol: 0.03 }),
  cluck: () => {
    tone({ freq: 900, dur: 0.05, type: 'square', vol: 0.05, slideTo: 1300 });
    tone({ freq: 1100, dur: 0.06, type: 'square', vol: 0.05, slideTo: 700, delay: 0.07 });
  },
  // Tetris
  move: () => tone({ freq: 300, dur: 0.03, vol: 0.05 }),
  rotate: () => tone({ freq: 520, dur: 0.04, vol: 0.05, type: 'triangle' }),
  lock: () => tone({ freq: 140, dur: 0.06, vol: 0.08 }),
  line: (count: number) => {
    for (let i = 0; i < count + 1; i++) tone({ freq: N(76 + i * 4), dur: 0.1, vol: 0.08, delay: i * 0.06 });
  },
  hardDrop: () => tone({ freq: 200, dur: 0.1, vol: 0.09, slideTo: 80 }),
  gameOver: () => {
    [67, 64, 60, 55].forEach((m, i) => tone({ freq: N(m), dur: 0.25, vol: 0.08, delay: i * 0.18 }));
  },
  // Photobooth
  beep: (high = false) => tone({ freq: high ? 1320 : 880, dur: 0.12, type: 'sine', vol: 0.12 }),
  shutter: () => {
    noise(0.08, 0.2, 0, 4000);
    noise(0.06, 0.12, 0.08, 2500);
  },
  // Interaksi taman & suasana waktu
  splash: () => {
    tone({ freq: 1480, dur: 0.09, type: 'sine', vol: 0.1, slideTo: 1960 });
    noise(0.22, 0.13, 0.08, 2400);
    tone({ freq: N(84), dur: 0.16, type: 'triangle', vol: 0.09, delay: 0.14 });
  },
  fire: () => {
    noise(0.18, 0.09, 0, 950);
    noise(0.12, 0.07, 0.14, 1450);
    tone({ freq: 240, dur: 0.12, type: 'triangle', vol: 0.05, delay: 0.06 });
  },
  moodShift: () => {
    [72, 76, 83].forEach((m, i) => tone({ freq: N(m), dur: 0.28, type: 'triangle', vol: 0.09, delay: i * 0.07 }));
  },
  // Kembang api 3D
  fireworkLaunch: () => {
    tone({ freq: 420, dur: 0.34, type: 'sine', vol: 0.06, slideTo: 1280 });
    noise(0.28, 0.05, 0.02, 2200);
  },
  fireworkBurst: () => {
    noise(0.22, 0.14, 0, 1100);
    noise(0.32, 0.07, 0.08, 3400);
    [84, 88, 91, 96].forEach((m, i) =>
      tone({ freq: N(m), dur: 0.16, type: 'triangle', vol: 0.06, delay: 0.04 + i * 0.045 }),
    );
  },
  // Kucing di ruang tamu
  meow: () => {
    tone({ freq: 640, dur: 0.16, type: 'triangle', vol: 0.11, slideTo: 940, attack: 0.02 });
    tone({ freq: 1280, dur: 0.14, type: 'sine', vol: 0.03, slideTo: 1880, attack: 0.02 });
    tone({ freq: 940, dur: 0.34, type: 'triangle', vol: 0.11, slideTo: 560, delay: 0.15, attack: 0.03 });
    tone({ freq: 1880, dur: 0.3, type: 'sine', vol: 0.025, slideTo: 1120, delay: 0.15, attack: 0.03 });
  },
  // Emote cepat Deca & balasan Nanda
  emote: () => {
    tone({ freq: N(84), dur: 0.09, type: 'triangle', vol: 0.09 });
    tone({ freq: N(91), dur: 0.14, type: 'triangle', vol: 0.09, delay: 0.07 });
  },
  emoteReply: () => {
    tone({ freq: N(88), dur: 0.09, type: 'triangle', vol: 0.08 });
    tone({ freq: N(95), dur: 0.16, type: 'triangle', vol: 0.08, delay: 0.07 });
  },
  // Mancing santai di sungai
  bite: () => {
    noise(0.14, 0.12, 0, 2600);
    tone({ freq: 980, dur: 0.08, type: 'triangle', vol: 0.11, slideTo: 1320 });
    tone({ freq: 1320, dur: 0.1, type: 'triangle', vol: 0.11, delay: 0.1 });
  },
  // Hembusan kelopak bunga & lonceng lembut di taman bunga pink
  flowerBreeze: () => {
    noise(0.28, 0.055, 0, 1900);
    [79, 83, 86, 91, 95].forEach((m, i) =>
      tone({ freq: N(m), dur: 0.24, type: 'sine', vol: 0.075, delay: 0.03 + i * 0.055 }),
    );
  },
  // Ayunan kayu di depan rumah berayun santai
  swing: () => {
    tone({ freq: 240, dur: 0.22, type: 'triangle', vol: 0.06, slideTo: 310 });
    tone({ freq: N(79), dur: 0.14, type: 'sine', vol: 0.08, delay: 0.08 });
    tone({ freq: N(84), dur: 0.18, type: 'sine', vol: 0.08, delay: 0.16 });
  },
  // Lentera langit emas dilepaskan pelan ke langit malam
  lanternRelease: () => {
    noise(0.32, 0.05, 0, 1200);
    [69, 72, 76, 81, 84, 88].forEach((m, i) =>
      tone({ freq: N(m), dur: 0.42, type: 'sine', vol: 0.075, delay: i * 0.085, attack: 0.03 }),
    );
  },
  // Ganti baju / mahkota di lemari
  outfitSwap: () => {
    noise(0.12, 0.06, 0, 2200);
    tone({ freq: N(81), dur: 0.1, type: 'triangle', vol: 0.09, delay: 0.05 });
    tone({ freq: N(88), dur: 0.16, type: 'triangle', vol: 0.09, delay: 0.12 });
  },
  // Hias kue ulang tahun
  cakeDecorate: () => {
    tone({ freq: N(84), dur: 0.08, type: 'sine', vol: 0.09 });
    tone({ freq: N(88), dur: 0.1, type: 'sine', vol: 0.09, delay: 0.06 });
    tone({ freq: N(91), dur: 0.16, type: 'triangle', vol: 0.09, delay: 0.12 });
  },
  catchGood: () => {
    [76, 81, 84, 88, 93].forEach((m, i) =>
      tone({ freq: N(m), dur: 0.24, type: 'triangle', vol: 0.1, delay: i * 0.065 }),
    );
  },
  catchMiss: () => {
    noise(0.16, 0.08, 0, 1500);
    tone({ freq: 340, dur: 0.14, type: 'triangle', vol: 0.06, slideTo: 240, delay: 0.04 });
  },
};
