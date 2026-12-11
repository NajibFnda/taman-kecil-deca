import type { CharacterPalette } from '../config/giftConfig';

/** Resolusi tinggi per sel karakter chibi 2D halus (rasio 2:3). */
export const CELL_W = 128;
export const CELL_H = 192;
export const OUTLINE = '#2b2118';

export type Dir = 'down' | 'up' | 'left' | 'right';
export type Pose =
  | 'front'
  | 'left'
  | 'right'
  | 'back'
  | 'smile'
  | 'wave'
  | 'jump'
  | 'fly'
  | 'walk'
  | 'love'
  | 'wish';

export const POSES: { id: Pose; label: string }[] = [
  { id: 'front', label: 'Depan' },
  { id: 'left', label: 'Kiri' },
  { id: 'right', label: 'Kanan' },
  { id: 'back', label: 'Belakang' },
  { id: 'smile', label: 'Senyum' },
  { id: 'wave', label: 'Melambai' },
  { id: 'jump', label: 'Melompat' },
  { id: 'fly', label: 'Terbang' },
  { id: 'walk', label: 'Melangkah' },
  { id: 'love', label: 'Sayang' },
];

type Ctx = CanvasRenderingContext2D;

interface DrawOpts {
  dir: Dir;
  /** 0 = diam, 1 = langkah kiri, 2 = diam (napas), 3 = langkah kanan */
  frame: number;
  pose?: Pose;
  holdPhone?: boolean;
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { c, ctx };
}

