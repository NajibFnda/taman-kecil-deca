import * as THREE from 'three';
import { sfx } from '../audio/sfx';
import { giftConfig } from '../config/giftConfig';
import type { Portrait, TimeOfDay, WeatherMode } from '../state/gameStore';
import { EmoteBubbleManager } from './emoteBubbles';
import { placeModel } from './modelLoader';
import { createCharacterSheet, createChickenSheet, createExclaimCanvas } from './pixelSprites';
import { loadSpriteTextureInto } from './spriteAssets';
import { repeated, smoothTexture, type Textures } from './textures';
import { box, boxAt, type Collider, type Interactable, type World } from './types';

function makeSprite(canvas: HTMLCanvasElement, cols: number, rows: number, w: number, h: number) {
  const tex = smoothTexture(canvas, false);
  tex.repeat.set(1 / cols, 1 / rows);
  tex.offset.set(0, 1 - 1 / rows);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.12 });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(w, h, 1);
  return { sprite, tex };
}

function setSpriteCell(tex: THREE.CanvasTexture, col: number, row: number, cols: number, rows: number) {
  tex.offset.set(col / cols, 1 - (row + 1) / rows);
}

const NATURE_RECOLOR: Record<string, string> = {
  leafsGreen: '#3b8338',
  leafsDark: '#2b662c',
  grass: '#458e40',
  woodBark: '#5c3c27',
  wood: '#885935',
  stone: '#9a9fa8',
  stoneDark: '#6c727c',
  colorRed: '#e87484',
  colorYellow: '#f7d55e',
  colorPurple: '#fbf8f0',
};

const FENCE_WHITE: Record<string, string> = {
  wood: '#f4efe6',
};

interface Chicken {
  sprite: THREE.Sprite;
  tex: THREE.CanvasTexture;
  pos: THREE.Vector3;
  target: THREE.Vector3;
  wait: number;
  anim: number;
  hopTimer: number;
  facingRight: boolean;
  home: { x: number; z: number; r: number };
}

interface OutdoorCat {
  id: 'cat_asep' | 'cat_ucup';
  sprite: THREE.Sprite;
  tex: THREE.CanvasTexture;
  shadow: THREE.Mesh;
  pos: THREE.Vector3;
  target: THREE.Vector3;
  baseY: number;
  nodes: { x: number; z: number; neighbors: number[]; napSpot?: boolean }[];
  nodeIdx: number;
  nextIdx: number;
  wait: number;
  mode: 'walk' | 'sit' | 'sleep';
  facingRight: boolean;
  anim: number;
  hopTimer: number;
  shelter: { x: number; y: number; z: number; faceRight: boolean };
  wasSheltering: boolean;
  getPetSeq: () => number;
  lastPetSeq: number;
}

function makeWoodSignTexture(label: string, accent = '#b5452f'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#f5ead6';
  ctx.fillRect(8, 8, 240, 80);
  ctx.fillStyle = accent;
  ctx.fillRect(14, 14, 228, 10);
  ctx.fillRect(14, 72, 228, 10);
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 49);
  return smoothTexture(c, false);
}

interface FireworkRocket {
  delay: number;
  launched: boolean;
  x: number;
  y: number;
  z: number;
  targetY: number;
  vy: number;
  color: THREE.Color;
  mesh: THREE.Sprite;
}

interface FireworkBurst {
  points: THREE.Points;
  velocities: Float32Array;
  age: number;
  duration: number;
}

interface GardenButterfly {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  angle: number;
  speed: number;
  radius: number;
  baseY: number;
  phase: number;
}

interface FloatingPetal {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  age: number;
  duration: number;
}

interface SkyLantern {
  group: THREE.Group;
  mat: THREE.MeshStandardMaterial;
  delay: number;
  launched: boolean;
  x: number;
  y: number;
  z: number;
  vy: number;
  driftX: number;
  driftZ: number;
  phase: number;
  age: number;
  duration: number;
}

/**
 * Taman Kecil 2.5D Luas (area jelajah 41x44m di tengah lembah hutan 88x92m):
 * - Zona 1 (Selatan): Gerbang taman bunga, kotak surat, area api unggun piknik (timur), sudut gerobak bunga (barat)
 * - Zona 2 (Sungai): Sungai biru mengalir panjang + jembatan kayu bundar + teratai & batu sungai
 * - Zona 3 (Alun-Alun Tengah): Dek kayu "MAIN & FOTO" menyatu (Arcade + Studio Photobooth di barat) & Pasar Gerai Buah Bu Sari (timur)
 * - Zona 4 (Teras Pondok Atas): Tangga batu berpegangan, pondok hangat, taman air mancur (timur), kebun kincir angin berputar (barat)
 */
