import * as THREE from 'three';
import type { Pose } from './pixelSprites';

export type OutfitKey = 'default' | 'ivory' | 'pink';
export type NandaManualPose =
  | 'front'
  | 'wave'
  | 'peace'
  | 'love'
  | 'look'
  | 'jump'
  | 'laugh'
  | 'shy'
  | 'walk'
  | 'phone';
export type NandaPose = 'auto' | NandaManualPose;

export const NANDA_MANUAL_POSES: { id: NandaManualPose; label: string }[] = [
  { id: 'front', label: 'Senyum' },
  { id: 'wave', label: 'Melambai' },
  { id: 'peace', label: 'Peace' },
  { id: 'love', label: 'Sayang' },
  { id: 'look', label: 'Lirik' },
  { id: 'jump', label: 'Melompat' },
  { id: 'laugh', label: 'Tertawa' },
  { id: 'shy', label: 'Malu' },
  { id: 'walk', label: 'Melangkah' },
  { id: 'phone', label: 'Pegang HP' },
];

export const NANDA_POSES: { id: NandaPose; label: string }[] = [
  { id: 'auto', label: 'Otomatis' },
  ...NANDA_MANUAL_POSES,
];

export type NacaManualPose = 'wave' | 'peace' | 'heart' | 'laugh' | 'jump' | 'shy';
export type NacaPose = 'auto' | NacaManualPose;

export const NACA_MANUAL_POSES: { id: NacaManualPose; label: string }[] = [
  { id: 'wave', label: 'Melambai' },
  { id: 'peace', label: 'Peace' },
  { id: 'heart', label: 'Sayang' },
  { id: 'laugh', label: 'Tertawa' },
  { id: 'jump', label: 'Melompat' },
  { id: 'shy', label: 'Malu' },
];

export interface PoseAssetSpec {
  url: string;
  flipX?: boolean;
  angleDeg?: number;
  offsetYRatio?: number;
  /** Pewarnaan ulang sweater/gaun sage ke couple outfit (Sakura Pink / Putih Gading) secara real-time. */
  recolor?: 'ivory' | 'pink';
  /** Tampilkan Mahkota Ulang Tahun Emas mungil di atas hijab Deca. */
  crown?: boolean;
}

const imageCache = new Map<string, HTMLImageElement>();
const imagePending = new Map<string, Promise<HTMLImageElement | null>>();
const recolorCache = new Map<string, HTMLCanvasElement>();

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h, max === 0 ? 0 : d / max, max];
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: return [v, t, p];
    case 1: return [q, v, p];
    case 2: return [p, v, t];
    case 3: return [p, q, v];
    case 4: return [t, p, v];
    default: return [v, p, q];
  }
}

function getRecoloredPoseCanvas(
  img: HTMLImageElement,
  url: string,
  mode: 'ivory' | 'pink',
): HTMLCanvasElement {
  const key = `${url}::${mode}`;
  const cached = recolorCache.get(key);
  if (cached) return cached;

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0, w, h);

  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 10) continue;
      const [hh, s, v] = rgbToHsv(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
      // Deteksi piksel kain sage green (sama persis dengan sprite couple di dunia 3D)
      if (hh >= 0.2 && hh <= 0.46 && s >= 0.08 && v >= 0.3) {
        const [nr, ng, nb] =
          mode === 'ivory'
            ? hsvToRgb(0.105, Math.min(0.1, s * 0.45), Math.min(0.98, v * 1.2))
            : hsvToRgb(0.925, Math.min(0.38, Math.max(0.18, s * 1.55)), Math.min(0.99, v * 1.18));
        data[i] = Math.round(nr * 255);
        data[i + 1] = Math.round(ng * 255);
        data[i + 2] = Math.round(nb * 255);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Jika canvas tainted, tetap tampilkan gambar asli tanpa crash
  }

  recolorCache.set(key, c);
  return c;
}

