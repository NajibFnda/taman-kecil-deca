/**
 * Ilustrasi contoh buatan kode untuk album foto.
 * Dipakai saat `photo.src` kosong atau gagal dimuat.
 * Selalu diberi pita "FOTO CONTOH" supaya tidak tertukar dengan foto asli.
 */

const W = 480;
const H = 360;

const C = {
  ink: '#2b2118',
  inkSoft: '#5a4636',
  parchment: '#f6ecd6',
  parchmentDeep: '#efe0bf',
  terracotta: '#b5452f',
  terracottaDark: '#8f3322',
  sage: '#5c7e50',
  sageLight: '#a9c49a',
  gold: '#e8b04a',
  pink: '#f4b8c1',
  night: '#1b1830',
  sky: '#b9dcef',
  white: '#fff8ec',
};

const r = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;

/** Bukit bertangga ala piksel: deretan kolom dengan tinggi mengikuti fungsi. */
function steppedHill(baseY: number, amp: number, freq: number, phase: number, fill: string, step = 16) {
  let out = '';
  for (let x = 0; x < W; x += step) {
    const h = Math.round((amp * (Math.sin(x * freq + phase) + 1)) / 2 / 4) * 4;
    const top = baseY - h;
    out += r(x, top, step, H - top, fill);
  }
  return out;
}

/** Matahari piksel bulat dari tumpukan persegi. */
function pixelSun(cx: number, cy: number, rad: number, fill: string) {
  let out = '';
  const s = 8;
  for (let y = -rad; y < rad; y += s) {
    for (let x = -rad; x < rad; x += s) {
      if ((x + s / 2) ** 2 + (y + s / 2) ** 2 <= rad * rad) out += r(cx + x, cy + y, s, s, fill);
    }
  }
  return out;
}

function cloud(x: number, y: number, fill = C.white) {
  return r(x + 16, y, 40, 8, fill) + r(x + 8, y + 8, 64, 8, fill) + r(x, y + 16, 88, 12, fill);
}

function sunriseHills() {
  return (
    r(0, 0, W, 90, '#f7d9a8') +
    r(0, 90, W, 60, '#f6c88f') +
    r(0, 150, W, 60, '#f2b37a') +
    pixelSun(240, 196, 48, C.gold) +
    cloud(60, 50) +
    cloud(330, 80) +
    steppedHill(250, 70, 0.012, 1, C.sageLight) +
    steppedHill(290, 60, 0.018, 3, C.sage) +
    r(0, 312, W, 48, '#4a6a40') +
    r(120, 300, 8, 12, C.inkSoft) +
    r(108, 276, 32, 24, '#3f5c36') +
    r(360, 296, 8, 16, C.inkSoft) +
    r(348, 272, 32, 24, '#3f5c36')
  );
}

function coffeeCup() {
  let steam = '';
  for (let i = 0; i < 3; i++) {
    const x = 196 + i * 36;
    steam += r(x, 92, 8, 16, C.white, ' opacity="0.8"') + r(x + 8, 76, 8, 16, C.white, ' opacity="0.8"') + r(x, 60, 8, 16, C.white, ' opacity="0.8"');
  }
  return (
    r(0, 0, W, H, '#e9cfa4') +
    r(0, 0, W, 8, '#dcbd8c') +
    r(32, 32, 120, 96, C.sky) +
    r(32, 32, 120, 4, C.ink) +
    r(32, 124, 120, 4, C.ink) +
    r(32, 32, 4, 96, C.ink) +
    r(148, 32, 4, 96, C.ink) +
    r(88, 32, 4, 96, C.ink) +
    r(0, 232, W, 128, C.inkSoft) +
    r(0, 232, W, 8, '#6d5644') +
    r(100, 236, 280, 12, '#d8c3a0') +
    steam +
    r(160, 128, 160, 104, C.white) +
    r(160, 128, 160, 8, C.ink) +
    r(152, 128, 8, 104, C.ink) +
    r(320, 128, 8, 104, C.ink) +
    r(160, 224, 160, 8, C.ink) +
    r(168, 136, 144, 20, '#6b3d23') +
    r(328, 152, 32, 8, C.ink) +
    r(352, 160, 8, 40, C.ink) +
    r(328, 192, 32, 8, C.ink) +
    r(200, 176, 16, 16, C.pink) +
    r(216, 168, 16, 16, C.pink) +
    r(232, 176, 16, 16, C.pink) +
    r(208, 192, 32, 8, C.pink) +
    r(216, 200, 16, 8, C.pink) +
    r(368, 248, 64, 40, C.terracotta) +
    r(368, 248, 64, 6, C.terracottaDark)
  );
}

