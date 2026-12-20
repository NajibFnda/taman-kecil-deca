import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { giftConfig } from '../config/giftConfig';
import { sfx } from '../audio/sfx';
import { trackActivity } from '../lib/activityClient';

export type SceneId = 'garden' | 'interior';
export type TimeOfDay = 'day' | 'sunset' | 'night';
export type WeatherMode = 'clear' | 'sakura' | 'rain';
export type WorldOutfit = 'default' | 'ivory' | 'pink';
export type CakeTopping = 'strawberry' | 'sakura' | 'stars' | 'choco';
export type EmoteId = 'heart' | 'smile' | 'music' | 'sparkle';

export interface CakeDesign {
  frosting: string;
  drip: string;
  topping: CakeTopping;
  candleColor: string;
  label: string;
}

export interface SavedStrip {
  id: string;
  dataUrl: string;
  label: string;
  createdAt: string;
}

export type ModalId =
  | 'intro'
  | 'clue'
  | 'locked'
  | 'key'
  | 'letter'
  | 'candle'
  | 'celebration'
  | 'laptop'
  | 'tetris'
  | 'photobooth'
  | 'fishing'
  | 'wardrobe'
  | 'cake'
  | 'polaroids'
  | 'help';

export type InteractId =
  | 'mailbox'
  | 'door'
  | 'basket'
  | 'vendor'
  | 'arcade'
  | 'photobooth'
  | 'fishing'
  | 'fireworks'
  | 'chicken'
  | 'cat'
  | 'cat_asep'
  | 'cat_ucup'
  | 'fountain'
  | 'flowergarden'
  | 'swing'
  | 'picnic'
  | 'lanterns'
  | 'campfire'
  | 'tent'
  | 'windmill'
  | 'signpost'
  | 'exit'
  | 'partner'
  | 'child'
  | 'laptop'
  | 'fireplace'
  | 'bookshelf'
  | 'teaset'
  | 'sofa'
  | 'bedroom_door'
  | 'bed'
  | 'vanity'
  | 'wardrobe'
  | 'playcorner'
  | 'kitchen_cake'
  | 'polaroid_wall';

export type Portrait = 'partner' | 'vendor' | 'player' | 'cat' | 'child' | 'asep' | 'ucup';

export interface Dialogue {
  speaker: string;
  portrait: Portrait;
  lines: string[];
  action?: { label: string; run: () => void };
  secondaryAction?: { label: string; run: () => void };
}

export type LaptopTab = 'letter' | 'album' | 'music' | 'wish';

interface Progress {
  /** Bab aktif 1..7 */
  step: number;
  hasKey: boolean;
  doorUnlocked: boolean;
  completed: boolean;
  /** Aktif otomatis saat Deca pernah membuka Photobooth. */
  triedPhotobooth: boolean;
  /** Aktif saat Deca mengajak Nanda ikut ke Photobooth berdua. */
  partnerFollowing: boolean;
  /** Aktif saat Deca mengajak Naca (6 tahun) ikut jalan-jalan bertiga. */
  childFollowing: boolean;
  /** Suasana waktu taman 3D: siang, senja, atau malam berkunang-kunang. */
  timeOfDay: TimeOfDay;
  /** Cuaca lembut taman: cerah, angin kelopak sakura, atau hujan rintik hangat. */
  weather: WeatherMode;
  /** Outfit Deca di dunia 3D (dipilih dari lemari kamar tidur). */
  playerOutfit: WorldOutfit;
  /** Apakah Deca memakai mahkota kecil ulang tahun di dunia 3D. */
  wearCrown: boolean;
  /** Desain kue ulang tahun buatan Deca di dapur (tampil langsung di meja 3D!). */
  cakeDesign: CakeDesign;
  /** Foto strip Photobooth tersimpan yang otomatis digantung di dinding Kamar Tidur. */
  savedStrips: SavedStrip[];
  /** Catatan harapan & balasan yang ditulis Deca di Laptop OS. */
  wishText: string;
  replyText: string;
  replyMood: string;
  /** Total tangkapan dari mini-game memancing di sungai. */
  totalCatches: number;
}

