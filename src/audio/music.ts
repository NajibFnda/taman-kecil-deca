import { useSyncExternalStore } from 'react';
import { giftConfig, type Song, type SynthTrack } from '../config/giftConfig';
import { getAudioCtx } from './sfx';

/* ------------------------------------------------------------------ */
/* Lagu synth 8-bit (fallback bila file audio tidak tersedia)          */
/* ------------------------------------------------------------------ */
type Note = [number | null, number]; // [midi, ketukan]

interface SynthSong {
  bpm: number;
  lead: Note[];
  bass: Note[];
  leadWave: OscillatorType;
  bassWave: OscillatorType;
}

// "Happy Birthday" (domain publik), 3/4 dalam C mayor.
const birthday: SynthSong = {
  bpm: 104,
  leadWave: 'square',
  bassWave: 'triangle',
  lead: [
    [67, 0.75], [67, 0.25], [69, 1], [67, 1], [72, 1], [71, 2],
    [67, 0.75], [67, 0.25], [69, 1], [67, 1], [74, 1], [72, 2],
    [67, 0.75], [67, 0.25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
    [77, 0.75], [77, 0.25], [76, 1], [72, 1], [74, 1], [72, 2],
    [null, 3],
  ],
  // 1 ketukan awal + 9 birama x 3 ketukan = 28, sama panjang dengan melodi.
  bass: [
    [null, 1],
    ...[
      [48, 52, 55],
      [43, 47, 50],
      [43, 47, 50],
      [48, 52, 55],
      [48, 52, 55],
      [41, 45, 48],
      [48, 52, 55],
      [43, 47, 50],
      [48, 52, 55],
    ].flatMap((c) => c.map((m) => [m, 1] as Note)),
  ],
};

// Lagu taman: arpeggio pentatonik santai, Cmaj7 / Am7 / Fmaj7 / G.
const gardenChords = [
  [60, 64, 67, 71],
  [57, 60, 64, 67],
  [53, 57, 60, 64],
  [55, 59, 62, 67],
];
const gardenLead: Note[] = [
  [76, 1], [79, 0.5], [76, 0.5], [74, 1], [72, 1],
  [72, 1], [74, 0.5], [76, 0.5], [79, 2],
  [81, 1], [79, 0.5], [76, 0.5], [74, 1], [76, 1],
  [74, 1.5], [72, 0.5], [74, 1], [null, 1],
];
const garden: SynthSong = {
  bpm: 88,
  leadWave: 'triangle',
  bassWave: 'sine',
  lead: gardenLead,
  bass: gardenChords.flatMap((c) => [[c[0] - 12, 1], [c[1], 0.5], [c[2], 0.5], [c[3], 1], [c[2], 1]] as Note[]),
};

// Nina bobo lampu taman: 3/4 pelan dalam F.
const lullaby: SynthSong = {
  bpm: 72,
  leadWave: 'sine',
  bassWave: 'triangle',
  lead: [
    [72, 2], [69, 1], [70, 2], [67, 1], [69, 2], [65, 1], [67, 3],
    [72, 2], [74, 1], [72, 2], [70, 1], [69, 2], [67, 1], [65, 3],
  ],
  bass: [
    [41, 1], [48, 1], [53, 1], [46, 1], [53, 1], [58, 1], [41, 1], [48, 1], [53, 1], [48, 1], [52, 1], [55, 1],
    [41, 1], [48, 1], [53, 1], [46, 1], [53, 1], [58, 1], [48, 1], [52, 1], [55, 1], [41, 1], [45, 1], [48, 1],
  ],
};

const SYNTHS: Record<SynthTrack, SynthSong> = { birthday, garden, lullaby };

const freq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class SynthPlayer {
  private timer: number | null = null;
  private out: GainNode | null = null;
  private song: SynthSong | null = null;
  private leadI = 0;
  private bassI = 0;
  private leadT = 0;
  private bassT = 0;

  start(song: SynthSong, volume: number) {
    const c = getAudioCtx();
    if (!c) return false;
    this.stop();
    this.song = song;
    this.out = c.createGain();
    this.out.gain.value = volume * 0.35;
    this.out.connect(c.destination);
    this.leadI = 0;
    this.bassI = 0;
    this.leadT = c.currentTime + 0.1;
    this.bassT = c.currentTime + 0.1;
    this.timer = window.setInterval(() => this.tick(), 30);
    return true;
  }

  setVolume(v: number) {
    if (this.out) this.out.gain.value = v * 0.35;
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    if (this.out) {
      const o = this.out;
      const c = getAudioCtx();
      if (c) o.gain.setTargetAtTime(0, c.currentTime, 0.05);
      window.setTimeout(() => o.disconnect(), 400);
    }
    this.out = null;
  }

  private play(m: number, t: number, dur: number, wave: OscillatorType, vol: number) {
    const c = getAudioCtx();
    if (!c || !this.out) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = wave;
    o.frequency.value = freq(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.08, dur * 0.95));
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private tick() {
    const c = getAudioCtx();
    if (!c || !this.song) return;
    const s = this.song;
    const beat = 60 / s.bpm;
    const horizon = c.currentTime + 0.2;
    while (this.leadT < horizon) {
      const [m, b] = s.lead[this.leadI];
      if (m !== null) this.play(m, this.leadT, b * beat, s.leadWave, s.leadWave === 'square' ? 0.12 : 0.22);
      this.leadT += b * beat;
      this.leadI = (this.leadI + 1) % s.lead.length;
    }
    while (this.bassT < horizon) {
      const [m, b] = s.bass[this.bassI];
      if (m !== null) this.play(m, this.bassT, b * beat, s.bassWave, 0.16);
      this.bassT += b * beat;
      this.bassI = (this.bassI + 1) % s.bass.length;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Pengelola musik: satu sumber kebenaran untuk tombol musik & kaset   */
/* ------------------------------------------------------------------ */
export interface MusicState {
  index: number;
  playing: boolean;
  volume: number;
  /** true saat memutar versi synth (file kosong atau gagal dimuat) */
  synth: boolean;
  loading: boolean;
  notice: string | null;
}

class MusicManager {
  readonly songs: Song[] = giftConfig.songs;
  private audio: HTMLAudioElement | null = null;
  private synthPlayer = new SynthPlayer();
  private listeners = new Set<() => void>();
  state: MusicState = { index: 0, playing: false, volume: 0.6, synth: false, loading: false, notice: null };

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  getSnapshot = () => this.state;

  private set(patch: Partial<MusicState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  get current(): Song {
    return this.songs[this.state.index] ?? this.songs[0];
  }

  private stopAll() {
    this.synthPlayer.stop();
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
      this.audio = null;
    }
  }

  private startSynth(notice: string | null) {
    const song = this.current;
    const ok = this.synthPlayer.start(SYNTHS[song.synth] ?? birthday, this.state.volume);
    this.set({ playing: ok, synth: true, loading: false, notice: ok ? notice : 'Audio tidak didukung di browser ini.' });
  }

  play(index = this.state.index) {
    if (!this.songs.length) {
      this.set({ notice: 'Belum ada lagu di giftConfig.ts.' });
      return;
    }
    this.stopAll();
    this.set({ index, notice: null });
    const song = this.current;
    if (!song.src) {
      this.startSynth(null);
      return;
    }
    const a = new Audio(song.src);
    a.loop = true;
    a.volume = this.state.volume;
    this.audio = a;
    this.set({ loading: true, synth: false });
    a.addEventListener('error', () => {
      if (this.audio !== a) return;
      this.audio = null;
      this.startSynth('File lagu tidak ditemukan, memutar versi 8-bit.');
    });
    a.play()
      .then(() => {
        if (this.audio === a) this.set({ playing: true, loading: false });
      })
      .catch(() => {
        if (this.audio !== a) return;
        this.audio = null;
        this.startSynth('Lagu belum bisa diputar, memutar versi 8-bit.');
      });
  }

  pause() {
    this.stopAll();
    this.set({ playing: false, loading: false });
  }

  toggle() {
    if (this.state.playing || this.state.loading) this.pause();
    else this.play();
  }

  next() {
    this.play((this.state.index + 1) % this.songs.length);
  }

  prev() {
    this.play((this.state.index - 1 + this.songs.length) % this.songs.length);
  }

  select(i: number) {
    if (this.state.playing) this.play(i);
    else this.set({ index: i, notice: null });
  }

  setVolume(v: number) {
    const vol = Math.max(0, Math.min(1, v));
    if (this.audio) this.audio.volume = vol;
    this.synthPlayer.setVolume(vol);
    this.set({ volume: vol });
  }
}

export const music = new MusicManager();

export function useMusic(): MusicState {
  return useSyncExternalStore(music.subscribe, music.getSnapshot);
}
