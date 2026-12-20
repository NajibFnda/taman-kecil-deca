import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { giftConfig, type CharacterPalette } from '../../config/giftConfig';
import { trackActivity } from '../../lib/activityClient';
import { CELL_H, CELL_W, drawPose, POSES, type Pose } from '../../game/pixelSprites';
import {
  drawPoseImage,
  getCachedPoseImage,
  getNacaPoseAssetSpec,
  getNandaPoseAssetSpec,
  getPoseAssetSpec,
  loadPoseImage,
  NACA_MANUAL_POSES,
  NANDA_MANUAL_POSES,
  preloadAllPoseSprites,
  resolveNacaPose,
  resolveNandaPose,
  type NacaManualPose,
  type NacaPose,
  type NandaManualPose,
  type NandaPose,
  type OutfitKey,
} from '../../game/spriteAssets';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';

interface PhotoboothAppProps {
  onClose: () => void;
}

type ModelMode = 'avatar' | 'camera';
type OutfitId = OutfitKey;
type BgTheme = 'studio' | 'garden' | 'sunset' | 'night' | 'pastel';
type FrameColor = 'cream' | 'terracotta' | 'sage' | 'ink' | 'pink';

const PINK_FALLBACK_PALETTE: CharacterPalette = {
  ...giftConfig.characters.player,
  shirt: '#e8a8c7',
  shirtShade: '#c780a4',
};

const OUTFIT_OPTIONS: { id: OutfitId; label: string; shortLabel: string; swatch: string; palette: CharacterPalette }[] = [
  { id: 'pink', label: 'Sakura Pink (Utama)', shortLabel: 'Sakura Pink', swatch: '#e8a8c7', palette: PINK_FALLBACK_PALETTE },
  { id: 'default', label: 'Sage & Krem', shortLabel: 'Sage', swatch: '#9cb59f', palette: giftConfig.characters.player },
  { id: 'ivory', label: 'Serba Putih Gading', shortLabel: 'Putih Gading', swatch: '#f3ede2', palette: giftConfig.characters.playerAlt },
];

const BG_OPTIONS: { id: BgTheme; label: string }[] = [
  { id: 'studio', label: 'Studio' },
  { id: 'garden', label: 'Taman' },
  { id: 'sunset', label: 'Senja' },
  { id: 'night', label: 'Malam' },
  { id: 'pastel', label: 'Pastel' },
];

const FRAME_OPTIONS: { id: FrameColor; label: string; bg: string; text: string; border: string }[] = [
  { id: 'cream', label: 'Krem', bg: '#faf6ee', text: '#2b2118', border: '#2b2118' },
  { id: 'terracotta', label: 'Terakota', bg: '#8f4733', text: '#fffaf0', border: '#2b2118' },
  { id: 'sage', label: 'Sage', bg: '#3f5e36', text: '#fffaf0', border: '#2b2118' },
  { id: 'ink', label: 'Hitam', bg: '#211c19', text: '#faf6ee', border: '#e8b04a' },
  { id: 'pink', label: 'Merah Muda', bg: '#f4cbd2', text: '#2b2118', border: '#2b2118' },
];

const STEPS = ['Pilih Model', 'Gaya & Latar', 'Jepret 3x', 'Bingkai & Unduh'];
const SHOT_W = 320;
const SHOT_H = 380;

function drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, theme: BgTheme) {
  ctx.imageSmoothingEnabled = true;
  if (theme === 'studio') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f4f2ec');
    g.addColorStop(0.76, '#e7e2d7');
    g.addColorStop(0.765, '#d8d1c3');
    g.addColorStop(1, '#cfc6b6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(43, 33, 24, 0.1)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.88, w * 0.28, h * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'garden') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#78c3ed');
    sky.addColorStop(1, '#cdeaf9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.65);
    // Matahari hangat & awan lembut
    ctx.fillStyle = '#fae178';
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.16, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [cx, cy, r] of [[w * 0.2, h * 0.18, w * 0.08], [w * 0.27, h * 0.16, w * 0.07], [w * 0.56, h * 0.26, w * 0.07]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bukit & padang rumput berbunga
    ctx.fillStyle = '#6db858';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.72, w * 0.75, h * 0.18, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c9a42';
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? '#fff8ec' : '#f7d87c';
      ctx.beginPath();
      ctx.arc(((i * 71 + 24) % (w - 20)) + 10, h * 0.74 + ((i * 29) % Math.floor(h * 0.2)), Math.max(2, w * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    g.addColorStop(0, '#5a3d72');
    g.addColorStop(0.4, '#b85b7a');
    g.addColorStop(0.75, '#ec8d67');
    g.addColorStop(1, '#fbd07c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * 0.72);
    ctx.fillStyle = '#fff0a8';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.68, w * 0.18, Math.PI, Math.PI * 2);
    ctx.fill();
    const sea = ctx.createLinearGradient(0, h * 0.68, 0, h);
    sea.addColorStop(0, '#443563');
    sea.addColorStop(1, '#261e3d');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.fillStyle = 'rgba(255, 224, 150, 0.55)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(w * (0.34 + i * 0.04), h * (0.72 + i * 0.045), w * (0.32 - i * 0.08), Math.max(2, h * 0.008));
    }
  } else if (theme === 'night') {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    g.addColorStop(0, '#0f1328');
    g.addColorStop(1, '#1f2854');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * 0.76);
    // Bulan penuh lembut & bintang 4 titik (seperti frame_09)
    ctx.fillStyle = '#e7e2c8';
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.18, w * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 248, 220, 0.9)';
    for (let i = 0; i < 26; i++) {
      const sx = ((i * 83 + 17) % (w - 16)) + 8;
      const sy = ((i * 47 + 13) % Math.floor(h * 0.65)) + 8;
      const s = i % 4 === 0 ? Math.max(3, w * 0.015) : Math.max(1.5, w * 0.008);
      ctx.fillRect(sx, sy, s, s);
    }
    ctx.fillStyle = '#203b2a';
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#fae0e6');
    g.addColorStop(0.5, '#fef1d4');
    g.addColorStop(1, '#d8edf9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(((i * 93 + 30) % w), ((i * 77 + 40) % h), w * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function PoseThumb({
  pose,
  outfit,
  palette,
  holdPhone,
  crown = false,
}: {
  pose: Pose;
  outfit: OutfitId;
  palette: CharacterPalette;
  holdPhone: boolean;
  crown?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const spec = getPoseAssetSpec(outfit, pose, holdPhone, crown);
    const paint = (img: HTMLImageElement | null) => {
      if (!active) return;
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, c.width, c.height);
      if (img) {
        drawPoseImage(ctx, img, spec, 2, 2, c.width - 4, c.height - 4);
      } else {
        const spr = drawPose(palette, pose, { holdPhone });
        ctx.drawImage(spr, 0, 0, CELL_W, CELL_H, 0, 0, c.width, c.height);
      }
    };

    const cached = getCachedPoseImage(spec.url);
    paint(cached);
    if (!cached) {
      void loadPoseImage(spec.url).then((img) => {
        if (img) paint(img);
      });
    }
    return () => {
      active = false;
    };
  }, [pose, outfit, palette, holdPhone, crown]);
  return <canvas ref={ref} width={64} height={88} className="mx-auto block h-16 w-12 object-contain" />;
}