interface GameState extends Progress {
  started: boolean;
  scene: SceneId;
  /** Penanda titik muncul saat pindah scene. */
  spawn: 'start' | 'door' | 'inside';
  fading: boolean;
  /** Animasi buka pintu 3D + berjalan melewati ambang pintu (tidak langsung teleport). */
  doorTransition: { seq: number; kind: 'enter-house' | 'exit-house' } | null;
  /** Status pintu kamar di dalam rumah (terbuka / tertutup dengan animasi engsel 3D). */
  bedroomDoorOpen: boolean;
  /** Aktif saat Deca sedang duduk & berayun di ayunan depan rumah. */
  ridingSwing: boolean;
  /** Aktif saat Deca sedang duduk santai di tikar piknik sisi barat rumah. */
  sittingPicnic: boolean;
  /** Aktif saat Deca sedang duduk santai di sofa ruang tamu. */
  sittingSofa: boolean;
  modal: ModalId | null;
  dialogue: Dialogue | null;
  toast: { id: number; text: string } | null;
  nearby: { id: InteractId; label: string } | null;
  soundOn: boolean;
  motionPaused: boolean;
  laptopTab: LaptopTab;
  /** Naik setiap kali permainan diulang, agar engine me-reset posisi. */
  resetToken: number;
  /** Naik setiap kali Deca melempar koin di Air Mancur untuk memicu riak air 3D. */
  fountainSplashSeq: number;
  /** Naik setiap kali Deca menghirup wangi taman bunga pink untuk memicu kelopak melayang 3D. */
  flowerPetalSeq: number;
  /** Naik setiap kali Deca menaiki ayunan di depan rumah. */
  swingSeq: number;
  /** Naik setiap kali Deca duduk di tikar piknik sisi barat rumah. */
  picnicSeq: number;
  /** Naik setiap kali Deca duduk di sofa ruang tamu. */
  sofaSeq: number;
  /** Naik setiap kali lentera langit emas dilepaskan ke langit taman. */
  lanternSeq: number;
  /** Naik setiap kali desain kue ulang tahun diperbarui. */
  cakeSeq: number;
  /** Naik setiap kali galeri polaroid dinding kamar berubah. */
  stripSeq: number;
  /** Naik setiap kali kembang api ulang tahun dinyalakan di taman. */
  fireworkSeq: number;
  /** Naik setiap kali Deca mengelus ayam terdekat agar ayam melompat + keluar hati. */
  chickenPetSeq: number;
  /** Naik setiap kali Deca mengelus kucing di ruang tamu (kucing mengeong, lompat, keluar hati). */
  catPetSeq: number;
  /** Naik setiap kali Deca mengelus kucing hitam Asep di taman. */
  asepPetSeq: number;
  /** Naik setiap kali Deca mengelus kucing mujaer Ucup di taman. */
  ucupPetSeq: number;
  /** Event emote cepat yang dipicu Deca (dan dibalas Nanda). */
  emoteEvent: { seq: number; id: EmoteId } | null;
  /** Naik saat Deca menekan tombol Hadap Kamera agar semua karakter berbaris & menghadap depan. */
  faceCameraSeq: number;

  start: () => void;
  openModal: (m: ModalId) => void;
  closeModal: () => void;
  setDialogue: (d: Dialogue | null) => void;
  showToast: (text: string) => void;
  setNearby: (n: GameState['nearby']) => void;
  setSoundOn: (on: boolean) => void;
  setMotionPaused: (paused: boolean) => void;
  cycleTimeOfDay: () => void;
  cycleWeather: () => void;
  launchFireworks: () => void;
  launchLanterns: () => void;
  triggerEmote: (id: EmoteId) => void;
  triggerFaceCamera: () => void;
  recordFishCatch: (catchName?: string) => void;
  setWishDraft: (patch: { wishText?: string; replyText?: string; replyMood?: string }) => void;
  travel: (scene: SceneId, spawn: GameState['spawn']) => void;
  startDoorTransition: (kind: 'enter-house' | 'exit-house') => void;
  setBedroomDoorOpen: (open: boolean) => void;
  setRidingSwing: (on: boolean) => void;
  setSittingPicnic: (on: boolean) => void;
  setSittingSofa: (on: boolean) => void;
  setPlayerOutfit: (outfit: WorldOutfit) => void;
  setWearCrown: (on: boolean) => void;
  setCakeDesign: (design: CakeDesign) => void;
  savePhotoboothStrip: (dataUrl: string, label: string) => void;
  deletePhotoboothStrip: (id: string) => void;
  interact: (id: InteractId) => void;
  labelFor: (id: InteractId) => string | null;
  /** Aksi quest dari tombol modal */
  saveClue: () => void;
  seeLockedHint: () => void;
  keepKey: () => void;
  finishLetter: () => void;
  blowCandles: () => void;
  setPartnerFollowing: (on: boolean) => void;
  setChildFollowing: (on: boolean) => void;
  openLaptop: (tab?: LaptopTab) => void;
  setLaptopTab: (t: LaptopTab) => void;
  restart: () => void;
}

const DEFAULT_CAKE: CakeDesign = {
  frosting: '#ffd2e4',
  drip: '#ff7db4',
  topping: 'strawberry',
  candleColor: '#f7d55e',
  label: `HBD ${giftConfig.recipientName}!`,
};

const initialProgress: Progress = {
  step: 1,
  hasKey: false,
  doorUnlocked: false,
  completed: false,
  triedPhotobooth: false,
  partnerFollowing: false,
  childFollowing: false,
  timeOfDay: 'day',
  weather: 'clear',
  playerOutfit: 'pink',
  wearCrown: false,
  cakeDesign: DEFAULT_CAKE,
  savedStrips: [],
  wishText: '',
  replyText: '',
  replyMood: 'Terharu',
  totalCatches: 0,
};

