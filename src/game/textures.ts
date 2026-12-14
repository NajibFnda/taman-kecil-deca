import * as THREE from 'three';

/** Tekstur prosedural bergaya stylized/ilustrasi halus untuk dunia 3D dan sprite chibi. */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Tekstur piksel tajam (NearestFilter). */
export function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Tekstur halus anti-alias (LinearFilter) untuk sprite chibi 2D & permukaan stylized. */
export function smoothTexture(c: HTMLCanvasElement, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  return t;
}

function makeCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, r: () => number) => void, seed = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  draw(ctx, rng(seed));
  return c;
}

export function makeTextures() {
  // Rumput padang segar cerah bergaya storybook (cocok video referensi!)
  const grass = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        ctx.fillStyle = '#56ba33';
        ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 120; i++) {
          ctx.fillStyle = r() > 0.45 ? 'rgba(114, 212, 68, 0.24)' : 'rgba(66, 158, 42, 0.18)';
          ctx.beginPath();
          ctx.ellipse(r() * 128, r() * 128, 7 + r() * 12, 4 + r() * 7, r() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
        // Helai rumput halus tipis menyala hangat
        ctx.strokeStyle = 'rgba(164, 236, 102, 0.42)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 42; i++) {
          const x = r() * 128;
          const y = r() * 128;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (r() - 0.5) * 3.5, y - 4.5 - r() * 3.5);
          ctx.stroke();
        }
      },
      3,
    ),
    true,
  );

  const grassTop = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        ctx.fillStyle = '#5fc339';
        ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 110; i++) {
          ctx.fillStyle = r() > 0.45 ? 'rgba(128, 224, 78, 0.24)' : 'rgba(72, 168, 46, 0.16)';
          ctx.beginPath();
          ctx.ellipse(r() * 128, r() * 128, 8 + r() * 12, 4 + r() * 7, r() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      5,
    ),
    true,
  );

  // Jalan setapak pasir krem-peach hangat halus (persis jalan setapak di video referensi!)
  const path = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        ctx.fillStyle = '#e3cfa9';
        ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 130; i++) {
          ctx.fillStyle = r() > 0.48 ? 'rgba(246, 232, 204, 0.30)' : 'rgba(196, 171, 134, 0.24)';
          ctx.beginPath();
          ctx.ellipse(r() * 128, r() * 128, 5 + r() * 9, 3 + r() * 5, r() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
        // Butiran pasir hangat super lembut
        for (let i = 0; i < 95; i++) {
          ctx.fillStyle = r() > 0.5 ? 'rgba(255, 246, 226, 0.34)' : 'rgba(178, 150, 114, 0.22)';
          ctx.fillRect(r() * 128, r() * 128, 2, 2);
        }
      },
      7,
    ),
    true,
  );

  // Papan kayu hangat dek & jembatan
  const planks = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        const rows = 6;
        const rh = 128 / rows;
        for (let i = 0; i < rows; i++) {
          const shades = ['#be895a', '#b27d4f', '#c69262', '#b68153'];
          ctx.fillStyle = shades[i % shades.length];
          ctx.fillRect(0, i * rh, 128, rh);
          ctx.fillStyle = 'rgba(66, 38, 18, 0.52)';
          ctx.fillRect(0, (i + 1) * rh - 2, 128, 2);
          const sx = 18 + Math.floor(r() * 90);
          ctx.fillRect(sx, i * rh, 2, rh);
          ctx.strokeStyle = 'rgba(255, 230, 194, 0.16)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, i * rh + rh * 0.35);
          ctx.lineTo(128, i * rh + rh * 0.38);
          ctx.stroke();
        }
      },
      11,
    ),
    true,
  );

  // Lantai kayu madu hangat ruang tamu (cocok frame interior video referensi!)
  const floor = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        const rows = 5;
        const rh = 128 / rows;
        for (let i = 0; i < rows; i++) {
          const shades = ['#ca8d54', '#c2844c', '#d1955c', '#c58850'];
          ctx.fillStyle = shades[i % shades.length];
          ctx.fillRect(0, i * rh, 128, rh);
          ctx.fillStyle = 'rgba(90, 50, 24, 0.48)';
          ctx.fillRect(0, (i + 1) * rh - 1.8, 128, 1.8);
          const sx = ((i * 47 + 22) % 104) + 12;
          ctx.fillRect(sx, i * rh, 1.8, rh);
          for (let g = 0; g < 3; g++) {
            ctx.fillStyle = 'rgba(255, 236, 202, 0.13)';
            ctx.fillRect(0, i * rh + 4 + r() * (rh - 8), 128, 1.5);
          }
        }
      },
      13,
    ),
    true,
  );

  // Air sungai biru-toska cerah jernih (persis sungai di video referensi!)
  const water = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        ctx.fillStyle = '#65d0c5';
        ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 36; i++) {
          ctx.fillStyle = r() > 0.45 ? 'rgba(142, 235, 224, 0.34)' : 'rgba(72, 182, 174, 0.28)';
          ctx.beginPath();
          ctx.ellipse(r() * 128, r() * 128, 16 + r() * 18, 2.5 + r() * 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(240, 255, 252, 0.72)';
        for (let i = 0; i < 14; i++) {
          ctx.fillRect(r() * 112, r() * 124, 11 + r() * 13, 2);
        }
      },
      17,
    ),
    true,
  );

  // Genteng atap hijau-lumut storybook (serasi dengan model rumah Blender!)
  const roof = smoothTexture(
    makeCanvas(128, 128, (ctx) => {
      const rows = 6;
      const rh = 128 / rows;
      for (let row = 0; row < rows; row++) {
        ctx.fillStyle = row % 2 ? '#3d5e2f' : '#466b35';
        ctx.fillRect(0, row * rh, 128, rh);
        ctx.fillStyle = '#29401f';
        ctx.fillRect(0, (row + 1) * rh - 2.2, 128, 2.2);
        ctx.fillStyle = 'rgba(178, 218, 132, 0.16)';
        ctx.fillRect(0, row * rh, 128, 2);
        const off = row % 2 ? 16 : 0;
        ctx.fillStyle = 'rgba(32, 50, 24, 0.42)';
        for (let x = off; x < 128; x += 32) {
          ctx.fillRect(x, row * rh, 2, rh);
        }
      }
    }),
    true,
  );

  // Dinding plester putih krem gading bersih hangat
  const plaster = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        ctx.fillStyle = '#f2ece0';
        ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 90; i++) {
          ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(212,202,184,0.14)';
          ctx.beginPath();
          ctx.ellipse(r() * 128, r() * 128, 6 + r() * 8, 4 + r() * 6, r() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      19,
    ),
    true,
  );

  // Batu papan dinding penahan & anak tangga hangat (layered flagstone persis video referensi!)
  const stone = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        ctx.fillStyle = '#5a534b';
        ctx.fillRect(0, 0, 128, 128);
        const rows = 6;
        const rh = 128 / rows;
        for (let row = 0; row < rows; row++) {
          const off = row % 2 ? 22 : 0;
          for (let x = -off; x < 128; x += 48) {
            const shades = ['#b8b0a3', '#aea699', '#c1b9ac', '#a59d90'];
            ctx.fillStyle = shades[Math.floor(r() * shades.length)];
            ctx.fillRect(x + 1.5, row * rh + 1.5, 45, rh - 3);
            ctx.fillStyle = 'rgba(245, 240, 232, 0.28)';
            ctx.fillRect(x + 1.5, row * rh + 1.5, 45, 2.5);
          }
        }
      },
      23,
    ),
    true,
  );

  // Bata terakota hangat perapian ruang tamu (cocok interior video referensi!)
  const brick = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        ctx.fillStyle = '#6c4938';
        ctx.fillRect(0, 0, 128, 128);
        const shades = ['#be724e', '#b06442', '#c97e59', '#a55b3b'];
        for (let row = 0; row < 8; row++) {
          const off = row % 2 ? 16 : 0;
          for (let x = -off; x < 128; x += 32) {
            ctx.fillStyle = shades[Math.floor(r() * shades.length)];
            ctx.fillRect(x + 1.5, row * 16 + 1.5, 29, 13);
            ctx.fillStyle = 'rgba(255, 224, 194, 0.16)';
            ctx.fillRect(x + 1.5, row * 16 + 1.5, 29, 2);
          }
        }
      },
      31,
    ),
    true,
  );

  // Dinding interior krem gading bersih lembut (gaya dollhouse video referensi!)
  const wallpaper = smoothTexture(
    makeCanvas(
      128,
      128,
      (ctx, r) => {
        ctx.fillStyle = '#f2ebdc';
        ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = r() > 0.5 ? 'rgba(255, 252, 244, 0.22)' : 'rgba(218, 206, 184, 0.14)';
          ctx.beginPath();
          ctx.ellipse(r() * 128, r() * 128, 8 + r() * 10, 5 + r() * 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      37,
    ),
    true,
  );

  // Dinding kamar tidur sage lembut & aksen titik keemasan hangat
  const bedroomWallpaper = smoothTexture(
    makeCanvas(128, 128, (ctx) => {
      ctx.fillStyle = '#e7ede4';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = 'rgba(176, 196, 172, 0.32)';
      for (let x = 0; x < 128; x += 16) ctx.fillRect(x, 0, 4, 128);
      ctx.fillStyle = 'rgba(225, 196, 158, 0.38)';
      for (let y = 16; y < 128; y += 32) {
        for (let x = 8; x < 128; x += 32) {
          ctx.beginPath();
          ctx.arc(x, y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }),
    true,
  );

  // Karpet kamar tidur pastel sage-krem hangat
  const bedroomRug = smoothTexture(
    makeCanvas(256, 176, (ctx) => {
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(0, 0, 256, 176);
      ctx.fillStyle = '#89a894';
      ctx.fillRect(10, 8, 236, 160);
      ctx.fillStyle = '#f7f2e8';
      ctx.fillRect(20, 18, 216, 140);
      ctx.fillStyle = '#dfb89d';
      ctx.fillRect(28, 26, 200, 124);
      ctx.strokeStyle = '#f7f2e8';
      ctx.lineWidth = 2;
      ctx.strokeRect(38, 36, 180, 104);
      // Motif bintang & hati lembut di karpet kamar
      ctx.fillStyle = '#fbf6ee';
      for (let gx = 58; gx <= 198; gx += 35) {
        for (let gy = 56; gy <= 122; gy += 32) {
          ctx.beginPath();
          ctx.moveTo(gx, gy - 6);
          ctx.lineTo(gx + 5, gy);
          ctx.lineTo(gx, gy + 6);
          ctx.lineTo(gx - 5, gy);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.fillStyle = '#dcd2c2';
      for (let y = 10; y < 166; y += 6) {
        ctx.fillRect(0, y, 8, 2);
        ctx.fillRect(248, y, 8, 2);
      }
    }),
    false,
  );

  // Gambar krayon Naca: Mama Deca, Papa Nanda, Naca & Mochi di taman
  const nacaDrawing = smoothTexture(
    makeCanvas(160, 112, (ctx) => {
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(0, 0, 160, 112);
      // Langit & rumput krayon
      ctx.fillStyle = '#c8e7f7';
      ctx.fillRect(8, 8, 144, 62);
      ctx.fillStyle = '#8bc47a';
      ctx.fillRect(8, 70, 144, 34);
      // Matahari tersenyum
      ctx.fillStyle = '#f7cf54';
      ctx.beginPath();
      ctx.arc(132, 26, 11, 0, Math.PI * 2);
      ctx.fill();
      // Figur kecil: Mama (hijab krem), Naca (hijab pink), Papa (baju sage), Mochi (oranye)
      const drawStick = (x: number, y: number, h: number, body: string, headTop: string) => {
        ctx.fillStyle = body;
        ctx.fillRect(x - 6, y - h + 14, 12, h - 18);
        ctx.fillStyle = '#f7d7c0';
        ctx.beginPath();
        ctx.arc(x, y - h + 9, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = headTop;
        ctx.beginPath();
        ctx.arc(x, y - h + 7, 7.5, Math.PI, Math.PI * 2);
        ctx.fill();
      };
      drawStick(44, 86, 36, '#7da38a', '#f2ece1');
      drawStick(72, 86, 25, '#a8c6a2', '#f2c8d2');
      drawStick(100, 86, 38, '#6a8f6f', '#382b24');
      // Mochi mungil
      ctx.fillStyle = '#e89b4f';
      ctx.beginPath();
      ctx.arc(124, 83, 5, 0, Math.PI * 2);
      ctx.fill();
      // Hati merah mungil di atas keluarga
      ctx.fillStyle = '#e05a6d';
      ctx.beginPath();
      ctx.arc(70, 34, 4, 0, Math.PI * 2);
      ctx.arc(76, 34, 4, 0, Math.PI * 2);
      ctx.lineTo(73, 42);
      ctx.closePath();
      ctx.fill();
    }),
    false,
  );

  // Lukisan dinding pemandangan malam berbintang hangat
  const bedroomArt = smoothTexture(
    makeCanvas(160, 112, (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 112);
      grad.addColorStop(0, '#2a3c63');
      grad.addColorStop(0.65, '#6a7ca8');
      grad.addColorStop(1, '#e8b38c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 160, 112);
      // Bulan sabit & bintang
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(122, 28, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f426a';
      ctx.beginPath();
      ctx.arc(127, 25, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8dc';
      for (const [sx, sy] of [[28, 22], [54, 18], [84, 30], [42, 42], [96, 16], [142, 48]]) {
        ctx.fillRect(sx, sy, 3, 3);
      }
      // Bukit hijau gelap di bawah
      ctx.fillStyle = '#2d4b3b';
      ctx.beginPath();
      ctx.moveTo(0, 112);
      ctx.quadraticCurveTo(45, 68, 95, 88);
      ctx.quadraticCurveTo(132, 74, 160, 84);
      ctx.lineTo(160, 112);
      ctx.closePath();
      ctx.fill();
    }),
    false,
  );

  // Papan nama kayu pintu kamar di dalam rumah
  const roomPlaque = smoothTexture(
    makeCanvas(192, 64, (ctx) => {
      ctx.fillStyle = '#472c1c';
      ctx.fillRect(0, 0, 192, 64);
      ctx.fillStyle = '#f5ead6';
      ctx.fillRect(6, 6, 180, 52);
      ctx.strokeStyle = '#b5452f';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, 172, 44);
      ctx.fillStyle = '#3b2416';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KAMAR TIDUR', 96, 33);
    }),
    false,
  );

  // Tikar piknik kotak-kotak gingham pastel pink-krem hangat
  const picnicBlanket = smoothTexture(
    makeCanvas(192, 160, (ctx) => {
      ctx.fillStyle = '#fff9f2';
      ctx.fillRect(0, 0, 192, 160);
      const cell = 16;
      for (let y = 8; y < 152; y += cell) {
        for (let x = 8; x < 184; x += cell) {
          const r = Math.floor((y - 8) / cell);
          const c = Math.floor((x - 8) / cell);
          if (r % 2 === 0 && c % 2 === 0) ctx.fillStyle = '#f2a4be';
          else if (r % 2 === 0 || c % 2 === 0) ctx.fillStyle = '#f9d6e2';
          else ctx.fillStyle = '#fffaf3';
          ctx.fillRect(x, y, cell, cell);
        }
      }
      ctx.strokeStyle = '#d97a9b';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, 176, 144);
    }),
    false,
  );

  // Kartu polaroid contoh untuk dinding kamar sebelum Deca foto di Photobooth
  const polaroidPlaceholder = smoothTexture(
    makeCanvas(128, 176, (ctx) => {
      ctx.fillStyle = '#faf5ea';
      ctx.fillRect(0, 0, 128, 176);
      ctx.strokeStyle = '#d8cbb4';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 124, 172);
      const g = ctx.createLinearGradient(0, 12, 0, 134);
      g.addColorStop(0, '#ffd4e8');
      g.addColorStop(1, '#fff3da');
      ctx.fillStyle = g;
      ctx.fillRect(12, 12, 104, 118);
      // Hati mungil di tengah polaroid
      ctx.fillStyle = '#e06284';
      ctx.beginPath();
      ctx.arc(56, 66, 10, 0, Math.PI * 2);
      ctx.arc(72, 66, 10, 0, Math.PI * 2);
      ctx.lineTo(64, 86);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6e5a4b';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PHOTOBOOTH', 64, 152);
    }),
    false,
  );

  // Karpet motif geometris terakota-teal berumbai halus
  const rug = smoothTexture(
    makeCanvas(256, 176, (ctx) => {
      // Latar transparan / pinggir rumbai krem
      ctx.fillStyle = '#f3ece0';
      ctx.fillRect(0, 0, 256, 176);
      // Bingkai teal lembut
      ctx.fillStyle = '#6ba3a4';
      ctx.fillRect(10, 8, 236, 160);
      // Bingkai putih krem dalam
      ctx.fillStyle = '#f4ede1';
      ctx.fillRect(20, 18, 216, 140);
      // Bidang terakota hangat
      ctx.fillStyle = '#c88062';
      ctx.fillRect(28, 26, 200, 124);
      // Garis dalam krem
      ctx.strokeStyle = '#f4ede1';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 34, 184, 108);
      // Pola belah ketupat mungil berulang
      ctx.fillStyle = '#f7efe2';
      for (let gx = 52; gx <= 204; gx += 25) {
        for (let gy = 50; gy <= 126; gy += 25) {
          ctx.beginPath();
          ctx.moveTo(gx, gy - 6);
          ctx.lineTo(gx + 6, gy);
          ctx.lineTo(gx, gy + 6);
          ctx.lineTo(gx - 6, gy);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#b16549';
          ctx.beginPath();
          ctx.arc(gx, gy, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f7efe2';
        }
      }
      // Garis rumbai di tepi kiri & kanan
      ctx.fillStyle = '#d8cebe';
      for (let y = 10; y < 166; y += 6) {
        ctx.fillRect(0, y, 8, 2);
        ctx.fillRect(248, y, 8, 2);
      }
    }),
    false,
  );

  // Kanopi garis merah-putih gerai buah
  const awning = smoothTexture(
    makeCanvas(64, 16, (ctx) => {
      for (let x = 0; x < 64; x += 16) {
        ctx.fillStyle = '#c24a3a';
        ctx.fillRect(x, 0, 8, 16);
        ctx.fillStyle = '#faf5ea';
        ctx.fillRect(x + 8, 0, 8, 16);
      }
    }),
    true,
  );

  // Kanopi garis hijau-putih kabinet arcade (seperti di video)
  const arcadeAwning = smoothTexture(
    makeCanvas(64, 16, (ctx) => {
      for (let x = 0; x < 64; x += 16) {
        ctx.fillStyle = '#385e47';
        ctx.fillRect(x, 0, 8, 16);
        ctx.fillStyle = '#f6f3ea';
        ctx.fillRect(x + 8, 0, 8, 16);
      }
    }),
    true,
  );

  // Layar mesin arcade gelap dengan tetris berkilau
  const arcadeScreen = smoothTexture(
    makeCanvas(96, 120, (ctx) => {
      ctx.fillStyle = '#101822';
      ctx.fillRect(0, 0, 96, 120);
      ctx.fillStyle = '#f2be52';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ARCADE PLAY', 48, 20);
      ctx.fillStyle = '#c8d6e5';
      ctx.font = '8px monospace';
      ctx.fillText('TETRIS', 48, 34);
      const blocks: [number, number, string][] = [
        [2, 9, '#e9574f'], [3, 9, '#e9574f'], [4, 9, '#e9574f'], [3, 8, '#e9574f'],
        [6, 9, '#4fc1e9'], [7, 9, '#4fc1e9'], [8, 9, '#4fc1e9'], [9, 9, '#4fc1e9'],
        [1, 10, '#f4d35e'], [2, 10, '#f4d35e'], [1, 9, '#f4d35e'], [2, 9, '#f4d35e'],
        [4, 10, '#8cd867'], [5, 10, '#8cd867'], [5, 9, '#8cd867'], [6, 10, '#8cd867'],
        [8, 10, '#b07cf4'], [9, 10, '#b07cf4'], [9, 8, '#b07cf4'],
        [4, 5, '#f29b4b'], [5, 5, '#f29b4b'], [5, 6, '#f29b4b'], [6, 6, '#f29b4b'],
      ];
      for (const [bx, by, col] of blocks) {
        ctx.fillStyle = col;
        ctx.fillRect(8 + bx * 8, 22 + by * 8, 7, 7);
      }
    }),
    false,
  );

  // Layar laptop ruang tamu
  const laptopScreen = smoothTexture(
    makeCanvas(96, 64, (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, '#78c3eb');
      grad.addColorStop(0.65, '#c9eaf7');
      grad.addColorStop(0.65, '#68b554');
      grad.addColorStop(1, '#4c9340');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 96, 64);
      ctx.fillStyle = '#fcf9f2';
      ctx.fillRect(14, 10, 68, 38);
      ctx.strokeStyle = '#2b2118';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 10, 68, 38);
      ctx.fillStyle = '#e05a6d';
      ctx.beginPath();
      ctx.arc(44, 27, 5, 0, Math.PI * 2);
      ctx.arc(52, 27, 5, 0, Math.PI * 2);
      ctx.lineTo(48, 37);
      ctx.closePath();
      ctx.fill();
    }),
    false,
  );

  // Papan nama "MAIN & FOTO" di tepi dek kayu
  const signPlaque = smoothTexture(
    makeCanvas(160, 64, (ctx) => {
      ctx.fillStyle = '#23201e';
      ctx.fillRect(0, 0, 160, 64);
      ctx.strokeStyle = '#f3ece0';
      ctx.lineWidth = 3;
      ctx.strokeRect(5, 5, 150, 54);
      ctx.fillStyle = '#f6f0e4';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MAIN & FOTO', 80, 32);
      ctx.fillStyle = '#d4c39a';
      ctx.font = '10px sans-serif';
      ctx.fillText('Arcade & Sudut Kenangan', 80, 49);
    }),
    false,
  );

  // Rak buku penuh beraneka warna dengan pita emas di punggung buku
  const books = smoothTexture(
    makeCanvas(
      128,
      48,
      (ctx, r) => {
        ctx.fillStyle = '#332015';
        ctx.fillRect(0, 0, 128, 48);
        const colors = ['#9e3b33', '#3b5c78', '#486b4a', '#c9973b', '#6d4c7a', '#d8c5a3', '#354b5e', '#b55c42'];
        let x = 2;
        while (x < 124) {
          const w = 6 + Math.floor(r() * 6);
          const h = 30 + Math.floor(r() * 14);
          const col = colors[Math.floor(r() * colors.length)];
          ctx.fillStyle = col;
          ctx.fillRect(x, 48 - h, w, h);
          // Garis highlight & pita emas kecil
          ctx.fillStyle = 'rgba(255, 240, 190, 0.6)';
          ctx.fillRect(x + 1, 48 - h + 6, w - 2, 2);
          ctx.fillRect(x + 1, 48 - 8, w - 2, 1.5);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(x + w - 1, 48 - h, 1, h);
          x += w + (r() > 0.8 ? 2 : 1);
        }
      },
      29,
    ),
    false,
  );

  // Api perapian hangat
  const fire = smoothTexture(
    makeCanvas(64, 64, (ctx) => {
      ctx.fillStyle = '#e85b28';
      ctx.beginPath();
      ctx.moveTo(14, 60);
      ctx.quadraticCurveTo(10, 30, 32, 8);
      ctx.quadraticCurveTo(54, 30, 50, 60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5a13b';
      ctx.beginPath();
      ctx.moveTo(20, 60);
      ctx.quadraticCurveTo(18, 38, 32, 20);
      ctx.quadraticCurveTo(46, 38, 44, 60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fce38a';
      ctx.beginPath();
      ctx.moveTo(26, 60);
      ctx.quadraticCurveTo(26, 46, 32, 34);
      ctx.quadraticCurveTo(38, 46, 38, 60);
      ctx.closePath();
      ctx.fill();
    }),
    false,
  );

  return {
    grass,
    grassTop,
    path,
    planks,
    floor,
    water,
    roof,
    plaster,
    stone,
    brick,
    wallpaper,
    bedroomWallpaper,
    rug,
    bedroomRug,
    nacaDrawing,
    bedroomArt,
    roomPlaque,
    picnicBlanket,
    polaroidPlaceholder,
    awning,
    arcadeAwning,
    arcadeScreen,
    laptopScreen,
    signPlaque,
    books,
    fire,
  };
}

export type Textures = ReturnType<typeof makeTextures>;

/** Tekstur dengan pengulangan khusus (clone agar repeat tidak saling menimpa). */
export function repeated(t: THREE.Texture, x: number, y: number) {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
}
