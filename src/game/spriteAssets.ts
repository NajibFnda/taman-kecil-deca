import * as THREE from 'three';
import type { Pose } from './pixelSprites';

export type OutfitKey = 'default' | 'ivory';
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
}

const imageCache = new Map<string, HTMLImageElement>();
const imagePending = new Map<string, Promise<HTMLImageElement | null>>();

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
 * Memetakan kombinasi baju (Utama Sage & Krem / Alternatif Putih Gading),
 * pose Photobooth/Cutscene, dan aksesori HP casing telinga kucing ke file PNG ilustrasi.
 */
export function getPoseAssetSpec(outfit: OutfitKey, pose: Pose, holdPhone: boolean): PoseAssetSpec {
  if (outfit === 'ivory') {
    if (holdPhone) {
      if (pose === 'left') return { url: '/sprites/poses/ivory-phone.png', angleDeg: -4 };
      if (pose === 'right') return { url: '/sprites/poses/ivory-phone.png', flipX: true, angleDeg: 4 };
      if (pose === 'jump') return { url: '/sprites/poses/ivory-phone.png', offsetYRatio: -0.06, angleDeg: 3 };
      if (pose === 'fly') return { url: '/sprites/poses/ivory-phone.png', offsetYRatio: -0.08, angleDeg: -7 };
      if (pose === 'walk') return { url: '/sprites/poses/ivory-phone.png', angleDeg: -5 };
      return { url: '/sprites/poses/ivory-phone.png' };
    }
    switch (pose) {
      case 'front':
      case 'back':
      case 'smile':
        return { url: '/sprites/poses/ivory-front.png' };
      case 'left':
        return { url: '/sprites/poses/ivory-front.png', angleDeg: -4 };
      case 'right':
        return { url: '/sprites/poses/ivory-wave.png', flipX: true };
      case 'wave':
        return { url: '/sprites/poses/ivory-wave.png' };
      case 'walk':
        return { url: '/sprites/poses/ivory-wave.png', angleDeg: -5, offsetYRatio: -0.02 };
      case 'jump':
        return { url: '/sprites/poses/ivory-peace.png', offsetYRatio: -0.06, angleDeg: 3 };
      case 'fly':
        return { url: '/sprites/poses/ivory-peace.png', offsetYRatio: -0.08, angleDeg: -7 };
      case 'love':
      case 'wish':
        return { url: '/sprites/poses/ivory-peace.png' };
    }
  }

  // Outfit utama: hijab krem + sweater sage green + celana krem + tas hitam + clogs pink
  if (holdPhone) {
    if (pose === 'left') return { url: '/sprites/poses/default-phone.png', angleDeg: -4 };
    if (pose === 'right') return { url: '/sprites/poses/default-phone.png', flipX: true, angleDeg: 4 };
    if (pose === 'jump') return { url: '/sprites/poses/default-phone.png', offsetYRatio: -0.06, angleDeg: 3 };
    if (pose === 'fly') return { url: '/sprites/poses/default-phone.png', offsetYRatio: -0.08, angleDeg: -7 };
    if (pose === 'walk') return { url: '/sprites/poses/default-phone.png', angleDeg: -5 };
    return { url: '/sprites/poses/default-phone.png' };
  }

  switch (pose) {
    case 'front':
      return { url: '/sprites/poses/default-front.png' };
    case 'left':
      return { url: '/sprites/poses/default-left.png' };
    case 'right':
      return { url: '/sprites/poses/default-right.png' };
    case 'back':
      return { url: '/sprites/poses/default-back.png' };
    case 'smile':
      return { url: '/sprites/poses/default-smile.png' };
    case 'wave':
      return { url: '/sprites/poses/default-wave.png' };
    case 'jump':
      return { url: '/sprites/poses/default-jump.png' };
    case 'fly':
      return { url: '/sprites/poses/default-peace.png', offsetYRatio: -0.07, angleDeg: -7 };
    case 'walk':
      return { url: '/sprites/poses/default-walk.png' };
    case 'love':
      return { url: '/sprites/poses/default-heart.png' };
    case 'wish':
      return { url: '/sprites/poses/default-wish.png' };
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

/** Memetakan pose Nanda untuk mode Photobooth Foto Berdua (termasuk mode Otomatis selaras pose Deca). */
export function getNandaPoseAssetSpec(nandaPose: NandaPose, decaPose: Pose, holdPhone = false): PoseAssetSpec {
  const resolved = resolveNandaPose(nandaPose, decaPose, holdPhone);
  return { url: `/sprites/poses/nanda-${resolved}.png` };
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

export function getNacaPoseAssetSpec(nacaPose: NacaPose, decaPose: Pose): PoseAssetSpec {
  const resolved = resolveNacaPose(nacaPose, decaPose);
  return { url: `/sprites/poses/naca-${resolved}.png` };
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

/** Menggambar PNG chibi ilustrasi ke Canvas2D dengan penyesuaian proporsi & transformasi lembut. */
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

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.min(dw / iw, dh / ih);
  const rw = iw * scale;
  const rh = ih * scale;
  ctx.drawImage(img, -rw / 2, dh / 2 - rh, rw, rh);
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