function drawBirthdayCrownOverlay(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const sx = w / 24;
  const sy = h / 16;
  const rect = (rx: number, ry: number, rw: number, rh: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x + rx * sx, y + ry * sy, rw * sx, rh * sy);
  };
  rect(2, 11, 20, 4, '#2b2118');
  rect(3, 12, 18, 2, '#f7d55e');
  rect(3, 5, 4, 7, '#e8b04a');
  rect(10, 2, 4, 10, '#f7d55e');
  rect(17, 5, 4, 7, '#e8b04a');
  rect(7, 8, 3, 4, '#e8b04a');
  rect(14, 8, 3, 4, '#e8b04a');
  rect(11, 6, 2, 2, '#ff7ac8');
  // Garis tepi gelap halus agar mahkota tajam di semua latar Photobooth
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = Math.max(1, sx * 0.9);
  ctx.strokeRect(x + 2 * sx, y + 11 * sy, 20 * sx, 4 * sy);
}

/**
 * Memuat lembar sprite PNG transparan ke CanvasTexture Three.js yang sudah ada
 * (dengan fallback instan ke gambar prosedural sampai PNG selesai dimuat).
 */
export function loadSpriteTextureInto(
  tex: THREE.CanvasTexture,
  url: string | undefined,
  isDisposed: () => boolean,
) {
  if (!url) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (isDisposed()) return;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    // Hapus alokasi tekstur WebGL lama agar dimensi PNG resolusi tinggi selalu diunggah ulang
    tex.dispose();
    tex.image = c;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  };
  img.src = url;
}

/**
 * Memetakan kombinasi baju (Utama Sage & Krem / Putih Gading / Sakura Pink),
 * pose Photobooth/Cutscene, mahkota emas, dan aksesori HP casing telinga kucing ke file PNG ilustrasi.
 */
export function getPoseAssetSpec(
  outfit: OutfitKey,
  pose: Pose,
  holdPhone: boolean,
  crown = false,
): PoseAssetSpec {
  if (outfit === 'ivory') {
    if (holdPhone) {
      if (pose === 'left') return { url: '/sprites/poses/ivory-phone.png', angleDeg: -4, crown };
      if (pose === 'right') return { url: '/sprites/poses/ivory-phone.png', flipX: true, angleDeg: 4, crown };
      if (pose === 'jump') return { url: '/sprites/poses/ivory-phone.png', offsetYRatio: -0.06, angleDeg: 3, crown };
      if (pose === 'fly') return { url: '/sprites/poses/ivory-phone.png', offsetYRatio: -0.08, angleDeg: -7, crown };
      if (pose === 'walk') return { url: '/sprites/poses/ivory-phone.png', angleDeg: -5, crown };
      return { url: '/sprites/poses/ivory-phone.png', crown };
    }
    switch (pose) {
      case 'front':
      case 'back':
      case 'smile':
        return { url: '/sprites/poses/ivory-front.png', crown };
      case 'left':
        return { url: '/sprites/poses/ivory-front.png', angleDeg: -4, crown };
      case 'right':
        return { url: '/sprites/poses/ivory-wave.png', flipX: true, crown };
      case 'wave':
        return { url: '/sprites/poses/ivory-wave.png', crown };
      case 'walk':
        return { url: '/sprites/poses/ivory-wave.png', angleDeg: -5, offsetYRatio: -0.02, crown };
      case 'jump':
        return { url: '/sprites/poses/ivory-peace.png', offsetYRatio: -0.06, angleDeg: 3, crown };
      case 'fly':
        return { url: '/sprites/poses/ivory-peace.png', offsetYRatio: -0.08, angleDeg: -7, crown };
      case 'love':
      case 'wish':
        return { url: '/sprites/poses/ivory-peace.png', crown };
    }
  }

  const recolor = outfit === 'pink' ? 'pink' : undefined;

  // Outfit utama (Sage & Krem) atau recolor Sakura Pink untuk seluruh 13 pose + HP Casing Kucing
  if (holdPhone) {
    if (pose === 'left') return { url: '/sprites/poses/default-phone.png', angleDeg: -4, recolor, crown };
    if (pose === 'right') return { url: '/sprites/poses/default-phone.png', flipX: true, angleDeg: 4, recolor, crown };
    if (pose === 'jump') return { url: '/sprites/poses/default-phone.png', offsetYRatio: -0.06, angleDeg: 3, recolor, crown };
    if (pose === 'fly') return { url: '/sprites/poses/default-phone.png', offsetYRatio: -0.08, angleDeg: -7, recolor, crown };
    if (pose === 'walk') return { url: '/sprites/poses/default-phone.png', angleDeg: -5, recolor, crown };
    return { url: '/sprites/poses/default-phone.png', recolor, crown };
  }

  switch (pose) {
    case 'front':
      return { url: '/sprites/poses/default-front.png', recolor, crown };
    case 'left':
      return { url: '/sprites/poses/default-left.png', recolor, crown };
    case 'right':
      return { url: '/sprites/poses/default-right.png', recolor, crown };
    case 'back':
      return { url: '/sprites/poses/default-back.png', recolor, crown };
    case 'smile':
      return { url: '/sprites/poses/default-smile.png', recolor, crown };
    case 'wave':
      return { url: '/sprites/poses/default-wave.png', recolor, crown };
    case 'jump':
      return { url: '/sprites/poses/default-jump.png', recolor, crown };
    case 'fly':
      return { url: '/sprites/poses/default-peace.png', offsetYRatio: -0.07, angleDeg: -7, recolor, crown };
    case 'walk':
      return { url: '/sprites/poses/default-walk.png', recolor, crown };
    case 'love':
      return { url: '/sprites/poses/default-heart.png', recolor, crown };
    case 'wish':
      return { url: '/sprites/poses/default-wish.png', recolor, crown };
  }
}