function NandaPoseThumb({ pose, outfit }: { pose: NandaManualPose; outfit: OutfitId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const spec = getNandaPoseAssetSpec(pose, 'front', false, outfit);
    const paint = (img: HTMLImageElement | null) => {
      if (!active) return;
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, c.width, c.height);
      if (img) {
        drawPoseImage(ctx, img, spec, 2, 2, c.width - 4, c.height - 4);
      } else {
        const spr = drawPose(giftConfig.characters.partner, 'smile');
        ctx.drawImage(spr, 0, 0, CELL_W, CELL_H, 0, 0, c.width, c.height);
      }
    };

    const cached = getCachedPoseImage(spec.url);
    paint(cached);
    if (!cached) {
      void loadPoseImage(spec.url).then((img) => {
        if (img) paint(img);
      });
    }
    return () => {
      active = false;
    };
  }, [pose, outfit]);
  return <canvas ref={ref} width={64} height={88} className="mx-auto block h-16 w-12 object-contain" />;
}

function NacaPoseThumb({ pose, outfit }: { pose: NacaManualPose; outfit: OutfitId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const spec = getNacaPoseAssetSpec(pose, 'front', outfit);
    const paint = (img: HTMLImageElement) => {
      if (!active) return;
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, c.width, c.height);
      drawPoseImage(ctx, img, spec, 4, 4, c.width - 8, c.height - 6);
    };
    const cached = getCachedPoseImage(spec.url);
    if (cached) {
      paint(cached);
    } else {
      void loadPoseImage(spec.url).then((loaded) => {
        if (loaded) paint(loaded);
      });
    }
    return () => {
      active = false;
    };
  }, [pose, outfit]);
  return <canvas ref={ref} width={64} height={84} className="mx-auto block h-14 w-11 object-contain" />;
}

function TrioThumb({
  pose,
  outfit,
  holdPhone,
  nandaPose,
  nacaPose,
  crown = false,
}: {
  pose: Pose;
  outfit: OutfitId;
  holdPhone: boolean;
  nandaPose: NandaPose;
  nacaPose: NacaPose;
  crown?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const dSpec = getPoseAssetSpec(outfit, pose, holdPhone, crown);
    const nSpec = getNandaPoseAssetSpec(nandaPose, pose, holdPhone, outfit);
    const chSpec = getNacaPoseAssetSpec(nacaPose, pose, outfit);

    const paint = () => {
      if (!active) return;
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, c.width, c.height);
      const dImg = getCachedPoseImage(dSpec.url);
      const nImg = getCachedPoseImage(nSpec.url);
      const chImg = getCachedPoseImage(chSpec.url);
      if (dImg) drawPoseImage(ctx, dImg, dSpec, -2, 8, 42, 66);
      if (nImg) drawPoseImage(ctx, nImg, nSpec, 42, 8, 42, 66);
      if (chImg) drawPoseImage(ctx, chImg, chSpec, 23, 24, 36, 50);
    };
    paint();
    void Promise.all([
      loadPoseImage(dSpec.url),
      loadPoseImage(nSpec.url),
      loadPoseImage(chSpec.url),
    ]).then(() => paint());
    return () => {
      active = false;
    };
  }, [pose, outfit, holdPhone, nandaPose, nacaPose, crown]);
  return <canvas ref={ref} width={84} height={80} className="mx-auto block h-16 w-[68px] object-contain" />;
}

function DuoThumb({
  pose,
  outfit,
  holdPhone,
  nandaPose,
  crown = false,
}: {
  pose: Pose;
  outfit: OutfitId;
  holdPhone: boolean;
  nandaPose: NandaPose;
  crown?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const dSpec = getPoseAssetSpec(outfit, pose, holdPhone, crown);
    const nSpec = getNandaPoseAssetSpec(nandaPose, pose, holdPhone, outfit);

    const paint = () => {
      if (!active) return;
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, c.width, c.height);
      const dImg = getCachedPoseImage(dSpec.url);
      const nImg = getCachedPoseImage(nSpec.url);
      if (dImg) drawPoseImage(ctx, dImg, dSpec, 0, 6, 48, 68);
      if (nImg) drawPoseImage(ctx, nImg, nSpec, 32, 6, 48, 68);
    };
    paint();
    void Promise.all([loadPoseImage(dSpec.url), loadPoseImage(nSpec.url)]).then(() => paint());
    return () => {
      active = false;
    };
  }, [pose, outfit, holdPhone, nandaPose, crown]);
  return <canvas ref={ref} width={80} height={80} className="mx-auto block h-16 w-16 object-contain" />;
}

function BgThumb({ theme }: { theme: BgTheme }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawBackdrop(ctx, c.width, c.height, theme);
  }, [theme]);
  return <canvas ref={ref} width={64} height={80} className="mx-auto block h-14 w-11 rounded-[1px] border border-ink/40" />;
}