function setStroke(ctx: Ctx, width = 4.2, color = OUTLINE) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawSoftWings(ctx: Ctx, y0: number) {
  setStroke(ctx, 3.6);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(64 + side * 24, 110 + y0);
    ctx.scale(side, 1);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(18, -22, 34, -14, 30, 4);
    ctx.bezierCurveTo(28, 14, 16, 18, 0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dde5f2';
    ctx.beginPath();
    ctx.moveTo(4, 12);
    ctx.quadraticCurveTo(18, 15, 27, 4);
    ctx.quadraticCurveTo(18, 9, 4, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(18, -22, 34, -14, 30, 4);
    ctx.bezierCurveTo(28, 14, 16, 18, 0, 14);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

function drawFloatingHeart(ctx: Ctx, x: number, y: number, size = 12) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e86f82';
  setStroke(ctx, 2.8);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.3);
  ctx.bezierCurveTo(-size * 0.65, -size * 0.45, -size * 1.15, size * 0.35, 0, size);
  ctx.bezierCurveTo(size * 1.15, size * 0.35, size * 0.65, -size * 0.45, 0, size * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Ekspresi wajah chibi manis & hangat. */
function drawChibiFace(ctx: Ctx, dir: Dir, y0: number, pose?: Pose, isHijab = false) {
  const cy = (isHijab ? 62 : 60) + y0;

  if (dir === 'down') {
    // Pipi merona lembut
    ctx.fillStyle = 'rgba(244, 150, 162, 0.52)';
    ctx.beginPath();
    ctx.ellipse(45, cy + 10, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(83, cy + 10, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (pose === 'smile' || pose === 'love') {
      setStroke(ctx, 3.6);
      ctx.beginPath();
      ctx.arc(52, cy + 3, 5.5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(76, cy + 3, 5.5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else if (pose === 'wish') {
      // Mata terpejam lembut saat membuat harapan
      setStroke(ctx, 3.4);
      ctx.beginPath();
      ctx.arc(52, cy - 1, 5.5, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(76, cy - 1, 5.5, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else {
      // Mata chibi bundar dengan kilau putih halus
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.ellipse(52, cy + 1, 4.4, 5.8, 0, 0, Math.PI * 2);
      ctx.ellipse(76, cy + 1, 4.4, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(50.6, cy - 1.2, 1.7, 0, Math.PI * 2);
      ctx.arc(74.6, cy - 1.2, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Senyum tipis manis
    setStroke(ctx, 2.8, '#9e534d');
    ctx.beginPath();
    if (pose === 'smile' || pose === 'jump' || pose === 'wave') {
      ctx.arc(64, cy + 10.5, 5.2, Math.PI * 0.12, Math.PI * 0.88);
    } else {
      ctx.arc(64, cy + 10.5, 4, Math.PI * 0.18, Math.PI * 0.82);
    }
    ctx.stroke();
  } else if (dir === 'left') {
    // Profil wajah menghadap kiri
    ctx.fillStyle = 'rgba(244, 150, 162, 0.52)';
    ctx.beginPath();
    ctx.ellipse(49, cy + 10, 5.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.ellipse(47, cy + 1, 3.6, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(45.8, cy - 1, 1.4, 0, Math.PI * 2);
    ctx.fill();

    setStroke(ctx, 2.6, '#9e534d');
    ctx.beginPath();
    ctx.arc(41, cy + 10, 3.2, Math.PI * 0.05, Math.PI * 0.65);
    ctx.stroke();
  }
}

/** HP warna putih dengan casing hitam berbentuk telinga kucing untuk Photobooth. */
function drawCatEarPhone(ctx: Ctx, dir: Dir, y0: number) {
  const px = dir === 'left' ? 20 : 84;
  const py = (dir === 'left' ? 92 : 82) + y0;
  const w = 26;
  const h = 38;

  ctx.save();
  // Telinga kucing hitam di atas casing
  ctx.fillStyle = '#1F1F1F';
  setStroke(ctx, 3.2, '#141110');
  ctx.beginPath();
  ctx.moveTo(px + 2, py + 4);
  ctx.lineTo(px + 5, py - 9);
  ctx.lineTo(px + 12, py + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(px + w - 2, py + 4);
  ctx.lineTo(px + w - 5, py - 9);
  ctx.lineTo(px + w - 12, py + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bodi casing hitam
  roundRectPath(ctx, px, py, w, h, 6);
  ctx.fillStyle = '#1F1F1F';
  ctx.fill();
  ctx.stroke();

  // Bodi HP putih di dalam casing
  roundRectPath(ctx, px + 3.5, py + 3.5, w - 7, h - 7, 3.5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Modul kamera mungil di pojok atas HP putih
  roundRectPath(ctx, px + 5.5, py + 5.5, 8, 10, 2.5);
  ctx.fillStyle = '#E6E4E0';
  ctx.fill();
  ctx.fillStyle = '#3A3A3A';
  ctx.beginPath();
  ctx.arc(px + 9.5, py + 8.5, 1.8, 0, Math.PI * 2);
  ctx.arc(px + 9.5, py + 12.8, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Karakter perempuan berhijab (Chibi 2D Halus):
 * - Hijab rapi menutup penuh kepala, telinga, leher, bahu, dada/punggung (tanpa rambut terlihat).
 * - Atasan lengan panjang & celana panjang wide-leg.
 * - Tas selempang kecil hitam (#1F1F1F) & sandal clogs pink pastel (#F4C2C2).
 */
function drawHijabChibi(ctx: Ctx, p: CharacterPalette, o: DrawOpts) {
  const { dir, frame, pose, holdPhone } = o;
  const isWalkPose = pose === 'walk';
  const step = isWalkPose ? 1 : frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const bob = pose === 'jump' ? -10 : pose === 'fly' ? -12 : frame === 1 || frame === 3 ? -4 : 0;
  const y0 = bob;

  const pantsShade = p.pantsShade ?? p.shirtShade;
  const shoesShade = p.shoesShade ?? '#D69D9F';
  const bag = p.bagColor ?? '#1F1F1F';

  if (pose === 'fly') drawSoftWings(ctx, y0);

  // 1. Celana panjang potongan longgar (wide-leg) & sandal clogs pink pastel
  setStroke(ctx, 4);
  if (dir === 'left') {
    const swing = step * 8;
    // Kaki belakang
    roundRectPath(ctx, 56 + swing * 0.7, 134 + y0, 18, 36, 6);
    ctx.fillStyle = pantsShade;
    ctx.fill();
    ctx.stroke();
    // Sandal clogs belakang
    ctx.beginPath();
    ctx.ellipse(61 + swing * 0.7, 173 + y0, 12, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = shoesShade;
    ctx.fill();
    ctx.stroke();

    // Kaki depan (wide-leg)
    roundRectPath(ctx, 49 - swing * 0.7, 134 + y0, 22, 37, 7);
    ctx.fillStyle = p.pants;
    ctx.fill();
    ctx.stroke();
    // Lipatan celana lembut
    ctx.strokeStyle = pantsShade;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(60 - swing * 0.7, 140 + y0);
    ctx.lineTo(60 - swing * 0.7, 166 + y0);
    ctx.stroke();

    // Sandal clogs pink pastel depan
    setStroke(ctx, 3.8);
    ctx.beginPath();
    ctx.ellipse(55 - swing * 0.7, 174 + y0, 13.5, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.shoes;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(55 - swing * 0.7, 174 + y0, 11, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = shoesShade;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else {
    const lLift = pose === 'jump' ? -8 : step === 1 ? -6 : 0;
    const rLift = pose === 'jump' ? -8 : step === -1 ? -6 : 0;
    const lSpread = pose === 'jump' ? -5 : isWalkPose ? -2 : 0;
    const rSpread = pose === 'jump' ? 5 : isWalkPose ? 2 : 0;

    // Celana wide-leg kiri
    ctx.beginPath();
    ctx.moveTo(42 + lSpread, 132 + y0);
    ctx.lineTo(63, 132 + y0);
    ctx.lineTo(62 + lSpread * 0.4, 170 + y0 + lLift);
    ctx.lineTo(39 + lSpread, 170 + y0 + lLift);
    ctx.closePath();
    ctx.fillStyle = p.pants;
    ctx.fill();
    ctx.stroke();

    // Celana wide-leg kanan
    ctx.beginPath();
    ctx.moveTo(65, 132 + y0);
    ctx.lineTo(86 + rSpread, 132 + y0);
    ctx.lineTo(89 + rSpread, 170 + y0 + rLift);
    ctx.lineTo(66 + rSpread * 0.4, 170 + y0 + rLift);
    ctx.closePath();
    ctx.fillStyle = p.pants;
    ctx.fill();
    ctx.stroke();

    // Bayangan halus di sisi dalam celana wide-leg
    ctx.fillStyle = pantsShade;
    ctx.fillRect(58, 136 + y0, 4, 28 + lLift);
    ctx.fillRect(66, 136 + y0, 4, 28 + rLift);

    // Sandal clogs pink pastel kiri & kanan
    for (const [cx, cy] of [
      [51 + lSpread, 174 + y0 + lLift],
      [77 + rSpread, 174 + y0 + rLift],
    ]) {
      setStroke(ctx, 3.8);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 12.5, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.shoes;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shoesShade;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 3, 9.5, 2.5, 0, 0, Math.PI);
      ctx.fill();
    }
  }

  // 2. Lengan & Atasan lengan panjang (oversized sweater / blus putih krem)
  setStroke(ctx, 4);
  if (dir === 'left') {
    // Badan profil
    const w = p.oversizedTop ? 40 : 34;
    const x = 64 - w / 2;
    roundRectPath(ctx, x, 94 + y0, w, 46, 12);
    ctx.fillStyle = p.shirt;
    ctx.fill();
    // Bayangan hem bawah
    ctx.fillStyle = p.shirtShade;
    ctx.fillRect(x + 2, 131 + y0, w - 4, 7);
    roundRectPath(ctx, x, 94 + y0, w, 46, 12);
    ctx.stroke();

    // Lengan panjang profil (mengayun saat jalan)
    const armAngle = holdPhone ? -0.55 : step * 0.28;
    ctx.save();
    ctx.translate(64, 108 + y0);
    ctx.rotate(armAngle);
    roundRectPath(ctx, -8, 0, 16, 30, 7);
    ctx.fillStyle = p.shirt;
    ctx.fill();
    ctx.stroke();
    // Tangan mungil
    ctx.beginPath();
    ctx.arc(0, 31, 6, 0, Math.PI * 2);
    ctx.fillStyle = p.skin;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Lengan kiri
    const leftRaised = pose === 'jump' || pose === 'love';
    const leftFly = pose === 'fly';
    ctx.save();
    ctx.translate(39, 108 + y0);
    ctx.rotate(leftRaised ? 2.45 : leftFly ? 1.15 : step * 0.16);
    roundRectPath(ctx, -8, 0, 15, 28, 7);
    ctx.fillStyle = p.shirt;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-0.5, 29, 5.8, 0, Math.PI * 2);
    ctx.fillStyle = p.skin;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Lengan kanan
    const rightRaised = pose === 'jump' || pose === 'wave' || pose === 'love';
    const rightFly = pose === 'fly';
    const rightPhone = Boolean(holdPhone && dir === 'down');
    ctx.save();
    ctx.translate(89, 108 + y0);
    ctx.rotate(rightRaised ? -2.45 : rightFly ? -1.15 : rightPhone ? -2.1 : -step * 0.16);
    roundRectPath(ctx, -7, 0, 15, 28, 7);
    ctx.fillStyle = p.shirt;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.5, 29, 5.8, 0, Math.PI * 2);
    ctx.fillStyle = p.skin;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Badan atasan lengan panjang (oversized lebih lebar & lembut)
    const bw = p.oversizedTop ? 54 : 48;
    const bx = 64 - bw / 2;
    ctx.beginPath();
    ctx.moveTo(bx + 6, 96 + y0);
    ctx.lineTo(bx + bw - 6, 96 + y0);
    ctx.quadraticCurveTo(bx + bw + 2, 118 + y0, bx + bw, 138 + y0);
    ctx.quadraticCurveTo(64, 142 + y0, bx, 138 + y0);
    ctx.quadraticCurveTo(bx - 2, 118 + y0, bx + 6, 96 + y0);
    ctx.closePath();
    ctx.fillStyle = p.shirt;
    ctx.fill();

    // Bayangan hem sweater/blus
    ctx.fillStyle = p.shirtShade;
    ctx.beginPath();
    ctx.moveTo(bx + 2, 131 + y0);
    ctx.quadraticCurveTo(64, 135 + y0, bx + bw - 2, 131 + y0);
    ctx.lineTo(bx + bw, 138 + y0);
    ctx.quadraticCurveTo(64, 142 + y0, bx, 138 + y0);
    ctx.closePath();
    ctx.fill();

    // Detail kancing halus untuk blus alternatif
    if (!p.oversizedTop && dir === 'down') {
      ctx.strokeStyle = p.shirtShade;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(64, 110 + y0);
      ctx.lineTo(64, 135 + y0);
      ctx.stroke();
    }

    // Garis luar badan atasan
    setStroke(ctx, 4);
    ctx.beginPath();
    ctx.moveTo(bx + 6, 96 + y0);
    ctx.lineTo(bx + bw - 6, 96 + y0);
    ctx.quadraticCurveTo(bx + bw + 2, 118 + y0, bx + bw, 138 + y0);
    ctx.quadraticCurveTo(64, 142 + y0, bx, 138 + y0);
    ctx.quadraticCurveTo(bx - 2, 118 + y0, bx + 6, 96 + y0);
    ctx.closePath();
    ctx.stroke();
  }

  // 3. Tas selempang kecil hitam (#1F1F1F) di samping pinggang
  if (dir === 'down') {
    // Tali selempang melintang bahu kiri -> pinggang kanan
    setStroke(ctx, 4.2, bag);
    ctx.beginPath();
    ctx.moveTo(47, 102 + y0);
    ctx.quadraticCurveTo(66, 120 + y0, 86, 132 + y0);
    ctx.stroke();
    // Kantong tas kecil hitam
    roundRectPath(ctx, 76, 129 + y0, 21, 18, 5);
    ctx.fillStyle = bag;
    ctx.fill();
    setStroke(ctx, 3.2, '#111010');
    ctx.stroke();
    // Tutup tas & kancing kecil
    ctx.strokeStyle = '#474340';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(78, 136 + y0);
    ctx.quadraticCurveTo(86.5, 140 + y0, 95, 136 + y0);
    ctx.stroke();
    ctx.fillStyle = '#d4c39a';
    ctx.beginPath();
    ctx.arc(86.5, 138.5 + y0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (dir === 'up') {
    setStroke(ctx, 4.2, bag);
    ctx.beginPath();
    ctx.moveTo(81, 102 + y0);
    ctx.quadraticCurveTo(62, 120 + y0, 42, 132 + y0);
    ctx.stroke();
    roundRectPath(ctx, 31, 129 + y0, 21, 18, 5);
    ctx.fillStyle = bag;
    ctx.fill();
    setStroke(ctx, 3.2, '#111010');
    ctx.stroke();
  } else {
    setStroke(ctx, 4, bag);
    ctx.beginPath();
    ctx.moveTo(64, 104 + y0);
    ctx.lineTo(66, 132 + y0);
    ctx.stroke();
    roundRectPath(ctx, 56, 129 + y0, 20, 18, 5);
    ctx.fillStyle = bag;
    ctx.fill();
    setStroke(ctx, 3.2, '#111010');
    ctx.stroke();
    ctx.fillStyle = '#d4c39a';
    ctx.beginPath();
    ctx.arc(65, 137 + y0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Kepala & Hijab Chibi Rapi (tanpa rambut terlihat dari semua sudut!)
  drawSmoothHijabHead(ctx, p, dir, y0, pose);

  // 5. Aksesori HP Casing Kucing (Photobooth) & hati mungil untuk pose Sayang
  if (holdPhone) drawCatEarPhone(ctx, dir, y0);
  if (pose === 'love' && dir === 'down') {
    drawFloatingHeart(ctx, 102, 42 + y0, 10);
  }
}

function drawSmoothHijabHead(ctx: Ctx, p: CharacterPalette, dir: Dir, y0: number, pose?: Pose) {
  const h = p.hair;
  const hs = p.hairShade;
  setStroke(ctx, 4.2);

  if (dir === 'down') {
    // Siluet luar hijab membulat menutupi kepala, telinga, leher, bahu, & menjuntai lembut di dada
    ctx.beginPath();
    ctx.moveTo(64, 16 + y0);
    ctx.bezierCurveTo(96, 16 + y0, 105, 42 + y0, 101, 76 + y0);
    ctx.bezierCurveTo(100, 92 + y0, 96, 104 + y0, 88, 109 + y0);
    ctx.bezierCurveTo(78, 118 + y0, 50, 118 + y0, 40, 109 + y0);
    ctx.bezierCurveTo(32, 104 + y0, 28, 92 + y0, 27, 76 + y0);
    ctx.bezierCurveTo(23, 42 + y0, 32, 16 + y0, 64, 16 + y0);
    ctx.closePath();
    ctx.fillStyle = h;
    ctx.fill();

    // Shading lembut di bagian bawah & lipatan drape hijab
    ctx.fillStyle = hs;
    ctx.beginPath();
    ctx.moveTo(35, 92 + y0);
    ctx.quadraticCurveTo(64, 104 + y0, 93, 92 + y0);
    ctx.quadraticCurveTo(92, 107 + y0, 84, 111 + y0);
    ctx.quadraticCurveTo(64, 119 + y0, 44, 111 + y0);
    ctx.quadraticCurveTo(36, 107 + y0, 35, 92 + y0);
    ctx.closePath();
    ctx.fill();

    // Garis luar hijab
    ctx.beginPath();
    ctx.moveTo(64, 16 + y0);
    ctx.bezierCurveTo(96, 16 + y0, 105, 42 + y0, 101, 76 + y0);
    ctx.bezierCurveTo(100, 92 + y0, 96, 104 + y0, 88, 109 + y0);
    ctx.bezierCurveTo(78, 118 + y0, 50, 118 + y0, 40, 109 + y0);
    ctx.bezierCurveTo(32, 104 + y0, 28, 92 + y0, 27, 76 + y0);
    ctx.bezierCurveTo(23, 42 + y0, 32, 16 + y0, 64, 16 + y0);
    ctx.closePath();
    ctx.stroke();

    // Lipatan kain halus di bahu/dada
    ctx.strokeStyle = hs;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(46, 92 + y0);
    ctx.quadraticCurveTo(64, 103 + y0, 82, 92 + y0);
    ctx.stroke();

    // Bingkai wajah oval (tertutup rapat dari dahi ke dagu, 0 rambut!)
    ctx.beginPath();
    ctx.moveTo(64, 34 + y0);
    ctx.bezierCurveTo(84, 34 + y0, 91, 50 + y0, 88, 69 + y0);
    ctx.bezierCurveTo(85, 83 + y0, 74, 88 + y0, 64, 88 + y0);
    ctx.bezierCurveTo(54, 88 + y0, 43, 83 + y0, 40, 69 + y0);
    ctx.bezierCurveTo(37, 50 + y0, 44, 34 + y0, 64, 34 + y0);
    ctx.closePath();
    ctx.fillStyle = p.skin;
    ctx.fill();

    // Bayangan dahi lembut di bawah tepi hijab
    ctx.fillStyle = 'rgba(180, 130, 105, 0.16)';
    ctx.beginPath();
    ctx.ellipse(64, 38 + y0, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    setStroke(ctx, 3.2);
    ctx.beginPath();
    ctx.moveTo(64, 34 + y0);
    ctx.bezierCurveTo(84, 34 + y0, 91, 50 + y0, 88, 69 + y0);
    ctx.bezierCurveTo(85, 83 + y0, 74, 88 + y0, 64, 88 + y0);
    ctx.bezierCurveTo(54, 88 + y0, 43, 83 + y0, 40, 69 + y0);
    ctx.bezierCurveTo(37, 50 + y0, 44, 34 + y0, 64, 34 + y0);
    ctx.closePath();
    ctx.stroke();

    // Lipatan hijab melingkar rapi di bawah dagu (menutupi leher)
    setStroke(ctx, 2.8, OUTLINE);
    ctx.beginPath();
    ctx.moveTo(41, 84 + y0);
    ctx.quadraticCurveTo(64, 96 + y0, 87, 84 + y0);
    ctx.stroke();

    drawChibiFace(ctx, dir, y0, pose, true);
  } else if (dir === 'up') {
    // Tampak belakang: hijab penuh menutup kepala & menjuntai lembut di punggung (tanpa rambut!)
    ctx.beginPath();
    ctx.moveTo(64, 16 + y0);
    ctx.bezierCurveTo(96, 16 + y0, 105, 44 + y0, 101, 78 + y0);
    ctx.bezierCurveTo(99, 98 + y0, 95, 114 + y0, 85, 120 + y0);
    ctx.bezierCurveTo(73, 126 + y0, 55, 126 + y0, 43, 120 + y0);
    ctx.bezierCurveTo(33, 114 + y0, 29, 98 + y0, 27, 78 + y0);
    ctx.bezierCurveTo(23, 44 + y0, 32, 16 + y0, 64, 16 + y0);
    ctx.closePath();
    ctx.fillStyle = h;
    ctx.fill();

    // Bayangan lipatan vertikal kain hijab belakang
    ctx.fillStyle = hs;
    ctx.beginPath();
    ctx.moveTo(35, 96 + y0);
    ctx.quadraticCurveTo(64, 110 + y0, 93, 96 + y0);
    ctx.quadraticCurveTo(91, 115 + y0, 84, 119 + y0);
    ctx.quadraticCurveTo(64, 126 + y0, 44, 119 + y0);
    ctx.quadraticCurveTo(37, 115 + y0, 35, 96 + y0);
    ctx.closePath();
    ctx.fill();

    // Garis lipatan halus pashmina belakang
    setStroke(ctx, 2.6, hs);
    ctx.beginPath();
    ctx.moveTo(50, 62 + y0);
    ctx.quadraticCurveTo(47, 94 + y0, 52, 116 + y0);
    ctx.moveTo(78, 62 + y0);
    ctx.quadraticCurveTo(81, 94 + y0, 76, 116 + y0);
    ctx.stroke();

    // Garis luar hijab belakang
    setStroke(ctx, 4.2);
    ctx.beginPath();
    ctx.moveTo(64, 16 + y0);
    ctx.bezierCurveTo(96, 16 + y0, 105, 44 + y0, 101, 78 + y0);
    ctx.bezierCurveTo(99, 98 + y0, 95, 114 + y0, 85, 120 + y0);
    ctx.bezierCurveTo(73, 126 + y0, 55, 126 + y0, 43, 120 + y0);
    ctx.bezierCurveTo(33, 114 + y0, 29, 98 + y0, 27, 78 + y0);
    ctx.bezierCurveTo(23, 44 + y0, 32, 16 + y0, 64, 16 + y0);
    ctx.closePath();
    ctx.stroke();

    // Lipatan kerutan halus di tengkuk
    setStroke(ctx, 2.5, OUTLINE);
    ctx.beginPath();
    ctx.moveTo(45, 93 + y0);
    ctx.quadraticCurveTo(64, 101 + y0, 83, 93 + y0);
    ctx.stroke();
  } else {
    // Tampak samping kiri (kanan otomatis dicermin): wajah profil + hijab membulat penuh tanpa rambut
    // Wajah profil dulu di kiri
    ctx.beginPath();
    ctx.ellipse(54, 62 + y0, 22, 25, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.skin;
    ctx.fill();
    setStroke(ctx, 3.8);
    ctx.stroke();

    // Bentuk hijab membungkus dahi, belakang kepala, telinga, leher, dan drape bahu
    ctx.beginPath();
    ctx.moveTo(58, 17 + y0);
    ctx.bezierCurveTo(94, 17 + y0, 105, 48 + y0, 98, 82 + y0);
    ctx.bezierCurveTo(95, 100 + y0, 86, 113 + y0, 72, 116 + y0);
    ctx.bezierCurveTo(54, 119 + y0, 42, 112 + y0, 40, 100 + y0);
    ctx.bezierCurveTo(39, 91 + y0, 43, 86 + y0, 50, 85 + y0);
    // Tepi melingkar rapi di samping pipi & dahi
    ctx.bezierCurveTo(61, 82 + y0, 65, 65 + y0, 60, 46 + y0);
    ctx.bezierCurveTo(56, 36 + y0, 46, 36 + y0, 38, 43 + y0);
    ctx.bezierCurveTo(36, 26 + y0, 46, 17 + y0, 58, 17 + y0);
    ctx.closePath();
    ctx.fillStyle = h;
    ctx.fill();

    // Shading belakang & drape samping hijab
    ctx.fillStyle = hs;
    ctx.beginPath();
    ctx.moveTo(76, 34 + y0);
    ctx.bezierCurveTo(98, 52 + y0, 98, 92 + y0, 82, 111 + y0);
    ctx.quadraticCurveTo(62, 118 + y0, 46, 108 + y0);
    ctx.quadraticCurveTo(66, 104 + y0, 76, 86 + y0);
    ctx.quadraticCurveTo(84, 62 + y0, 76, 34 + y0);
    ctx.closePath();
    ctx.fill();

    // Garis luar hijab samping
    setStroke(ctx, 4.2);
    ctx.beginPath();
    ctx.moveTo(58, 17 + y0);
    ctx.bezierCurveTo(94, 17 + y0, 105, 48 + y0, 98, 82 + y0);
    ctx.bezierCurveTo(95, 100 + y0, 86, 113 + y0, 72, 116 + y0);
    ctx.bezierCurveTo(54, 119 + y0, 42, 112 + y0, 40, 100 + y0);
    ctx.bezierCurveTo(39, 91 + y0, 43, 86 + y0, 50, 85 + y0);
    ctx.bezierCurveTo(61, 82 + y0, 65, 65 + y0, 60, 46 + y0);
    ctx.bezierCurveTo(56, 36 + y0, 46, 36 + y0, 38, 43 + y0);
    ctx.bezierCurveTo(36, 26 + y0, 46, 17 + y0, 58, 17 + y0);
    ctx.closePath();
    ctx.stroke();

    drawChibiFace(ctx, dir, y0, pose, true);
  }
}

/** Karakter Chibi 2D Halus untuk Nanda (partner) & Bu Sari (vendor) agar gaya visual seragam. */
function drawStandardChibi(ctx: Ctx, p: CharacterPalette, o: DrawOpts) {
  const { dir, frame, pose } = o;
  const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const bob = pose === 'jump' ? -10 : pose === 'fly' ? -12 : frame === 1 || frame === 3 ? -4 : 0;
  const y0 = bob;

  setStroke(ctx, 4);

  // Kaki & sepatu
  if (dir === 'left') {
    const swing = step * 8;
    roundRectPath(ctx, 57 + swing * 0.7, 134 + y0, 15, 36, 5);
    ctx.fillStyle = p.pants;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(61 + swing * 0.7, 173 + y0, 11, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.shoes;
    ctx.fill();
    ctx.stroke();

    roundRectPath(ctx, 52 - swing * 0.7, 134 + y0, 16, 37, 5);
    ctx.fillStyle = p.pants;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(55 - swing * 0.7, 174 + y0, 12, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.shoes;
    ctx.fill();
    ctx.stroke();
  } else {
    const lLift = step === 1 ? -6 : 0;
    const rLift = step === -1 ? -6 : 0;
    roundRectPath(ctx, 45, 134 + y0, 16, 36 + lLift, 5);
    ctx.fillStyle = p.pants;
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 67, 134 + y0, 16, 36 + rLift, 5);
    ctx.fillStyle = p.pants;
    ctx.fill();
    ctx.stroke();

    for (const [cx, cy] of [
      [53, 174 + y0 + lLift],
      [75, 174 + y0 + rLift],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 11, 6.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.shoes;
      ctx.fill();
      ctx.stroke();
    }
  }

  // Lengan & baju
  if (dir === 'left') {
    roundRectPath(ctx, 47, 96 + y0, 34, 44, 10);
    ctx.fillStyle = p.shirt;
    ctx.fill();
    ctx.fillStyle = p.shirtShade;
    ctx.fillRect(49, 132 + y0, 30, 6);
    roundRectPath(ctx, 47, 96 + y0, 34, 44, 10);
    ctx.stroke();

    ctx.save();
    ctx.translate(64, 108 + y0);
    ctx.rotate(step * 0.28);
    roundRectPath(ctx, -7, 0, 14, 28, 6);
    ctx.fillStyle = p.shirtShade;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 29, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = p.skin;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(64 + side * 24, 108 + y0);
      ctx.rotate(-side * step * 0.16);
      roundRectPath(ctx, -7, 0, 14, 27, 6);
      ctx.fillStyle = p.shirtShade;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 28, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = p.skin;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    roundRectPath(ctx, 41, 96 + y0, 46, 44, 12);
    ctx.fillStyle = p.shirt;
    ctx.fill();
    ctx.fillStyle = p.shirtShade;
    ctx.fillRect(43, 132 + y0, 42, 6);
    roundRectPath(ctx, 41, 96 + y0, 46, 44, 12);
    ctx.stroke();

    // Kerah kecil rapi
    if (dir === 'down') {
      ctx.fillStyle = '#f6ecd6';
      ctx.beginPath();
      ctx.moveTo(56, 96 + y0);
      ctx.lineTo(64, 106 + y0);
      ctx.lineTo(72, 96 + y0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Leher pendek penghubung kepala & kerah (agar kepala tidak melayang)
  roundRectPath(ctx, 56, 82 + y0, 16, 18, 5);
  ctx.fillStyle = p.skin;
  ctx.fill();
  ctx.stroke();

  // Sanggul untuk Bu Sari
  if (p.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(64, 19 + y0, 13, 0, Math.PI * 2);
    ctx.fillStyle = p.hair;
    ctx.fill();
    ctx.stroke();
  }

  // Kepala bulat chibi
  ctx.beginPath();
  ctx.ellipse(64, 60 + y0, 31, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = dir === 'up' ? p.hair : p.skin;
  ctx.fill();
  ctx.stroke();

  // Rambut
  if (dir === 'down') {
    ctx.beginPath();
    ctx.moveTo(33, 55 + y0);
    ctx.bezierCurveTo(32, 22 + y0, 96, 22 + y0, 95, 55 + y0);
    ctx.quadraticCurveTo(85, 42 + y0, 74, 46 + y0);
    ctx.quadraticCurveTo(64, 38 + y0, 52, 46 + y0);
    ctx.quadraticCurveTo(42, 42 + y0, 33, 55 + y0);
    ctx.closePath();
    ctx.fillStyle = p.hair;
    ctx.fill();
    ctx.stroke();
    drawChibiFace(ctx, dir, y0, pose, false);
  } else if (dir === 'left') {
    ctx.beginPath();
    ctx.moveTo(41, 38 + y0);
    ctx.bezierCurveTo(66, 20 + y0, 98, 32 + y0, 94, 66 + y0);
    ctx.quadraticCurveTo(88, 86 + y0, 70, 84 + y0);
    ctx.quadraticCurveTo(66, 62 + y0, 56, 48 + y0);
    ctx.quadraticCurveTo(48, 44 + y0, 41, 38 + y0);
    ctx.closePath();
    ctx.fillStyle = p.hair;
    ctx.fill();
    ctx.stroke();
    drawChibiFace(ctx, dir, y0, pose, false);
  } else {
    // Belakang kepala rambut penuh
    ctx.fillStyle = p.hairShade;
    ctx.beginPath();
    ctx.arc(64, 62 + y0, 29, Math.PI * 0.15, Math.PI * 0.85);
    ctx.fill();
  }
}

function drawCell(ctx: Ctx, ox: number, oy: number, p: CharacterPalette, opts: DrawOpts) {
  const mirror = opts.dir === 'right';
  const { c: tmp, ctx: t } = makeCanvas(CELL_W, CELL_H);
  const resolved: DrawOpts = { ...opts, dir: mirror ? 'left' : opts.dir };
  if (p.hairStyle === 'hijab') drawHijabChibi(t, p, resolved);
  else drawStandardChibi(t, p, resolved);

  ctx.save();
  if (mirror) {
    ctx.translate(ox + CELL_W, oy);
    ctx.scale(-1, 1);
    ctx.drawImage(tmp, 0, 0);
  } else {
    ctx.drawImage(tmp, ox, oy);
  }
  ctx.restore();
}

/**
 * Sprite sheet 4 kolom x 4 baris (512 x 768).
 * Baris: bawah, atas, kiri, kanan. Kolom: diam, jalan1, diam, jalan2.
 */
export function createCharacterSheet(p: CharacterPalette): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(CELL_W * 4, CELL_H * 4);
  const dirs: Dir[] = ['down', 'up', 'left', 'right'];
  dirs.forEach((dir, row) => {
    for (let col = 0; col < 4; col++) {
      drawCell(ctx, col * CELL_W, row * CELL_H, p, { dir, frame: col });
    }
  });
  return c;
}

const POSE_DIR: Record<Pose, Dir> = {
  front: 'down',
  back: 'up',
  left: 'left',
  right: 'right',
  jump: 'down',
  fly: 'down',
  smile: 'down',
  wave: 'down',
  walk: 'down',
  love: 'down',
  wish: 'down',
};

/** Satu pose karakter chibi halus (128x192) untuk photobooth, cutscene, dan potret dialog. */
export function drawPose(
  p: CharacterPalette,
  pose: Pose,
  opts?: { holdPhone?: boolean },
): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(CELL_W, CELL_H);
  drawCell(ctx, 0, 0, p, { dir: POSE_DIR[pose], frame: 0, pose, holdPhone: opts?.holdPhone });
  return c;
}

/** Potret kepala chibi untuk kotak dialog. */
export function portraitDataUrl(p: CharacterPalette, scale = 1, pose: Pose = 'smile'): string {
  const src = drawPose(p, pose);
  const outW = Math.round(CELL_W * Math.min(scale, 2));
  const outH = Math.round(118 * Math.min(scale, 2));
  const { c, ctx } = makeCanvas(outW, outH);
  ctx.drawImage(src, 0, 6, CELL_W, 118, 0, 0, outW, outH);
  return c.toDataURL();
}

/* ------------------------------------------------------------------ */
/* Ayam lucu bergaya ilustrasi halus (64x64 per frame, 2x2 sheet)      */
/* ------------------------------------------------------------------ */
export const CHICK_W = 64;
export const CHICK_H = 64;

export function createChickenSheet(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(CHICK_W * 2, CHICK_H * 2);
  for (let f = 0; f < 2; f++) {
    const { c: t, ctx: g } = makeCanvas(CHICK_W, CHICK_H);
    setStroke(g, 3);

    // Kaki oranye
    g.strokeStyle = '#e58e26';
    g.lineWidth = 3.2;
    g.beginPath();
    if (f === 0) {
      g.moveTo(28, 48); g.lineTo(28, 57); g.lineTo(23, 58);
      g.moveTo(38, 48); g.lineTo(38, 57); g.lineTo(33, 58);
    } else {
      g.moveTo(25, 48); g.lineTo(22, 57); g.lineTo(17, 57);
      g.moveTo(40, 48); g.lineTo(44, 55); g.lineTo(39, 56);
    }
    g.stroke();

    // Ekor lembut & badan putih bulat
    setStroke(g, 3, OUTLINE);
    g.fillStyle = '#fcfaf4';
    g.beginPath();
    g.moveTo(46, 30);
    g.quadraticCurveTo(57, 22, 55, 34);
    g.quadraticCurveTo(56, 46, 42, 49);
    g.quadraticCurveTo(22, 52, 18, 40);
    g.quadraticCurveTo(16, 26, 26, 22);
    g.quadraticCurveTo(36, 20, 46, 30);
    g.closePath();
    g.fill();
    g.stroke();

    // Sayap shading hangat
    g.fillStyle = '#ebe4d8';
    g.beginPath();
    g.ellipse(37, 38, 10, 6, -0.15, 0, Math.PI * 2);
    g.fill();
    setStroke(g, 2.2, '#b8ae9e');
    g.stroke();

    // Kepala bundar
    setStroke(g, 3, OUTLINE);
    g.fillStyle = '#fcfaf4';
    g.beginPath();
    g.arc(23, 25, 11, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Jengger merah & pial
    g.fillStyle = '#d6453a';
    g.beginPath();
    g.arc(20, 14, 4, 0, Math.PI * 2);
    g.arc(25, 13, 4.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(15, 31, 3, 0, Math.PI * 2);
    g.fill();

    // Paruh oranye & mata
    g.fillStyle = '#f2a238';
    g.beginPath();
    g.moveTo(13, 24);
    g.lineTo(7, 27);
    g.lineTo(13, 29);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = OUTLINE;
    g.beginPath();
    g.arc(19, 23, 2.2, 0, Math.PI * 2);
    g.fill();

    // baris 0: menghadap kiri
    ctx.drawImage(t, f * CHICK_W, 0);
    // baris 1: menghadap kanan
    ctx.save();
    ctx.translate(f * CHICK_W + CHICK_W, CHICK_H);
    ctx.scale(-1, 1);
    ctx.drawImage(t, 0, 0);
    ctx.restore();
  }
  return c;
}

/** Tanda seru emas bergaya ilustrasi rapi untuk penanda quest. */
export function createExclaimCanvas(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(48, 72);
  setStroke(ctx, 4.5, OUTLINE);

  // Batang tanda seru
  roundRectPath(ctx, 16, 8, 16, 36, 7);
  ctx.fillStyle = '#f2be52';
  ctx.fill();
  ctx.fillStyle = '#fce39c';
  roundRectPath(ctx, 19, 11, 5, 22, 2.5);
  ctx.fill();
  roundRectPath(ctx, 16, 8, 16, 36, 7);
  ctx.stroke();

  // Titik bawah
  ctx.beginPath();
  ctx.arc(24, 58, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#f2be52';
  ctx.fill();
  ctx.stroke();
  return c;
}