/** Menyelesaikan pose Nanda aktual saat mode Otomatis dipilih agar selaras dengan pose Deca. */
export function resolveNandaPose(nandaPose: NandaPose, decaPose: Pose, holdPhone = false): NandaManualPose {
  if (nandaPose !== 'auto') return nandaPose;
  if (holdPhone) return 'phone';
  switch (decaPose) {
    case 'love':
      return 'love';
    case 'wave':
      return 'wave';
    case 'walk':
      return 'walk';
    case 'jump':
      return 'jump';
    case 'fly':
      return 'peace';
    case 'right':
    case 'back':
      return 'look';
    case 'left':
      return 'shy';
    case 'smile':
      return 'laugh';
    case 'front':
    default:
      return 'front';
  }
}

/** Memetakan pose Nanda untuk mode Photobooth Foto Berdua (termasuk sinkronisasi baju couple). */
export function getNandaPoseAssetSpec(
  nandaPose: NandaPose,
  decaPose: Pose,
  holdPhone = false,
  outfit: OutfitKey = 'default',
): PoseAssetSpec {
  const resolved = resolveNandaPose(nandaPose, decaPose, holdPhone);
  return {
    url: `/sprites/poses/nanda-${resolved}.png`,
    recolor: outfit === 'default' ? undefined : outfit,
  };
}

/** Menyelesaikan pose Naca aktual saat mode Otomatis dipilih agar selaras dengan pose Deca. */
export function resolveNacaPose(nacaPose: NacaPose, decaPose: Pose): NacaManualPose {
  if (nacaPose !== 'auto') return nacaPose;
  switch (decaPose) {
    case 'love':
      return 'heart';
    case 'wave':
      return 'wave';
    case 'jump':
    case 'fly':
      return 'jump';
    case 'smile':
      return 'laugh';
    case 'left':
    case 'right':
    case 'back':
      return 'shy';
    case 'walk':
    case 'front':
    default:
      return 'peace';
  }
}