function rainyStreet() {
  let rain = '';
  for (let i = 0; i < 46; i++) {
    const x = (i * 97) % W;
    const y = (i * 53) % 300;
    rain += r(x, y, 4, 16, '#9fb8c9');
  }
  let windows = '';
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      windows += r(24 + i * 30, 70 + j * 44, 16, 22, (i + j) % 2 ? C.gold : '#4c4566');
      windows += r(340 + i * 30, 90 + j * 44, 16, 22, (i + j) % 3 ? '#4c4566' : C.gold);
    }
  }
  return (
    r(0, 0, W, H, '#5b6a82') +
    r(8, 50, 136, 230, '#3b3a52') +
    r(328, 70, 144, 210, '#3b3a52') +
    windows +
    r(0, 280, W, 80, '#4a4f60') +
    r(0, 280, W, 6, '#6b7186') +
    r(60, 316, 72, 6, '#7c8aa3', ' opacity="0.7"') +
    r(300, 330, 96, 6, '#7c8aa3', ' opacity="0.7"') +
    rain +
    r(200, 156, 80, 8, C.terracotta) +
    r(184, 164, 112, 8, C.terracotta) +
    r(176, 172, 128, 12, C.terracotta) +
    r(176, 184, 128, 4, C.terracottaDark) +
    r(238, 188, 4, 60, C.ink) +
    r(242, 244, 8, 4, C.ink) +
    r(208, 196, 24, 24, '#f1c9a5') +
    r(204, 192, 32, 8, C.ink) +
    r(204, 220, 32, 48, C.sage) +
    r(208, 268, 8, 16, C.ink) +
    r(224, 268, 8, 16, C.ink) +
    r(252, 196, 24, 24, '#e6b892') +
    r(248, 192, 32, 10, C.inkSoft) +
    r(248, 220, 32, 48, C.pink) +
    r(252, 268, 8, 16, C.ink) +
    r(268, 268, 8, 16, C.ink)
  );
}

function sunsetSea() {
  let waves = '';
  for (let i = 0; i < 9; i++) {
    const y = 224 + i * 12;
    const off = (i * 37) % 60;
    for (let x = -off; x < W; x += 80) waves += r(x, y, 32, 4, i % 2 ? '#e79a7a' : '#f3c27a', ' opacity="0.8"');
  }
  return (
    r(0, 0, W, 60, '#6a4d7a') +
    r(0, 60, W, 50, '#a2577a') +
    r(0, 110, W, 50, '#d9736a') +
    r(0, 160, W, 56, '#f09a6a') +
    pixelSun(240, 216, 56, C.gold) +
    r(0, 216, W, 144, '#3b4e78') +
    waves +
    r(204, 228, 72, 4, C.gold, ' opacity="0.9"') +
    r(216, 244, 48, 4, C.gold, ' opacity="0.8"') +
    r(228, 260, 24, 4, C.gold, ' opacity="0.7"') +
    r(0, 312, W, 48, '#d9b98a') +
    r(0, 312, W, 4, '#c4a272') +
    r(80, 64, 16, 4, C.ink) +
    r(96, 60, 8, 4, C.ink) +
    r(104, 64, 16, 4, C.ink) +
    r(360, 92, 12, 4, C.ink) +
    r(372, 88, 6, 4, C.ink) +
    r(378, 92, 12, 4, C.ink)
  );
}