export function buildGardenWorld(
  tex: Textures,
  getStep: () => number,
  getHasKey: () => boolean,
  getTimeOfDay: () => TimeOfDay,
  getWeather: () => WeatherMode,
  getFountainSeq: () => number,
  getFlowerPetalSeq: () => number,
  getRidingSwing: () => boolean,
  getSittingPicnic: () => boolean,
  getLanternSeq: () => number,
  getFireworkSeq: () => number,
  getChickenPetSeq: () => number,
  getAsepPetSeq: () => number,
  getUcupPetSeq: () => number,
  getDialoguePortrait: () => Portrait | null,
): World {
  const scene = new THREE.Scene();
  const bgColor = new THREE.Color('#b6dcf0');
  scene.background = bgColor;
  const fog = new THREE.Fog('#b6dcf0', 46, 86);
  scene.fog = fog;

  const ATMOSPHERE: Record<
    TimeOfDay,
    {
      sky: THREE.Color;
      hemiSky: THREE.Color;
      hemiGround: THREE.Color;
      hemiInt: number;
      sunCol: THREE.Color;
      sunInt: number;
      sunOff: [number, number, number];
      lampInt: number;
      bulbGlow: number;
      windowGlow: number;
      campInt: number;
      fireflyAlpha: number;
    }
  > = {
    day: {
      sky: new THREE.Color('#b6dcf0'),
      hemiSky: new THREE.Color('#fffbf0'),
      hemiGround: new THREE.Color('#4f8246'),
      hemiInt: 0.96,
      sunCol: new THREE.Color('#fff2d6'),
      sunInt: 1.45,
      sunOff: [15, 26, 14],
      lampInt: 0.45,
      bulbGlow: 0.25,
      windowGlow: 0.0,
      campInt: 1.3,
      fireflyAlpha: 0.0,
    },
    sunset: {
      sky: new THREE.Color('#eba072'),
      hemiSky: new THREE.Color('#ffbe88'),
      hemiGround: new THREE.Color('#5c4a48'),
      hemiInt: 0.78,
      sunCol: new THREE.Color('#ff9252'),
      sunInt: 1.55,
      sunOff: [23, 13.5, 11],
      lampInt: 2.35,
      bulbGlow: 1.5,
      windowGlow: 0.65,
      campInt: 2.4,
      fireflyAlpha: 0.52,
    },
    night: {
      sky: new THREE.Color('#192442'),
      hemiSky: new THREE.Color('#5a78bd'),
      hemiGround: new THREE.Color('#233147'),
      hemiInt: 0.64,
      sunCol: new THREE.Color('#9ab8ff'),
      sunInt: 0.68,
      sunOff: [-14, 24, 15],
      lampInt: 3.4,
      bulbGlow: 2.4,
      windowGlow: 0.92,
      campInt: 3.5,
      fireflyAlpha: 0.95,
    },
  };
  const SPRITE_BASE_TINT: Record<TimeOfDay, THREE.Color> = {
    day: new THREE.Color('#ffffff'),
    sunset: new THREE.Color('#ffdab8'),
    night: new THREE.Color('#6f84b0'),
  };
  const WARM_GLOW_TINT = new THREE.Color('#ffe1b0');
  const curSpriteBase = new THREE.Color('#ffffff');
  const curWarmStrength = { value: 0 };
  const tmpTint = new THREE.Color();
  const curSunOff = new THREE.Vector3(15, 26, 14);

  const colliders: Collider[] = [];
  const interactables: Interactable[] = [];
  const walkables: THREE.Object3D[] = [];
  const disposables: { dispose: () => void }[] = [];
  let disposed = false;
  const isDisposed = () => disposed;

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const stdMat = (hex: string, roughness = 0.85, emissive?: string, emissiveIntensity = 0) => {
    const key = `${hex}:${roughness}:${emissive ?? ''}:${emissiveIntensity}`;
    const found = matCache.get(key);
    if (found) return found;
    const m = track(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness: 0.04,
        emissive: emissive ? new THREE.Color(emissive) : undefined,
        emissiveIntensity,
      }),
    );
    matCache.set(key, m);
    return m;
  };

  // Cahaya matahari hangat + target bayangan dinamis yang mengikuti pemain agar tajam di seluruh peta luas
  const hemi = new THREE.HemisphereLight('#fffbf0', '#4f8246', 0.96);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff2d6', 1.45);
  sun.position.set(16, 26, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 72;
  const d = 24;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(sun.target);

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = true,
    receive = true,
    parent: THREE.Object3D = scene,
  ) => {
    const mesh = new THREE.Mesh(track(geo), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  };

  const addBox = (
    w: number,
    h: number,
    depth: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = true,
    receive = true,
    parent: THREE.Object3D = scene,
  ) => addMesh(new THREE.BoxGeometry(w, h, depth), mat, x, y, z, cast, receive, parent);

  const invisibleWalkMat = track(new THREE.MeshBasicMaterial({ visible: false }));

  // ------------------------------------------------------------------
  // 1. Hamparan rumput luas 88x92m, sungai panjang, jembatan, & teras atas
  // ------------------------------------------------------------------
  const grassLowSouthMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.grass, 30, 14)), roughness: 0.95 }),
  );
  const grassLowMidMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.grass, 30, 5)), roughness: 0.95 }),
  );
  // Teras selatan (z: 10.8 .. 48.0 -> center 29.4, len 37.2)
  walkables.push(addBox(88, 1, 37.2, grassLowSouthMat, 0, -0.5, 29.4, false, true));
  // Alun-alun tengah (z: -3.7 .. 8.2 -> center 2.25, len 11.9)
  walkables.push(addBox(88, 1, 11.9, grassLowMidMat, 0, -0.5, 2.25, false, true));

  // Sungai biru luas membentang penuh (z: 8.2 .. 10.8 -> center 9.5)
  const waterTex = track(repeated(tex.water, 28, 1.4));
  const waterMat = track(new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.08 }));
  addBox(88, 0.4, 2.6, waterMat, 0, -0.45, 9.5, false, true);

  const curbMat = stdMat('#787e88', 0.9);
  const curbLight = stdMat('#979da6', 0.88);
  // Tepi batu sungai kiri & kanan celah jembatan (-1.85 .. +1.85)
  addBox(42.15, 0.24, 0.34, curbMat, -22.925, -0.04, 10.8, false, true);
  addBox(42.15, 0.24, 0.34, curbMat, 22.925, -0.04, 10.8, false, true);
  addBox(42.15, 0.24, 0.34, curbMat, -22.925, -0.04, 8.2, false, true);
  addBox(42.15, 0.24, 0.34, curbMat, 22.925, -0.04, 8.2, false, true);

  colliders.push(box(-44, -1.85, 8.2, 10.8));
  colliders.push(box(1.85, 44, 8.2, 10.8));

  // Daun teratai & batu sungai sepanjang aliran sungai
  for (const [lx, lz, big] of [
    [-17.2, 9.4, true],
    [-13.5, 9.8, false],
    [-9.2, 9.2, true],
    [-5.4, 9.7, false],
    [-3.1, 9.3, false],
    [3.8, 9.2, true],
    [7.4, 9.8, false],
    [11.2, 9.3, true],
    [15.4, 9.7, false],
    [18.8, 9.4, true],
  ] as [number, number, boolean][]) {
    placeModel(
      scene,
      big ? '/models/nature/lily_large.glb' : '/models/nature/lily_small.glb',
      { x: lx, y: -0.24, z: lz, scale: 2.8, rotY: lx, recolor: NATURE_RECOLOR, castShadow: false },
      isDisposed,
    );
  }
  for (const [rx, rz, alt] of [
    [-15.0, 8.5, false], [-7.2, 10.4, true], [-3.6, 8.5, false],
    [3.5, 10.4, true], [9.4, 8.5, false], [16.5, 10.4, true],
  ] as [number, number, boolean][]) {
    placeModel(
      scene,
      alt ? '/models/nature/rock_smallB.glb' : '/models/nature/rock_smallA.glb',
      { x: rx, y: -0.22, z: rz, scale: 2.3, rotY: rx, recolor: NATURE_RECOLOR },
      isDisposed,
    );
  }

  // Jembatan kayu Kenney Nature Kit (terbuka utara-selatan, pegangan barat-timur)
  const plankMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.planks, 2, 2.5)), roughness: 0.85 }));
  const bridgeFallback = addBox(3.7, 0.2, 3.4, plankMat, 0, 0.04, 9.5, true, true);
  walkables.push(bridgeFallback);
  placeModel(
    scene,
    '/models/nature/bridge_woodRound.glb',
    {
      x: 0,
      y: -0.14,
      z: 9.5,
      rotY: Math.PI / 2,
      fitBox: [3.6, 1.32, 3.95],
      recolor: NATURE_RECOLOR,
      hideOnLoad: [bridgeFallback],
    },
    isDisposed,
  );
  walkables.push(addBox(3.7, 0.1, 3.5, invisibleWalkMat, 0, 0.18, 9.5, false, false));

  // Teras atas luas (y = 1.2, z: -44.0 .. -3.7 -> center -23.85, len 40.3)
  const grassUpMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.grassTop, 30, 15)), roughness: 0.95 }),
  );
  walkables.push(addBox(88, 1.2, 40.3, grassUpMat, 0, 0.6, -23.85, false, true));

  const stoneWallMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.stone, 16, 1)), roughness: 0.92 }),
  );
  addBox(41.9, 1.25, 0.5, stoneWallMat, -23.05, 0.62, -3.65, true, true);
  addBox(41.9, 1.25, 0.5, stoneWallMat, 23.05, 0.62, -3.65, true, true);
  addBox(41.9, 0.12, 0.62, curbLight, -23.05, 1.26, -3.65, true, true);
  addBox(41.9, 0.12, 0.62, curbLight, 23.05, 1.26, -3.65, true, true);
  colliders.push(box(-44, -2.1, -4.1, -3.2));
  colliders.push(box(2.1, 44, -4.1, -3.2));

  // Tangga batu besar berpegangan menuju teras atas (z: -0.7 .. -3.7, center -2.2)
  const stairFallbackGroup = new THREE.Group();
  scene.add(stairFallbackGroup);
  const stairMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.path, 2, 1)), roughness: 0.88 }));
  for (let i = 0; i < 6; i++) {
    const h = ((i + 1) / 6) * 1.2;
    const z = -0.9 - i * 0.5;
    addBox(4.0, h, 0.55, stairMat, 0, h / 2, z, true, true, stairFallbackGroup);
  }
  placeModel(
    scene,
    '/models/town/stairs-wide-stone-handrail.glb',
    {
      x: 0,
      y: 0,
      z: -2.2,
      rotY: Math.PI / 2,
      fitBox: [3.2, 1.65, 4.35],
      hideOnLoad: [stairFallbackGroup],
    },
    isDisposed,
  );
  const stairRamp = addBox(4.1, 0.1, 3.25, invisibleWalkMat, 0, 0.65, -2.2, false, false);
  stairRamp.rotation.x = 0.38;
  walkables.push(stairRamp);

  // ------------------------------------------------------------------
  // 2. Jalan setapak batu lapang yang menghubungkan seluruh zona taman
  // ------------------------------------------------------------------
  const pathSouthMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.path, 1.6, 6)), roughness: 0.9 }));
  const pathMidMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.path, 1.6, 5)), roughness: 0.9 }));
  const branchLongMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.path, 7, 1.2)), roughness: 0.9 }));
  const branchMedMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.path, 5, 1.1)), roughness: 0.9 }));
  const upperPathMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.path, 1.8, 5.5)), roughness: 0.9 }));

  const addPathWithCurbs = (
    w: number,
    dLen: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    horizontal = false,
  ) => {
    walkables.push(addBox(w, 0.06, dLen, mat, x, y + 0.02, z, false, true));
    if (horizontal) {
      addBox(w, 0.1, 0.14, curbMat, x, y + 0.04, z - dLen / 2 - 0.05, false, true);
      addBox(w, 0.1, 0.14, curbMat, x, y + 0.04, z + dLen / 2 + 0.05, false, true);
    } else {
      addBox(0.14, 0.1, dLen, curbMat, x - w / 2 - 0.05, y + 0.04, z, false, true);
      addBox(0.14, 0.1, dLen, curbMat, x + w / 2 + 0.05, y + 0.04, z, false, true);
    }
  };

  // Jalan poros utara-selatan
  addPathWithCurbs(3.0, 10.7, 0, 0, 16.45, pathSouthMat, false);
  addPathWithCurbs(3.0, 8.8, 0, 0, 3.6, pathMidMat, false);
  addPathWithCurbs(3.4, 8.2, 0, 1.2, -7.85, upperPathMat, false);

  // Cabang taman selatan (api unggun timur & sudut bunga barat)
  addPathWithCurbs(9.5, 1.8, 6.3, 0, 16.2, branchMedMat, true);
  addPathWithCurbs(10.0, 1.8, -6.55, 0, 16.2, branchMedMat, true);

  // Cabang alun-alun tengah (dek MAIN & FOTO barat & pasar buah timur)
  addPathWithCurbs(14.0, 2.2, -8.55, 0, 5.4, branchLongMat, true);
  addPathWithCurbs(13.2, 2.0, 8.15, 0, 5.2, branchLongMat, true);

  // Cabang teras atas (taman bunga air mancur timur & kebun kincir angin barat)
  addPathWithCurbs(6.1, 1.9, 4.65, 1.2, -9.5, branchMedMat, true);
  addPathWithCurbs(8.4, 1.9, -5.85, 1.2, -9.5, branchMedMat, true);
  // Plaza batu bundar melingkari kolam air mancur (radius 3.34m) + jalur batu setapak menembus padang bunga pink
  const plazaPathMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.path, 3.2, 3.2)), roughness: 0.9 }),
  );
  const fountainPlaza = addMesh(
    new THREE.CylinderGeometry(3.34, 3.4, 0.08, 36),
    plazaPathMat,
    10.6,
    1.23,
    -9.5,
    false,
    true,
  );
  walkables.push(fountainPlaza);
  // Lis hias batu terang melingkar di sekeliling dasar kolam & sambungan jalan menuju bangku selatan
  const plazaInlayGeo = track(new THREE.RingGeometry(1.52, 1.82, 32));
  plazaInlayGeo.rotateX(-Math.PI / 2);
  addMesh(plazaInlayGeo, curbLight, 10.6, 1.275, -9.5, false, true);
  walkables.push(addBox(2.05, 0.06, 1.9, plazaPathMat, 10.6, 1.22, -6.45, false, true));
  // Batu pijakan taman menembus padang bunga pink ke arah Utara (ke gerbang bunga) & Timur
  const steppingStones: [number, number][] = [
    [10.6, -13.1], [10.75, -14.2], [10.95, -15.35], [11.2, -16.5], [11.35, -17.65], [11.45, -18.75],
    [14.25, -9.5], [15.4, -9.55], [16.55, -9.45], [17.7, -9.55], [18.75, -9.5],
  ];
  const stepStoneGeo = track(new THREE.CylinderGeometry(0.56, 0.6, 0.07, 14));
  for (const [sx, sz] of steppingStones) {
    walkables.push(addMesh(stepStoneGeo, plazaPathMat, sx, 1.23, sz, false, true));
  }

  // ------------------------------------------------------------------
  // 3. Pagar putih taman luas (41x44m)
  // ------------------------------------------------------------------
  const placeFenceRun = (x1: number, z1: number, x2: number, z2: number, yBase: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const segs = Math.max(1, Math.round(len / 2.35));
    const segLen = len / segs;
    const rotY = Math.atan2(dx, dz) + Math.PI / 2;
    for (let i = 0; i < segs; i++) {
      const f = (i + 0.5) / segs;
      placeModel(
        scene,
        '/models/nature/fence_planks.glb',
        {
          x: x1 + dx * f,
          y: yBase,
          z: z1 + dz * f,
          rotY,
          fitBox: [segLen, 0.85, 0.18],
          recolor: FENCE_WHITE,
        },
        isDisposed,
      );
    }
  };

  // Pagar tepi teras atas
  placeFenceRun(-20.4, -3.85, -2.6, -3.85, 1.2);
  placeFenceRun(2.6, -3.85, 20.4, -3.85, 1.2);
  // Pagar keliling luar taman
  placeFenceRun(-20.6, 22.6, 20.6, 22.6, 0);
  placeFenceRun(-20.6, 11.2, -20.6, 22.6, 0);
  placeFenceRun(20.6, 11.2, 20.6, 22.6, 0);
  placeFenceRun(-20.6, -3.5, -20.6, 7.8, 0);
  placeFenceRun(20.6, -3.5, 20.6, 7.8, 0);
  placeFenceRun(-20.6, -21.6, -20.6, -3.85, 1.2);
  placeFenceRun(20.6, -21.6, 20.6, -3.85, 1.2);
  placeFenceRun(-20.6, -21.6, 20.6, -21.6, 1.2);

  // ------------------------------------------------------------------
  // 4. Pondok Hangat Besar (Teras Atas Tengah) + Pintu Berengsel 3D + Air Mancur & Kincir
  // ------------------------------------------------------------------
  const house = new THREE.Group();
  house.position.set(0, 1.2, -16.7);
  scene.add(house);

  const plasterMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.plaster, 4, 2.5)), roughness: 0.9 }));
  const roofMat = track(new THREE.MeshStandardMaterial({ map: track(repeated(tex.roof, 5.5, 2.4)), roughness: 0.85 }));
  const trimWood = stdMat('#3c2a20', 0.82);
  const doorWood = stdMat('#75472a', 0.76);
  const doorInsetWood = stdMat('#5b341e', 0.8);
  const brassMat = stdMat('#e4b94c', 0.32);
  const vestibuleFloorMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.floor, 1.5, 1.5)), roughness: 0.78 }),
  );
  const vestibuleWallMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.wallpaper, 1.5, 1.5)), roughness: 0.9 }),
  );
  const vestibuleBackMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ffdfaa',
      emissive: new THREE.Color('#ffba61'),
      emissiveIntensity: 0.18,
      roughness: 0.85,
    }),
  );

  // Pondasi batu lebar (11.4m x 6.4m) dengan celah ambang pintu rata lantai teras
  addBox(11.4, 0.44, 4.1, stoneWallMat, 0, 0.22, -1.15, true, true, house);
  addBox(4.65, 0.44, 2.3, stoneWallMat, -3.375, 0.22, 2.05, true, true, house);
  addBox(4.65, 0.44, 2.3, stoneWallMat, 3.375, 0.22, 2.05, true, true, house);

  // Dinding plester besar (10.8m x 3.9m x 6.1m) dengan bukaan lorong pintu depan 2.0m (muat daun pintu berayun penuh!)
  addBox(10.8, 3.92, 3.98, plasterMat, 0, 2.38, -1.06, true, true, house);
  addBox(4.45, 3.92, 2.12, plasterMat, -3.175, 2.38, 1.99, true, true, house);
  addBox(4.45, 3.92, 2.12, plasterMat, 3.175, 2.38, 1.99, true, true, house);
  addBox(1.94, 1.4, 2.12, plasterMat, 0, 3.64, 1.99, true, true, house);

  // Ruang lorong masuk hangat (dalam 2.0m, terlihat saat daun pintu depan berayun terbuka tanpa tembus dinding!)
  addBox(2.04, 0.16, 2.24, vestibuleFloorMat, 0, 0.08, 1.98, false, true, house);
  addBox(1.94, 2.86, 0.12, vestibuleBackMat, 0, 1.54, 0.98, false, false, house);
  addBox(0.1, 2.86, 2.08, vestibuleWallMat, -0.94, 1.54, 1.98, false, true, house);
  addBox(0.1, 2.86, 2.08, vestibuleWallMat, 0.94, 1.54, 1.98, false, true, house);
  addBox(1.94, 0.1, 2.08, vestibuleWallMat, 0, 2.92, 1.98, false, false, house);
  const vestibuleLight = new THREE.PointLight('#ffc875', 0, 8.5, 2);
  vestibuleLight.position.set(0, 2.15, 1.95);
  house.add(vestibuleLight);

  // Aksen balok kayu cottage di sudut & rangka dinding
  for (const bx of [-5.42, -1.04, 1.04, 5.42]) {
    addBox(0.22, 3.95, 0.22, trimWood, bx, 2.38, 3.04, true, true, house);
  }
  for (const bx of [-5.42, 5.42]) {
    addBox(0.22, 3.95, 0.22, trimWood, bx, 2.38, -3.02, true, true, house);
  }
  addBox(11.0, 0.2, 0.2, trimWood, 0, 4.3, 3.04, true, true, house);
  addBox(11.0, 0.18, 0.2, trimWood, 0, 4.3, -3.02, true, true, house);
  addBox(0.2, 0.2, 6.24, trimWood, -5.42, 4.3, 0, true, true, house);
  addBox(0.2, 0.2, 6.24, trimWood, 5.42, 4.3, 0, true, true, house);

  // Beranda kayu luas terbuka + pagar samping pendek & kanopi hujan ramping di atas kusen (agar pintu 100% jelas terlihat!)
  const porchDeck = addBox(4.8, 0.18, 1.9, plankMat, 0, 0.09, 3.95, true, true, house);
  const porchStep = addBox(3.5, 0.1, 0.56, plankMat, 0, 0.05, 5.04, true, true, house);
  walkables.push(porchDeck, porchStep);
  // Pagar kayu rendah di sisi kiri & kanan beranda
  for (const px of [-2.28, 2.28]) {
    addBox(0.16, 0.92, 0.16, trimWood, px, 0.58, 4.76, true, true, house);
    addBox(0.16, 0.92, 0.16, trimWood, px, 0.58, 3.22, true, true, house);
    addBox(0.14, 0.12, 1.66, trimWood, px, 0.98, 4.0, true, true, house);
    addBox(0.1, 0.08, 1.62, trimWood, px, 0.56, 4.0, false, true, house);
  }
  // Kanopi hujan pelana ramping tepat di atas kusen pintu + penyangga siku kayu
  for (const bx of [-1.22, 1.22]) {
    const brace = addBox(0.12, 0.72, 0.14, trimWood, bx, 3.16, 3.36, true, false, house);
    brace.rotation.x = 0.65;
  }
  const hoodL = addBox(1.52, 0.14, 0.86, roofMat, -0.66, 3.68, 3.42, true, true, house);
  hoodL.rotation.z = 0.32;
  const hoodR = addBox(1.52, 0.14, 0.86, roofMat, 0.66, 3.68, 3.42, true, true, house);
  hoodR.rotation.z = -0.32;
  addBox(0.18, 0.16, 0.94, trimWood, 0, 3.92, 3.42, true, true, house);

  // Kusen pintu kayu & Pintu Depan Berengsel 3D yang benar-benar bisa berayun membuka ke dalam!
  addBox(0.18, 2.84, 0.32, trimWood, -0.94, 1.56, 3.02, true, true, house);
  addBox(0.18, 2.84, 0.32, trimWood, 0.94, 1.56, 3.02, true, true, house);
  addBox(2.14, 0.22, 0.36, trimWood, 0, 2.98, 3.04, true, true, house);

  const windowGlowMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffd778',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const frontDoorPivot = new THREE.Group();
  frontDoorPivot.position.set(-0.85, 0.16, 2.96);
  house.add(frontDoorPivot);
  // Daun pintu kayu klasik berpanel + jendela kaca kecil + gagang kuningan kedua sisi
  addBox(1.7, 2.72, 0.14, doorWood, 0.85, 1.36, 0, true, true, frontDoorPivot);
  addBox(1.42, 0.88, 0.17, doorInsetWood, 0.85, 0.68, 0, false, true, frontDoorPivot);
  addBox(0.56, 0.68, 0.19, doorWood, 0.5, 0.68, 0, false, true, frontDoorPivot);
  addBox(0.56, 0.68, 0.19, doorWood, 1.2, 0.68, 0, false, true, frontDoorPivot);
  // Jendela kaca kecil di bagian atas daun pintu
  addBox(0.86, 0.84, 0.17, trimWood, 0.85, 1.98, 0, false, false, frontDoorPivot);
  addBox(0.68, 0.68, 0.19, stdMat('#9fc8dc', 0.25), 0.85, 1.98, 0, false, false, frontDoorPivot);
  addBox(0.68, 0.68, 0.2, windowGlowMat, 0.85, 1.98, 0, false, false, frontDoorPivot);
  addBox(0.06, 0.7, 0.21, trimWood, 0.85, 1.98, 0, false, false, frontDoorPivot);
  addBox(0.7, 0.06, 0.21, trimWood, 0.85, 1.98, 0, false, false, frontDoorPivot);
  // Gagang pintu kuningan depan & belakang + engsel samping kiri
  addMesh(new THREE.SphereGeometry(0.085, 10, 10), brassMat, 1.48, 1.26, 0.13, false, false, frontDoorPivot);
  addMesh(new THREE.SphereGeometry(0.085, 10, 10), brassMat, 1.48, 1.26, -0.13, false, false, frontDoorPivot);
  addBox(0.08, 0.22, 0.18, brassMat, 0.04, 0.56, 0.01, false, false, frontDoorPivot);
  addBox(0.08, 0.22, 0.18, brassMat, 0.04, 2.22, 0.01, false, false, frontDoorPivot);

  let frontDoorCurrent = 0;
  let frontDoorTarget = 0;
  const setFrontDoorTarget = (open: number, instant = false) => {
    frontDoorTarget = THREE.MathUtils.clamp(open, 0, 1);
    if (instant) {
      frontDoorCurrent = frontDoorTarget;
      frontDoorPivot.rotation.y = frontDoorCurrent * 1.48;
      vestibuleLight.intensity = frontDoorCurrent * 3.4;
      vestibuleBackMat.emissiveIntensity = 0.18 + frontDoorCurrent * 1.05;
    }
  };

  const doorHit = addBox(2.1, 2.8, 0.7, invisibleWalkMat, 0, 1.5, 3.05, false, false, house);

  // Jendela besar berdaun kayu + pot bunga jendela di sayap kiri & kanan rumah
  for (const wx of [-3.35, 3.35]) {
    placeModel(
      house,
      '/models/town/wall-wood-window-shutters.glb',
      { x: wx, y: 0.44, z: 3.06, rotY: Math.PI / 2, fitBox: [0.3, 3.55, 2.85] },
      isDisposed,
    );
    addBox(1.32, 1.48, 0.05, windowGlowMat, wx, 2.22, 3.12, false, false, house);
    // Kotak bunga kayu di bawah jendela
    addBox(1.58, 0.26, 0.34, trimWood, wx, 1.24, 3.22, true, true, house);
    for (let b = -1; b <= 1; b++) {
      addMesh(new THREE.SphereGeometry(0.14, 8, 8), stdMat('#418744', 0.85), wx + b * 0.42, 1.42, 3.22, false, false, house);
      addMesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        stdMat(b === 0 ? '#f7d55e' : '#e87484', 0.65),
        wx + b * 0.42,
        1.52,
        3.28,
        false,
        false,
        house,
      );
    }
  }
  // Jendela dinding samping timur & barat agar rumah terlihat megah dari segala sudut
  for (const sx of [-5.42, 5.42]) {
    const sign = sx < 0 ? -1 : 1;
    addBox(0.14, 1.56, 1.48, trimWood, sx + sign * 0.04, 2.3, -0.25, true, true, house);
    addBox(0.16, 1.32, 1.24, stdMat('#9fc8dc', 0.25), sx + sign * 0.05, 2.3, -0.25, false, false, house);
    addBox(0.18, 1.32, 1.24, windowGlowMat, sx + sign * 0.06, 2.3, -0.25, false, false, house);
    addBox(0.2, 1.36, 0.08, trimWood, sx + sign * 0.07, 2.3, -0.25, false, false, house);
    addBox(0.2, 0.08, 1.28, trimWood, sx + sign * 0.07, 2.3, -0.25, false, false, house);
  }

  // Lampu dinding hangat di kiri-kanan pintu depan
  const porchBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff4cc',
      emissive: new THREE.Color('#ffcf66'),
      emissiveIntensity: 0.4,
      roughness: 0.3,
    }),
  );
  for (const lx of [-1.42, 1.42]) {
    addBox(0.14, 0.14, 0.24, trimWood, lx, 2.48, 3.16, false, false, house);
    addMesh(new THREE.SphereGeometry(0.13, 8, 8), porchBulbMat, lx, 2.34, 3.24, false, false, house);
  }

  // Atap pelana besar dengan loteng (dormer) & cerobong asap batu
  const leftSlope = addBox(12.2, 0.28, 4.7, roofMat, 0, 5.5, -1.75, true, true, house);
  leftSlope.rotation.x = -0.52;
  const rightSlope = addBox(12.2, 0.28, 4.7, roofMat, 0, 5.5, 1.75, true, true, house);
  rightSlope.rotation.x = 0.52;
  addBox(12.35, 0.26, 0.38, trimWood, 0, 6.58, 0, true, true, house);
  const gableGeo = new THREE.ConeGeometry(4.5, 2.2, 4);
  gableGeo.rotateY(Math.PI / 4);
  addMesh(gableGeo, plasterMat, 0, 5.34, 0, true, true, house).scale.set(1.68, 1.0, 0.94);

  placeModel(house, '/models/town/roof-window.glb', { x: 0, y: 4.68, z: 2.02, rotY: Math.PI / 2, scale: 2.15 }, isDisposed);
  placeModel(house, '/models/town/chimney.glb', { x: 3.65, y: 4.85, z: -0.95, scale: 2.65 }, isDisposed);
  placeModel(house, '/models/town/chimney-top.glb', { x: 3.65, y: 7.35, z: -0.95, scale: 2.65 }, isDisposed);

  colliders.push(boxAt(0, -16.7, 11.4, 6.5));
  colliders.push(boxAt(-2.28, -12.7, 0.32, 1.75));
  colliders.push(boxAt(2.28, -12.7, 0.32, 1.75));
  interactables.push({
    id: 'door',
    pos: new THREE.Vector3(0, 1.2, -13.1),
    radius: 2.75,
    markerHeight: 3.35,
    hit: [doorHit, frontDoorPivot],
  });

  const smokePuffs: THREE.Mesh[] = [];
  const smokeMat = track(
    new THREE.MeshStandardMaterial({ color: '#fbf7f0', transparent: true, opacity: 0.65, roughness: 1 }),
  );
  for (let i = 0; i < 4; i++) {
    smokePuffs.push(addMesh(new THREE.DodecahedronGeometry(0.32, 1), smokeMat, 3.65, 9.2 + i * 0.75, -17.65, false, false));
  }

  // Taman Air Mancur Harapan + Taman Bunga Pink Melingkar (Teras Atas Timur)
  const FX = 10.6;
  const FY = 1.2;
  const FZ = -9.5;

  const fountainModel = placeModel(
    scene,
    '/models/town/fountain-round-detail.glb',
    { x: FX, y: FY, z: FZ, targetWidth: 2.8 },
    isDisposed,
  );
  const fountainHit = addBox(2.5, 1.6, 2.5, invisibleWalkMat, FX, FY + 0.8, FZ, false, false);
  const rippleGeo = track(new THREE.RingGeometry(0.18, 0.3, 24));
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = track(
    new THREE.MeshBasicMaterial({ color: '#e6f7ff', transparent: true, opacity: 0, side: THREE.DoubleSide }),
  );
  const fountainRipple = new THREE.Mesh(rippleGeo, rippleMat);
  fountainRipple.position.set(FX, FY + 0.68, FZ);
  scene.add(fountainRipple);
  let lastFountainSeq = getFountainSeq();
  let rippleAge = 99;

  colliders.push(boxAt(FX, FZ, 2.5, 2.5));
  interactables.push({
    id: 'fountain',
    pos: new THREE.Vector3(FX, FY, FZ),
    radius: 2.65,
    markerHeight: 2.2,
    hit: [fountainHit, fountainModel],
  });

  // Cincin Bedengan Taman Bunga Cerah Dominan Pink + Padang Bunga Penuh Sisi Samping Rumah
  const flowerGardenGroup = new THREE.Group();
  scene.add(flowerGardenGroup);

  const gardenSoilMat = stdMat('#5f412c', 0.95);
  const gardenStoneMat = stdMat('#dfd7c8', 0.84);
  const gardenHedgeMat = stdMat('#3f8d3d', 0.88);
  const pinkRoseMats = [
    stdMat('#ff72c4', 0.52, '#ff7ac8', 0.2),
    stdMat('#ff94d6', 0.52, '#ff9bd8', 0.2),
    stdMat('#ffbde8', 0.54, '#ffc2ea', 0.18),
    stdMat('#fff4fa', 0.55, '#ffe8f5', 0.15),
  ];
  const pinkBloomGeo = track(new THREE.SphereGeometry(0.125, 8, 8));

  // Palet bunga cerah dominan pink sakura & pastel (berpendar lembut agar tetap PINK cerah di Siang maupun Senja!)
  const pinkFlowerSpecs: {
    url: string;
    recolor: Record<string, string>;
    emissive: Record<string, { color: string; intensity: number }>;
  }[] = [
    {
      url: '/models/nature/flower_redA.glb',
      recolor: { grass: '#4fa848', colorRed: '#ff70c4' },
      emissive: { colorRed: { color: '#ff7ac8', intensity: 0.24 } },
    },
    {
      url: '/models/nature/flower_purpleA.glb',
      recolor: { grass: '#54b04e', colorPurple: '#ff96d8' },
      emissive: { colorPurple: { color: '#ff9eda', intensity: 0.24 } },
    },
    {
      url: '/models/nature/flower_redA.glb',
      recolor: { grass: '#5ab852', colorRed: '#ffb8e5' },
      emissive: { colorRed: { color: '#ffc0e8', intensity: 0.22 } },
    },
    {
      url: '/models/nature/flower_yellowA.glb',
      recolor: { grass: '#4fa848', colorYellow: '#ff80cc' },
      emissive: { colorYellow: { color: '#ff8ad0', intensity: 0.24 } },
    },
    {
      url: '/models/nature/flower_purpleA.glb',
      recolor: { grass: '#54b04e', colorPurple: '#fff4fa' },
      emissive: { colorPurple: { color: '#ffe8f5', intensity: 0.18 } },
    },
    {
      url: '/models/nature/flower_redA.glb',
      recolor: { grass: '#4fa848', colorRed: '#ff82ce' },
      emissive: { colorRed: { color: '#ff8ed2', intensity: 0.24 } },
    },
    {
      url: '/models/nature/flower_yellowA.glb',
      recolor: { grass: '#54b04e', colorYellow: '#ffeb85' },
      emissive: { colorYellow: { color: '#ffe880', intensity: 0.16 } },
    },
  ];
  const pinkBushRecolor: Record<string, string> = {
    leafsGreen: '#469c41',
    leafsDark: '#357b34',
    grass: '#4da647',
  };

  // 4 kuadran bedengan melingkar (terbuka di Barat, Utara, Timur, & Selatan agar menyatu ke seluruh padang bunga!)
  const flowerArcs: { startDeg: number; endDeg: number; segs: number }[] = [
    { startDeg: -158, endDeg: -108, segs: 5 }, // Barat-Laut
    { startDeg: -72, endDeg: -18, segs: 5 },   // Timur-Laut
    { startDeg: 18, endDeg: 68, segs: 5 },     // Tenggara
    { startDeg: 112, endDeg: 158, segs: 5 },   // Barat-Daya
  ];

  let flowerIdx = 0;
  for (const arc of flowerArcs) {
    const spanRad = THREE.MathUtils.degToRad(arc.endDeg - arc.startDeg);
    const startRad = THREE.MathUtils.degToRad(arc.startDeg);
    const stepRad = spanRad / arc.segs;

    for (let i = 0; i < arc.segs; i++) {
      const aMid = startRad + (i + 0.5) * stepRad;
      const cosA = Math.cos(aMid);
      const sinA = Math.sin(aMid);
      const rotY = -aMid;

      const soilLen = 4.25 * stepRad + 0.14;
      const soilMesh = addBox(1.56, 0.18, soilLen, gardenSoilMat, FX + cosA * 4.25, FY + 0.09, FZ + sinA * 4.25, false, true, flowerGardenGroup);
      soilMesh.rotation.y = rotY;

      const innerLen = 3.42 * stepRad + 0.12;
      const innerCurb = addBox(0.22, 0.24, innerLen, gardenStoneMat, FX + cosA * 3.42, FY + 0.12, FZ + sinA * 3.42, true, true, flowerGardenGroup);
      innerCurb.rotation.y = rotY;

      const outerLen = 5.08 * stepRad + 0.14;
      const outerCurb = addBox(0.24, 0.26, outerLen, gardenStoneMat, FX + cosA * 5.08, FY + 0.13, FZ + sinA * 5.08, true, true, flowerGardenGroup);
      outerCurb.rotation.y = rotY;

      const hedgeLen = 5.24 * stepRad + 0.14;
      const hedgeMesh = addBox(0.28, 0.36, hedgeLen, gardenHedgeMat, FX + cosA * 5.24, FY + 0.18, FZ + sinA * 5.24, true, true, flowerGardenGroup);
      hedgeMesh.rotation.y = rotY;

      const innerSpec = pinkFlowerSpecs[flowerIdx % pinkFlowerSpecs.length];
      placeModel(
        flowerGardenGroup,
        innerSpec.url,
        {
          x: FX + cosA * 3.74,
          y: FY + 0.17,
          z: FZ + sinA * 3.74,
          rotY: aMid + flowerIdx * 0.7,
          targetHeight: 0.48 + (flowerIdx % 3) * 0.05,
          recolor: innerSpec.recolor,
          emissive: innerSpec.emissive,
          castShadow: false,
        },
        isDisposed,
      );

      const midSpec = pinkFlowerSpecs[(flowerIdx + 2) % pinkFlowerSpecs.length];
      placeModel(
        flowerGardenGroup,
        midSpec.url,
        {
          x: FX + cosA * 4.24,
          y: FY + 0.17,
          z: FZ + sinA * 4.24,
          rotY: -aMid + flowerIdx * 1.1,
          targetHeight: 0.64 + (flowerIdx % 2) * 0.1,
          recolor: midSpec.recolor,
          emissive: midSpec.emissive,
          castShadow: false,
        },
        isDisposed,
      );

      const ox = FX + cosA * 4.74;
      const oz = FZ + sinA * 4.74;
      if (i % 2 === 0) {
        placeModel(
          flowerGardenGroup,
          '/models/nature/plant_bushSmall.glb',
          {
            x: ox,
            y: FY + 0.16,
            z: oz,
            rotY: aMid * 1.3,
            targetHeight: 0.64,
            recolor: pinkBushRecolor,
            castShadow: false,
          },
          isDisposed,
        );
        for (let r = 0; r < 3; r++) {
          const ra = aMid + r * 2.1;
          const rose = new THREE.Mesh(pinkBloomGeo, pinkRoseMats[(flowerIdx + r) % pinkRoseMats.length]);
          rose.position.set(ox + Math.cos(ra) * 0.19, FY + 0.62 + (r % 2) * 0.08, oz + Math.sin(ra) * 0.19);
          flowerGardenGroup.add(rose);
        }
      } else {
        const outerSpec = pinkFlowerSpecs[(flowerIdx + 4) % pinkFlowerSpecs.length];
        placeModel(
          flowerGardenGroup,
          outerSpec.url,
          {
            x: ox,
            y: FY + 0.17,
            z: oz,
            rotY: aMid + 0.5,
            targetHeight: 0.72 + (flowerIdx % 3) * 0.06,
            recolor: outerSpec.recolor,
            emissive: outerSpec.emissive,
            castShadow: false,
          },
          isDisposed,
        );
      }

      if (i === 1 || i === 3) {
        colliders.push(boxAt(FX + cosA * 4.35, FZ + sinA * 4.35, 1.32, 1.32));
      }
      flowerIdx += 1;
    }
  }

  // ------------------------------------------------------------------
  // 4b. Padang Bunga Pink Penuh Memenuhi Seluruh Sisi Samping Rumah (Timur Teras Atas!)
  //     Memakai InstancedMesh (hanya 3 draw call!) agar 420+ bunga pink tetap ringan & 60 FPS
  // ------------------------------------------------------------------
  const eastTreeTrunks: [number, number][] = [
    [9.8, -19.2],
    [15.4, -14.8],
    [17.8, -18.8],
    [18.2, -6.5],
    [5.7, -12.2],
  ];
  const isClearForMeadowFlower = (x: number, z: number): boolean => {
    if (x < 6.05 || x > 20.1 || z < -21.15 || z > -4.35) return false;
    // Jangan menimpa plaza bundar & bedengan air mancur
    if (Math.hypot(x - FX, z - FZ) < 5.45) return false;
    // Jangan menutupi jalan masuk dari Barat
    if (x < 7.8 && Math.abs(z - FZ) < 1.35) return false;
    // Jangan menimpa area bangku santai selatan
    if (Math.abs(x - FX) < 1.65 && z > -7.2 && z < -4.7) return false;
    // Jangan menutupi batu pijakan Utara & Timur
    for (const [sx, sz] of steppingStones) {
      if (Math.hypot(x - sx, z - sz) < 0.88) return false;
    }
    // Jangan menembus batang pohon & lentera
    for (const [tx, tz] of eastTreeTrunks) {
      if (Math.hypot(x - tx, z - tz) < 1.05) return false;
    }
    return true;
  };

  // Kumpulkan posisi bunga secara deterministik memenuhi seluruh sisi kanan rumah sampai pagar timur & belakang
  const meadowFlowers: { x: number; z: number; scale: number; rot: number; colorHex: string }[] = [];
  const meadowPinkPalette = [
    '#ff6ec7', // sakura cerah
    '#ff8ed6', // rose pink cerah
    '#ffb5e5', // pastel baby pink
    '#ff79c6', // bubblegum pink
    '#ffd4f0', // blush pink muda
    '#ff99d9', // pink lembut
    '#fff4fa', // putih pink cerah
    '#ffeb88', // aksen kuning cerah mungil (~12%)
  ];
  let mSeed = 4291;
  const nextRand = () => {
    mSeed = (mSeed * 1664525 + 1013904223) >>> 0;
    return mSeed / 4294967296;
  };

  // Grid rapat alami di seluruh area taman sisi kanan rumah (x: 6.1..20.0, z: -21.0..-4.4)
  for (let gx = 6.2; gx <= 19.9; gx += 0.82) {
    for (let gz = -20.9; gz <= -4.45; gz += 0.82) {
      const x = gx + (nextRand() - 0.5) * 0.58;
      const z = gz + (nextRand() - 0.5) * 0.58;
      if (!isClearForMeadowFlower(x, z)) continue;
      // Rapatkan tepi rumah, tepi pagar utara/timur/selatan, & keliling padang (sekitar 86% cakupan)
      const nearEdge = x < 7.8 || x > 18.2 || z < -19.2 || z > -5.5;
      if (!nearEdge && nextRand() < 0.16) continue;
      const colorHex = meadowPinkPalette[Math.floor(nextRand() * meadowPinkPalette.length)];
      meadowFlowers.push({
        x,
        z,
        scale: 0.78 + nextRand() * 0.52,
        rot: nextRand() * Math.PI * 2,
        colorHex,
      });
    }
  }

  if (meadowFlowers.length > 0) {
    const count = meadowFlowers.length;
    const stemGeo = track(new THREE.CylinderGeometry(0.032, 0.045, 0.34, 5));
    const stemMat = track(new THREE.MeshStandardMaterial({ color: '#45a143', roughness: 0.85 }));
    const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, count);
    stemInst.receiveShadow = true;

    const cupGeo = track(new THREE.CylinderGeometry(0.19, 0.07, 0.22, 6));
    const cupMat = track(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: new THREE.Color('#ff8cd6'),
        emissiveIntensity: 0.24,
        roughness: 0.55,
      }),
    );
    const cupInst = new THREE.InstancedMesh(cupGeo, cupMat, count);

    const heartGeo = track(new THREE.SphereGeometry(0.075, 6, 6));
    const heartMat = track(
      new THREE.MeshStandardMaterial({
        color: '#fff2a6',
        emissive: new THREE.Color('#ffe480'),
        emissiveIntensity: 0.2,
        roughness: 0.5,
      }),
    );
    const heartInst = new THREE.InstancedMesh(heartGeo, heartMat, count);

    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const f = meadowFlowers[i];
      // Batang hijau
      dummy.position.set(f.x, FY + 0.16 * f.scale, f.z);
      dummy.rotation.set((i % 3 - 1) * 0.08, f.rot, ((i + 1) % 3 - 1) * 0.08);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix();
      stemInst.setMatrixAt(i, dummy.matrix);

      // Kelopak bunga pink 3D cerah
      dummy.position.set(f.x, FY + 0.38 * f.scale, f.z);
      dummy.rotation.set(0, f.rot, 0);
      dummy.scale.set(f.scale * 1.05, f.scale, f.scale * 1.05);
      dummy.updateMatrix();
      cupInst.setMatrixAt(i, dummy.matrix);
      tmpCol.set(f.colorHex);
      cupInst.setColorAt(i, tmpCol);

      // Putik kuning krem cerah di tengah kelopak
      dummy.position.set(f.x, FY + 0.45 * f.scale, f.z);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix();
      heartInst.setMatrixAt(i, dummy.matrix);
    }
    stemInst.instanceMatrix.needsUpdate = true;
    cupInst.instanceMatrix.needsUpdate = true;
    if (cupInst.instanceColor) cupInst.instanceColor.needsUpdate = true;
    heartInst.instanceMatrix.needsUpdate = true;
    flowerGardenGroup.add(stemInst, cupInst, heartInst);
  }

  // Semak mawar pink 3D rimbun di sudut-sudut taman bunga, samping dinding rumah, & sepanjang pagar
  const pinkRoseBushCoords: [number, number][] = [
    [6.55, -18.8], [6.55, -16.4], [6.55, -14.1],
    [8.2, -20.1], [12.8, -20.1], [15.4, -20.1], [19.4, -19.8],
    [19.4, -16.6], [19.4, -13.2], [19.4, -10.4], [19.4, -7.8], [19.4, -5.0],
    [16.2, -4.9], [13.5, -4.9], [7.4, -4.9],
    [8.6, -15.6], [14.2, -17.4], [16.8, -12.2],
  ];
  pinkRoseBushCoords.forEach(([bx, bz], idx) => {
    placeModel(
      flowerGardenGroup,
      '/models/nature/plant_bushSmall.glb',
      {
        x: bx,
        y: FY,
        z: bz,
        rotY: idx * 1.25,
        targetHeight: 0.74 + (idx % 3) * 0.08,
        recolor: pinkBushRecolor,
        castShadow: false,
      },
      isDisposed,
    );
    for (let r = 0; r < 4; r++) {
      const ra = idx + r * 1.57;
      const rose = new THREE.Mesh(pinkBloomGeo, pinkRoseMats[(idx + r) % pinkRoseMats.length]);
      rose.position.set(bx + Math.cos(ra) * 0.24, FY + 0.52 + (r % 2) * 0.14, bz + Math.sin(ra) * 0.24);
      flowerGardenGroup.add(rose);
    }
  });

  // Gerbang lengkung bunga pink romantis di jalur utara padang bunga (11.2, -16.5)
  const archGroup = new THREE.Group();
  archGroup.position.set(11.2, FY, -16.5);
  scene.add(archGroup);
  const archWoodMat = stdMat('#f4ede1', 0.8);
  for (const ax of [-1.22, 1.22]) {
    addBox(0.18, 2.55, 0.18, archWoodMat, ax, 1.28, -0.22, true, true, archGroup);
    addBox(0.18, 2.55, 0.18, archWoodMat, ax, 1.28, 0.22, true, true, archGroup);
    for (let ry = 0.55; ry <= 2.15; ry += 0.52) {
      addBox(0.12, 0.08, 0.52, archWoodMat, ax, ry, 0, false, false, archGroup);
    }
    colliders.push(boxAt(11.2 + ax, -16.5, 0.36, 0.58));
  }
  addBox(2.76, 0.18, 0.68, archWoodMat, 0, 2.6, 0, true, true, archGroup);
  addBox(2.35, 0.14, 0.58, archWoodMat, 0, 2.82, 0, true, true, archGroup);
  // Rangkaian daun hijau & bunga pink rimbun melilit puncak gerbang taman bunga
  for (let k = -5; k <= 5; k++) {
    const gx = k * 0.26;
    const gy = 2.74 + Math.cos((k / 5) * 1.2) * 0.16;
    addMesh(new THREE.SphereGeometry(0.19, 7, 7), gardenHedgeMat, gx, gy, (k % 2) * 0.18 - 0.09, false, false, archGroup);
    const bloom = new THREE.Mesh(pinkBloomGeo, pinkRoseMats[Math.abs(k) % pinkRoseMats.length]);
    bloom.position.set(gx, gy + 0.08, 0.24 - (Math.abs(k) % 2) * 0.08);
    archGroup.add(bloom);
    const bloomBack = new THREE.Mesh(pinkBloomGeo, pinkRoseMats[(Math.abs(k) + 1) % pinkRoseMats.length]);
    bloomBack.position.set(gx, gy + 0.08, -0.24);
    archGroup.add(bloomBack);
  }

  // Bangku kayu santai di sisi selatan menghadap kolam air mancur & taman bunga pink
  placeModel(scene, '/models/town/stall-bench.glb', { x: FX, y: FY, z: -5.65, rotY: Math.PI / 2, targetHeight: 0.68 }, isDisposed);
  colliders.push(boxAt(FX, -5.65, 1.8, 0.72));

  // 5 titik interaksi taman bunga pink tersebar di sekeliling air mancur, gerbang utara, & padang timur
  const flowerInteractSpots: [number, number, number, number][] = [
    [FX - 2.6, FZ - 2.6, 3.2, 3.2],
    [FX + 2.6, FZ - 2.6, 3.2, 3.2],
    [FX - 2.55, FZ + 2.55, 3.2, 3.2],
    [11.2, -16.5, 3.4, 3.2],
    [17.2, -9.5, 3.8, 4.4],
  ];
  for (const [ix, iz, hw, hd] of flowerInteractSpots) {
    const fHit = addBox(hw, 1.3, hd, invisibleWalkMat, ix, FY + 0.65, iz, false, false);
    interactables.push({
      id: 'flowergarden',
      pos: new THREE.Vector3(ix, FY, iz),
      radius: 2.55,
      markerHeight: 1.9,
      hit: [fHit],
    });
  }

  // 10 kupu-kupu pastel cerah terbang di atas air mancur & seluruh padang bunga pink saat Siang & Senja
  const butterflies: GardenButterfly[] = [];
  const wingGeoL = track(new THREE.PlaneGeometry(0.18, 0.14));
  wingGeoL.rotateX(-Math.PI / 2);
  wingGeoL.translate(-0.09, 0, 0);
  const wingGeoR = track(new THREE.PlaneGeometry(0.18, 0.14));
  wingGeoR.rotateX(-Math.PI / 2);
  wingGeoR.translate(0.09, 0, 0);
  const bfColors = ['#ff85cf', '#ffc2e8', '#fff7fb', '#ff6ec7', '#ffee88'];
  const bfCenters: { cx: number; cz: number; rad: number }[] = [
    { cx: FX, cz: FZ, rad: 3.8 },
    { cx: FX, cz: FZ, rad: 4.3 },
    { cx: FX, cz: FZ, rad: 4.7 },
    { cx: FX, cz: FZ, rad: 4.0 },
    { cx: FX, cz: FZ, rad: 4.5 },
    { cx: 11.2, cz: -17.2, rad: 2.6 },
    { cx: 15.8, cz: -17.5, rad: 2.3 },
    { cx: 17.6, cz: -10.0, rad: 2.1 },
    { cx: 7.4, cz: -16.8, rad: 1.6 },
    { cx: 16.5, cz: -5.8, rad: 1.9 },
  ];
  for (let i = 0; i < bfCenters.length; i++) {
    const bGroup = new THREE.Group();
    const wMat = track(
      new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide, transparent: true, opacity: 0.95 }),
    );
    const wingL = new THREE.Mesh(wingGeoL, wMat);
    const wingR = new THREE.Mesh(wingGeoR, wMat);
    bGroup.add(wingL, wingR);
    scene.add(bGroup);
    butterflies.push({
      group: bGroup,
      wingL,
      wingR,
      angle: (i * Math.PI * 2) / bfCenters.length,
      speed: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.08),
      radius: bfCenters[i].rad,
      baseY: FY + 1.05 + (i % 3) * 0.24,
      phase: i * 1.4,
    });
  }

  // ------------------------------------------------------------------
  // 4c. Ayunan Kayu Berbunga Interaktif di Depan Rumah (Teras Atas Depan-Kiri!)
  // ------------------------------------------------------------------
  const SWX = -4.75;
  const SWY = 1.2;
  const SWZ = -11.95;

  const swingGroup = new THREE.Group();
  swingGroup.position.set(SWX, SWY, SWZ);
  scene.add(swingGroup);

  // Alas papan batu krem rapi di bawah ayunan depan rumah
  const swingPad = addBox(3.05, 0.06, 1.95, plazaPathMat, 0, 0.03, 0.05, false, true, swingGroup);
  walkables.push(swingPad);

  const swingWoodDark = stdMat('#543522', 0.78);
  const swingWoodWarm = stdMat('#8a5a38', 0.75);
  const swingRopeMat = stdMat('#d8be8f', 0.88);
  const swingCushionMat = stdMat('#ffd2e8', 0.85);
  const swingPillowPink = stdMat('#ff85cf', 0.8, '#ff8cd4', 0.14);
  const swingPillowCream = stdMat('#fff6fa', 0.85);
  const swingFairyMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff6d6',
      emissive: new THREE.Color('#ffd074'),
      emissiveIntensity: 0.75,
      roughness: 0.25,
    }),
  );

  // Rangka A-Frame kayu kokoh kiri & kanan + palang melintang atas
  for (const sx of [-1.28, 1.28]) {
    const frontLeg = addBox(0.15, 2.86, 0.15, swingWoodDark, sx, 1.38, 0.42, true, true, swingGroup);
    frontLeg.rotation.x = -0.28;
    const backLeg = addBox(0.15, 2.86, 0.15, swingWoodDark, sx, 1.38, -0.42, true, true, swingGroup);
    backLeg.rotation.x = 0.28;
    addBox(0.12, 0.12, 1.22, swingWoodDark, sx, 0.82, 0, true, true, swingGroup);
    addBox(0.28, 0.16, 0.28, gardenStoneMat, sx, 0.08, 0.78, false, true, swingGroup);
    addBox(0.28, 0.16, 0.28, gardenStoneMat, sx, 0.08, -0.78, false, true, swingGroup);
  }
  // Palang atas + bilah pergola dekoratif + rangkaian bunga pink & lampu peri mungil
  addBox(3.08, 0.18, 0.2, swingWoodDark, 0, 2.72, 0, true, true, swingGroup);
  for (let slat = -2; slat <= 2; slat++) {
    addBox(0.12, 0.08, 0.92, swingWoodWarm, slat * 0.56, 2.84, 0, true, false, swingGroup);
  }
  for (let k = -4; k <= 4; k++) {
    const gx = k * 0.32;
    addMesh(new THREE.SphereGeometry(0.14, 7, 7), gardenHedgeMat, gx, 2.88, (k % 2) * 0.14 - 0.07, false, false, swingGroup);
    const fl = new THREE.Mesh(pinkBloomGeo, pinkRoseMats[Math.abs(k) % pinkRoseMats.length]);
    fl.position.set(gx, 2.94, 0.16);
    swingGroup.add(fl);
    if (k % 2 === 0) {
      addMesh(new THREE.SphereGeometry(0.065, 7, 7), swingFairyMat, gx, 2.6, 0.14, false, false, swingGroup);
    }
  }
  // Rumpun bunga pink kecil di kiri-kanan kaki ayunan
  for (const fx of [-1.62, 1.62]) {
    const spec = pinkFlowerSpecs[fx < 0 ? 0 : 2];
    placeModel(
      swingGroup,
      spec.url,
      { x: fx, y: 0, z: 0.45, targetHeight: 0.54, recolor: spec.recolor, emissive: spec.emissive, castShadow: false },
      isDisposed,
    );
  }

  // Poros ayunan (swingPivot) berayun halus maju-mundur!
  const swingPivot = new THREE.Group();
  swingPivot.position.set(0, 2.66, 0);
  swingGroup.add(swingPivot);

  // Dua tali gantung kiri & kanan
  for (const rx of [-0.78, 0.78]) {
    addMesh(new THREE.CylinderGeometry(0.028, 0.028, 1.92, 6), swingRopeMat, rx, -0.96, 0.04, true, false, swingPivot);
    addMesh(new THREE.CylinderGeometry(0.026, 0.026, 1.92, 6), swingRopeMat, rx, -0.96, -0.24, false, false, swingPivot);
  }
  // Dudukan bangku kayu lebar (muat Deca, Nanda & Naca!) + sandaran + bantal pink-krem
  addBox(1.82, 0.1, 0.66, swingWoodWarm, 0, -1.9, -0.04, true, true, swingPivot);
  addBox(1.82, 0.56, 0.08, swingWoodWarm, 0, -1.58, -0.35, true, true, swingPivot);
  addBox(0.08, 0.28, 0.62, swingWoodDark, -0.88, -1.72, -0.04, true, false, swingPivot);
  addBox(0.08, 0.28, 0.62, swingWoodDark, 0.88, -1.72, -0.04, true, false, swingPivot);
  addBox(1.66, 0.09, 0.56, swingCushionMat, 0, -1.82, -0.02, false, true, swingPivot);
  addBox(0.32, 0.28, 0.14, swingPillowPink, -0.58, -1.66, -0.22, false, false, swingPivot);
  addBox(0.3, 0.26, 0.14, swingPillowCream, 0.58, -1.66, -0.22, false, false, swingPivot);

  // Titik jangkar dudukan ayunan untuk posisi karakter saat menaiki ayunan
  const swingSeatAnchor = new THREE.Object3D();
  swingSeatAnchor.position.set(0, -1.8, 0.06);
  swingPivot.add(swingSeatAnchor);

  let swingPhase = 0;
  let swingAmp = 0.045;
  const swingRig = {
    getSeatPos: (out: THREE.Vector3) => {
      swingPivot.updateWorldMatrix(true, false);
      swingSeatAnchor.getWorldPosition(out);
    },
    dismountPos: { x: SWX, z: SWZ + 1.42 },
    boost: () => {
      swingAmp = Math.max(swingAmp, 0.34);
    },
  };

  const swingHit = addBox(2.9, 2.7, 1.5, invisibleWalkMat, SWX, SWY + 1.35, SWZ, false, false);
  colliders.push(boxAt(SWX - 1.28, SWZ, 0.44, 1.35));
  colliders.push(boxAt(SWX + 1.28, SWZ, 0.44, 1.35));
  colliders.push({ ...boxAt(SWX, SWZ, 2.15, 0.92), active: () => !getRidingSwing() });
  interactables.push({
    id: 'swing',
    pos: new THREE.Vector3(SWX, SWY, SWZ + 0.55),
    radius: 2.55,
    markerHeight: 2.95,
    hit: [swingHit, swingGroup],
  });

  // Sistem kelopak bunga pink melayang 3D saat Deca berinteraksi ([E] Hirup Wangi Bunga)
  const petalGeo = track(new THREE.PlaneGeometry(0.18, 0.12));
  const petalColors = ['#ff6ba3', '#ff96c2', '#ffc2de', '#fff5fa'];
  const floatingPetals: FloatingPetal[] = [];
  let lastFlowerPetalSeq = getFlowerPetalSeq();

  const spawnPinkPetalBurst = (origin: THREE.Vector3) => {
    for (let i = 0; i < 34; i++) {
      const ang = (i / 34) * Math.PI * 2 + Math.random() * 0.4;
      const rad = 0.6 + Math.random() * 3.8;
      const px = i < 16 ? origin.x + Math.cos(ang) * (0.5 + Math.random() * 1.6) : FX + Math.cos(ang) * rad;
      const pz = i < 16 ? origin.z + Math.sin(ang) * (0.5 + Math.random() * 1.6) : FZ + Math.sin(ang) * rad;
      const py = FY + 0.55 + Math.random() * 0.6;
      const pMat = new THREE.MeshBasicMaterial({
        color: petalColors[i % petalColors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(petalGeo, pMat);
      mesh.position.set(px, py, pz);
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      scene.add(mesh);
      floatingPetals.push({
        mesh,
        vx: (Math.random() - 0.5) * 1.15,
        vy: 0.85 + Math.random() * 1.15,
        vz: (Math.random() - 0.5) * 1.15,
        spinX: (Math.random() - 0.5) * 5.2,
        spinY: (Math.random() - 0.5) * 4.5,
        spinZ: (Math.random() - 0.5) * 4.8,
        age: 0,
        duration: 2.2 + Math.random() * 0.9,
      });
    }
  };

  // Kincir Angin Berputar & Kebun Barat Pondok (Teras Atas)
  const windmillTower = new THREE.Group();
  windmillTower.position.set(-14.2, 1.2, -15.6);
  windmillTower.rotation.y = 0.35;
  scene.add(windmillTower);
  addMesh(new THREE.CylinderGeometry(1.55, 2.0, 2.1, 8), stoneWallMat, 0, 1.05, 0, true, true, windmillTower);
  addMesh(new THREE.CylinderGeometry(1.2, 1.55, 3.2, 8), plasterMat, 0, 3.7, 0, true, true, windmillTower);
  addMesh(new THREE.ConeGeometry(1.65, 1.7, 8), roofMat, 0, 6.1, 0, true, true, windmillTower);
  const windmillRotor = new THREE.Group();
  windmillRotor.position.set(0, 4.7, 1.45);
  windmillTower.add(windmillRotor);
  // 4 baling-baling kayu & kain layar berputar perlahan
  addMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 8), trimWood, 0, 0, 0, true, false, windmillRotor).rotation.x = Math.PI / 2;
  const sailMat = stdMat('#f6efe2', 0.85);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    addBox(0.12, 2.45, 0.1, trimWood, 0, 1.2, 0.1, true, false, arm);
    addBox(0.62, 1.75, 0.04, sailMat, 0.34, 1.45, 0.12, true, false, arm);
    windmillRotor.add(arm);
  }
  colliders.push(boxAt(-14.2, -15.6, 3.6, 3.6));
  interactables.push({
    id: 'windmill',
    pos: new THREE.Vector3(-14.2, 1.2, -15.6),
    radius: 3.5,
    markerHeight: 4.0,
    hit: [windmillTower],
  });

  placeModel(scene, '/models/town/cart.glb', { x: -10.5, y: 1.2, z: -14.2, rotY: 0.55, targetHeight: 1.4 }, isDisposed);
  colliders.push(boxAt(-10.5, -14.2, 1.7, 1.7));
  placeModel(scene, '/models/town/stall-bench.glb', { x: -10.8, y: 1.2, z: -7.2, rotY: Math.PI / 2, targetHeight: 0.68 }, isDisposed);
  colliders.push(boxAt(-10.8, -7.2, 1.8, 0.7));

  // ------------------------------------------------------------------
  // 4d. Spot Piknik Romantis & Pos Lentera Langit di Sisi Barat Rumah (Dekat Kincir Angin)
  // ------------------------------------------------------------------
  const PX = -13.1;
  const PY = 1.2;
  const PZ = -10.55;
  const picnicGroup = new THREE.Group();
  picnicGroup.position.set(PX, PY, PZ);
  scene.add(picnicGroup);

  const blanketMat = track(new THREE.MeshStandardMaterial({ map: tex.picnicBlanket, roughness: 0.94 }));
  const blanketMesh = addBox(3.5, 0.05, 2.75, blanketMat, 0, 0.028, 0, false, true, picnicGroup);
  walkables.push(blanketMesh);

  // Tiga bantal duduk empuk di atas tikar piknik (Deca, Naca, Nanda!)
  addBox(0.68, 0.12, 0.62, stdMat('#ffd2e8', 0.9), -0.82, 0.09, -0.35, false, true, picnicGroup);
  addBox(0.64, 0.12, 0.58, stdMat('#fff6fa', 0.9), 0, 0.09, -0.38, false, true, picnicGroup);
  addBox(0.68, 0.12, 0.62, stdMat('#c4dec9', 0.9), 0.82, 0.09, -0.35, false, true, picnicGroup);

  // Keranjang piknik anyaman + teko porselen + 3 cangkir + piring buah & kue stroberi
  const basketWood = stdMat('#a8723e', 0.85);
  addBox(0.76, 0.42, 0.52, basketWood, -1.12, 0.24, 0.62, true, true, picnicGroup);
  addBox(0.8, 0.08, 0.56, stdMat('#8a5a2c', 0.85), -1.12, 0.46, 0.62, true, true, picnicGroup);
  const picnicCupMat = stdMat('#fcfaf5', 0.35);
  addMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 14), picnicCupMat, 0.12, 0.07, 0.55, false, true, picnicGroup);
  addMesh(new THREE.SphereGeometry(0.11, 8, 8), stdMat('#e0525a', 0.5), 0.0, 0.15, 0.48, false, false, picnicGroup);
  addMesh(new THREE.SphereGeometry(0.1, 8, 8), stdMat('#f4a242', 0.5), 0.22, 0.14, 0.58, false, false, picnicGroup);
  addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10), stdMat('#ffb8d9', 0.7), 0.12, 0.14, 0.68, false, false, picnicGroup);
  // Teko & cangkir teh hangat
  addMesh(new THREE.SphereGeometry(0.15, 10, 10), picnicCupMat, 0.92, 0.19, 0.52, true, false, picnicGroup);
  for (const [cx, cz] of [[0.62, 0.72], [0.92, 0.82], [1.18, 0.68]]) {
    addMesh(new THREE.CylinderGeometry(0.065, 0.055, 0.1, 8), picnicCupMat, cx, 0.1, cz, false, false, picnicGroup);
  }
  // Lentera piknik mini hangat di pojok tikar
  const picnicLampBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff4cc',
      emissive: new THREE.Color('#ffcf66'),
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
  );
  addBox(0.24, 0.34, 0.24, trimWood, 1.28, 0.2, -0.82, true, false, picnicGroup);
  addMesh(new THREE.SphereGeometry(0.1, 8, 8), picnicLampBulbMat, 1.28, 0.22, -0.82, false, false, picnicGroup);

  const picnicHit = addBox(3.5, 0.9, 2.75, invisibleWalkMat, PX, PY + 0.45, PZ, false, false);
  const picnicRig = {
    seats: [
      { x: PX, y: PY + 0.12, z: PZ - 0.36 },        // Tengah (solo / Naca saat bertiga)
      { x: PX - 0.82, y: PY + 0.12, z: PZ - 0.34 }, // Kiri (Deca saat berdua/bertiga)
      { x: PX + 0.82, y: PY + 0.12, z: PZ - 0.34 }, // Kanan (Nanda saat berdua/bertiga)
    ],
    dismountPos: { x: PX, z: PZ + 1.75 },
  };
  colliders.push({ ...boxAt(PX - 1.12, PZ + 0.62, 0.8, 0.6), active: () => !getSittingPicnic() });
  interactables.push({
    id: 'picnic',
    pos: new THREE.Vector3(PX, PY, PZ),
    radius: 2.75,
    markerHeight: 1.75,
    hit: [picnicHit, picnicGroup],
  });

  // Pos Lentera Langit Harapan (di antara jalan barat & tikar piknik)
  const LX = -9.65;
  const LY = 1.2;
  const LZ = -10.85;
  const lanternStandGroup = new THREE.Group();
  lanternStandGroup.position.set(LX, LY, LZ);
  scene.add(lanternStandGroup);
  addBox(1.18, 0.72, 0.88, stdMat('#6b442b', 0.8), 0, 0.36, 0, true, true, lanternStandGroup);
  addBox(1.26, 0.12, 0.96, stdMat('#e8b04a', 0.48), 0, 0.74, 0, true, true, lanternStandGroup);
  const lanternSignTex = track(makeWoodSignTexture('LENTERA', '#d48b28'));
  addBox(1.06, 0.38, 0.06, track(new THREE.MeshStandardMaterial({ map: lanternSignTex, roughness: 0.7 })), 0, 0.38, 0.46, false, false, lanternStandGroup);
  // Tiga lentera kertas emas hangat terpajang di atas meja pos
  const displayLanternMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ffd98a',
      emissive: new THREE.Color('#ffaa38'),
      emissiveIntensity: 0.9,
      roughness: 0.45,
    }),
  );
  const displayLanterns: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const lx = (i - 1) * 0.34;
    const lm = addMesh(
      new THREE.CylinderGeometry(0.13, 0.09, 0.28, 8),
      displayLanternMat,
      lx,
      0.98 + (i === 1 ? 0.08 : 0),
      0,
      false,
      false,
      lanternStandGroup,
    );
    displayLanterns.push(lm);
  }
  const lanternStandHit = addBox(1.4, 1.5, 1.2, invisibleWalkMat, LX, LY + 0.75, LZ, false, false);
  colliders.push(boxAt(LX, LZ, 1.32, 1.05));
  interactables.push({
    id: 'lanterns',
    pos: new THREE.Vector3(LX, LY, LZ),
    radius: 2.55,
    markerHeight: 2.1,
    hit: [lanternStandHit, lanternStandGroup],
  });

  // Sistem Lentera Langit Emas 3D (Sky Lanterns mengapung tenang ke langit malam!)
  const skyLanternGeo = track(new THREE.CylinderGeometry(0.24, 0.16, 0.46, 8));
  const skyLanternRimGeo = track(new THREE.TorusGeometry(0.15, 0.018, 6, 12));
  skyLanternRimGeo.rotateX(Math.PI / 2);
  const skyLanternCoreGeo = track(new THREE.SphereGeometry(0.08, 6, 6));
  const skyLanternCoreMat = track(
    new THREE.MeshBasicMaterial({ color: '#fff8d4' }),
  );
  const skyLanterns: SkyLantern[] = [];
  const lanternSkyLight = new THREE.PointLight('#ffb95c', 0, 28, 1.6);
  lanternSkyLight.position.set(-4, 7.5, -10);
  scene.add(lanternSkyLight);
  let lastLanternSeq = getLanternSeq();

  const enqueueLanternRelease = (anchor: THREE.Vector3) => {
    for (let i = 0; i < 22; i++) {
      const grp = new THREE.Group();
      const lMat = new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? '#ffe09e' : '#ffcf78',
        emissive: new THREE.Color(i % 2 === 0 ? '#ff9e36' : '#ffb84d'),
        emissiveIntensity: 1.55,
        transparent: true,
        opacity: 0.96,
        roughness: 0.5,
      });
      const body = new THREE.Mesh(skyLanternGeo, lMat);
      const rim = new THREE.Mesh(skyLanternRimGeo, trimWood);
      rim.position.y = -0.22;
      const core = new THREE.Mesh(skyLanternCoreGeo, skyLanternCoreMat);
      core.position.y = -0.06;
      grp.add(body, rim, core);
      grp.visible = false;
      scene.add(grp);

      const ang = (i / 22) * Math.PI * 2 + Math.random() * 0.5;
      const spread = 1.2 + Math.random() * 8.5;
      const sx = THREE.MathUtils.clamp(anchor.x + Math.cos(ang) * spread, -17.5, 17.5);
      const sz = THREE.MathUtils.clamp(anchor.z + Math.sin(ang) * spread - 1.5, -19.5, 18.5);
      const sy = anchor.y + 0.9 + Math.random() * 0.8;
      skyLanterns.push({
        group: grp,
        mat: lMat,
        delay: i * 0.22 + Math.random() * 0.18,
        launched: false,
        x: sx,
        y: sy,
        z: sz,
        vy: 1.25 + Math.random() * 0.65,
        driftX: (Math.random() - 0.35) * 0.45,
        driftZ: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        age: 0,
        duration: 11.5 + Math.random() * 4.5,
      });
    }
  };

  // ------------------------------------------------------------------
  // 4e. Sistem Cuaca Lembut Taman (Angin Kelopak Sakura & Hujan Rintik Hangat via InstancedMesh!)
  // ------------------------------------------------------------------
  const SAKURA_COUNT = 120;
  const sakuraGeo = track(new THREE.PlaneGeometry(0.18, 0.12));
  const sakuraMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  const sakuraInst = new THREE.InstancedMesh(sakuraGeo, sakuraMat, SAKURA_COUNT);
  sakuraInst.frustumCulled = false;
  sakuraInst.visible = false;
  const sakuraData: { ox: number; oy: number; oz: number; speed: number; phase: number; spin: number }[] = [];
  const sakuraColors = ['#ff7ec8', '#ffa4db', '#ffc7ea', '#fff4fa'];
  const wDummy = new THREE.Object3D();
  const wCol = new THREE.Color();
  for (let i = 0; i < SAKURA_COUNT; i++) {
    sakuraData.push({
      ox: (Math.random() - 0.5) * 28,
      oy: Math.random() * 14,
      oz: (Math.random() - 0.5) * 26,
      speed: 1.25 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 3.8,
    });
    wCol.set(sakuraColors[i % sakuraColors.length]);
    sakuraInst.setColorAt(i, wCol);
  }
  if (sakuraInst.instanceColor) sakuraInst.instanceColor.needsUpdate = true;
  scene.add(sakuraInst);

  const RAIN_COUNT = 220;
  const rainGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.68, 4));
  const rainMat = track(
    new THREE.MeshBasicMaterial({
      color: '#c9e6ff',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const rainInst = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
  rainInst.frustumCulled = false;
  rainInst.visible = false;
  const rainData: { ox: number; oy: number; oz: number; speed: number }[] = [];
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainData.push({
      ox: (Math.random() - 0.5) * 28,
      oy: Math.random() * 16,
      oz: (Math.random() - 0.5) * 26,
      speed: 15.5 + Math.random() * 4.5,
    });
  }
  scene.add(rainInst);
  const RAIN_SKY_TINT = new THREE.Color('#6f859c');

  // ------------------------------------------------------------------
  // 5. Kotak Surat Awal + Taman Selatan (Api Unggun Piknik & Sudut Bunga)
  // ------------------------------------------------------------------
  const mailboxGroup = new THREE.Group();
  mailboxGroup.position.set(2.55, 0, 18.6);
  scene.add(mailboxGroup);
  addBox(0.86, 0.62, 0.86, plankMat, 0, 0.31, 0, true, true, mailboxGroup);
  addMesh(new THREE.CylinderGeometry(0.08, 0.09, 0.96, 8), trimWood, 0, 0.95, 0, true, true, mailboxGroup);
  const mailBoxBody = addBox(0.66, 0.44, 0.82, stdMat('#b5452f', 0.75), 0, 1.48, 0, true, true, mailboxGroup);
  const mailRoof = addMesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.84, 12, 1, false, 0, Math.PI),
    stdMat('#8f3322', 0.75),
    0,
    1.66,
    0,
    true,
    true,
    mailboxGroup,
  );
  mailRoof.rotation.z = Math.PI / 2;
  mailRoof.rotation.y = Math.PI / 2;
  addBox(0.07, 0.34, 0.16, stdMat('#e8b04a', 0.5), 0.37, 1.62, -0.1, false, false, mailboxGroup);

  colliders.push(boxAt(2.55, 18.6, 1.0, 1.0));
  interactables.push({
    id: 'mailbox',
    pos: new THREE.Vector3(2.55, 0, 18.6),
    radius: 2.3,
    markerHeight: 2.5,
    hit: [mailBoxBody, mailboxGroup],
  });

  // Area Api Unggun Piknik (Selatan-Timur)
  const campfireModel = placeModel(
    scene,
    '/models/nature/campfire_stones.glb',
    { x: 13.0, y: 0, z: 16.2, targetWidth: 1.55, recolor: NATURE_RECOLOR },
    isDisposed,
  );
  const campFireMat = track(new THREE.SpriteMaterial({ map: tex.fire, transparent: true, alphaTest: 0.1 }));
  const campFireSprite = new THREE.Sprite(campFireMat);
  campFireSprite.scale.set(0.85, 0.92, 1);
  campFireSprite.position.set(13.0, 0.58, 16.2);
  scene.add(campFireSprite);
  const campLight = new THREE.PointLight('#ffaa55', 1.6, 14, 2);
  campLight.position.set(13.0, 1.35, 16.2);
  scene.add(campLight);
  colliders.push(boxAt(13.0, 16.2, 1.45, 1.45));
  interactables.push({
    id: 'campfire',
    pos: new THREE.Vector3(13.0, 0, 16.2),
    radius: 2.75,
    markerHeight: 1.75,
    hit: [campFireSprite, campfireModel],
  });
  placeModel(scene, '/models/town/stall-bench.glb', { x: 13.0, y: 0, z: 13.8, rotY: Math.PI / 2, targetHeight: 0.68 }, isDisposed);
  colliders.push(boxAt(13.0, 13.8, 1.8, 0.7));
  placeModel(scene, '/models/town/stall-bench.glb', { x: 15.6, y: 0, z: 16.2, rotY: 0, targetHeight: 0.68 }, isDisposed);
  colliders.push(boxAt(15.6, 16.2, 0.7, 1.8));

  // Sudut Gerobak Bunga & Bangku Santai (Selatan-Barat) + Papan Penunjuk Arah
  placeModel(scene, '/models/town/cart.glb', { x: -13.6, y: 0, z: 15.0, rotY: -0.45, targetHeight: 1.4 }, isDisposed);
  colliders.push(boxAt(-13.6, 15.0, 1.7, 1.7));
  placeModel(scene, '/models/town/stall-bench.glb', { x: -12.6, y: 0, z: 18.2, rotY: Math.PI / 2, targetHeight: 0.68 }, isDisposed);
  colliders.push(boxAt(-12.6, 18.2, 1.8, 0.7));
  const signPostModel = placeModel(
    scene,
    '/models/nature/sign.glb',
    { x: -2.45, y: 0, z: 14.8, rotY: 0.3, targetHeight: 1.4, recolor: NATURE_RECOLOR },
    isDisposed,
  );
  const signPostHit = addBox(0.9, 1.5, 0.9, invisibleWalkMat, -2.45, 0.75, 14.8, false, false);
  colliders.push(boxAt(-2.45, 14.8, 0.5, 0.5));
  interactables.push({
    id: 'signpost',
    pos: new THREE.Vector3(-2.45, 0, 14.8),
    radius: 2.15,
    markerHeight: 1.9,
    hit: [signPostHit, signPostModel],
  });

  // Dermaga Pancing Santai di tepi selatan sungai (Barat Jembatan)
  const pierGroup = new THREE.Group();
  pierGroup.position.set(-6.2, 0, 10.65);
  scene.add(pierGroup);
  const pierDeck = addBox(2.8, 0.16, 1.9, plankMat, 0, 0.1, 0, true, true, pierGroup);
  walkables.push(pierDeck);
  for (const [px, pz] of [[-1.2, -0.78], [1.2, -0.78], [-1.2, 0.78], [1.2, 0.78]]) {
    addMesh(new THREE.CylinderGeometry(0.11, 0.12, 1.05, 8), trimWood, px, -0.1, pz, true, true, pierGroup);
  }
  // Ember kayu + joran bambu + pelampung mengapung di sungai
  addMesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), stdMat('#8c5b37', 0.85), -0.92, 0.39, 0.35, true, true, pierGroup);
  addMesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 10), stdMat('#5ca8d6', 0.35), -0.92, 0.58, 0.35, false, false, pierGroup);
  const rodMesh = addMesh(new THREE.CylinderGeometry(0.025, 0.04, 1.95, 6), stdMat('#b8894d', 0.75), 0.78, 0.85, -0.45, true, false, pierGroup);
  rodMesh.rotation.x = -0.68;
  rodMesh.rotation.z = -0.14;
  const bobberGroup = new THREE.Group();
  bobberGroup.position.set(-5.3, -0.22, 9.25);
  scene.add(bobberGroup);
  addMesh(new THREE.SphereGeometry(0.11, 10, 10), stdMat('#d9463e', 0.4), 0, 0.06, 0, false, false, bobberGroup);
  addMesh(new THREE.SphereGeometry(0.105, 10, 10), stdMat('#fffaf0', 0.4), 0, -0.02, 0, false, false, bobberGroup);
  // Papan kecil "PANCING"
  const fishingSignTex = track(makeWoodSignTexture('PANCING', '#2f728f'));
  addMesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 6), trimWood, -1.65, 0.52, 0.65, true, true, pierGroup);
  addBox(1.22, 0.48, 0.08, track(new THREE.MeshStandardMaterial({ map: fishingSignTex, roughness: 0.75 })), -1.65, 1.05, 0.65, true, true, pierGroup);
  const fishingHit = addBox(3.1, 1.4, 2.1, invisibleWalkMat, -6.2, 0.7, 10.85, false, false);
  colliders.push(boxAt(-7.85, 11.3, 0.55, 0.55));
  interactables.push({
    id: 'fishing',
    pos: new THREE.Vector3(-6.2, 0, 11.2),
    radius: 2.65,
    markerHeight: 2.05,
    hit: [fishingHit, pierGroup],
  });

  // Pos Kembang Api Ulang Tahun di tepi selatan sungai (Timur Jembatan)
  const fwSpotGroup = new THREE.Group();
  fwSpotGroup.position.set(6.2, 0, 11.55);
  scene.add(fwSpotGroup);
  const fwCrate = addBox(1.12, 0.74, 0.92, stdMat('#b5452f', 0.72), 0, 0.37, 0, true, true, fwSpotGroup);
  addBox(1.18, 0.14, 0.98, stdMat('#e8b04a', 0.45), 0, 0.74, 0, true, true, fwSpotGroup);
  const fwSignTex = track(makeWoodSignTexture('KEMBANG API', '#b5452f'));
  addBox(1.06, 0.4, 0.06, track(new THREE.MeshStandardMaterial({ map: fwSignTex, roughness: 0.7 })), 0, 0.38, 0.48, false, false, fwSpotGroup);
  // Tiga tabung roket kembang api warna-warni mencuat dari kotak
  const rocketTubeColors = ['#e84a5f', '#4ea8de', '#f4c84b'];
  const sparkTipMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff2b0',
      emissive: new THREE.Color('#ffcf56'),
      emissiveIntensity: 0.9,
      roughness: 0.3,
    }),
  );
  rocketTubeColors.forEach((col, i) => {
    const rx = (i - 1) * 0.28;
    const tube = addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 8), stdMat(col, 0.55), rx, 1.0, (i % 2) * 0.1 - 0.05, true, false, fwSpotGroup);
    tube.rotation.z = (i - 1) * -0.14;
    const cone = addMesh(new THREE.ConeGeometry(0.105, 0.24, 8), stdMat('#fffaf0', 0.5), rx + (i - 1) * 0.05, 1.38, (i % 2) * 0.1 - 0.05, true, false, fwSpotGroup);
    cone.rotation.z = (i - 1) * -0.14;
    if (i === 1) {
      addMesh(new THREE.SphereGeometry(0.09, 8, 8), sparkTipMat, 0, 1.56, 0.05, false, false, fwSpotGroup);
    }
  });
  colliders.push(boxAt(6.2, 11.55, 1.3, 1.1));
  interactables.push({
    id: 'fireworks',
    pos: new THREE.Vector3(6.2, 0, 11.55),
    radius: 2.55,
    markerHeight: 2.05,
    hit: [fwCrate, fwSpotGroup],
  });

  // ------------------------------------------------------------------
  // 6. Pasar Gerai Buah Bu Sari (Alun-Alun Tengah Timur)
  // ------------------------------------------------------------------
  const stallGroup = new THREE.Group();
  stallGroup.position.set(11.8, 0, 2.4);
  scene.add(stallGroup);
  placeModel(stallGroup, '/models/town/stall-red.glb', { x: 0, y: 0, z: 0, fitBox: [3.45, 3.05, 2.0] }, isDisposed);
  placeModel(stallGroup, '/models/town/stall-stool.glb', { x: 2.35, y: 0, z: 0.45, scale: 2.05 }, isDisposed);
  const fruitHex = ['#d6453a', '#f29538', '#7cc956', '#f4d35e'];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      addMesh(
        new THREE.SphereGeometry(0.12, 10, 10),
        stdMat(fruitHex[i], 0.55),
        -0.95 + i * 0.64 + (j - 1) * 0.14,
        1.08,
        0.5 + (j % 2) * 0.14,
        false,
        false,
        stallGroup,
      );
    }
  }
  colliders.push(boxAt(11.8, 2.4, 3.5, 1.6));

  // Gerai hijau dekoratif di sebelah pasar agar suasana pasar taman makin hidup
  placeModel(scene, '/models/town/stall-green.glb', { x: 16.8, y: 0, z: 3.1, rotY: -0.22, fitBox: [3.2, 2.95, 1.9] }, isDisposed);
  colliders.push(boxAt(16.8, 3.1, 3.2, 1.9));
  placeModel(scene, '/models/town/stall-bench.glb', { x: 15.6, y: 0, z: 6.4, rotY: Math.PI / 2, targetHeight: 0.68 }, isDisposed);
  colliders.push(boxAt(15.6, 6.4, 1.8, 0.7));

  const vendorSheet = createCharacterSheet(giftConfig.characters.vendor);
  const vendorSpr = makeSprite(vendorSheet, 4, 4, 1.38, 2.08);
  loadSpriteTextureInto(vendorSpr.tex, giftConfig.characters.vendorSpriteSheet, isDisposed);
  vendorSpr.sprite.position.set(13.75, 1.05, 2.95);
  scene.add(vendorSpr.sprite);
  interactables.push({
    id: 'vendor',
    pos: new THREE.Vector3(12.4, 0, 3.4),
    radius: 3.0,
    markerHeight: 2.6,
    hit: [vendorSpr.sprite],
  });

  // Keranjang Buah (tempat kunci rumah tersembunyi)
  const basketGroup = new THREE.Group();
  basketGroup.position.set(9.6, 0, 3.85);
  scene.add(basketGroup);
  const basketHit = addBox(1.0, 0.8, 1.0, invisibleWalkMat, 0, 0.4, 0, false, false, basketGroup);
  const basketModel = placeModel(
    basketGroup,
    '/models/nature/pot_large.glb',
    { x: 0, y: 0, z: 0, fitBox: [1.0, 0.62, 1.0], recolor: { wood: '#a8703b' } },
    isDisposed,
  );
  addMesh(new THREE.SphereGeometry(0.15, 10, 10), stdMat('#d6453a', 0.5), -0.18, 0.62, -0.08, false, false, basketGroup);
  addMesh(new THREE.SphereGeometry(0.15, 10, 10), stdMat('#f29538', 0.5), 0.15, 0.62, -0.05, false, false, basketGroup);
  addMesh(new THREE.SphereGeometry(0.15, 10, 10), stdMat('#82cc58', 0.5), -0.02, 0.64, 0.16, false, false, basketGroup);
  const keyGlint = addMesh(
    new THREE.OctahedronGeometry(0.13, 0),
    stdMat('#f7d463', 0.25, '#f2be52', 0.9),
    0.22,
    0.84,
    0.14,
    false,
    false,
    basketGroup,
  );

  colliders.push(boxAt(9.6, 3.85, 1.05, 0.95));
  interactables.push({
    id: 'basket',
    pos: new THREE.Vector3(9.6, 0, 3.85),
    radius: 2.3,
    markerHeight: 1.9,
    hit: [basketHit, basketModel],
  });

  // ------------------------------------------------------------------
  // 7. Dek Kayu "MAIN & FOTO" Menyatu (Arcade + Photobooth berdampingan seperti video!)
  // ------------------------------------------------------------------
  const deckPlankMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.planks, 6, 2.4)), roughness: 0.85 }),
  );
  walkables.push(addBox(10.6, 0.12, 3.8, deckPlankMat, -10.3, 0.06, 2.35, false, true));

  // Kiri Dek: Pergola Kanopi Hijau-Putih + Kabinet Arcade Retro
  const arcadeGroup = new THREE.Group();
  arcadeGroup.position.set(-12.9, 0, 2.0);
  scene.add(arcadeGroup);
  const arcadeAwningMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.arcadeAwning, 2, 1)), roughness: 0.8 }),
  );
  const arcadeBody = stdMat('#3c2620', 0.65);
  const arcadeTrim = stdMat('#e8b04a', 0.4);
  const arcadeScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.arcadeScreen,
      emissive: new THREE.Color('#233447'),
      emissiveIntensity: 0.6,
      roughness: 0.25,
    }),
  );

  for (const [px, pz] of [[-1.5, -0.85], [1.5, -0.85], [-1.5, 1.35], [1.5, 1.35]]) {
    addBox(0.14, 2.85, 0.14, trimWood, px, 1.52, pz, true, true, arcadeGroup);
  }
  const arcadeCanopy = addBox(3.55, 0.14, 2.85, arcadeAwningMat, 0, 3.06, 0.25, true, true, arcadeGroup);
  arcadeCanopy.rotation.x = 0.2;
  addBox(3.55, 0.22, 0.08, arcadeAwningMat, 0, 2.68, 1.62, false, false, arcadeGroup);
  const arcadeCabinet = addBox(1.32, 2.1, 1.0, arcadeBody, 0, 1.18, 0.05, true, true, arcadeGroup);
  addBox(1.36, 0.3, 1.08, stdMat('#271915', 0.6), 0, 2.34, 0.12, true, true, arcadeGroup);
  addBox(1.18, 0.2, 0.08, stdMat('#3f294d', 0.4, '#8b68a8', 0.45), 0, 2.34, 0.66, false, false, arcadeGroup);
  addBox(1.04, 0.9, 0.08, arcadeScreenMat, 0, 1.65, 0.56, false, false, arcadeGroup);
  addBox(1.3, 0.16, 0.48, stdMat('#4d3228', 0.7), 0, 1.08, 0.66, true, true, arcadeGroup);
  addMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), stdMat('#c8c8c8', 0.3), -0.32, 1.22, 0.72, false, false, arcadeGroup);
  addMesh(new THREE.SphereGeometry(0.06, 8, 8), stdMat('#d6453a', 0.35), -0.32, 1.32, 0.72, false, false, arcadeGroup);
  addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), arcadeTrim, 0.16, 1.17, 0.72, false, false, arcadeGroup);
  addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), stdMat('#4fa3d1', 0.35), 0.34, 1.17, 0.72, false, false, arcadeGroup);

  colliders.push(boxAt(-12.9, 2.0, 1.65, 1.45));
  interactables.push({
    id: 'arcade',
    pos: new THREE.Vector3(-12.9, 0, 3.1),
    radius: 2.6,
    markerHeight: 3.2,
    hit: [arcadeCabinet, arcadeGroup],
  });

  // Kanan Dek: Studio Photobooth (backdrop putih + softbox + DSLR + papan MAIN & FOTO)
  const photoGroup = new THREE.Group();
  photoGroup.position.set(-7.6, 0, 2.0);
  scene.add(photoGroup);
  const darkMetal = stdMat('#1f2124', 0.55);

  addMesh(new THREE.CylinderGeometry(0.05, 0.05, 2.75, 8), darkMetal, -1.75, 1.44, -0.75, true, true, photoGroup);
  addMesh(new THREE.CylinderGeometry(0.05, 0.05, 2.75, 8), darkMetal, 1.75, 1.44, -0.75, true, true, photoGroup);
  addMesh(new THREE.CylinderGeometry(0.05, 0.05, 3.65, 8), darkMetal, 0, 2.8, -0.75, true, true, photoGroup).rotation.z = Math.PI / 2;
  const backdropMesh = addBox(3.35, 2.6, 0.08, stdMat('#f6f8fa', 0.72), 0, 1.42, -0.72, true, true, photoGroup);

  // Softbox studio
  addMesh(new THREE.CylinderGeometry(0.03, 0.03, 1.75, 8), darkMetal, -1.85, 0.96, 0.55, true, false, photoGroup);
  const lampHead = addBox(0.38, 0.32, 0.24, darkMetal, -1.85, 1.88, 0.55, true, false, photoGroup);
  lampHead.rotation.y = 0.55;
  addBox(0.32, 0.26, 0.04, stdMat('#fffbf0', 0.4, '#fff2cc', 0.8), -1.74, 1.88, 0.49, false, false, photoGroup).rotation.y = 0.55;

  // DSLR tripod
  addMesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8), darkMetal, 1.45, 0.65, 1.2, true, false, photoGroup);
  for (let leg = 0; leg < 3; leg++) {
    const a = (leg * Math.PI * 2) / 3;
    const lMesh = addMesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.75, 6),
      darkMetal,
      1.45 + Math.cos(a) * 0.22,
      0.34,
      1.2 + Math.sin(a) * 0.22,
      false,
      false,
      photoGroup,
    );
    lMesh.rotation.z = Math.cos(a) * 0.45;
    lMesh.rotation.x = -Math.sin(a) * 0.45;
  }
  const cameraBody = addBox(0.46, 0.3, 0.34, darkMetal, 1.45, 1.28, 1.2, true, true, photoGroup);
  cameraBody.rotation.y = -0.35;
  const lensMesh = addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12), stdMat('#3c444d', 0.3), 1.37, 1.28, 1.0, false, false, photoGroup);
  lensMesh.rotation.x = Math.PI / 2;
  lensMesh.rotation.z = 0.35;

  // Papan "MAIN & FOTO" di tepi depan dek
  const signMat = track(new THREE.MeshStandardMaterial({ map: tex.signPlaque, roughness: 0.7 }));
  addMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), darkMetal, -2.55, 0.36, 2.05, true, false, photoGroup);
  const signBoard = addBox(1.38, 0.54, 0.08, signMat, -2.55, 0.82, 2.05, true, true, photoGroup);
  signBoard.rotation.x = -0.15;

  colliders.push(boxAt(-7.6, 1.25, 3.6, 0.6));
  colliders.push(boxAt(-6.15, 3.2, 0.65, 0.65));
  interactables.push({
    id: 'photobooth',
    pos: new THREE.Vector3(-7.6, 0, 3.15),
    radius: 2.7,
    markerHeight: 3.0,
    hit: [backdropMesh, cameraBody, signBoard, photoGroup],
  });

  // ------------------------------------------------------------------
  // 8. Pohon Dalam Taman + Hutan Perimeter Melingkar (bebas batas kosong!)
  // ------------------------------------------------------------------
  const treeModels = [
    '/models/nature/tree_oak.glb',
    '/models/nature/tree_detailed.glb',
    '/models/nature/tree_default.glb',
    '/models/nature/tree_pineRoundA.glb',
    '/models/nature/tree_small.glb',
  ];

  // Pohon-pohon rindang di dalam area taman
  const innerTrees: [number, number, number, number][] = [
    [-18.2, 20.0, 0, 4.7], [-17.5, 13.2, 0, 4.3], [-8.5, 19.6, 0, 4.1],
    [18.2, 19.8, 0, 4.6], [18.0, 12.6, 0, 4.2], [7.8, 20.2, 0, 3.9],
    [-18.4, 6.2, 0, 4.5], [-18.2, -1.2, 0, 4.6], [18.5, -1.0, 0, 4.4],
    [-18.2, -6.5, 1.2, 4.9], [-17.8, -19.0, 1.2, 5.1], [-9.8, -19.2, 1.2, 4.6],
    [18.2, -6.5, 1.2, 4.8], [17.8, -18.8, 1.2, 5.0], [9.8, -19.2, 1.2, 4.7],
    [15.4, -14.8, 1.2, 4.4], [-15.8, -9.8, 1.2, 4.5],
  ];
  innerTrees.forEach(([tx, tz, ty, th], idx) => {
    placeModel(
      scene,
      treeModels[idx % treeModels.length],
      { x: tx, y: ty, z: tz, rotY: idx * 1.15, targetHeight: th, recolor: NATURE_RECOLOR },
      isDisposed,
    );
    colliders.push(boxAt(tx, tz, 0.9, 0.9));
  });

  // Hutan perimeter lebat di luar pagar putih agar dunia terasa menyambung luas
  const outerTrees: [number, number, number, number][] = [
    // Tepi barat
    [-24.0, 22.0, 0, 5.4], [-25.5, 15.0, 0, 5.1], [-23.8, 5.5, 0, 5.3], [-25.2, -1.2, 0, 5.6],
    [-24.2, -8.5, 1.2, 5.5], [-25.8, -15.5, 1.2, 5.8], [-24.0, -23.0, 1.2, 5.4],
    [-31.0, 18.0, 0, 6.0], [-30.5, 2.0, 0, 5.8], [-31.5, -12.0, 1.2, 6.2],
    // Tepi timur
    [24.2, 21.5, 0, 5.3], [25.4, 14.5, 0, 5.2], [23.9, 5.0, 0, 5.5], [25.0, -1.5, 0, 5.4],
    [24.0, -8.8, 1.2, 5.6], [25.5, -16.0, 1.2, 5.9], [23.8, -23.2, 1.2, 5.5],
    [31.0, 17.0, 0, 6.1], [30.8, 1.5, 0, 5.7], [31.2, -13.0, 1.2, 6.0],
    // Tepi utara (belakang pondok)
    [-17.0, -25.0, 1.2, 5.6], [-10.0, -25.8, 1.2, 5.8], [-3.5, -25.2, 1.2, 5.4],
    [4.0, -25.5, 1.2, 5.7], [11.0, -25.8, 1.2, 5.5], [17.5, -25.0, 1.2, 5.9],
    [-13.5, -31.0, 1.2, 6.4], [0.0, -31.5, 1.2, 6.5], [14.0, -31.0, 1.2, 6.3],
    // Tepi selatan (belakang pagar depan)
    [-16.5, 26.2, 0, 5.2], [-8.5, 26.8, 0, 5.0], [8.5, 26.8, 0, 5.1], [16.5, 26.2, 0, 5.4],
  ];
  outerTrees.forEach(([tx, tz, ty, th], idx) => {
    placeModel(
      scene,
      treeModels[(idx + 2) % treeModels.length],
      { x: tx, y: ty, z: tz, rotY: idx * 1.37, targetHeight: th, recolor: NATURE_RECOLOR, castShadow: false },
      isDisposed,
    );
  });

  // Semak rimbun & bunga-bunga warna-warni di sepanjang jalan & sudut taman
  const flowerModels = [
    '/models/nature/flower_purpleA.glb',
    '/models/nature/flower_yellowA.glb',
    '/models/nature/flower_redA.glb',
  ];
  const flowerSpots: [number, number, number][] = [
    // Sepanjang jalan selatan
    [-2.4, 20.4, 0], [2.4, 20.6, 0], [-2.4, 17.5, 0], [-2.4, 13.4, 0], [2.4, 13.4, 0],
    [-8.0, 14.5, 0], [-14.8, 17.8, 0], [8.2, 14.4, 0], [10.4, 18.8, 0],
    // Sepanjang alun-alun tengah & depan dek MAIN & FOTO
    [-2.4, 6.6, 0], [2.4, 6.6, 0], [-4.4, 3.6, 0], [-15.8, 4.2, 0], [-16.0, 1.4, 0],
    [6.6, 3.4, 0], [8.0, 6.8, 0], [14.0, 6.8, 0],
    // Sepanjang jalan atas & taman pondok (sisakan ruang lega untuk ayunan depan rumah di kiri!)
    [-2.4, -5.2, 1.2], [2.4, -5.2, 1.2], [-2.4, -7.8, 1.2], [2.4, -7.8, 1.2],
    [3.1, -11.4, 1.2],
    [-7.4, -14.8, 1.2],
    [-8.4, -12.6, 1.2], [-16.6, -11.4, 1.2],
  ];
  flowerSpots.forEach(([fx, fz, fy], idx) => {
    placeModel(
      scene,
      idx % 2 === 0 ? '/models/nature/plant_bushDetailed.glb' : '/models/nature/plant_bushLarge.glb',
      { x: fx, y: fy, z: fz, rotY: idx * 0.9, targetHeight: 0.92, recolor: NATURE_RECOLOR },
      isDisposed,
    );
    for (let k = 0; k < 2; k++) {
      const ang = idx + k * 2.4;
      placeModel(
        scene,
        flowerModels[(idx + k) % flowerModels.length],
        {
          x: fx + Math.cos(ang) * 0.52,
          y: fy,
          z: fz + Math.sin(ang) * 0.52,
          rotY: ang,
          targetHeight: 0.55,
          recolor: NATURE_RECOLOR,
          castShadow: false,
        },
        isDisposed,
      );
    }
  });
  for (const [gx, gz, gy] of [
    [-5.5, 19.2, 0], [5.5, 19.0, 0], [15.0, 19.6, 0], [-15.2, 19.6, 0],
    [-5.4, 7.2, 0], [5.6, 7.0, 0], [-6.2, -6.2, 1.2], [6.4, -6.0, 1.2], [16.6, -12.4, 1.2], [-13.5, -6.2, 1.2],
  ]) {
    placeModel(scene, '/models/nature/grass_leafs.glb', { x: gx, y: gy, z: gz, scale: 2.3, recolor: NATURE_RECOLOR, castShadow: false }, isDisposed);
  }

  // Lentera jalan Kenney Fantasy Town Kit + bola pendar + cahaya hangat malam hari
  const lampLights: THREE.PointLight[] = [];
  const lanternBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff4cc',
      emissive: new THREE.Color('#ffcf66'),
      emissiveIntensity: 0.3,
      roughness: 0.3,
    }),
  );
  const lampCoords: [number, number, number][] = [
    [-2.5, 19.2, 0],
    [2.5, 12.2, 0],
    [-2.5, 12.2, 0],
    [-4.8, 7.0, 0],
    [-15.6, 6.8, 0],
    [6.6, 6.8, 0],
    [-2.7, -0.5, 0],
    [2.7, -0.5, 0],
    [-2.7, -6.4, 1.2],
    [2.7, -6.4, 1.2],
    [5.7, -12.2, 1.2],
    [-7.2, -11.4, 1.2],
  ];
  const bulbGeo = track(new THREE.SphereGeometry(0.19, 10, 10));
  lampCoords.forEach(([lx, lz, ly], idx) => {
    placeModel(scene, '/models/town/lantern.glb', { x: lx, y: ly, z: lz, targetHeight: 2.9 }, isDisposed);
    const bulb = new THREE.Mesh(bulbGeo, lanternBulbMat);
    bulb.position.set(lx, ly + 2.52, lz);
    scene.add(bulb);
    colliders.push(boxAt(lx, lz, 0.45, 0.45));
    if (idx === 0 || idx === 2 || idx === 3 || idx === 5 || idx === 9 || idx === 10) {
      const pl = new THREE.PointLight('#ffdf96', 0.5, 13.5, 2);
      pl.position.set(lx, ly + 2.55, lz);
      scene.add(pl);
      lampLights.push(pl);
    }
  });

  // 4 lampu taman pendek di tepi gerbang taman bunga pink + cahaya hangat malam
  const gardenLampAngles = [158, 202, 68, 112];
  for (const deg of gardenLampAngles) {
    const rad = THREE.MathUtils.degToRad(deg);
    const glx = FX + Math.cos(rad) * 3.68;
    const glz = FZ + Math.sin(rad) * 3.68;
    addBox(0.24, 0.24, 0.24, gardenStoneMat, glx, FY + 0.12, glz, true, true);
    addMesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8), trimWood, glx, FY + 0.58, glz, true, true);
    addMesh(new THREE.SphereGeometry(0.145, 10, 10), lanternBulbMat, glx, FY + 1.02, glz, false, false);
  }
  const flowerGardenLight = new THREE.PointLight('#ffe0b8', 0.45, 14.5, 2);
  flowerGardenLight.position.set(FX, FY + 3.2, FZ);
  scene.add(flowerGardenLight);
  lampLights.push(flowerGardenLight);

  // Kunang-kunang emas melayang di atas sungai, bunga, air mancur, dan taman saat Senja & Malam
  const fireflyCount = 48;
  const fireflyBase: { x: number; y: number; z: number; phase: number; speed: number }[] = [];
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const fx = (((i * 73.1 + 11) % 36) - 18) + Math.sin(i * 1.9) * 1.4;
    const fz = (((i * 41.7 + 7) % 38) - 18) + Math.cos(i * 2.3) * 1.4;
    const baseY = fz < -3.7 ? 1.2 : 0;
    const fy = baseY + 0.75 + (i % 5) * 0.38;
    fireflyBase.push({ x: fx, y: fy, z: fz, phase: i * 0.9, speed: 0.7 + (i % 4) * 0.22 });
    fireflyPositions[i * 3] = fx;
    fireflyPositions[i * 3 + 1] = fy;
    fireflyPositions[i * 3 + 2] = fz;
  }
  const ffGeo = track(new THREE.BufferGeometry());
  ffGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
  const ffCanvas = document.createElement('canvas');
  ffCanvas.width = 32;
  ffCanvas.height = 32;
  const ffCtx = ffCanvas.getContext('2d');
  if (ffCtx) {
    const g = ffCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255, 248, 196, 1)');
    g.addColorStop(0.45, 'rgba(255, 218, 102, 0.85)');
    g.addColorStop(1, 'rgba(255, 200, 60, 0)');
    ffCtx.fillStyle = g;
    ffCtx.fillRect(0, 0, 32, 32);
  }
  const ffTex = track(smoothTexture(ffCanvas, false));
  const ffMat = track(
    new THREE.PointsMaterial({
      map: ffTex,
      size: 0.62,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const fireflies = new THREE.Points(ffGeo, ffMat);
  scene.add(fireflies);

  // Sistem Kembang Api 3D (roket naik + ledakan partikel warna-warni di langit taman)
  const fwPalette = [
    new THREE.Color('#ffe066'),
    new THREE.Color('#ff85b3'),
    new THREE.Color('#6ce5ff'),
    new THREE.Color('#7ef5a2'),
    new THREE.Color('#ff8a5c'),
    new THREE.Color('#c79dff'),
  ];
  const fwFlashLight = new THREE.PointLight('#ffe6a3', 0, 34, 1.5);
  fwFlashLight.position.set(0, 8, 4);
  scene.add(fwFlashLight);
  const fwRockets: FireworkRocket[] = [];
  const fwBursts: FireworkBurst[] = [];
  let lastFireworkSeq = getFireworkSeq();
  let lastChickenPetSeq = getChickenPetSeq();
  const chickenEmotes = new EmoteBubbleManager();

  const enqueueFireworkShow = (anchor: THREE.Vector3) => {
    const spreads = [-4.2, 4.0, -0.6, 2.5, -2.6, 0.8];
    const delays = [0, 0.35, 0.72, 1.12, 1.55, 1.98];
    spreads.forEach((sx, idx) => {
      const col = fwPalette[(idx + Math.floor(Math.random() * fwPalette.length)) % fwPalette.length];
      const spMat = new THREE.SpriteMaterial({
        map: ffTex,
        color: col,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Sprite(spMat);
      mesh.scale.set(0.9, 1.2, 1);
      mesh.visible = false;
      scene.add(mesh);

      const rx = THREE.MathUtils.clamp(anchor.x + sx, -16.5, 16.5);
      const rz = THREE.MathUtils.clamp(anchor.z - (3.6 + (idx % 3) * 1.25), -17.5, 17.5);
      const startY = anchor.y + 0.6;
      const targetY = anchor.y + 3.2 + (idx % 3) * 0.75;
      fwRockets.push({
        delay: delays[idx],
        launched: false,
        x: rx,
        y: startY,
        z: rz,
        targetY,
        vy: 11.5 + (idx % 2) * 1.2,
        color: col,
        mesh,
      });
    });
  };

  const spawnFireworkBurst = (x: number, y: number, z: number, primary: THREE.Color) => {
    const count = 64;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const secondary = fwPalette[Math.floor(Math.random() * fwPalette.length)];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const ringFactor = i < 24 ? 1.0 : 0.45 + Math.random() * 0.65;
      const speed = (2.6 + Math.random() * 2.2) * ringFactor;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed * 0.85 + 0.45;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed * 0.6;
      const c = i % 3 === 0 ? secondary : i % 7 === 0 ? new THREE.Color('#fffaf0') : primary;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      map: ffTex,
      size: 1.48,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.renderOrder = 18;
    scene.add(points);
    fwBursts.push({ points, velocities, age: 0, duration: 1.75 });
    fwFlashLight.position.set(x, y, z);
    fwFlashLight.color.copy(primary);
    fwFlashLight.intensity = 6.2;
    sfx.fireworkBurst();
  };

  // ------------------------------------------------------------------
  // 9. Lima ayam chibi ilustrasi PNG berkeliaran di seluruh penjuru taman
  // ------------------------------------------------------------------
  const chickCanvas = createChickenSheet();
  const chickenHomes = [
    { x: 9.2, z: 19.2, r: 2.8 },
    { x: 15.8, z: 13.0, r: 2.4 },
    { x: -9.5, z: 19.4, r: 2.6 },
    { x: -8.6, z: -6.4, r: 2.6 },
    { x: 16.8, z: -15.4, r: 2.0 },
  ];
  const chickens: Chicken[] = chickenHomes.map((home, idx) => {
    const cSpr = makeSprite(chickCanvas, 2, 2, 0.88, 0.88);
    loadSpriteTextureInto(cSpr.tex, giftConfig.characters.chickenSpriteSheet, isDisposed);
    const y0 = home.z < -3.7 ? 1.2 : 0;
    const pos = new THREE.Vector3(home.x, y0 + 0.4, home.z);
    cSpr.sprite.position.copy(pos);
    scene.add(cSpr.sprite);
    const ch: Chicken = {
      sprite: cSpr.sprite,
      tex: cSpr.tex,
      pos,
      target: pos.clone(),
      wait: 0.7 + idx * 0.6,
      anim: idx * 0.4,
      hopTimer: 0,
      facingRight: idx % 2 === 0,
      home,
    };
    interactables.push({
      id: 'chicken',
      pos: ch.pos,
      radius: 2.05,
      markerHeight: 1.15,
      hit: [cSpr.sprite],
    });
    return ch;
  });

  // ------------------------------------------------------------------
  // 9b. Dua Kucing Luar Rumah: Asep (Hitam Tuksedo) & Ucup (Kucing Mujaer)
  //     Bebas keliling taman saat Cerah/Sakura, dan OTOMATIS lari berteduh saat Hujan!
  // ------------------------------------------------------------------
  const outCatFallback = document.createElement('canvas');
  outCatFallback.width = 128;
  outCatFallback.height = 64;
  const outCatShadowGeo = track(new THREE.CircleGeometry(0.36, 16));
  outCatShadowGeo.rotateX(-Math.PI / 2);
  const outCatShadowMat = track(
    new THREE.MeshBasicMaterial({ color: '#1b1a18', transparent: true, opacity: 0.22, depthWrite: false }),
  );
  const outdoorCatEmotes = new EmoteBubbleManager();

  const makeOutdoorCat = (
    id: 'cat_asep' | 'cat_ucup',
    spriteUrl: string,
    baseY: number,
    nodes: { x: number; z: number; neighbors: number[]; napSpot?: boolean }[],
    shelter: { x: number; y: number; z: number; faceRight: boolean },
    getPetSeq: () => number,
  ): OutdoorCat => {
    const spr = makeSprite(outCatFallback, 4, 2, 1.06, 1.06);
    loadSpriteTextureInto(spr.tex, spriteUrl, isDisposed);
    const shadow = new THREE.Mesh(outCatShadowGeo, outCatShadowMat);
    const pos = new THREE.Vector3(nodes[0].x, baseY + 0.48, nodes[0].z);
    const target = new THREE.Vector3(nodes[1].x, baseY + 0.48, nodes[1].z);
    spr.sprite.position.copy(pos);
    shadow.position.set(pos.x, baseY + 0.04, pos.z);
    scene.add(spr.sprite, shadow);

    interactables.push({
      id,
      pos,
      radius: 2.25,
      markerHeight: 1.18,
      hit: [spr.sprite],
    });

    return {
      id,
      sprite: spr.sprite,
      tex: spr.tex,
      shadow,
      pos,
      target,
      baseY,
      nodes,
      nodeIdx: 0,
      nextIdx: 1,
      wait: 1.4,
      mode: 'sit',
      facingRight: true,
      anim: 0,
      hopTimer: 0,
      shelter,
      wasSheltering: false,
      getPetSeq,
      lastPetSeq: getPetSeq(),
    };
  };

  const outdoorCats: OutdoorCat[] = [
    // Asep (kucing hitam tuksedo): main di teras atas depan rumah, berteduh di beranda rumah saat hujan!
    makeOutdoorCat(
      'cat_asep',
      giftConfig.characters.asepSpriteSheet,
      1.2,
      [
        { x: 2.35, z: -10.5, neighbors: [1, 2, 3], napSpot: true },
        { x: -2.45, z: -10.4, neighbors: [0, 4, 5], napSpot: true },
        { x: 5.55, z: -9.35, neighbors: [0, 3], napSpot: true },
        { x: 2.15, z: -6.45, neighbors: [0, 2, 4] },
        { x: -2.25, z: -6.55, neighbors: [1, 3] },
        { x: -6.65, z: -9.3, neighbors: [1], napSpot: true },
      ],
      { x: 1.12, y: 1.38, z: -12.78, faceRight: false },
      getAsepPetSeq,
    ),
    // Ucup (kucing mujaer): main di alun-alun tengah dekat Arcade & Pasar, berteduh di bawah kanopi Arcade saat hujan!
    makeOutdoorCat(
      'cat_ucup',
      giftConfig.characters.ucupSpriteSheet,
      0,
      [
        { x: -6.2, z: 5.35, neighbors: [1, 2], napSpot: true },
        { x: -11.2, z: 4.85, neighbors: [0, 5], napSpot: true },
        { x: -2.6, z: 5.65, neighbors: [0, 3] },
        { x: 3.1, z: 5.35, neighbors: [2, 4], napSpot: true },
        { x: 7.6, z: 5.25, neighbors: [3], napSpot: true },
        { x: -12.6, z: 4.2, neighbors: [1] },
      ],
      { x: -11.75, y: 0.12, z: 2.35, faceRight: true },
      getUcupPetSeq,
    ),
  ];

  // ------------------------------------------------------------------
  // 10. Tanda seru emas (!) penunjuk tujuan bab aktif
  // ------------------------------------------------------------------
  const exclaimTex = track(smoothTexture(createExclaimCanvas(), false));
  const exclaimMat = track(new THREE.SpriteMaterial({ map: exclaimTex, transparent: true, alphaTest: 0.12 }));
  const exclaim = new THREE.Sprite(exclaimMat);
  exclaim.scale.set(0.5, 0.78, 1);
  scene.add(exclaim);

  const groundHeight = (x: number, z: number): number => {
    if (Math.abs(x) <= 2.15 && z <= -0.7 && z >= -3.7) {
      const f = (-0.7 - z) / 3.0;
      return THREE.MathUtils.clamp(f, 0, 1) * 1.2;
    }
    if (z < -3.7) return 1.2;
    if (Math.abs(x) <= 1.9 && z >= 7.7 && z <= 11.3) {
      const dist = Math.abs(z - 9.5) / 1.8;
      return 0.18 * (1 - dist * 0.5);
    }
    return 0;
  };

  // Hitung pencahayaan warna sprite 2D berdasarkan waktu (siang/senja/malam) + kedekatan dengan lentera & api unggun
  const spriteTintAt = (x: number, z: number, out: THREE.Color) => {
    out.copy(curSpriteBase);
    if (curWarmStrength.value <= 0.01) return;

    let glow = 0;
    // Pendar hangat api unggun piknik (13.0, 16.2)
    const dCamp = Math.hypot(x - 13.0, z - 16.2);
    if (dCamp < 6.5) {
      glow = Math.max(glow, (1 - dCamp / 6.5) * 0.9);
    }
    // Pendar hangat jendela & beranda pondok saat malam
    const dHouse = Math.hypot(x, z + 13.0);
    if (dHouse < 7.2) {
      glow = Math.max(glow, (1 - dHouse / 7.2) * 0.62);
    }
    // Pendar hangat taman bunga pink & air mancur saat senja/malam
    const dFlowerGarden = Math.hypot(x - FX, z - FZ);
    if (dFlowerGarden < 6.4) {
      glow = Math.max(glow, (1 - dFlowerGarden / 6.4) * 0.72);
    }
    // Pendar hangat dari 12 lentera jalan
    for (let i = 0; i < lampCoords.length; i++) {
      const [lx, lz] = lampCoords[i];
      const dl = Math.hypot(x - lx, z - lz);
      if (dl < 5.2) {
        glow = Math.max(glow, (1 - dl / 5.2) * 0.65);
      }
    }
    if (glow > 0) {
      out.lerp(WARM_GLOW_TINT, Math.min(0.85, glow * curWarmStrength.value));
    }
  };

  const update = (dt: number, t: number, player: THREE.Vector3) => {
    waterTex.offset.x = (t * 0.14) % 1;
    windmillRotor.rotation.z = -t * 0.55;
    bobberGroup.position.y = -0.22 + Math.sin(t * 3.4) * 0.04;
    sparkTipMat.emissiveIntensity = 0.7 + Math.sin(t * 11) * 0.35;

    // Transisi halus suasana Siang • Senja • Malam Berkunang-kunang (+ nuansa lembut saat Hujan Rintik)
    const tod = getTimeOfDay();
    const weather = getWeather();
    const atm = ATMOSPHERE[tod];
    const blend = dt > 0 ? Math.min(1, dt * 3.8) : 1;
    const targetSky = weather === 'rain' ? atm.sky.clone().lerp(RAIN_SKY_TINT, tod === 'night' ? 0.25 : 0.42) : atm.sky;
    bgColor.lerp(targetSky, blend);
    fog.color.copy(bgColor);
    hemi.color.lerp(atm.hemiSky, blend);
    hemi.groundColor.lerp(atm.hemiGround, blend);
    hemi.intensity += ((weather === 'rain' ? atm.hemiInt * 0.85 : atm.hemiInt) - hemi.intensity) * blend;
    sun.color.lerp(atm.sunCol, blend);
    sun.intensity += ((weather === 'rain' ? atm.sunInt * 0.62 : atm.sunInt) - sun.intensity) * blend;
    curSunOff.lerp(new THREE.Vector3(...atm.sunOff), blend);
    lanternBulbMat.emissiveIntensity += (atm.bulbGlow - lanternBulbMat.emissiveIntensity) * blend;
    porchBulbMat.emissiveIntensity = lanternBulbMat.emissiveIntensity;
    picnicLampBulbMat.emissiveIntensity = 0.45 + lanternBulbMat.emissiveIntensity * 0.85;
    windowGlowMat.opacity += (atm.windowGlow - windowGlowMat.opacity) * blend;

    // Animasi halus engsel pintu depan rumah (0 = tertutup, 1 = terbuka ke dalam + cahaya ruang dalam)
    const doorDt = Math.max(dt, 0.016);
    if (Math.abs(frontDoorTarget - frontDoorCurrent) > 0.001) {
      frontDoorCurrent += (frontDoorTarget - frontDoorCurrent) * (1 - Math.exp(-doorDt * 7.8));
      if (Math.abs(frontDoorTarget - frontDoorCurrent) <= 0.002) frontDoorCurrent = frontDoorTarget;
      frontDoorPivot.rotation.y = frontDoorCurrent * 1.48;
      vestibuleLight.intensity = frontDoorCurrent * 3.4;
      vestibuleBackMat.emissiveIntensity = 0.18 + frontDoorCurrent * 1.05;
    }
    ffMat.opacity += (atm.fireflyAlpha - ffMat.opacity) * blend;
    curSpriteBase.lerp(SPRITE_BASE_TINT[tod], blend);
    const targetWarm = tod === 'night' ? 1.0 : tod === 'sunset' ? 0.45 : 0.0;
    curWarmStrength.value += (targetWarm - curWarmStrength.value) * blend;

    // Terapkan warna pencahayaan senja/malam/lentera ke sprite Bu Sari dan semua ayam taman
    spriteTintAt(13.75, 2.95, tmpTint);
    (vendorSpr.sprite.material as THREE.SpriteMaterial).color.copy(tmpTint);
    for (const ch of chickens) {
      spriteTintAt(ch.pos.x, ch.pos.z, tmpTint);
      (ch.sprite.material as THREE.SpriteMaterial).color.copy(tmpTint);
    }
    for (const cat of outdoorCats) {
      spriteTintAt(cat.pos.x, cat.pos.z, tmpTint);
      (cat.sprite.material as THREE.SpriteMaterial).color.copy(tmpTint);
    }

    // Geser area bayangan matahari/bulan mengikuti posisi pemain (snapped 0.5m) agar tetap tajam di peta luas
    const sx = Math.round(player.x * 2) / 2;
    const sz = Math.round(player.z * 2) / 2;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx + curSunOff.x, curSunOff.y, sz + curSunOff.z);
    sun.target.updateMatrixWorld();

    // Gerak kunang-kunang melayang lembut saat Senja & Malam
    if (ffMat.opacity > 0.02) {
      const posAttr = ffGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < fireflyCount; i++) {
        const b = fireflyBase[i];
        posAttr.setXYZ(
          i,
          b.x + Math.sin(t * b.speed + b.phase) * 0.9,
          b.y + Math.sin(t * (b.speed * 1.4) + b.phase * 1.3) * 0.35,
          b.z + Math.cos(t * b.speed + b.phase * 0.7) * 0.9,
        );
      }
      posAttr.needsUpdate = true;
    }

    // Riak air mancur saat Deca melempar koin harapan
    const fSeq = getFountainSeq();
    if (fSeq !== lastFountainSeq) {
      lastFountainSeq = fSeq;
      rippleAge = 0;
    }
    if (rippleAge < 1.15) {
      rippleAge += Math.max(dt, 0.016);
      const prog = Math.min(1, rippleAge / 1.15);
      fountainRipple.scale.setScalar(0.6 + prog * 3.4);
      rippleMat.opacity = (1 - prog) * 0.85;
    } else {
      rippleMat.opacity = 0;
    }

    // Kupu-kupu pastel terbang melingkar santai di atas air mancur & seluruh padang bunga pink (Siang & Senja)
    const showButterflies = tod !== 'night';
    for (let bi = 0; bi < butterflies.length; bi++) {
      const bf = butterflies[bi];
      const bc = bfCenters[bi];
      bf.group.visible = showButterflies;
      if (!showButterflies) continue;
      if (dt > 0) bf.angle += bf.speed * dt;
      const r = bf.radius + Math.sin(t * 1.1 + bf.phase) * 0.32;
      const bx = bc.cx + Math.cos(bf.angle) * r;
      const bz = bc.cz + Math.sin(bf.angle) * r;
      const by = bf.baseY + Math.sin(t * 2.4 + bf.phase) * 0.24;
      bf.group.position.set(bx, by, bz);
      bf.group.rotation.y = -bf.angle + (bf.speed > 0 ? 0 : Math.PI);
      const flap = Math.sin(t * 15 + bf.phase) * 0.68;
      bf.wingL.rotation.z = flap;
      bf.wingR.rotation.z = -flap;
    }

    // Animasi ayunan kayu di depan rumah (berayun pelan ditiup angin, atau berayun kencang saat dinaiki!)
    const swingDt = Math.max(dt, 0.016);
    const riding = getRidingSwing();
    const targetSwingAmp = riding ? 0.44 : 0.045;
    swingAmp += (targetSwingAmp - swingAmp) * (1 - Math.exp(-swingDt * 2.6));
    swingPhase += swingDt * (riding ? 2.45 : 1.35);
    swingPivot.rotation.x = Math.sin(swingPhase) * swingAmp;
    swingFairyMat.emissiveIntensity = tod === 'day' ? 0.45 : 1.35 + Math.sin(t * 3.5) * 0.25;

    // Lentera pajangan pos lentera mengangguk lembut & Lentera Langit 3D terbang ke langit malam!
    displayLanterns.forEach((lm, idx) => {
      lm.position.y = 0.98 + (idx === 1 ? 0.08 : 0) + Math.sin(t * 2.2 + idx * 1.1) * 0.035;
    });
    const lSeq = getLanternSeq();
    if (lSeq !== lastLanternSeq) {
      lastLanternSeq = lSeq;
      enqueueLanternRelease(player);
    }
    let activeLanternCount = 0;
    for (let i = skyLanterns.length - 1; i >= 0; i--) {
      const ln = skyLanterns[i];
      if (ln.delay > 0) {
        ln.delay -= swingDt;
        continue;
      }
      if (!ln.launched) {
        ln.launched = true;
        ln.group.visible = true;
      }
      ln.age += swingDt;
      if (ln.age >= ln.duration) {
        scene.remove(ln.group);
        ln.mat.dispose();
        skyLanterns.splice(i, 1);
        continue;
      }
      activeLanternCount += 1;
      ln.y += ln.vy * swingDt;
      ln.x += (ln.driftX + Math.sin(t * 0.9 + ln.phase) * 0.32) * swingDt;
      ln.z += (ln.driftZ + Math.cos(t * 0.75 + ln.phase) * 0.24) * swingDt;
      ln.group.position.set(ln.x, ln.y, ln.z);
      ln.group.rotation.z = Math.sin(t * 1.4 + ln.phase) * 0.07;
      const p = ln.age / ln.duration;
      ln.mat.opacity = p < 0.08 ? p / 0.08 : p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 0.96;
      ln.mat.emissiveIntensity = 1.35 + Math.sin(t * 6.5 + ln.phase) * 0.28;
    }
    const targetLanternGlow = activeLanternCount > 0 ? Math.min(3.4, 0.8 + activeLanternCount * 0.16) : 0;
    lanternSkyLight.intensity += (targetLanternGlow - lanternSkyLight.intensity) * Math.min(1, swingDt * 2.5);
    if (activeLanternCount > 0) {
      lanternSkyLight.position.set(player.x, player.y + 6.5, player.z - 2.5);
    }

    // Efek Cuaca Lembut: Angin Sakura & Hujan Rintik Hangat mengikuti posisi Deca
    sakuraInst.visible = weather === 'sakura';
    if (weather === 'sakura') {
      for (let i = 0; i < SAKURA_COUNT; i++) {
        const sd = sakuraData[i];
        if (dt > 0) {
          sd.oy -= sd.speed * dt;
          sd.ox += Math.sin(t * 1.1 + sd.phase) * 0.85 * dt + 0.55 * dt;
          sd.oz += Math.cos(t * 0.9 + sd.phase) * 0.45 * dt;
          if (sd.oy < 0.15) sd.oy = 13.5 + Math.random() * 1.5;
          if (sd.ox > 14) sd.ox -= 28;
          if (sd.ox < -14) sd.ox += 28;
          if (sd.oz > 13) sd.oz -= 26;
          if (sd.oz < -13) sd.oz += 26;
        }
        wDummy.position.set(player.x + sd.ox, player.y + sd.oy, player.z + sd.oz);
        wDummy.rotation.set(t * sd.spin + sd.phase, t * 1.3 + sd.phase, Math.sin(t * 2 + sd.phase) * 0.9);
        wDummy.scale.setScalar(1);
        wDummy.updateMatrix();
        sakuraInst.setMatrixAt(i, wDummy.matrix);
      }
      sakuraInst.instanceMatrix.needsUpdate = true;
    }

    rainInst.visible = weather === 'rain';
    if (weather === 'rain') {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const rd = rainData[i];
        if (dt > 0) {
          rd.oy -= rd.speed * dt;
          rd.ox += 1.45 * dt;
          if (rd.oy < 0.2) {
            rd.oy = 15.0 + Math.random() * 2.0;
            rd.ox = (Math.random() - 0.5) * 28;
            rd.oz = (Math.random() - 0.5) * 26;
          }
        }
        wDummy.position.set(player.x + rd.ox, player.y + rd.oy, player.z + rd.oz);
        wDummy.rotation.set(0, 0, -0.1);
        wDummy.scale.setScalar(1);
        wDummy.updateMatrix();
        rainInst.setMatrixAt(i, wDummy.matrix);
      }
      rainInst.instanceMatrix.needsUpdate = true;
    }

    // Kelopak sakura pink melayang 3D saat Deca menghirup wangi taman bunga
    const pSeq = getFlowerPetalSeq();
    if (pSeq !== lastFlowerPetalSeq) {
      lastFlowerPetalSeq = pSeq;
      spawnPinkPetalBurst(player);
    }
    const petalDt = Math.max(dt, 0.016);
    for (let i = floatingPetals.length - 1; i >= 0; i--) {
      const pt = floatingPetals[i];
      pt.age += petalDt;
      if (pt.age >= pt.duration) {
        scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        floatingPetals.splice(i, 1);
        continue;
      }
      const p = pt.age / pt.duration;
      pt.mesh.position.x += (pt.vx + Math.sin(t * 2.8 + i) * 0.45) * petalDt;
      pt.mesh.position.y += pt.vy * (1 - p * 0.55) * petalDt;
      pt.mesh.position.z += (pt.vz + Math.cos(t * 2.3 + i) * 0.45) * petalDt;
      pt.mesh.rotation.x += pt.spinX * petalDt;
      pt.mesh.rotation.y += pt.spinY * petalDt;
      pt.mesh.rotation.z += pt.spinZ * petalDt;
      const mat = pt.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.15) / 0.85);
    }

    // Kembang api ulang tahun 3D
    const fwSeq = getFireworkSeq();
    if (fwSeq !== lastFireworkSeq) {
      lastFireworkSeq = fwSeq;
      enqueueFireworkShow(player);
    }
    const stepDt = Math.max(dt, 0.016);
    if (fwFlashLight.intensity > 0.05) {
      fwFlashLight.intensity *= Math.exp(-stepDt * 4.5);
    } else {
      fwFlashLight.intensity = 0;
    }
    for (let i = fwRockets.length - 1; i >= 0; i--) {
      const r = fwRockets[i];
      if (r.delay > 0) {
        r.delay -= stepDt;
        continue;
      }
      if (!r.launched) {
        r.launched = true;
        r.mesh.visible = true;
        sfx.fireworkLaunch();
      }
      r.y += r.vy * stepDt;
      r.mesh.position.set(r.x + Math.sin(r.y * 2.8) * 0.1, r.y, r.z);
      if (r.y >= r.targetY) {
        scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        spawnFireworkBurst(r.x, r.y, r.z, r.color);
        fwRockets.splice(i, 1);
      }
    }
    for (let i = fwBursts.length - 1; i >= 0; i--) {
      const b = fwBursts[i];
      b.age += stepDt;
      if (b.age >= b.duration) {
        scene.remove(b.points);
        b.points.geometry.dispose();
        (b.points.material as THREE.Material).dispose();
        fwBursts.splice(i, 1);
        continue;
      }
      const posAttr = b.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const drag = Math.exp(-stepDt * 1.45);
      for (let k = 0; k < posAttr.count; k++) {
        b.velocities[k * 3] *= drag;
        b.velocities[k * 3 + 1] = b.velocities[k * 3 + 1] * drag - 2.35 * stepDt;
        b.velocities[k * 3 + 2] *= drag;
        posAttr.setXYZ(
          k,
          posAttr.getX(k) + b.velocities[k * 3] * stepDt,
          posAttr.getY(k) + b.velocities[k * 3 + 1] * stepDt,
          posAttr.getZ(k) + b.velocities[k * 3 + 2] * stepDt,
        );
      }
      posAttr.needsUpdate = true;
      const p = b.age / b.duration;
      const mat = b.points.material as THREE.PointsMaterial;
      mat.opacity = Math.max(0, (1 - p) * (0.88 + Math.sin(b.age * 28) * 0.12));
      mat.size = 1.52 * (1 - p * 0.35);
    }

    // Reaksi elus ayam: ayam terdekat melompat gembira & memunculkan balon hati 3D
    const cPetSeq = getChickenPetSeq();
    if (cPetSeq !== lastChickenPetSeq) {
      lastChickenPetSeq = cPetSeq;
      let bestCh: Chicken | null = null;
      let bestDist = Infinity;
      for (const ch of chickens) {
        const d = Math.hypot(player.x - ch.pos.x, player.z - ch.pos.z);
        if (d < bestDist) {
          bestDist = d;
          bestCh = ch;
        }
      }
      if (bestCh) {
        bestCh.hopTimer = 1.15;
        bestCh.wait = 1.4;
        bestCh.facingRight = player.x >= bestCh.pos.x;
        const targetCh = bestCh;
        chickenEmotes.spawn({
          scene,
          emote: 'heart',
          getAnchor: () => targetCh.pos,
          heightOffset: 0.95,
          baseScale: 0.72,
          duration: 1.9,
        });
      }
    }
    chickenEmotes.update(dt);

    smokePuffs.forEach((p, i) => {
      const phase = (t * 0.42 + i * 0.25) % 1;
      p.position.set(3.65 + Math.sin(t + i) * 0.2, 9.2 + phase * 2.9, -17.65 - phase * 0.35);
      p.scale.setScalar(0.58 + phase * 0.98);
    });

    campFireSprite.scale.set(0.82 + Math.sin(t * 8) * 0.05, 0.9 + Math.cos(t * 11) * 0.07, 1);
    campLight.intensity = atm.campInt + Math.sin(t * 9) * 0.22;

    lampLights.forEach((pl, i) => {
      pl.intensity = atm.lampInt + Math.sin(t * 3.0 + i * 1.7) * (atm.lampInt * 0.08);
    });

    const step = getStep();
    const hasKey = getHasKey();
    keyGlint.visible = !hasKey && step >= 2;
    if (keyGlint.visible) {
      keyGlint.position.y = 0.84 + Math.sin(t * 5) * 0.06;
      keyGlint.rotation.y = t * 2.5;
    }

    const bob = Math.sin(t * 5.2) * 0.16;
    if (step === 1) {
      exclaim.visible = true;
      exclaim.position.set(2.55, 2.55 + bob, 18.6);
    } else if (step === 2 || step === 4) {
      exclaim.visible = true;
      exclaim.position.set(0, 5.15 + bob, -13.1);
    } else if (step === 3 && !hasKey) {
      exclaim.visible = true;
      exclaim.position.set(9.6, 1.95 + bob, 3.85);
    } else {
      exclaim.visible = false;
    }

    const dxV = player.x - 13.75;
    const dzV = player.z - 2.95;
    if (Math.hypot(dxV, dzV) < 6) {
      const row = Math.abs(dxV) > Math.abs(dzV) ? (dxV < 0 ? 2 : 3) : dzV >= 0 ? 0 : 1;
      setSpriteCell(vendorSpr.tex, 0, row, 4, 4);
    } else {
      setSpriteCell(vendorSpr.tex, 0, 0, 4, 4);
    }

    for (const ch of chickens) {
      if (ch.hopTimer > 0) {
        ch.hopTimer = Math.max(0, ch.hopTimer - Math.max(dt, 0.016));
        const prog = 1 - ch.hopTimer / 1.15;
        const hopY = Math.abs(Math.sin(prog * Math.PI * 2)) * 0.52;
        setSpriteCell(ch.tex, Math.floor(prog * 8) % 2, ch.facingRight ? 1 : 0, 2, 2);
        ch.sprite.position.set(ch.pos.x, ch.pos.y + hopY, ch.pos.z);
        continue;
      }
      if (ch.wait > 0) {
        ch.wait -= dt;
        setSpriteCell(ch.tex, 0, ch.facingRight ? 1 : 0, 2, 2);
        ch.sprite.position.set(ch.pos.x, ch.pos.y, ch.pos.z);
        if (ch.wait <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * ch.home.r;
          ch.target.set(ch.home.x + Math.cos(ang) * rad, ch.pos.y, ch.home.z + Math.sin(ang) * rad);
        }
      } else {
        const dx = ch.target.x - ch.pos.x;
        const dz = ch.target.z - ch.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.12) {
          ch.wait = 1.4 + Math.random() * 2.2;
        } else {
          const spd = 1.15 * dt;
          ch.pos.x += (dx / dist) * spd;
          ch.pos.z += (dz / dist) * spd;
          ch.facingRight = dx >= 0;
          ch.anim += dt * 7;
          setSpriteCell(ch.tex, Math.floor(ch.anim) % 2, ch.facingRight ? 1 : 0, 2, 2);
          ch.sprite.position.set(ch.pos.x, ch.pos.y + Math.abs(Math.sin(ch.anim)) * 0.05, ch.pos.z);
        }
      }
    }

    // Perilaku Asep & Ucup di taman: santai keliling saat cerah/sakura, dan OTOMATIS lari berteduh saat hujan!
    const isRaining = weather === 'rain';
    const dlgPortrait = getDialoguePortrait();
    for (const cat of outdoorCats) {
      const catTalking =
        (cat.id === 'cat_asep' && dlgPortrait === 'asep') || (cat.id === 'cat_ucup' && dlgPortrait === 'ucup');
      const pSeq = cat.getPetSeq();
      if (pSeq !== cat.lastPetSeq) {
        cat.lastPetSeq = pSeq;
        cat.hopTimer = 1.25;
        cat.wait = 2.6;
        cat.mode = 'sit';
        cat.facingRight = player.x >= cat.pos.x;
        const targetCat = cat;
        outdoorCatEmotes.spawn({
          scene,
          emote: 'heart',
          getAnchor: () => targetCat.pos,
          heightOffset: 1.02,
          baseScale: 0.86,
          duration: 2.25,
        });
      }

      const groundY = isRaining && Math.hypot(cat.pos.x - cat.shelter.x, cat.pos.z - cat.shelter.z) < 1.35
        ? cat.shelter.y
        : cat.baseY;

      if (cat.hopTimer > 0) {
        cat.hopTimer = Math.max(0, cat.hopTimer - stepDt);
        const prog = 1 - cat.hopTimer / 1.25;
        const hopY = Math.abs(Math.sin(prog * Math.PI * 2)) * 0.36;
        setSpriteCell(cat.tex, 2, cat.facingRight ? 1 : 0, 4, 2);
        cat.pos.y = groundY + 0.48;
        cat.sprite.position.set(cat.pos.x, groundY + 0.48 + hopY, cat.pos.z);
        cat.shadow.position.set(cat.pos.x, groundY + 0.04, cat.pos.z);
        continue;
      }

      if (catTalking) {
        // Selama kotak percakapan dengan kucing ini masih terbuka, tetap duduk anteng di sini menatap Deca!
        cat.facingRight = player.x >= cat.pos.x;
        cat.mode = 'sit';
        cat.wait = Math.max(cat.wait, 1.4);
        setSpriteCell(cat.tex, 2, cat.facingRight ? 1 : 0, 4, 2);
        const breathe = Math.sin(t * 2.8) * 0.013;
        cat.pos.y = groundY + 0.48;
        cat.sprite.position.set(cat.pos.x, groundY + 0.48 + breathe, cat.pos.z);
        cat.shadow.position.set(cat.pos.x, groundY + 0.04, cat.pos.z);
        continue;
      }

      if (isRaining) {
        // Mode Hujan: cepat-cepat berlari ke tempat berteduh kering lalu meringkuk/duduk nyaman!
        cat.wasSheltering = true;
        const dx = cat.shelter.x - cat.pos.x;
        const dz = cat.shelter.z - cat.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.12 && dt > 0) {
          const runSpd = 2.75 * dt;
          const mv = Math.min(dist, runSpd);
          cat.pos.x += (dx / dist) * mv;
          cat.pos.z += (dz / dist) * mv;
          cat.facingRight = dx >= 0;
          cat.anim += dt * 9.6;
          const curY = dist < 1.4 ? cat.shelter.y : cat.baseY;
          cat.pos.y = curY + 0.48;
          setSpriteCell(cat.tex, Math.floor(cat.anim) % 2, cat.facingRight ? 1 : 0, 4, 2);
          cat.sprite.position.set(cat.pos.x, curY + 0.48 + Math.abs(Math.sin(cat.anim)) * 0.06, cat.pos.z);
          cat.shadow.position.set(cat.pos.x, curY + 0.04, cat.pos.z);
        } else {
          cat.pos.set(cat.shelter.x, cat.shelter.y + 0.48, cat.shelter.z);
          cat.facingRight = cat.shelter.faceRight;
          // Bergantian duduk menatap hujan & meringkuk tidur nyaman di tempat teduh
          const napping = Math.sin(t * 0.22 + (cat.id === 'cat_asep' ? 0 : 2.1)) > -0.25;
          setSpriteCell(cat.tex, napping ? 3 : 2, cat.facingRight ? 1 : 0, 4, 2);
          const breathe = Math.sin(t * 2.5) * 0.014;
          cat.sprite.position.set(cat.pos.x, cat.shelter.y + 0.48 + breathe, cat.pos.z);
          cat.shadow.position.set(cat.pos.x, cat.shelter.y + 0.04, cat.pos.z);
        }
      } else {
        if (cat.wasSheltering) {
          cat.wasSheltering = false;
          cat.wait = 0.2;
          cat.mode = 'walk';
          cat.nextIdx = 0;
          cat.target.set(cat.nodes[0].x, cat.baseY + 0.48, cat.nodes[0].z);
        }
        if (dt > 0) {
          if (cat.wait > 0) {
            cat.wait -= dt;
            const col = cat.mode === 'sleep' ? 3 : 2;
            setSpriteCell(cat.tex, col, cat.facingRight ? 1 : 0, 4, 2);
            const breathe = Math.sin(t * 2.8) * 0.013;
            cat.pos.y = cat.baseY + 0.48;
            cat.sprite.position.set(cat.pos.x, cat.baseY + 0.48 + breathe, cat.pos.z);
            if (cat.wait <= 0) {
              const cur = cat.nodes[cat.nodeIdx];
              cat.nextIdx = cur.neighbors[Math.floor(Math.random() * cur.neighbors.length)];
              cat.target.set(cat.nodes[cat.nextIdx].x, cat.baseY + 0.48, cat.nodes[cat.nextIdx].z);
              cat.mode = 'walk';
            }
          } else {
            const dx = cat.target.x - cat.pos.x;
            const dz = cat.target.z - cat.pos.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.12) {
              cat.nodeIdx = cat.nextIdx;
              const node = cat.nodes[cat.nodeIdx];
              cat.mode = node.napSpot && Math.random() < 0.38 ? 'sleep' : 'sit';
              cat.wait = cat.mode === 'sleep' ? 3.5 + Math.random() * 2.4 : 1.8 + Math.random() * 1.8;
            } else {
              const spd = 1.28 * dt;
              cat.pos.x += (dx / dist) * spd;
              cat.pos.z += (dz / dist) * spd;
              cat.pos.y = cat.baseY + 0.48;
              cat.facingRight = dx >= 0;
              cat.anim += dt * 6.6;
              setSpriteCell(cat.tex, Math.floor(cat.anim) % 2, cat.facingRight ? 1 : 0, 4, 2);
              cat.sprite.position.set(cat.pos.x, cat.baseY + 0.48 + Math.abs(Math.sin(cat.anim)) * 0.045, cat.pos.z);
            }
          }
        }
        cat.shadow.position.set(cat.pos.x, cat.baseY + 0.04, cat.pos.z);
      }
    }
    outdoorCatEmotes.update(dt);
  };

  return {
    scene,
    colliders,
    interactables,
    walkables,
    bounds: { minX: -19.8, maxX: 19.8, minZ: -20.6, maxZ: 21.8 },
    cameraClamp: { minX: -15.5, maxX: 15.5, minZ: -16.2, maxZ: 18.8 },
    cameraOffset: new THREE.Vector3(0, 12.6, 13.8),
    spawns: {
      start: { x: 0, z: 20.5, dir: 'up' },
      door: { x: 0, z: -11.4, dir: 'down' },
    },
    doorAnchors: {
      porch: { x: 0, z: -12.05 },
      inside: { x: 0, z: -14.35 },
    },
    swingRig,
    picnicRig,
    setFrontDoorTarget,
    groundHeight,
    spriteTintAt,
    update,
    dispose: () => {
      disposed = true;
      chickenEmotes.dispose();
      outdoorCatEmotes.dispose();
      outdoorCats.forEach((c) => {
        c.tex.dispose();
        (c.sprite.material as THREE.Material).dispose();
      });
      floatingPetals.forEach((p) => {
        scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
      });
      skyLanterns.forEach((ln) => {
        scene.remove(ln.group);
        ln.mat.dispose();
      });
      fwRockets.forEach((r) => {
        scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
      });
      fwBursts.forEach((b) => {
        scene.remove(b.points);
        b.points.geometry.dispose();
        (b.points.material as THREE.Material).dispose();
      });
      vendorSpr.tex.dispose();
      vendorSpr.sprite.material.dispose();
      chickens.forEach((c) => {
        c.tex.dispose();
        c.sprite.material.dispose();
      });
      disposables.forEach((d) => d.dispose());
    },
  };
}