export function getNacaPoseAssetSpec(
  nacaPose: NacaPose,
  decaPose: Pose,
  outfit: OutfitKey = 'default',
): PoseAssetSpec {
  const resolved = resolveNacaPose(nacaPose, decaPose);
  return {
    url: `/sprites/poses/naca-${resolved}.png`,
    recolor: outfit === 'default' ? undefined : outfit,
  };
}

export function getCachedPoseImage(url: string): HTMLImageElement | null {
  return imageCache.get(url) ?? null;
}

export function loadPoseImage(url: string): Promise<HTMLImageElement | null> {
  const existing = imageCache.get(url);
  if (existing) return Promise.resolve(existing);
  const inflight = imagePending.get(url);
  if (inflight) return inflight;

  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(url, img);
      imagePending.delete(url);
      resolve(img);
    };
    img.onerror = () => {
      imagePending.delete(url);
      resolve(null);
    };
    img.src = url;
  });
  imagePending.set(url, p);
  return p;
}

/** Menggambar PNG chibi ilustrasi ke Canvas2D dengan penyesuaian proporsi, baju couple, & mahkota. */
export function drawPoseImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  spec: PoseAssetSpec,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  const cx = dx + dw / 2;
  const cy = dy + dh / 2 + (spec.offsetYRatio ?? 0) * dh;
  ctx.translate(cx, cy);
  if (spec.angleDeg) ctx.rotate((spec.angleDeg * Math.PI) / 180);
  if (spec.flipX) ctx.scale(-1, 1);

  const source: CanvasImageSource = spec.recolor
    ? getRecoloredPoseCanvas(img, spec.url, spec.recolor)
    : img;

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.min(dw / iw, dh / ih);
  const rw = iw * scale;
  const rh = ih * scale;
  const drawY = dh / 2 - rh;
  ctx.drawImage(source, -rw / 2, drawY, rw, rh);

  if (spec.crown) {
    const topRatio = spec.url.includes('jump') ? 0.005 : 0.07;
    const crownW = rw * 0.27;
    const crownH = crownW * (16 / 24);
    const headTopY = drawY + rh * topRatio;
    drawBirthdayCrownOverlay(ctx, -crownW / 2, headTopY - crownH * 0.72, crownW, crownH);
  }
  ctx.restore();
}

const ALL_POSE_URLS = [
  '/sprites/poses/default-front.png',
  '/sprites/poses/default-back.png',
  '/sprites/poses/default-left.png',
  '/sprites/poses/default-right.png',
  '/sprites/poses/default-smile.png',
  '/sprites/poses/default-wave.png',
  '/sprites/poses/default-peace.png',
  '/sprites/poses/default-heart.png',
  '/sprites/poses/default-laugh.png',
  '/sprites/poses/default-wish.png',
  '/sprites/poses/default-walk.png',
  '/sprites/poses/default-jump.png',
  '/sprites/poses/default-phone.png',
  '/sprites/poses/ivory-front.png',
  '/sprites/poses/ivory-wave.png',
  '/sprites/poses/ivory-peace.png',
  '/sprites/poses/ivory-phone.png',
  '/sprites/poses/nanda-front.png',
  '/sprites/poses/nanda-wave.png',
  '/sprites/poses/nanda-peace.png',
  '/sprites/poses/nanda-love.png',
  '/sprites/poses/nanda-look.png',
  '/sprites/poses/nanda-jump.png',
  '/sprites/poses/nanda-laugh.png',
  '/sprites/poses/nanda-shy.png',
  '/sprites/poses/nanda-walk.png',
  '/sprites/poses/nanda-phone.png',
  '/sprites/poses/naca-wave.png',
  '/sprites/poses/naca-peace.png',
  '/sprites/poses/naca-heart.png',
  '/sprites/poses/naca-laugh.png',
  '/sprites/poses/naca-jump.png',
  '/sprites/poses/naca-shy.png',
];

export function preloadAllPoseSprites(): Promise<void> {
  return Promise.all(ALL_POSE_URLS.map((u) => loadPoseImage(u))).then(() => undefined);
}