export function PhotoboothApp({ onClose }: PhotoboothAppProps) {
  const partnerFollowing = useGame((s) => s.partnerFollowing);
  const childFollowing = useGame((s) => s.childFollowing);
  const playerOutfit = useGame((s) => s.playerOutfit);
  const wearCrown = useGame((s) => s.wearCrown);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<ModelMode>('avatar');
  const [groupMode, setGroupMode] = useState<'trio' | 'duo' | 'solo'>(() =>
    partnerFollowing && childFollowing ? 'trio' : partnerFollowing ? 'duo' : 'solo',
  );
  const [outfit, setOutfit] = useState<OutfitId>(() => playerOutfit);
  const [showCrown, setShowCrown] = useState<boolean>(() => wearCrown);
  const [holdPhone, setHoldPhone] = useState(false);

  useEffect(() => {
    setOutfit(playerOutfit);
  }, [playerOutfit]);

  useEffect(() => {
    setShowCrown(wearCrown);
  }, [wearCrown]);
  const [pose, setPose] = useState<Pose>('smile');
  const [nandaPose, setNandaPose] = useState<NandaPose>('auto');
  const [nacaPose, setNacaPose] = useState<NacaPose>('auto');
  const [bgTheme, setBgTheme] = useState<BgTheme>('night');
  const [frameColor, setFrameColor] = useState<FrameColor>('terracotta');

  const activePalette = (OUTFIT_OPTIONS.find((o) => o.id === outfit) ?? OUTFIT_OPTIONS[0]).palette;
  const isTrio = partnerFollowing && childFollowing && groupMode === 'trio' && mode === 'avatar';
  const isDuo = partnerFollowing && groupMode === 'duo' && mode === 'avatar';
  const hasPartner = isTrio || isDuo;
  const hasChild = isTrio || (!partnerFollowing && childFollowing && groupMode !== 'solo' && mode === 'avatar');

  const [camLoading, setCamLoading] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [shots, setShots] = useState<string[]>([]);
  const [capturing, setCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashing, setFlashing] = useState(false);
  const [spriteReady, setSpriteReady] = useState(0);

  useEffect(() => {
    let alive = true;
    void preloadAllPoseSprites().then(() => {
      if (alive) setSpriteReady((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, []);

  const previewRef = useRef<HTMLCanvasElement>(null);
  const stripRef = useRef<HTMLCanvasElement>(null);
  const poseRef = useRef<Pose>(pose);
  poseRef.current = pose;
  const nandaPoseRef = useRef<NandaPose>(nandaPose);
  nandaPoseRef.current = nandaPose;
  const nacaPoseRef = useRef<NacaPose>(nacaPose);
  nacaPoseRef.current = nacaPose;
  const holdPhoneRef = useRef(holdPhone);
  holdPhoneRef.current = holdPhone;
  const showCrownRef = useRef(showCrown);
  showCrownRef.current = showCrown;
  const userPickedPose = useRef(false);
  const timersRef = useRef<number[]>([]);
  const lastSavedStripKey = useRef<string>('');
  const savePhotoboothStrip = useGame((s) => s.savePhotoboothStrip);
  const showToast = useGame((s) => s.showToast);

  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    if (mode !== 'camera' || step >= 3) {
      stopCamera();
      setCamLoading(false);
      return;
    }
    if (streamRef.current) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Browser ini tidak mendukung akses kamera. Pakai mode Avatar Taman saja ya.');
      return;
    }

    let cancelled = false;
    setCamLoading(true);
    setCamError(null);

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 800 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
        setCamLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setCamLoading(false);
        setCamError('Izin kamera ditolak atau kamera tidak ditemukan. Kamu tetap bisa foto seru pakai Avatar Taman.');
      });

    return () => {
      cancelled = true;
    };
  }, [mode, step, stopCamera]);

  useEffect(() => {
    return () => {
      clearTimers();
      stopCamera();
    };
  }, [clearTimers, stopCamera]);

  const drawShotFrame = useCallback(
    (ctx: CanvasRenderingContext2D, activePose: Pose) => {
      drawBackdrop(ctx, SHOT_W, SHOT_H, bgTheme);

      if (mode === 'avatar') {
        const spec = getPoseAssetSpec(outfit, activePose, holdPhoneRef.current, showCrownRef.current);
        const img = getCachedPoseImage(spec.url);

        if (isTrio) {
          const nSpec = getNandaPoseAssetSpec(nandaPoseRef.current, activePose, holdPhoneRef.current, outfit);
          const nImg = getCachedPoseImage(nSpec.url);
          const chSpec = getNacaPoseAssetSpec(nacaPoseRef.current, activePose, outfit);
          const chImg = getCachedPoseImage(chSpec.url);
          const dw = 158;
          const dh = 236;
          const yPos = SHOT_H - dh - 20;
          // Deca (kiri), Nanda (kanan), lalu Naca (di tengah depan!)
          if (img) {
            drawPoseImage(ctx, img, spec, -4, yPos, dw, dh);
          } else {
            const spr = drawPose(activePalette, activePose, { holdPhone: holdPhoneRef.current });
            ctx.drawImage(spr, 0, 0, CELL_W, CELL_H, 8, yPos + 8, 134, 214);
            void loadPoseImage(spec.url).then((loaded) => {
              if (loaded) setSpriteReady((v) => v + 1);
            });
          }
          if (nImg) {
            drawPoseImage(ctx, nImg, nSpec, 166, yPos, dw, dh);
          } else {
            const nSpr = drawPose(giftConfig.characters.partner, 'smile');
            ctx.drawImage(nSpr, 0, 0, CELL_W, CELL_H, 178, yPos + 8, 134, 214);
            void loadPoseImage(nSpec.url).then((loaded) => {
              if (loaded) setSpriteReady((v) => v + 1);
            });
          }
          const chW = 128;
          const chH = 172;
          const chY = SHOT_H - chH - 12;
          if (chImg) {
            drawPoseImage(ctx, chImg, chSpec, Math.floor((SHOT_W - chW) / 2), chY, chW, chH);
          } else {
            void loadPoseImage(chSpec.url).then((loaded) => {
              if (loaded) setSpriteReady((v) => v + 1);
            });
          }
        } else if (isDuo) {
          const nSpec = getNandaPoseAssetSpec(nandaPoseRef.current, activePose, holdPhoneRef.current, outfit);
          const nImg = getCachedPoseImage(nSpec.url);
          const dw = 188;
          const dh = 262;
          const yPos = SHOT_H - dh - 18;
          if (img) {
            drawPoseImage(ctx, img, spec, 12, yPos, dw, dh);
          } else {
            const spr = drawPose(activePalette, activePose, { holdPhone: holdPhoneRef.current });
            ctx.drawImage(spr, 0, 0, CELL_W, CELL_H, 24, yPos + 6, 160, 240);
            void loadPoseImage(spec.url).then((loaded) => {
              if (loaded) setSpriteReady((v) => v + 1);
            });
          }
          if (nImg) {
            drawPoseImage(ctx, nImg, nSpec, 120, yPos, dw, dh);
          } else {
            const nSpr = drawPose(giftConfig.characters.partner, 'smile');
            ctx.drawImage(nSpr, 0, 0, CELL_W, CELL_H, 136, yPos + 6, 160, 240);
            void loadPoseImage(nSpec.url).then((loaded) => {
              if (loaded) setSpriteReady((v) => v + 1);
            });
          }
        } else if (img) {
          const dw = 232;
          const dh = 318;
          drawPoseImage(ctx, img, spec, Math.floor((SHOT_W - dw) / 2), SHOT_H - dh - 14, dw, dh);
        } else {
          const spr = drawPose(activePalette, activePose, { holdPhone: holdPhoneRef.current });
          const dw = 196;
          const dh = 294;
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(spr, 0, 0, CELL_W, CELL_H, Math.floor((SHOT_W - dw) / 2), SHOT_H - dh - 20, dw, dh);
          void loadPoseImage(spec.url).then((loaded) => {
            if (loaded) setSpriteReady((v) => v + 1);
          });
        }
      } else {
        const v = videoRef.current;
        if (v && v.readyState >= 2 && v.videoWidth > 0) {
          const pad = 16;
          const dw = SHOT_W - pad * 2;
          const dh = SHOT_H - pad * 2;
          const vr = v.videoWidth / v.videoHeight;
          const dr = dw / dh;
          let sx = 0, sy = 0, sw = v.videoWidth, sh = v.videoHeight;
          if (vr > dr) {
            sw = v.videoHeight * dr;
            sx = (v.videoWidth - sw) / 2;
          } else {
            sh = v.videoWidth / dr;
            sy = (v.videoHeight - sh) / 2;
          }
          ctx.save();
          ctx.translate(pad + dw, pad);
          ctx.scale(-1, 1);
          ctx.drawImage(v, sx, sy, sw, sh, 0, 0, dw, dh);
          ctx.restore();
          ctx.strokeStyle = '#2b2118';
          ctx.lineWidth = 4;
          ctx.strokeRect(pad, pad, dw, dh);
        }
      }
    },
    [bgTheme, mode, outfit, activePalette, isDuo, isTrio, showCrown],
  );

  // Pratinjau langsung pada langkah 1 & 2
  useEffect(() => {
    if (step !== 1 && step !== 2) return;
    let raf = 0;
    const render = () => {
      const c = previewRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) drawShotFrame(ctx, poseRef.current);
      }
      if (mode === 'camera') raf = window.requestAnimationFrame(render);
    };
    render();
    return () => window.cancelAnimationFrame(raf);
  }, [step, mode, bgTheme, pose, nandaPose, nacaPose, groupMode, outfit, holdPhone, showCrown, spriteReady, drawShotFrame]);

  // Render strip foto 3 jepretan di langkah 3
  useEffect(() => {
    if (step !== 3 || shots.length < 3) return;
    const c = stripRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const frame = FRAME_OPTIONS.find((f) => f.id === frameColor) ?? FRAME_OPTIONS[0];
    const pad = 22;
    const gap = 16;
    const footerH = 74;
    const totalW = SHOT_W + pad * 2;
    const totalH = pad + SHOT_H * 3 + gap * 2 + footerH;
    c.width = totalW;
    c.height = totalH;

    const imgs = shots.map((src) => {
      const im = new Image();
      im.src = src;
      return im;
    });

    Promise.all([
      document.fonts?.ready ?? Promise.resolve(),
      ...imgs.map(
        (im) =>
          new Promise<void>((res) => {
            if (im.complete) res();
            else {
              im.onload = () => res();
              im.onerror = () => res();
            }
          }),
      ),
    ]).then(() => {
      ctx.fillStyle = frame.bg;
      ctx.fillRect(0, 0, totalW, totalH);
      ctx.strokeStyle = frame.border;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, totalW - 6, totalH - 6);

      imgs.forEach((im, idx) => {
        const y = pad + idx * (SHOT_H + gap);
        ctx.drawImage(im, pad, y, SHOT_W, SHOT_H);
        ctx.strokeStyle = frame.border;
        ctx.lineWidth = 4;
        ctx.strokeRect(pad, y, SHOT_W, SHOT_H);
      });

      const dateStr = new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());

      ctx.fillStyle = frame.text;
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.fillText(
        isTrio
          ? giftConfig.photobooth.footerTrio
          : isDuo
            ? giftConfig.photobooth.footerDuo
            : giftConfig.photobooth.footer,
        totalW / 2,
        totalH - 40,
      );
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(dateStr, totalW / 2, totalH - 18);

      // Simpan otomatis versi ringan ke tali foto Polaroid di dinding Kamar Tidur (1x per sesi jepretan)
      const sig = `${shots[0]?.slice(-24) ?? ''}:${shots[2]?.slice(-24) ?? ''}`;
      if (sig && sig !== lastSavedStripKey.current) {
        lastSavedStripKey.current = sig;
        const thumb = document.createElement('canvas');
        thumb.width = 240;
        thumb.height = Math.round((totalH / totalW) * 240);
        const tctx = thumb.getContext('2d');
        if (tctx) {
          tctx.drawImage(c, 0, 0, thumb.width, thumb.height);
          const label = isTrio
            ? 'Foto Bertiga • Deca, Naca & Nanda'
            : isDuo
              ? 'Foto Berdua • Deca & Nanda'
              : 'Foto Solo • Deca';
          savePhotoboothStrip(thumb.toDataURL('image/jpeg', 0.82), label);
          showToast(giftConfig.polaroidWall.savedToast);
        }
      }
    });
  }, [step, shots, frameColor, isDuo, isTrio, savePhotoboothStrip, showToast]);

  const cancelCapture = () => {
    clearTimers();
    setCapturing(false);
    setCountdown(null);
    sfx.click();
  };

  const startCaptureSequence = () => {
    if (capturing) return;
    if (mode === 'camera' && (!streamRef.current || camError)) return;
    clearTimers();
    setShots([]);
    setCapturing(true);
    userPickedPose.current = false;

    const autoPoses: Pose[] = [poseRef.current, 'wave', 'walk'];
    const captured: string[] = [];

    const takeOne = (shotIndex: number) => {
      if (mode === 'avatar' && shotIndex > 0 && !userPickedPose.current) {
        const nextP = autoPoses[shotIndex % autoPoses.length];
        setPose(nextP);
        poseRef.current = nextP;
      }

      const tick = (sec: number) => {
        setCountdown(sec);
        sfx.beep(sec === 1);
        if (sec > 1) {
          timersRef.current.push(window.setTimeout(() => tick(sec - 1), 950));
        } else {
          timersRef.current.push(
            window.setTimeout(() => {
              setCountdown(null);
              sfx.shutter();
              if (!reducedMotion) {
                setFlashing(true);
                timersRef.current.push(window.setTimeout(() => setFlashing(false), 180));
              }

              const off = document.createElement('canvas');
              off.width = SHOT_W;
              off.height = SHOT_H;
              const octx = off.getContext('2d');
              if (octx) drawShotFrame(octx, poseRef.current);
              captured.push(off.toDataURL('image/png'));
              setShots([...captured]);

              if (shotIndex < 2) {
                timersRef.current.push(window.setTimeout(() => takeOne(shotIndex + 1), 850));
              } else {
                setCapturing(false);
                sfx.chime();
                stopCamera();
                timersRef.current.push(window.setTimeout(() => setStep(3), 550));
              }
            }, 950),
          );
        }
      };
      tick(3);
    };

    takeOne(0);
  };

  const downloadStrip = () => {
    const c = stripRef.current;
    if (!c) return;
    sfx.click();
    c.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = isTrio
        ? 'photostrip-keluarga-deca-naca-nanda.png'
        : isDuo
          ? 'photostrip-deca-nanda.png'
          : 'photostrip-taman-kecil.png';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      trackActivity({
        type: 'photobooth',
        label: isTrio
          ? 'Mengunduh photostrip bertiga bersama Nanda & Naca'
          : isDuo
            ? 'Mengunduh photostrip berdua bersama Nanda'
            : 'Mengunduh photostrip solo',
      });
    }, 'image/png');
  };

  const currentPoseLabel = POSES.find((p) => p.id === pose)?.label ?? 'Senyum';
  const currentBgLabel = BG_OPTIONS.find((b) => b.id === bgTheme)?.label ?? 'Taman';
  const activeFrame = FRAME_OPTIONS.find((f) => f.id === frameColor) ?? FRAME_OPTIONS[0];

  return (
    <Modal width="xl" onClose={onClose} title={giftConfig.photobooth.title}>
      <video ref={videoRef} playsInline muted className="hidden" />

      {/* Indikator 4 Langkah */}
      <ol className="mb-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {STEPS.map((label, idx) => {
          const active = idx === step;
          const done = idx < step;
          return (
            <li
              key={label}
              aria-current={active ? 'step' : undefined}
              className={`rounded-[2px] border-2 border-ink px-2 py-1.5 text-center font-silk text-[11px] ${
                active
                  ? 'bg-gold font-bold text-ink shadow-[2px_2px_0_#2b2118]'
                  : done
                    ? 'bg-[#3f5e36] text-[#fffaf0]'
                    : 'bg-parchment-deep text-ink-soft'
              }`}
            >
              {idx + 1}. {label}
            </li>
          );
        })}
      </ol>

      {/* LANGKAH 1: PILIH MODEL (frame_08) */}
      {step === 0 && (
        <div className="space-y-4">
          <div
            className={`grid grid-cols-1 gap-3 ${
              partnerFollowing && childFollowing
                ? 'sm:grid-cols-2 lg:grid-cols-4'
                : partnerFollowing
                  ? 'sm:grid-cols-3'
                  : 'sm:grid-cols-2'
            }`}
          >
            {partnerFollowing && childFollowing && (
              <button
                type="button"
                data-autofocus
                aria-pressed={isTrio}
                onClick={() => {
                  sfx.click();
                  setMode('avatar');
                  setGroupMode('trio');
                }}
                className={`pixel-btn justify-start !px-3 !py-3 text-left ${isTrio ? 'gold' : ''}`}
              >
                <span className="shrink-0 rounded-[2px] border-2 border-ink bg-parchment p-1">
                  <TrioThumb
                    pose={pose}
                    outfit={outfit}
                    holdPhone={holdPhone}
                    nandaPose={nandaPose}
                    nacaPose={nacaPose}
                    crown={showCrown}
                  />
                </span>
                <span className="min-w-0">
                  <span className="block font-pixel text-[11px]">Foto Bertiga</span>
                  <span className="mt-1 block font-read text-xs font-normal text-ink-soft">
                    {giftConfig.recipientName}, {giftConfig.child.name} di tengah, &amp; {giftConfig.senderName}!
                  </span>
                </span>
              </button>
            )}

            {partnerFollowing && (
              <button
                type="button"
                data-autofocus={!childFollowing ? true : undefined}
                aria-pressed={isDuo}
                onClick={() => {
                  sfx.click();
                  setMode('avatar');
                  setGroupMode('duo');
                }}
                className={`pixel-btn justify-start !px-3.5 !py-3 text-left ${isDuo ? 'gold' : ''}`}
              >
                <span className="shrink-0 rounded-[2px] border-2 border-ink bg-parchment p-1">
                  <DuoThumb pose={pose} outfit={outfit} holdPhone={holdPhone} nandaPose={nandaPose} crown={showCrown} />
                </span>
                <span className="min-w-0">
                  <span className="block font-pixel text-[11px]">Foto Berdua</span>
                  <span className="mt-1 block font-read text-xs font-normal text-ink-soft">
                    {giftConfig.recipientName} &amp; {giftConfig.senderName} berdampingan di 1 bingkai.
                  </span>
                </span>
              </button>
            )}

            <button
              type="button"
              data-autofocus={!partnerFollowing ? true : undefined}
              aria-pressed={mode === 'avatar' && !hasPartner && !hasChild}
              onClick={() => {
                sfx.click();
                setMode('avatar');
                setGroupMode('solo');
              }}
              className={`pixel-btn justify-start !px-4 !py-3 text-left ${
                mode === 'avatar' && !hasPartner && !hasChild ? 'gold' : ''
              }`}
            >
              <span className="shrink-0 rounded-[2px] border-2 border-ink bg-parchment p-1">
                <PoseThumb pose={pose} outfit={outfit} palette={activePalette} holdPhone={holdPhone} crown={showCrown} />
              </span>
              <span className="min-w-0">
                <span className="block font-pixel text-xs">{partnerFollowing ? `Solo ${giftConfig.recipientName}` : 'Avatar Taman'}</span>
                <span className="mt-1 block font-read text-xs font-normal text-ink-soft">
                  Figur chibi dengan 10 pose, 3 baju couple, dan 5 latar.
                </span>
              </span>
            </button>

            <button
              type="button"
              aria-pressed={mode === 'camera'}
              onClick={() => {
                sfx.click();
                setMode('camera');
              }}
              className={`pixel-btn justify-start !px-4 !py-3 text-left ${mode === 'camera' ? 'gold' : ''}`}
            >
              <span
                aria-hidden="true"
                className="flex h-[72px] w-[52px] shrink-0 items-center justify-center rounded-[2px] border-2 border-ink bg-parchment font-pixel text-base text-ink"
              >
                CAM
              </span>
              <span className="min-w-0">
                <span className="block font-pixel text-xs">Kamera Saya</span>
                <span className="mt-1 block font-read text-xs font-normal text-ink-soft">
                  Pakai kamera perangkatmu (mode cermin, tanpa mikrofon).
                </span>
              </span>
            </button>
          </div>

          {mode === 'avatar' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 rounded-[2px] border-2 border-ink/25 bg-parchment-deep/60 p-3 sm:grid-cols-2">
                <div>
                  <p className="mb-2 font-silk text-xs text-ink">Pilih Baju Couple:</p>
                  <div className="flex flex-wrap gap-2">
                    {OUTFIT_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        aria-pressed={outfit === o.id}
                        onClick={() => {
                          sfx.click();
                          setOutfit(o.id);
                        }}
                        className={`pixel-btn !py-1.5 text-[10px] ${outfit === o.id ? 'gold' : ''}`}
                      >
                        <span
                          aria-hidden="true"
                          className="inline-block h-3 w-3 rounded-[1px] border border-ink"
                          style={{ backgroundColor: o.swatch }}
                        />
                        <span>{outfit === o.id ? `✓ ${o.label}` : o.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 font-silk text-xs text-ink">Aksesori Opsional:</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={holdPhone}
                      onClick={() => {
                        sfx.click();
                        setHoldPhone((v) => !v);
                      }}
                      className={`pixel-btn !py-1.5 text-[10px] ${holdPhone ? 'gold' : ''}`}
                    >
                      {holdPhone ? '✓ Pegang HP Casing Kucing' : 'Pegang HP Casing Kucing'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={showCrown}
                      onClick={() => {
                        sfx.click();
                        setShowCrown((v) => !v);
                      }}
                      className={`pixel-btn !py-1.5 text-[10px] ${showCrown ? 'gold' : ''}`}
                    >
                      {showCrown ? '✓ Mahkota Emas' : 'Mahkota Emas'}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-2 font-silk text-xs text-ink">Pilih Pose Awal:</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {POSES.map((p) => {
                    const selected = pose === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          sfx.click();
                          setPose(p.id);
                        }}
                        className={`flex min-h-[44px] flex-col items-center rounded-[2px] border-[2.5px] p-2 transition-transform ${
                          selected
                            ? 'border-terracotta bg-gold/40 shadow-[2px_2px_0_#2b2118]'
                            : 'border-ink bg-parchment-deep/70 hover:bg-parchment-deep'
                        }`}
                      >
                        <PoseThumb pose={p.id} outfit={outfit} palette={activePalette} holdPhone={holdPhone} crown={showCrown} />
                        <span className="mt-1 font-silk text-[10px] text-ink">
                          {selected ? `[✓] ${p.label}` : p.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-[2px] border-2 border-ink bg-parchment-deep p-4 text-center">
              {camLoading && <p className="font-silk text-xs text-ink">Menyalakan kamera...</p>}
              {camError && (
                <div role="alert" className="space-y-3">
                  <p className="text-sm font-semibold text-terracotta-dark">{camError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setMode('avatar');
                    }}
                    className="pixel-btn gold"
                  >
                    Pindah ke Avatar Taman
                  </button>
                </div>
              )}
              {!camLoading && !camError && (
                <p className="text-sm text-ink">
                  Kamera siap! Klik Lanjut untuk memilih latar belakang dan warna bingkai.
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={mode === 'camera' && (camLoading || Boolean(camError))}
              onClick={() => {
                sfx.click();
                setStep(1);
              }}
              className="pixel-btn primary"
            >
              Lanjut ke Gaya & Latar
            </button>
          </div>
        </div>
      )}

      {/* LANGKAH 2 & 3: STUDIO DUA KOLOM (frame_09) */}
      {(step === 1 || step === 2) && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,340px)_1fr]">
          {/* Kolom Kiri: Viewfinder 4:5 + Hitung Mundur + 3 Slot Jepretan */}
          <div className="flex flex-col items-center">
            <div
              style={{ backgroundColor: activeFrame.bg }}
              className="relative w-full max-w-[300px] rounded-[2px] border-[3px] border-ink p-2.5 shadow-[4px_4px_0_#2b2118]"
            >
              <div className="relative overflow-hidden border-2 border-ink">
                <canvas
                  ref={previewRef}
                  width={SHOT_W}
                  height={SHOT_H}
                  aria-label="Layar viewfinder photobooth"
                  className="block aspect-[320/380] w-full"
                />

                {/* Sudut Viewfinder & Tag Status (frame_09) */}
                <span aria-hidden="true" className="pointer-events-none absolute left-2 top-2 h-4 w-4 border-l-2 border-t-2 border-white/85" />
                <span aria-hidden="true" className="pointer-events-none absolute right-2 top-2 h-4 w-4 border-r-2 border-t-2 border-white/85" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-white/85" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 h-4 w-4 border-b-2 border-r-2 border-white/85" />

                <span className="pointer-events-none absolute right-3 top-2.5 rounded-[1px] bg-ink/75 px-1.5 py-0.5 font-pixel text-[8px] text-[#fffaf0]">
                  {capturing ? 'REC' : 'SIAP'}
                </span>
                <span className="pointer-events-none absolute bottom-2.5 left-3 rounded-[1px] bg-ink/80 px-1.5 py-0.5 font-silk text-[9px] text-[#fffaf0]">
                  {Math.min(shots.length + 1, 3)}/3 • 4:5
                </span>
                <span className="pointer-events-none absolute bottom-2.5 right-3 rounded-[1px] bg-ink/80 px-1.5 py-0.5 font-silk text-[9px] text-gold uppercase">
                  {currentPoseLabel} • {currentBgLabel}
                </span>

                {countdown !== null && (
                  <div
                    aria-live="assertive"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/30"
                  >
                    <span className="rounded-[2px] border-[3px] border-ink bg-parchment px-6 py-3 font-pixel text-4xl text-ink shadow-[4px_4px_0_#2b2118]">
                      {countdown}
                    </span>
                  </div>
                )}

                {flashing && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-white" />}
              </div>
            </div>

            {/* Tombol Ambil Foto / Batalkan */}
            {step === 2 && (
              <div className="mt-3 flex w-full max-w-[300px] flex-wrap justify-center gap-2">
                <button
                  type="button"
                  disabled={capturing}
                  onClick={startCaptureSequence}
                  className="pixel-btn primary flex-1"
                >
                  {capturing ? `Memotret (${shots.length + 1}/3)...` : 'Mulai Jepret 3x'}
                </button>
                {capturing && (
                  <button type="button" onClick={cancelCapture} className="pixel-btn">
                    Batal
                  </button>
                )}
              </div>
            )}

            {/* 3 Slot Miniatur Hasil Foto */}
            <div className="mt-3 grid w-full max-w-[300px] grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex aspect-[320/380] items-center justify-center overflow-hidden rounded-[2px] border-2 border-ink bg-[#1e1a18]"
                >
                  {shots[i] ? (
                    <img
                      src={shots[i]}
                      alt={`Jepretan ${i + 1}`}
                      width={96}
                      height={114}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-pixel text-xs text-parchment/75">{i + 1}</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Kolom Kanan: Panel Gaya, Latar Bergambar, & Bingkai */}
          <div className="space-y-4">
            {mode === 'avatar' && (
              <div className="rounded-[2px] border-2 border-ink/25 bg-parchment-deep/55 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-silk text-xs font-bold text-ink">
                    {hasPartner ? `Gaya ${giftConfig.recipientName}` : 'Gaya Pose'}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {OUTFIT_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        aria-pressed={outfit === o.id}
                        onClick={() => {
                          sfx.click();
                          setOutfit(o.id);
                        }}
                        className={`pixel-btn !min-h-[44px] sm:!min-h-[36px] !px-2 !py-1 text-[10px] ${outfit === o.id ? 'gold' : ''}`}
                      >
                        <span
                          aria-hidden="true"
                          className="inline-block h-2.5 w-2.5 rounded-[1px] border border-ink"
                          style={{ backgroundColor: o.swatch }}
                        />
                        <span>{o.shortLabel}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={showCrown}
                      onClick={() => {
                        sfx.click();
                        setShowCrown((v) => !v);
                      }}
                      className={`pixel-btn !min-h-[44px] sm:!min-h-[36px] !px-2 !py-1 text-[10px] ${showCrown ? 'gold' : ''}`}
                    >
                      {showCrown ? '✓ Mahkota' : 'Mahkota'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={holdPhone}
                      onClick={() => {
                        sfx.click();
                        setHoldPhone((v) => !v);
                      }}
                      className={`pixel-btn !min-h-[44px] sm:!min-h-[36px] !px-2.5 !py-1 text-[10px] ${holdPhone ? 'gold' : ''}`}
                    >
                      {holdPhone ? '✓ HP Kucing' : 'HP Kucing'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  {POSES.map((p) => {
                    const selected = pose === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          userPickedPose.current = true;
                          sfx.click();
                          setPose(p.id);
                        }}
                        className={`flex min-h-[44px] flex-col items-center rounded-[2px] border-2 p-1.5 ${
                          selected
                            ? 'border-terracotta bg-gold/45 shadow-[2px_2px_0_#2b2118]'
                            : 'border-ink bg-parchment hover:bg-[#fffdf7]'
                        }`}
                      >
                        <PoseThumb pose={p.id} outfit={outfit} palette={activePalette} holdPhone={holdPhone} crown={showCrown} />
                        <span className="mt-0.5 truncate w-full text-center font-silk text-[9px] text-ink">
                          {p.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {hasPartner && (
                  <div className="mt-3 border-t-2 border-ink/15 pt-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="font-silk text-xs font-bold text-ink">
                        Gaya {giftConfig.senderName} ({isTrio ? 'Bertiga' : 'Berdua'})
                      </p>
                      <button
                        type="button"
                        aria-pressed={nandaPose === 'auto'}
                        onClick={() => {
                          sfx.click();
                          setNandaPose('auto');
                        }}
                        className={`pixel-btn !min-h-[44px] !px-2.5 !py-1 text-[10px] ${nandaPose === 'auto' ? 'gold' : ''}`}
                      >
                        {nandaPose === 'auto' ? `✓ Otomatis (Ikuti ${giftConfig.recipientName})` : 'Otomatis'}
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                      {NANDA_MANUAL_POSES.map((np) => {
                        const sel = nandaPose === np.id;
                        const autoActive =
                          nandaPose === 'auto' && resolveNandaPose('auto', pose, holdPhone) === np.id;
                        return (
                          <button
                            key={np.id}
                            type="button"
                            aria-pressed={sel}
                            onClick={() => {
                              sfx.click();
                              setNandaPose(np.id);
                            }}
                            className={`flex min-h-[44px] flex-col items-center rounded-[2px] border-2 p-1.5 ${
                              sel
                                ? 'border-terracotta bg-gold/45 shadow-[2px_2px_0_#2b2118]'
                                : autoActive
                                  ? 'border-terracotta/80 bg-gold/20'
                                  : 'border-ink bg-parchment hover:bg-[#fffdf7]'
                            }`}
                          >
                            <NandaPoseThumb pose={np.id} outfit={outfit} />
                            <span className="mt-0.5 truncate w-full text-center font-silk text-[9px] text-ink">
                              {np.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isTrio && (
                  <div className="mt-3 border-t-2 border-ink/15 pt-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="font-silk text-xs font-bold text-ink">
                        Gaya {giftConfig.child.name} (Di Tengah)
                      </p>
                      <button
                        type="button"
                        aria-pressed={nacaPose === 'auto'}
                        onClick={() => {
                          sfx.click();
                          setNacaPose('auto');
                        }}
                        className={`pixel-btn !min-h-[44px] !px-2.5 !py-1 text-[10px] ${nacaPose === 'auto' ? 'gold' : ''}`}
                      >
                        {nacaPose === 'auto' ? '✓ Otomatis' : 'Otomatis'}
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                      {NACA_MANUAL_POSES.map((cp) => {
                        const sel = nacaPose === cp.id;
                        const autoActive = nacaPose === 'auto' && resolveNacaPose('auto', pose) === cp.id;
                        return (
                          <button
                            key={cp.id}
                            type="button"
                            aria-pressed={sel}
                            onClick={() => {
                              sfx.click();
                              setNacaPose(cp.id);
                            }}
                            className={`flex min-h-[44px] flex-col items-center rounded-[2px] border-2 p-1.5 ${
                              sel
                                ? 'border-terracotta bg-gold/45 shadow-[2px_2px_0_#2b2118]'
                                : autoActive
                                  ? 'border-terracotta/80 bg-gold/20'
                                  : 'border-ink bg-parchment hover:bg-[#fffdf7]'
                            }`}
                          >
                            <NacaPoseThumb pose={cp.id} outfit={outfit} />
                            <span className="mt-0.5 truncate w-full text-center font-silk text-[9px] text-ink">
                              {cp.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Latar Belakang dengan Thumbnail Bergambar (frame_09) */}
            <div className="rounded-[2px] border-2 border-ink/25 bg-parchment-deep/55 p-3">
              <p className="mb-2 font-silk text-xs font-bold text-ink">Latar Belakang</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {BG_OPTIONS.map((b) => {
                  const selected = bgTheme === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        sfx.click();
                        setBgTheme(b.id);
                      }}
                      className={`flex min-h-[44px] flex-col items-center rounded-[2px] border-2 p-1.5 ${
                        selected
                          ? 'border-terracotta bg-gold/45 shadow-[2px_2px_0_#2b2118]'
                          : 'border-ink bg-parchment hover:bg-[#fffdf7]'
                      }`}
                    >
                      <BgThumb theme={b.id} />
                      <span className="mt-1 font-silk text-[10px] text-ink">
                        {selected ? `✓ ${b.label}` : b.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Warna Bingkai Strip */}
            <div>
              <p className="mb-2 font-silk text-xs font-bold text-ink">Warna Bingkai Strip</p>
              <div className="flex flex-wrap gap-2">
                {FRAME_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={frameColor === f.id}
                    onClick={() => {
                      sfx.click();
                      setFrameColor(f.id);
                    }}
                    className={`pixel-btn !py-1.5 text-[10px] ${frameColor === f.id ? 'gold' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: f.bg }}
                      className="inline-block h-3.5 w-3.5 border border-ink"
                    />
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Navigasi Langkah */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={capturing}
                onClick={() => {
                  sfx.click();
                  setStep(step === 1 ? 0 : 1);
                }}
                className="pixel-btn"
              >
                Kembali
              </button>

              {step === 1 && (
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setShots([]);
                    setStep(2);
                  }}
                  className="pixel-btn primary"
                >
                  Lanjut ke Jepret 3x
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LANGKAH 4: BINGKAI & UNDUH */}
      {step === 3 && (
        <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-2">
          <div className="flex justify-center">
            <canvas
              ref={stripRef}
              aria-label="Hasil photo strip 3 jepretan"
              className="max-h-[60dvh] w-auto max-w-full rounded-[2px] shadow-[5px_5px_0_#2b2118]"
            />
          </div>

          <div className="space-y-4">
            <p className="font-pixel text-xs text-ink leading-relaxed">Strip fotomu sudah jadi!</p>
            <p className="text-sm text-ink-soft leading-relaxed">
              Kamu masih bisa mengganti warna bingkai di bawah sebelum mengunduhnya sebagai gambar PNG.
            </p>

            <div className="flex flex-wrap gap-2">
              {FRAME_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={frameColor === f.id}
                  onClick={() => {
                    sfx.click();
                    setFrameColor(f.id);
                  }}
                  className={`pixel-btn !py-1.5 text-[10px] ${frameColor === f.id ? 'gold' : ''}`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: f.bg }}
                    className="inline-block h-3.5 w-3.5 border border-ink"
                  />
                  <span>{f.label}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button type="button" onClick={downloadStrip} className="pixel-btn primary flex-1">
                Unduh PNG
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setShots([]);
                  setStep(2);
                }}
                className="pixel-btn flex-1"
              >
                Foto Ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