function picnic() {
  let blanket = '';
  const s = 24;
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 12; x++) {
      blanket += r(96 + x * s, 210 + y * s, s, s, (x + y) % 2 ? C.terracotta : C.white);
    }
  }
  let flowers = '';
  for (let i = 0; i < 14; i++) {
    const x = (i * 131 + 20) % 460;
    const y = 180 + ((i * 47) % 160);
    if (y > 200 && x > 84 && x < 396) continue;
    flowers += r(x, y, 8, 8, i % 2 ? C.pink : C.gold) + r(x, y + 8, 4, 8, C.sage);
  }
  return (
    r(0, 0, W, 170, C.sky) +
    pixelSun(400, 56, 32, C.gold) +
    cloud(40, 40) +
    cloud(220, 70) +
    r(0, 150, W, 20, C.sageLight) +
    r(0, 170, W, 190, '#86ab72') +
    flowers +
    blanket +
    r(160, 228, 72, 40, '#c08a52') +
    r(160, 228, 72, 8, '#8f6236') +
    r(176, 212, 40, 6, '#8f6236') +
    r(176, 212, 6, 18, '#8f6236') +
    r(210, 212, 6, 18, '#8f6236') +
    r(268, 236, 40, 24, '#d9a35a') +
    r(268, 236, 40, 6, '#5a3a1e') +
    r(320, 220, 12, 40, '#7cae6a') +
    r(322, 212, 8, 8, '#7cae6a') +
    r(340, 248, 20, 16, C.pink) +
    r(344, 244, 12, 4, C.terracotta)
  );
}

function gardenNight() {
  let dots = '';
  for (let i = 0; i < 30; i++) {
    const x = (i * 149) % W;
    const y = (i * 61) % 170;
    dots += r(x, y, 4, 4, C.white, ' opacity="0.8"');
  }
  let fireflies = '';
  for (let i = 0; i < 10; i++) {
    fireflies += r((i * 83 + 40) % 440, 200 + ((i * 29) % 90), 6, 6, C.gold);
  }
  return (
    r(0, 0, W, H, C.night) +
    r(0, 120, W, 80, '#2a2548') +
    dots +
    pixelSun(380, 70, 28, '#f3e6b8') +
    r(372, 52, 12, 12, '#d9cb9c') +
    steppedHill(230, 40, 0.02, 2, '#26402a') +
    r(0, 290, W, 70, '#1c3020') +
    r(96, 180, 8, 110, C.inkSoft) +
    r(84, 168, 32, 16, C.gold) +
    r(80, 164, 40, 4, C.ink) +
    fireflies
  );
}

const SCENES = [sunriseHills, coffeeCup, rainyStreet, sunsetSea, picnic, gardenNight];

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function placeholderPhoto(index: number, title: string): string {
  const n = SCENES.length;
  const scene = SCENES[((index % n) + n) % n]();
  const label = esc(title.length > 28 ? `${title.slice(0, 27)}...` : title);
  const labelW = Math.min(W - 24, 24 + label.length * 9);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" shape-rendering="crispEdges">` +
    scene +
    // label judul di pojok kiri atas
    r(12, 12, labelW, 26, C.parchment, ` stroke="${C.ink}" stroke-width="3"`) +
    `<text x="24" y="30" font-family="monospace" font-size="14" font-weight="bold" fill="${C.ink}">${label}</text>` +
    // pita penanda foto contoh
    r(0, H - 30, W, 30, C.ink) +
    r(0, H - 30, W, 3, C.gold) +
    `<text x="${W / 2}" y="${H - 10}" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="${C.parchment}" letter-spacing="1">FOTO CONTOH • ganti di giftConfig.ts</text>` +
    `</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