let toastSeq = 0;
let doorTransitionSeq = 0;
let fountainLineIdx = 0;
let flowerLineIdx = 0;
let swingLineIdx = 0;
let picnicLineIdx = 0;
let sofaLineIdx = 0;
let chickenLineIdx = 0;
let catLineIdx = 0;
let asepLineIdx = 0;
let ucupLineIdx = 0;
let tentLineIdx = 0;
let emoteSeq = 0;

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...initialProgress,
      started: false,
      scene: 'garden',
      spawn: 'start',
      fading: false,
      doorTransition: null,
      bedroomDoorOpen: false,
      ridingSwing: false,
      sittingPicnic: false,
      sittingSofa: false,
      modal: 'intro',
      dialogue: null,
      toast: null,
      nearby: null,
      soundOn: true,
      motionPaused:
        typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      laptopTab: 'letter',
      resetToken: 0,
      fountainSplashSeq: 0,
      flowerPetalSeq: 0,
      swingSeq: 0,
      picnicSeq: 0,
      sofaSeq: 0,
      lanternSeq: 0,
      cakeSeq: 0,
      stripSeq: 0,
      fireworkSeq: 0,
      chickenPetSeq: 0,
      catPetSeq: 0,
      asepPetSeq: 0,
      ucupPetSeq: 0,
      emoteEvent: null,
      faceCameraSeq: 0,

      start: () => {
        set({ started: true, modal: null });
        trackActivity({
          type: 'start',
          label: 'Klik Mulai Petualangan di Taman Kecil',
          step: get().step,
        });
      },

      openModal: (m) => {
        sfx.open();
        set({ modal: m, nearby: null });
        const st = get();
        if (m === 'letter') {
          trackActivity({ type: 'letter', label: 'Membuka Surat Ulang Tahun', step: st.step });
        } else if (m === 'photobooth') {
          trackActivity({
            type: 'photobooth',
            label: 'Membuka Sudut Foto (Photobooth)',
            detail: st.partnerFollowing ? 'Mode foto berdua bersama Nanda' : 'Mode foto solo',
            step: st.step,
          });
        } else if (m === 'fishing') {
          trackActivity({ type: 'fishing', label: 'Membuka mini-game Mancing di Sungai', step: st.step });
        } else if (m === 'tetris') {
          trackActivity({ type: 'arcade', label: 'Membuka mesin Arcade Tetris', step: st.step });
        }
      },
      closeModal: () => {
        if (get().modal) sfx.close();
        set({ modal: null });
      },
      setDialogue: (d) => set({ dialogue: d, nearby: d ? null : get().nearby }),
      showToast: (text) => {
        const id = ++toastSeq;
        set({ toast: { id, text } });
        window.setTimeout(() => {
          if (get().toast?.id === id) set({ toast: null });
        }, 3200);
      },
      setNearby: (n) => {
        const cur = get().nearby;
        if (cur?.id === n?.id && cur?.label === n?.label) return;
        set({ nearby: n });
      },
      setSoundOn: (on) => set({ soundOn: on }),
      setMotionPaused: (paused) => set({ motionPaused: paused }),
      cycleTimeOfDay: () => {
        const order: TimeOfDay[] = ['day', 'sunset', 'night'];
        const cur = get().timeOfDay;
        const next = order[(order.indexOf(cur) + 1) % order.length];
        set({ timeOfDay: next });
        sfx.moodShift();
        const label =
          next === 'day'
            ? 'Siang Cerah'
            : next === 'sunset'
              ? 'Senja Keemasan'
              : 'Malam Berkunang-kunang';
        get().showToast(`Suasana taman: ${label}`);
      },
      cycleWeather: () => {
        const order: WeatherMode[] = ['clear', 'sakura', 'rain'];
        const cur = get().weather;
        const next = order[(order.indexOf(cur) + 1) % order.length];
        set({ weather: next });
        sfx.moodShift();
        get().showToast(giftConfig.weather[next]);
        trackActivity({
          type: 'weather',
          label: `Mengubah cuaca taman menjadi ${next === 'clear' ? 'Cerah' : next === 'sakura' ? 'Angin Sakura' : 'Hujan Rintik'}`,
          step: get().step,
        });
      },
      launchFireworks: () => {
        const s = get();
        if (s.scene !== 'garden') {
          s.showToast('Kembang api cuma bisa dinyalakan di luar taman ya.');
          return;
        }
        const wasDay = s.timeOfDay === 'day';
        set((st) => ({
          timeOfDay: wasDay ? 'night' : st.timeOfDay,
          fireworkSeq: st.fireworkSeq + 1,
        }));
        if (wasDay) {
          sfx.moodShift();
          get().showToast(giftConfig.fireworks.switchedToNight);
        } else if (s.childFollowing) {
          get().showToast(giftConfig.child.fireworksLine);
        } else if (s.partnerFollowing) {
          get().showToast(giftConfig.fireworks.launchedWithPartner);
        } else {
          get().showToast(giftConfig.fireworks.launched);
        }
        trackActivity({
          type: 'fireworks',
          label: 'Menyalakan Kembang Api 3D di langit taman',
          detail: s.childFollowing ? 'Bersama Nanda & Naca' : s.partnerFollowing ? 'Bersama Nanda' : undefined,
          step: s.step,
        });
      },
      launchLanterns: () => {
        const s = get();
        if (s.scene !== 'garden') {
          s.showToast('Lentera langit cuma bisa dilepaskan di luar taman ya.');
          return;
        }
        const wasDay = s.timeOfDay === 'day';
        sfx.lanternRelease();
        set((st) => ({
          timeOfDay: wasDay ? 'night' : st.timeOfDay,
          lanternSeq: st.lanternSeq + 1,
        }));
        if (wasDay) {
          get().showToast(giftConfig.lanterns.switchedToNight);
        } else if (s.childFollowing) {
          get().showToast(giftConfig.lanterns.trioToast);
        } else if (s.partnerFollowing) {
          get().showToast(giftConfig.lanterns.partnerToast);
        } else {
          get().showToast(giftConfig.lanterns.soloToast);
        }
        trackActivity({
          type: 'lanterns',
          label: 'Melepaskan Lentera Langit emas di taman',
          detail: s.childFollowing ? 'Bersama Nanda & Naca' : s.partnerFollowing ? 'Bersama Nanda' : undefined,
          step: s.step,
        });
      },
      triggerEmote: (id) => {
        const s = get();
        if (!s.started || s.modal || s.dialogue || s.fading || s.doorTransition) return;
        sfx.emote();
        set({ emoteEvent: { seq: ++emoteSeq, id } });
      },
      triggerFaceCamera: () => {
        const s = get();
        if (!s.started || s.modal || s.dialogue || s.fading || s.doorTransition) return;
        sfx.chime();
        set((st) => ({ faceCameraSeq: st.faceCameraSeq + 1 }));
        s.showToast('Semuanya menghadap ke kamera! Siap difoto.');
      },
      recordFishCatch: (catchName) => {
        set((s) => ({
          totalCatches: s.totalCatches + 1,
        }));
        trackActivity({
          type: 'fishing',
          label: catchName ? `Berhasil memancing: ${catchName}` : 'Berhasil memancing tangkapan sungai',
          step: get().step,
        });
      },
      setWishDraft: (patch) =>
        set((s) => ({
          wishText: patch.wishText ?? s.wishText,
          replyText: patch.replyText ?? s.replyText,
          replyMood: patch.replyMood ?? s.replyMood,
        })),

      travel: (scene, spawn) => {
        if (get().fading || get().doorTransition) return;
        sfx.door();
        set({ fading: true, nearby: null });
        window.setTimeout(() => set({ scene, spawn }), 380);
        window.setTimeout(() => set({ fading: false }), 760);
      },

      startDoorTransition: (kind) => {
        if (get().fading || get().doorTransition) return;
        set({
          doorTransition: { seq: ++doorTransitionSeq, kind },
          nearby: null,
        });
      },

      setBedroomDoorOpen: (open) => {
        const cur = get().bedroomDoorOpen;
        if (cur === open) return;
        if (open) {
          sfx.doorOpen();
          set({ bedroomDoorOpen: true });
          get().showToast(giftConfig.flavor.bedroomDoorOpen);
          trackActivity({
            type: 'room',
            label: 'Membuka pintu kamar tidur di dalam rumah',
            step: get().step,
          });
        } else {
          sfx.doorClose();
          set({ bedroomDoorOpen: false });
          get().showToast(giftConfig.flavor.bedroomDoorClose);
        }
      },

      setRidingSwing: (on) => {
        const s = get();
        if (s.ridingSwing === on) return;
        if (on) {
          sfx.swing();
          set((st) => ({ ridingSwing: true, sittingPicnic: false, swingSeq: st.swingSeq + 1, nearby: null }));
          if (s.childFollowing) {
            get().showToast(giftConfig.swing.trioToast);
          } else if (s.partnerFollowing) {
            get().showToast(giftConfig.swing.partnerToast);
          } else {
            const list = giftConfig.swing.soloLines;
            get().showToast(list[swingLineIdx % list.length]);
            swingLineIdx += 1;
          }
          trackActivity({
            type: 'swing',
            label: 'Main ayunan di depan rumah',
            detail: s.childFollowing ? 'Bersama Nanda & Naca' : s.partnerFollowing ? 'Bersama Nanda' : undefined,
            step: s.step,
          });
        } else {
          sfx.click();
          set({ ridingSwing: false });
        }
      },

      setSittingPicnic: (on) => {
        const s = get();
        if (s.sittingPicnic === on) return;
        if (on) {
          sfx.chime();
          set((st) => ({ sittingPicnic: true, ridingSwing: false, picnicSeq: st.picnicSeq + 1, nearby: null }));
          if (s.childFollowing) {
            get().showToast(giftConfig.picnic.trioToast);
          } else if (s.partnerFollowing) {
            get().showToast(giftConfig.picnic.partnerToast);
          } else {
            const list = giftConfig.picnic.soloLines;
            get().showToast(list[picnicLineIdx % list.length]);
            picnicLineIdx += 1;
          }
          trackActivity({
            type: 'picnic',
            label: 'Duduk piknik di sisi barat rumah dekat kincir angin',
            detail: s.childFollowing ? 'Bersama Nanda & Naca' : s.partnerFollowing ? 'Bersama Nanda' : undefined,
            step: s.step,
          });
        } else {
          sfx.click();
          set({ sittingPicnic: false });
        }
      },

      setSittingSofa: (on) => {
        const s = get();
        if (s.sittingSofa === on) return;
        if (on) {
          sfx.chime();
          set((st) => ({ sittingSofa: true, sofaSeq: st.sofaSeq + 1, nearby: null }));
          if (s.childFollowing) {
            get().showToast(giftConfig.sofa.trioToast);
          } else if (s.partnerFollowing) {
            get().showToast(giftConfig.sofa.partnerToast);
          } else {
            const list = giftConfig.sofa.soloLines;
            get().showToast(list[sofaLineIdx % list.length]);
            sofaLineIdx += 1;
          }
          trackActivity({
            type: 'sofa',
            label: 'Duduk santai di sofa ruang tamu',
            detail: s.childFollowing ? 'Bersama Nanda & Naca' : s.partnerFollowing ? 'Bersama Nanda' : undefined,
            step: s.step,
          });
        } else {
          sfx.click();
          set({ sittingSofa: false });
        }
      },

      setPlayerOutfit: (outfit) => {
        sfx.outfitSwap();
        set({ playerOutfit: outfit });
        const name = outfit === 'ivory' ? 'Serba Putih Gading' : outfit === 'pink' ? 'Sakura Pink' : 'Sage & Krem';
        get().showToast(`Baju couple sekeluarga diganti ke ${name}!`);
        trackActivity({ type: 'wardrobe', label: `Mengganti baju couple menjadi ${name}`, step: get().step });
      },

      setWearCrown: (on) => {
        sfx.outfitSwap();
        set({ wearCrown: on });
        get().showToast(on ? 'Mahkota ulang tahun terpasang manis!' : 'Mahkota ulang tahun dilepas.');
      },

      setCakeDesign: (design) => {
        sfx.cakeDecorate();
        set((st) => ({ cakeDesign: design, cakeSeq: st.cakeSeq + 1 }));
        get().showToast(giftConfig.cakeStudio.savedToast);
        trackActivity({
          type: 'cake',
          label: `Menghias kue ulang tahun (${design.topping})`,
          detail: design.label || undefined,
          step: get().step,
        });
      },

      savePhotoboothStrip: (dataUrl, label) => {
        const entry: SavedStrip = {
          id: `strip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dataUrl,
          label,
          createdAt: new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }).format(new Date()),
        };
        set((st) => ({
          savedStrips: [entry, ...st.savedStrips].slice(0, 5),
          stripSeq: st.stripSeq + 1,
        }));
      },

      deletePhotoboothStrip: (id) => {
        sfx.click();
        set((st) => ({
          savedStrips: st.savedStrips.filter((item) => item.id !== id),
          stripSeq: st.stripSeq + 1,
        }));
      },

      labelFor: (id) => {
        const s = get();
        switch (id) {
          case 'mailbox':
            return s.step === 1 ? 'Baca Surat' : 'Baca Petunjuk';
          case 'door':
            return s.doorUnlocked || s.hasKey ? 'Masuk Rumah' : 'Buka Pintu';
          case 'basket':
            return 'Periksa Keranjang';
          case 'vendor':
            return `Ngobrol dengan ${giftConfig.vendor.name}`;
          case 'arcade':
            return 'Main Arcade';
          case 'photobooth':
            return 'Sudut Foto';
          case 'fishing':
            return 'Mancing di Sungai';
          case 'fireworks':
            return 'Nyalakan Kembang Api';
          case 'chicken':
            return 'Elus Ayam';
          case 'cat':
            return `Elus ${giftConfig.cat.name}`;
          case 'cat_asep':
            return `Elus ${giftConfig.outdoorCats.asep.name}`;
          case 'cat_ucup':
            return `Elus ${giftConfig.outdoorCats.ucup.name}`;
          case 'fountain':
            return 'Lempar Koin Harapan';
          case 'flowergarden':
            return 'Hirup Wangi Bunga';
          case 'swing':
            return s.ridingSwing ? 'Turun dari Ayunan' : 'Main Ayunan';
          case 'picnic':
            return s.sittingPicnic ? 'Bangun dari Piknik' : 'Duduk Piknik';
          case 'lanterns':
            return 'Lepas Lentera Langit';
          case 'campfire':
            return 'Hangatkan Diri';
          case 'tent':
            return 'Lihat Tenda Camping';
          case 'windmill':
            return 'Lihat Kincir Angin';
          case 'signpost':
            return 'Baca Papan Arah';
          case 'exit':
            return 'Keluar ke Taman';
          case 'partner':
            return s.partnerFollowing ? `Ngobrol sama ${giftConfig.senderName}` : `Sapa ${giftConfig.senderName}`;
          case 'child':
            return s.childFollowing ? `Ngobrol sama ${giftConfig.child.name}` : `Sapa ${giftConfig.child.name}`;
          case 'laptop':
            return 'Buka Laptop';
          case 'fireplace':
            return 'Hangatkan Diri';
          case 'bookshelf':
            return 'Lihat Rak Buku';
          case 'teaset':
            return 'Lihat Teh';
          case 'sofa':
            return s.sittingSofa ? 'Bangun dari Sofa' : 'Duduk di Sofa';
          case 'bedroom_door':
            return s.bedroomDoorOpen ? 'Tutup Pintu Kamar' : 'Buka Pintu Kamar';
          case 'bed':
            return 'Lihat Tempat Tidur';
          case 'vanity':
            return 'Ngaca di Cermin';
          case 'wardrobe':
            return 'Buka Lemari Baju';
          case 'playcorner':
            return `Sudut Main ${giftConfig.child.name}`;
          case 'kitchen_cake':
            return 'Hias Kue Ulang Tahun';
          case 'polaroid_wall':
            return 'Lihat Galeri Polaroid';
        }
      },

      interact: (id) => {
        const s = get();
        if (s.modal || s.dialogue || s.fading || s.doorTransition) return;
        const cfg = giftConfig;
        switch (id) {
          case 'mailbox':
            s.openModal('clue');
            return;
          case 'door':
            if (s.doorUnlocked) {
              s.startDoorTransition('enter-house');
            } else if (s.hasKey) {
              sfx.chime();
              const nextStep = Math.max(s.step, 5);
              set({ doorUnlocked: true, step: nextStep });
              trackActivity({
                type: 'step',
                label: 'Bab 5: Membuka pintu rumah dan masuk menemui Nanda',
                step: nextStep,
              });
              s.startDoorTransition('enter-house');
            } else {
              sfx.locked();
              set({ modal: 'locked', nearby: null });
            }
            return;
          case 'basket':
            if (!s.hasKey && s.step >= 2) {
              sfx.key();
              const nextStep = Math.max(s.step, 4);
              set({ hasKey: true, step: nextStep, modal: 'key', nearby: null });
              trackActivity({
                type: 'step',
                label: 'Bab 4: Menemukan kunci rumah di gerai buah Bu Sari',
                step: nextStep,
              });
            } else {
              s.showToast(s.hasKey ? cfg.flavor.basketAfter : cfg.flavor.basketEarly);
            }
            return;
          case 'vendor': {
            const lines = s.hasKey
              ? cfg.vendor.linesDefault
              : s.step >= 2
                ? cfg.vendor.linesBeforeKey
                : cfg.vendor.linesEarly;
            s.setDialogue({ speaker: cfg.vendor.name, portrait: 'vendor', lines });
            return;
          }
          case 'arcade':
            s.openModal('tetris');
            return;
          case 'photobooth':
            if (!s.triedPhotobooth) set({ triedPhotobooth: true });
            s.openModal('photobooth');
            return;
          case 'fishing':
            s.openModal('fishing');
            return;
          case 'fireworks':
            s.launchFireworks();
            return;
          case 'chicken': {
            sfx.cluck();
            set((st) => ({ chickenPetSeq: st.chickenPetSeq + 1 }));
            const pool = s.partnerFollowing ? cfg.chickenPartnerLines : cfg.chickenPetLines;
            const line = pool[chickenLineIdx % pool.length];
            chickenLineIdx += 1;
            s.showToast(line);
            trackActivity({ type: 'chicken', label: 'Mengelus ayam di taman', step: s.step });
            return;
          }
          case 'cat': {
            sfx.meow();
            set((st) => ({ catPetSeq: st.catPetSeq + 1 }));
            const sets = cfg.cat.petLines;
            const lines = [...sets[catLineIdx % sets.length]];
            if (s.partnerFollowing || s.scene === 'interior') {
              const pl = cfg.cat.partnerLines;
              if (catLineIdx % 2 === 1) lines.push(pl[Math.floor(catLineIdx / 2) % pl.length]);
            }
            catLineIdx += 1;
            s.setDialogue({ speaker: cfg.cat.name, portrait: 'cat', lines });
            trackActivity({ type: 'mochi', label: `Mengelus kucing ${cfg.cat.name} di ruang tamu`, step: s.step });
            return;
          }
          case 'cat_asep': {
            sfx.meow();
            set((st) => ({ asepPetSeq: st.asepPetSeq + 1 }));
            const catCfg = cfg.outdoorCats.asep;
            const pool = s.weather === 'rain' ? catCfg.shelterLines : catCfg.petLines;
            const lines = [...pool[asepLineIdx % pool.length]];
            if (s.partnerFollowing && asepLineIdx % 2 === 1) {
              lines.push(catCfg.partnerLines[Math.floor(asepLineIdx / 2) % catCfg.partnerLines.length]);
            }
            asepLineIdx += 1;
            s.setDialogue({ speaker: catCfg.name, portrait: 'asep', lines });
            trackActivity({
              type: 'cat_asep',
              label: `Mengelus kucing hitam ${catCfg.name} di taman`,
              detail: s.weather === 'rain' ? 'Sedang berteduh di teras rumah' : undefined,
              step: s.step,
            });
            return;
          }
          case 'cat_ucup': {
            sfx.meow();
            set((st) => ({ ucupPetSeq: st.ucupPetSeq + 1 }));
            const catCfg = cfg.outdoorCats.ucup;
            const pool = s.weather === 'rain' ? catCfg.shelterLines : catCfg.petLines;
            const lines = [...pool[ucupLineIdx % pool.length]];
            if (s.partnerFollowing && ucupLineIdx % 2 === 1) {
              lines.push(catCfg.partnerLines[Math.floor(ucupLineIdx / 2) % catCfg.partnerLines.length]);
            }
            ucupLineIdx += 1;
            s.setDialogue({ speaker: catCfg.name, portrait: 'ucup', lines });
            trackActivity({
              type: 'cat_ucup',
              label: `Mengelus kucing mujaer ${catCfg.name} di taman`,
              detail: s.weather === 'rain' ? 'Sedang berteduh di bawah kanopi Arcade' : undefined,
              step: s.step,
            });
            return;
          }
          case 'fountain': {
            sfx.splash();
            set((st) => ({ fountainSplashSeq: st.fountainSplashSeq + 1 }));
            if (s.partnerFollowing) {
              s.setDialogue({
                speaker: cfg.senderName,
                portrait: 'partner',
                lines: cfg.fountainPartnerLines,
              });
            } else {
              const list = cfg.wishingFountain;
              const line = list[fountainLineIdx % list.length];
              fountainLineIdx += 1;
              s.showToast(line);
            }
            return;
          }
          case 'flowergarden': {
            sfx.flowerBreeze();
            set((st) => ({ flowerPetalSeq: st.flowerPetalSeq + 1 }));
            if (s.childFollowing) {
              s.setDialogue({
                speaker: cfg.child.name,
                portrait: 'child',
                lines: cfg.flowerGarden.trioLines,
              });
            } else if (s.partnerFollowing) {
              s.setDialogue({
                speaker: cfg.senderName,
                portrait: 'partner',
                lines: cfg.flowerGarden.partnerLines,
              });
            } else {
              const list = cfg.flowerGarden.soloLines;
              const line = list[flowerLineIdx % list.length];
              flowerLineIdx += 1;
              s.showToast(line);
            }
            trackActivity({
              type: 'flowers',
              label: 'Menikmati taman bunga pink di sekeliling air mancur',
              detail: s.childFollowing ? 'Bersama Nanda & Naca' : s.partnerFollowing ? 'Bersama Nanda' : undefined,
              step: s.step,
            });
            return;
          }
          case 'swing': {
            s.setRidingSwing(!s.ridingSwing);
            return;
          }
          case 'picnic': {
            s.setSittingPicnic(!s.sittingPicnic);
            return;
          }
          case 'lanterns': {
            s.launchLanterns();
            return;
          }
          case 'campfire':
            sfx.fire();
            if (s.partnerFollowing) {
              s.setDialogue({
                speaker: cfg.senderName,
                portrait: 'partner',
                lines: cfg.campfirePartnerLines,
              });
            } else {
              s.showToast(s.timeOfDay === 'day' ? cfg.flavor.campfireDay : cfg.flavor.campfireNight);
            }
            return;
          case 'tent': {
            sfx.click();
            if (s.childFollowing) {
              s.setDialogue({
                speaker: cfg.child.name,
                portrait: 'child',
                lines: cfg.campingTent.trioLines,
              });
            } else if (s.partnerFollowing) {
              s.setDialogue({
                speaker: cfg.senderName,
                portrait: 'partner',
                lines: cfg.campingTent.partnerLines,
              });
            } else {
              const list = cfg.campingTent.soloLines;
              const line = list[tentLineIdx % list.length];
              tentLineIdx += 1;
              s.showToast(line);
            }
            trackActivity({
              type: 'tent',
              label: 'Melihat tenda camping di area api unggun',
              detail: s.childFollowing ? 'Bersama Nanda & Naca' : s.partnerFollowing ? 'Bersama Nanda' : undefined,
              step: s.step,
            });
            return;
          }
          case 'windmill':
            sfx.click();
            s.showToast(cfg.flavor.windmill);
            return;
          case 'signpost':
            sfx.click();
            s.showToast(cfg.flavor.signpost);
            return;
          case 'exit':
            s.startDoorTransition('exit-house');
            return;
          case 'partner':
            if (s.partnerFollowing) {
              s.setDialogue({
                speaker: cfg.senderName,
                portrait: 'partner',
                lines: s.scene === 'interior' ? cfg.partnerFollowingInside : cfg.partnerFollowingGarden,
                action: { label: 'Lanjut jalan bareng', run: () => sfx.click() },
                secondaryAction: {
                  label: 'Istirahat di rumah dulu',
                  run: () => get().setPartnerFollowing(false),
                },
              });
            } else if (s.completed && s.triedPhotobooth) {
              s.setDialogue({
                speaker: cfg.senderName,
                portrait: 'partner',
                lines: cfg.photoboothInviteDialogue,
                action: {
                  label: cfg.photoboothInviteAction,
                  run: () => get().setPartnerFollowing(true),
                },
                secondaryAction: {
                  label: 'Baca surat lagi',
                  run: () => get().openModal('letter'),
                },
              });
            } else if (s.completed) {
              s.setDialogue({
                speaker: cfg.senderName,
                portrait: 'partner',
                lines: cfg.afterDialogue,
                action: { label: 'Baca surat lagi', run: () => get().openModal('letter') },
              });
            } else {
              s.setDialogue({
                speaker: cfg.senderName,
                portrait: 'partner',
                lines: cfg.meetDialogue,
                action: { label: cfg.meetDialogueAction, run: () => get().openModal('letter') },
              });
            }
            return;
          case 'child':
            if (s.childFollowing) {
              s.setDialogue({
                speaker: cfg.child.name,
                portrait: 'child',
                lines: s.scene === 'interior' ? cfg.child.followingInside : cfg.child.followingGarden,
                action: { label: 'Lanjut jalan bareng', run: () => sfx.click() },
                secondaryAction: {
                  label: 'Istirahat di rumah dulu',
                  run: () => get().setChildFollowing(false),
                },
              });
            } else if (s.completed && s.partnerFollowing) {
              s.setDialogue({
                speaker: cfg.child.name,
                portrait: 'child',
                lines: cfg.child.inviteLines,
                action: {
                  label: cfg.child.inviteAction,
                  run: () => get().setChildFollowing(true),
                },
              });
            } else if (s.completed) {
              s.setDialogue({
                speaker: cfg.child.name,
                portrait: 'child',
                lines: cfg.child.linesNeedPartner,
              });
            } else {
              s.setDialogue({
                speaker: cfg.child.name,
                portrait: 'child',
                lines: cfg.child.linesBeforeComplete,
              });
            }
            return;
          case 'laptop':
            if (s.completed) s.openLaptop();
            else s.showToast(cfg.laptop.lockedText);
            return;
          case 'fireplace':
            s.showToast(cfg.flavor.fireplace);
            return;
          case 'bookshelf':
            s.showToast(cfg.flavor.bookshelf);
            return;
          case 'teaset':
            s.showToast(cfg.flavor.teaSet);
            return;
          case 'sofa':
            s.setSittingSofa(!s.sittingSofa);
            return;
          case 'bedroom_door':
            s.setBedroomDoorOpen(!s.bedroomDoorOpen);
            return;
          case 'bed':
            sfx.click();
            if (s.childFollowing) {
              s.showToast(cfg.flavor.bedChild);
            } else if (s.partnerFollowing) {
              s.showToast(cfg.flavor.bedPartner);
            } else {
              s.showToast(cfg.flavor.bed);
            }
            return;
          case 'vanity':
            sfx.chime();
            s.showToast(s.partnerFollowing ? cfg.flavor.vanityPartner : cfg.flavor.vanity);
            return;
          case 'wardrobe':
            s.openModal('wardrobe');
            return;
          case 'playcorner':
            sfx.click();
            s.showToast(s.childFollowing ? cfg.flavor.playcornerChild : cfg.flavor.playcorner);
            return;
          case 'kitchen_cake':
            s.openModal('cake');
            return;
          case 'polaroid_wall':
            s.openModal('polaroids');
            return;
        }
      },

      saveClue: () => {
        sfx.chime();
        const nextStep = Math.max(get().step, 2);
        set({ step: nextStep, modal: null });
        trackActivity({
          type: 'step',
          label: 'Bab 2: Membaca surat petunjuk di kotak surat',
          step: nextStep,
        });
      },
      seeLockedHint: () => {
        sfx.click();
        const cur = get();
        const nextStep = cur.hasKey ? cur.step : Math.max(cur.step, 3);
        set({ step: nextStep, modal: null });
        get().showToast(giftConfig.quests[2].hint);
        trackActivity({
          type: 'step',
          label: 'Bab 3: Menemukan pintu rumah terkunci dan mulai cari kunci',
          step: nextStep,
        });
      },
      keepKey: () => {
        sfx.click();
        set({ modal: null });
      },
      finishLetter: () => {
        const s = get();
        if (s.completed) {
          s.closeModal();
          return;
        }
        const nextStep = Math.max(s.step, 6);
        set({ step: nextStep, modal: 'candle' });
        trackActivity({
          type: 'step',
          label: 'Bab 6: Selesai membaca surat, masuk momen tiup lilin',
          step: nextStep,
        });
      },
      blowCandles: () => {
        set({ step: 7, completed: true });
        trackActivity({
          type: 'candle',
          label: 'Bab 7: Meniup lilin ulang tahun & menyelesaikan cerita!',
          step: 7,
        });
      },
      setPartnerFollowing: (on) => {
        set({ partnerFollowing: on });
        if (on) {
          sfx.chime();
          get().showToast(`${giftConfig.senderName} ikut berjalan di belakangmu! Yuk ke Sudut Foto di taman.`);
          trackActivity({
            type: 'nanda',
            label: `Mengajak ${giftConfig.senderName} ikut jalan-jalan bareng`,
            step: get().step,
          });
        } else {
          sfx.click();
          get().showToast(`${giftConfig.senderName} kembali menunggu di ruang tamu.`);
        }
      },
      setChildFollowing: (on) => {
        set({ childFollowing: on });
        if (on) {
          sfx.chime();
          get().showToast(`${giftConfig.child.name} senang banget ikut jalan-jalan bareng!`);
          trackActivity({
            type: 'naca',
            label: `Mengajak ${giftConfig.child.name} ikut jalan-jalan bertiga`,
            step: get().step,
          });
        } else {
          sfx.click();
          get().showToast(`${giftConfig.child.name} kembali main di ruang tamu bersama ${giftConfig.cat.name}.`);
        }
      },
      openLaptop: (tab) => {
        sfx.open();
        const targetTab = tab ?? get().laptopTab;
        set({ modal: 'laptop', laptopTab: targetTab, nearby: null });
        const tabLabels: Record<LaptopTab, { type: string; label: string }> = {
          letter: { type: 'letter', label: 'Membuka tab Surat di Laptop Kenangan' },
          album: { type: 'album', label: 'Membuka Album Foto & Video di Laptop Kenangan' },
          music: { type: 'music', label: 'Membuka Pemutar Musik & Lirik di Laptop Kenangan' },
          wish: { type: 'wish', label: 'Membuka tab Harapan & Balasan di Laptop Kenangan' },
        };
        trackActivity({ ...tabLabels[targetTab], step: get().step });
      },
      setLaptopTab: (t) => {
        set({ laptopTab: t });
        const tabLabels: Record<LaptopTab, { type: string; label: string }> = {
          letter: { type: 'letter', label: 'Membaca ulang Surat di Laptop Kenangan' },
          album: { type: 'album', label: 'Membuka Album Foto & Video di Laptop Kenangan' },
          music: { type: 'music', label: 'Membuka Pemutar Musik & Lirik di Laptop Kenangan' },
          wish: { type: 'wish', label: 'Membuka tab Harapan & Balasan di Laptop Kenangan' },
        };
        trackActivity({ ...tabLabels[t], step: get().step });
      },
      restart: () => {
        set((s) => ({
          ...initialProgress,
          modal: 'intro',
          started: false,
          dialogue: null,
          scene: 'garden',
          spawn: 'start',
          fading: false,
          doorTransition: null,
          bedroomDoorOpen: false,
          ridingSwing: false,
          sittingPicnic: false,
          sittingSofa: false,
          laptopTab: 'letter',
          resetToken: s.resetToken + 1,
        }));
      },
    }),
    {
      name: 'taman-kecil-progress',
      version: 2,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<Progress>;
        if (version < 2 && (!state.playerOutfit || state.playerOutfit === 'default')) {
          return { ...state, playerOutfit: 'pink' };
        }
        return state;
      },
      partialize: (s) => ({
        step: s.step,
        hasKey: s.hasKey,
        doorUnlocked: s.doorUnlocked,
        completed: s.completed,
        triedPhotobooth: s.triedPhotobooth,
        partnerFollowing: s.partnerFollowing,
        childFollowing: s.childFollowing,
        timeOfDay: s.timeOfDay,
        weather: s.weather,
        playerOutfit: s.playerOutfit,
        wearCrown: s.wearCrown,
        cakeDesign: s.cakeDesign,
        savedStrips: s.savedStrips,
        wishText: s.wishText,
        replyText: s.replyText,
        replyMood: s.replyMood,
        totalCatches: s.totalCatches,
        soundOn: s.soundOn,
      }),
    },
  ),
);

export const QUEST_COUNT = 7;
