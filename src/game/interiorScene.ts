import * as THREE from 'three';
import { giftConfig } from '../config/giftConfig';
import { EmoteBubbleManager } from './emoteBubbles';
import { placeModel } from './modelLoader';
import { createCharacterSheet, createExclaimCanvas } from './pixelSprites';
import { loadSpriteTextureInto } from './spriteAssets';
import { repeated, smoothTexture, type Textures } from './textures';
import { boxAt, type Collider, type Interactable, type World } from './types';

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

/**
 * Ruang Tamu Dollhouse dengan model 3D .glb Kenney Furniture Kit:
 * - Sofa teal (`loungeSofa.glb` + bantal), kursi baca krem (`loungeDesignChair.glb`),
 *   meja kopi (`tableCoffee.glb` + set teh + kue mini), rak buku (`bookcaseOpen.glb` + `books.glb` + `bear.glb`),
 *   meja kerja (`desk.glb` + `laptop.glb` + `lampRoundTable.glb`), lampu dinding (`lampWall.glb`),
 *   tanaman pot (`pottedPlant.glb`), dan perapian bata hangat.
 */
export function buildInteriorWorld(
  tex: Textures,
  getStep: () => number,
  getCompleted: () => boolean,
  getPartnerFollowing: () => boolean,
  getChildFollowing: () => boolean,
  getCatPetSeq: () => number,
): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#271b16');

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
  const stdMat = (hex: string, roughness = 0.82, emissive?: string, emissiveIntensity = 0) => {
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

  const ambient = new THREE.HemisphereLight('#fff6e5', '#7c553b', 0.96);
  scene.add(ambient);

  const ceilingLight = new THREE.DirectionalLight('#fff5e0', 1.05);
  ceilingLight.position.set(3, 12, 7);
  ceilingLight.castShadow = true;
  ceilingLight.shadow.mapSize.set(2048, 2048);
  ceilingLight.shadow.camera.left = -8;
  ceilingLight.shadow.camera.right = 8;
  ceilingLight.shadow.camera.top = 8;
  ceilingLight.shadow.camera.bottom = -8;
  ceilingLight.shadow.bias = -0.0006;
  scene.add(ceilingLight);

  const fireLight = new THREE.PointLight('#ff9f4d', 2.0, 9.5, 2);
  fireLight.position.set(-4.1, 1.1, -1.8);
  scene.add(fireLight);

  const lampLight = new THREE.PointLight('#ffe4ad', 1.2, 7, 2);
  lampLight.position.set(4.5, 2.0, 0.3);
  scene.add(lampLight);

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

  const invisibleHitMat = track(new THREE.MeshBasicMaterial({ visible: false }));

  // ------------------------------------------------------------------
  // 1. Lantai kayu madu, bingkai diorama, karpet berumbai, dinding bersih
  // ------------------------------------------------------------------
  const floorMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.floor, 5, 4)), roughness: 0.78 }),
  );
  const woodDark = stdMat('#4d3221', 0.8);

  walkables.push(addBox(11.8, 0.45, 9.4, floorMat, 0, -0.22, 0, false, true));
  addBox(12.2, 0.52, 0.22, woodDark, 0, -0.22, 4.78, false, true);

  const rugMat = track(new THREE.MeshStandardMaterial({ map: tex.rug, roughness: 0.95 }));
  walkables.push(addBox(5.6, 0.04, 3.8, rugMat, -0.4, 0.02, 0.25, false, true));

  const wallMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.wallpaper, 5, 2)), roughness: 0.92 }),
  );
  addBox(12.2, 4.5, 0.4, wallMat, 0, 2.25, -4.7, false, true);
  addBox(0.4, 4.5, 9.6, wallMat, -5.9, 2.25, 0, false, true);
  addBox(0.4, 4.5, 9.6, wallMat, 5.9, 2.25, 0, false, true);

  addBox(11.8, 0.24, 0.1, woodDark, 0, 0.12, -4.48, false, true);
  addBox(12.2, 0.16, 0.48, woodDark, 0, 4.52, -4.7, false, false);
  addBox(0.1, 0.24, 9.2, woodDark, -5.68, 0.12, 0, false, true);
  addBox(0.1, 0.24, 9.2, woodDark, 5.68, 0.12, 0, false, true);

  // Pintu lorong arsitektural & lampu dinding dari Kenney Furniture Kit
  placeModel(
    scene,
    '/models/furniture/doorway.glb',
    { x: -0.45, y: 0, z: -4.4, targetHeight: 3.4, recolor: { wood: '#5a3a26', metal: '#d4af37' } },
    isDisposed,
  );
  for (const sx of [-2.05, 4.9]) {
    placeModel(
      scene,
      '/models/furniture/lampWall.glb',
      {
        x: sx,
        y: 2.75,
        z: -4.35,
        scale: 1.55,
        recolor: { metal: '#2b2725', lamp: '#fff4cc' },
        emissive: { lamp: { color: '#ffcf6e', intensity: 0.85 } },
        castShadow: false,
      },
      isDisposed,
    );
  }

  // ------------------------------------------------------------------
  // 2. Perapian Bata Hangat + tanaman mungil di mantel
  // ------------------------------------------------------------------
  const fpGroup = new THREE.Group();
  fpGroup.position.set(-4.35, 0, -3.55);
  scene.add(fpGroup);
  const brickMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.brick, 2, 2.5)), roughness: 0.92 }),
  );
  const fpBase = addBox(2.4, 2.15, 1.15, brickMat, 0, 1.08, 0, true, true, fpGroup);
  addBox(1.75, 2.3, 0.95, brickMat, 0, 3.3, -0.1, true, true, fpGroup);
  addBox(2.68, 0.18, 1.32, woodDark, 0, 2.2, 0.06, true, true, fpGroup);
  addBox(1.25, 1.05, 0.48, stdMat('#1b1412', 0.95), 0, 0.54, 0.44, false, false, fpGroup);
  addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 8), woodDark, 0, 0.16, 0.54, false, false, fpGroup).rotation.z = Math.PI / 2;
  const fireMat = track(new THREE.SpriteMaterial({ map: tex.fire, transparent: true, alphaTest: 0.1 }));
  const fireSprite = new THREE.Sprite(fireMat);
  fireSprite.scale.set(0.88, 0.88, 1);
  fireSprite.position.set(0, 0.56, 0.65);
  fpGroup.add(fireSprite);
  placeModel(
    fpGroup,
    '/models/furniture/plantSmall1.glb',
    { x: 0.75, y: 2.28, z: 0.15, targetHeight: 0.65, recolor: { wood: '#b86446', plant: '#3f7d43' } },
    isDisposed,
  );
  placeModel(
    fpGroup,
    '/models/furniture/radio.glb',
    { x: -0.75, y: 2.28, z: 0.15, rotY: 0.25, targetHeight: 0.45, recolor: { wood: '#6e452b' } },
    isDisposed,
  );

  colliders.push(boxAt(-4.35, -3.55, 2.6, 1.4));
  interactables.push({
    id: 'fireplace',
    pos: new THREE.Vector3(-4.35, 0, -2.55),
    radius: 2.0,
    markerHeight: 2.5,
    hit: [fpBase, fpGroup],
  });

  // ------------------------------------------------------------------
  // 3. Sofa Teal (`loungeSofa.glb`) & Kursi Baca Krem (`loungeDesignChair.glb`)
  // ------------------------------------------------------------------
  placeModel(
    scene,
    '/models/furniture/loungeSofa.glb',
    {
      x: -4.65,
      y: 0,
      z: -0.2,
      rotY: Math.PI / 2,
      targetWidth: 2.85,
      recolor: { carpet: '#3f7f7a', wood: '#4d3221' },
    },
    isDisposed,
  );
  placeModel(
    scene,
    '/models/furniture/pillow.glb',
    { x: -4.64, y: 0.56, z: -0.95, rotY: Math.PI / 2 + 0.18, scale: 2.15, recolor: { carpet: '#de886f' } },
    isDisposed,
  );
  placeModel(
    scene,
    '/models/furniture/pillow.glb',
    { x: -4.64, y: 0.56, z: -0.32, rotY: Math.PI / 2 - 0.12, scale: 1.95, recolor: { carpet: '#f4efe5' } },
    isDisposed,
  );
  // Boneka beruang mungil duduk manis di ujung sofa teal
  placeModel(
    scene,
    '/models/furniture/bear.glb',
    { x: -4.46, y: 0.54, z: 0.65, rotY: Math.PI / 2 - 0.28, targetHeight: 0.68 },
    isDisposed,
  );
  colliders.push(boxAt(-4.65, -0.2, 1.45, 2.9));

  // Kursi baca krem berbingkai kayu gelap
  placeModel(
    scene,
    '/models/furniture/loungeDesignChair.glb',
    {
      x: 2.35,
      y: 0,
      z: -0.25,
      rotY: -0.35,
      targetWidth: 1.72,
      recolor: { carpetBlue: '#f4efe5', metal: '#4d3221' },
    },
    isDisposed,
  );
  colliders.push(boxAt(2.35, -0.25, 1.4, 1.3));

  // ------------------------------------------------------------------
  // 4. Meja Kopi (`tableCoffee.glb`) + Set Teh Porselen + Kue Ulang Tahun Mini
  // ------------------------------------------------------------------
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-1.65, 0, -0.45);
  scene.add(tableGroup);
  const tableHit = addBox(1.85, 0.72, 1.15, invisibleHitMat, 0, 0.36, 0, false, false, tableGroup);
  const tableModel = placeModel(
    tableGroup,
    '/models/furniture/tableCoffee.glb',
    { x: 0, y: 0, z: 0, fitBox: [1.85, 0.66, 1.15], recolor: { wood: '#6b442b' } },
    isDisposed,
  );
  const porcelain = stdMat('#fcfbf7', 0.32);
  addMesh(new THREE.SphereGeometry(0.18, 12, 12), porcelain, -0.35, 0.82, -0.06, true, false, tableGroup);
  addMesh(new THREE.SphereGeometry(0.055, 8, 8), porcelain, -0.35, 1.01, -0.06, false, false, tableGroup);
  addMesh(new THREE.CylinderGeometry(0.085, 0.065, 0.12, 10), porcelain, -0.66, 0.75, 0.16, false, false, tableGroup);
  addMesh(new THREE.CylinderGeometry(0.085, 0.065, 0.12, 10), porcelain, 0.12, 0.75, 0.22, false, false, tableGroup);
  const steam = addMesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    track(new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })),
    -0.35,
    1.18,
    -0.06,
    false,
    false,
    tableGroup,
  );
  // Kue ulang tahun mini di meja kopi
  addMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14), porcelain, 0.38, 0.7, -0.1, false, true, tableGroup);
  addMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 14), stdMat('#9b533f', 0.8), 0.38, 0.82, -0.1, true, false, tableGroup);
  addMesh(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 14), stdMat('#faf3e8', 0.7), 0.38, 0.92, -0.1, false, false, tableGroup);
  addMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), stdMat('#f4d35e', 0.6), 0.38, 1.06, -0.1, false, false, tableGroup);
  addMesh(new THREE.SphereGeometry(0.045, 8, 8), stdMat('#ffbb44', 0.3, '#ffaa22', 1.2), 0.38, 1.2, -0.1, false, false, tableGroup);

  colliders.push(boxAt(-1.65, -0.45, 1.95, 1.25));
  interactables.push({
    id: 'teaset',
    pos: new THREE.Vector3(-1.65, 0, -0.45),
    radius: 1.85,
    markerHeight: 1.6,
    hit: [tableHit, tableModel],
  });

  // ------------------------------------------------------------------
  // 5. Rak Buku Tinggi (`bookcaseOpen.glb` x 2 + `books.glb` + boneka beruang)
  // ------------------------------------------------------------------
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(2.35, 0, -3.95);
  scene.add(shelfGroup);
  const shelfHit = addBox(2.6, 2.75, 0.8, invisibleHitMat, 0, 1.38, 0, false, false, shelfGroup);
  for (const bx of [-0.62, 0.62]) {
    placeModel(
      shelfGroup,
      '/models/furniture/bookcaseOpen.glb',
      { x: bx, y: 0, z: 0, targetHeight: 2.7, recolor: { wood: '#543522' } },
      isDisposed,
    );
    // Buku-buku tersusun rapi di tiap rak
    for (const [ry, rxOff] of [[0.2, -0.18], [0.2, 0.2], [0.95, -0.15], [0.95, 0.22], [1.7, -0.18], [1.7, 0.18]]) {
      placeModel(
        shelfGroup,
        '/models/furniture/books.glb',
        { x: bx + rxOff, y: ry, z: 0.05, scale: 2.8, rotY: ry * 0.2 },
        isDisposed,
      );
    }
  }

  colliders.push(boxAt(2.35, -3.95, 2.8, 0.95));
  interactables.push({
    id: 'bookshelf',
    pos: new THREE.Vector3(2.35, 0, -3.4),
    radius: 2.0,
    markerHeight: 2.9,
    hit: [shelfHit, shelfGroup],
  });

  // ------------------------------------------------------------------
  // 6. Meja Kerja (`desk.glb`) + Laptop (`laptop.glb`) + Lampu Meja + Tanaman Pot
  // ------------------------------------------------------------------
  const deskGroup = new THREE.Group();
  deskGroup.position.set(4.55, 0, 0.7);
  scene.add(deskGroup);
  const deskHit = addBox(1.55, 1.4, 2.5, invisibleHitMat, 0, 0.7, 0, false, false, deskGroup);
  const deskModel = placeModel(
    deskGroup,
    '/models/furniture/desk.glb',
    {
      x: 0,
      y: 0,
      z: 0,
      rotY: -Math.PI / 2,
      fitBox: [2.45, 0.96, 1.5],
      recolor: { wood: '#6b442b', metal: '#2e2925' },
    },
    isDisposed,
  );
  // Model 3D Laptop Kenney menghadap ke tengah ruangan
  const laptopModel = placeModel(
    deskGroup,
    '/models/furniture/laptop.glb',
    {
      x: 0.02,
      y: 0.96,
      z: -0.05,
      rotY: -Math.PI / 2,
      targetWidth: 0.82,
      recolor: { metal: '#dce1e8', metalDark: '#262b33' },
    },
    isDisposed,
  );
  // Lampu meja kubah bundar hangat
  placeModel(
    deskGroup,
    '/models/furniture/lampRoundTable.glb',
    {
      x: 0.22,
      y: 0.96,
      z: 0.82,
      targetHeight: 0.74,
      recolor: { metal: '#4d3221', lamp: '#fff5d1' },
      emissive: { lamp: { color: '#ffdb8a', intensity: 0.8 } },
    },
    isDisposed,
  );
  // Tanaman mungil & buku di atas meja kerja
  placeModel(
    deskGroup,
    '/models/furniture/plantSmall2.glb',
    { x: 0.18, y: 0.96, z: -0.82, targetHeight: 0.56, recolor: { wood: '#b86446', plant: '#3f7d43' } },
    isDisposed,
  );

  // Tanaman pot besar & lampu berdiri di sudut ruangan
  placeModel(
    scene,
    '/models/furniture/pottedPlant.glb',
    { x: 4.65, y: 0, z: 3.25, targetHeight: 1.4, recolor: { wood: '#b86446', woodDark: '#7a452e', plant: '#3b7b40' } },
    isDisposed,
  );
  colliders.push(boxAt(4.65, 3.25, 0.85, 0.85));

  placeModel(
    scene,
    '/models/furniture/lampRoundFloor.glb',
    {
      x: 4.85,
      y: 0,
      z: -3.5,
      targetHeight: 2.35,
      recolor: { metal: '#3b322c', lamp: '#fff5d1' },
      emissive: { lamp: { color: '#ffdb8a', intensity: 0.7 } },
    },
    isDisposed,
  );
  colliders.push(boxAt(4.85, -3.5, 0.6, 0.6));

  colliders.push(boxAt(4.55, 0.7, 1.75, 2.65));
  interactables.push({
    id: 'laptop',
    pos: new THREE.Vector3(3.6, 0, 0.7),
    radius: 2.3,
    markerHeight: 2.3,
    hit: [deskHit, deskModel, laptopModel],
  });

  // ------------------------------------------------------------------
  // 7. Avatar Nanda (chibi 2D halus) menunggu di ruang tamu
  // ------------------------------------------------------------------
  const partnerSheet = createCharacterSheet(giftConfig.characters.partner);
  const partnerSpr = makeSprite(partnerSheet, 4, 4, 1.56, 2.34);
  loadSpriteTextureInto(partnerSpr.tex, giftConfig.characters.partnerSpriteSheet, isDisposed);
  partnerSpr.sprite.position.set(0.35, 1.1, -2.05);
  scene.add(partnerSpr.sprite);

  colliders.push({ ...boxAt(0.35, -2.05, 0.75, 0.75), active: () => !getPartnerFollowing() });
  interactables.push({
    id: 'partner',
    pos: new THREE.Vector3(0.35, 0, -2.05),
    radius: 2.3,
    markerHeight: 2.5,
    hit: [partnerSpr.sprite],
    active: () => !getPartnerFollowing(),
  });

  // ------------------------------------------------------------------
  // 7b. Avatar Naca (anak perempuan 6 tahun berhijab) di ruang tamu
  // ------------------------------------------------------------------
  const childFallback = createCharacterSheet(giftConfig.characters.player);
  const childSpr = makeSprite(childFallback, 4, 4, 1.12, 1.68);
  loadSpriteTextureInto(childSpr.tex, giftConfig.characters.childSpriteSheet, isDisposed);
  childSpr.sprite.position.set(-1.15, 0.78, -2.05);
  scene.add(childSpr.sprite);

  const childShadowGeo = track(new THREE.CircleGeometry(0.34, 16));
  childShadowGeo.rotateX(-Math.PI / 2);
  const childShadowMat = track(
    new THREE.MeshBasicMaterial({ color: '#1b1a18', transparent: true, opacity: 0.22, depthWrite: false }),
  );
  const childShadow = new THREE.Mesh(childShadowGeo, childShadowMat);
  childShadow.position.set(-1.15, 0.03, -2.05);
  scene.add(childShadow);

  colliders.push({ ...boxAt(-1.15, -2.05, 0.62, 0.62), active: () => !getChildFollowing() });
  interactables.push({
    id: 'child',
    pos: new THREE.Vector3(-1.15, 0, -2.05),
    radius: 2.2,
    markerHeight: 1.9,
    hit: [childSpr.sprite],
    active: () => !getChildFollowing(),
  });

  // ------------------------------------------------------------------
  // 8. Kucing Virtual "Mochi" jalan-jalan santai di ruang tamu
  // ------------------------------------------------------------------
  const catFallback = document.createElement('canvas');
  catFallback.width = 128;
  catFallback.height = 64;
  const catSpr = makeSprite(catFallback, 4, 2, 1.08, 1.08);
  loadSpriteTextureInto(catSpr.tex, giftConfig.characters.catSpriteSheet, isDisposed);

  const catShadowGeo = track(new THREE.CircleGeometry(0.36, 16));
  catShadowGeo.rotateX(-Math.PI / 2);
  const catShadowMat = track(
    new THREE.MeshBasicMaterial({ color: '#1b1a18', transparent: true, opacity: 0.22, depthWrite: false }),
  );
  const catShadow = new THREE.Mesh(catShadowGeo, catShadowMat);

  // Titik-titik jalan santai Mochi yang bebas dari sofa, meja kopi, kursi baca, dan meja kerja
  const catNodes: { x: number; z: number; neighbors: number[]; napSpot?: boolean }[] = [
    { x: -1.45, z: 1.45, neighbors: [1, 3, 4], napSpot: true },
    { x: 0.75, z: 1.45, neighbors: [0, 2, 3], napSpot: true },
    { x: 2.35, z: 2.35, neighbors: [1] },
    { x: 0.45, z: 0.15, neighbors: [0, 1, 6], napSpot: true },
    { x: -2.85, z: 1.85, neighbors: [0, 5], napSpot: true },
    { x: -2.95, z: -1.85, neighbors: [4], napSpot: true },
    { x: 1.15, z: -2.35, neighbors: [3] },
  ];
  const catPos = new THREE.Vector3(catNodes[0].x, 0.5, catNodes[0].z);
  const catTarget = new THREE.Vector3(catNodes[1].x, 0.5, catNodes[1].z);
  let catNodeIdx = 0;
  let catNextIdx = 1;
  let catWait = 1.6;
  let catMode: 'walk' | 'sit' | 'sleep' = 'sit';
  let catFacingRight = true;
  let catAnim = 0;
  let catHopTimer = 0;
  let lastCatPetSeq = getCatPetSeq();
  const catEmotes = new EmoteBubbleManager();

  catSpr.sprite.position.copy(catPos);
  catShadow.position.set(catPos.x, 0.04, catPos.z);
  scene.add(catSpr.sprite, catShadow);

  interactables.push({
    id: 'cat',
    pos: catPos,
    radius: 2.15,
    markerHeight: 1.15,
    hit: [catSpr.sprite],
  });

  // ------------------------------------------------------------------
  // 9. Pintu Keluar ke Taman (keset)
  // ------------------------------------------------------------------
  const exitGroup = new THREE.Group();
  exitGroup.position.set(0, 0, 4.3);
  scene.add(exitGroup);
  const matMesh = addBox(1.9, 0.06, 0.92, stdMat('#b5452f', 0.9), 0, 0.03, -0.18, false, true, exitGroup);
  addBox(1.56, 0.07, 0.65, stdMat('#e8c78a', 0.9), 0, 0.035, -0.18, false, true, exitGroup);
  walkables.push(matMesh);

  interactables.push({
    id: 'exit',
    pos: new THREE.Vector3(0, 0, 4.1),
    radius: 1.7,
    markerHeight: 1.4,
    hit: [matMesh, exitGroup],
  });

  // ------------------------------------------------------------------
  // 9. Tanda seru emas (!)
  // ------------------------------------------------------------------
  const exclaimTex = track(smoothTexture(createExclaimCanvas(), false));
  const exclaimMat = track(new THREE.SpriteMaterial({ map: exclaimTex, transparent: true, alphaTest: 0.12 }));
  const exclaim = new THREE.Sprite(exclaimMat);
  exclaim.scale.set(0.45, 0.72, 1);
  scene.add(exclaim);

  const update = (dt: number, t: number, player: THREE.Vector3) => {
    fireLight.intensity = 1.9 + Math.sin(t * 9) * 0.22 + Math.cos(t * 14.3) * 0.14;
    fireSprite.scale.set(0.84 + Math.sin(t * 7) * 0.05, 0.88 + Math.cos(t * 11) * 0.07, 1);
    steam.position.y = 1.15 + ((t * 0.45) % 0.42);

    const following = getPartnerFollowing();
    partnerSpr.sprite.visible = !following;

    if (!following) {
      const dx = player.x - 0.35;
      const dz = player.z - -2.05;
      const row = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? 2 : 3) : dz >= 0 ? 0 : 1;
      setSpriteCell(partnerSpr.tex, 0, row, 4, 4);
      partnerSpr.sprite.position.y = 1.1 + Math.sin(t * 2.5) * 0.025;
    }

    const childFollow = getChildFollowing();
    childSpr.sprite.visible = !childFollow;
    childShadow.visible = !childFollow;
    if (!childFollow) {
      const dx = player.x - -1.15;
      const dz = player.z - -2.05;
      const row = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? 2 : 3) : dz >= 0 ? 0 : 1;
      setSpriteCell(childSpr.tex, 0, row, 4, 4);
      childSpr.sprite.position.y = 0.78 + Math.sin(t * 3.1 + 0.8) * 0.024;
    }

    // Reaksi saat Deca mengklik / mengelus Mochi: loncat senang + gelembung hati 3D!
    const cSeq = getCatPetSeq();
    if (cSeq !== lastCatPetSeq) {
      lastCatPetSeq = cSeq;
      catHopTimer = 1.35;
      catMode = 'sit';
      catWait = 2.8;
      catFacingRight = player.x >= catPos.x;
      catEmotes.spawn({
        scene,
        emote: 'heart',
        getAnchor: () => catPos,
        heightOffset: 1.05,
        baseScale: 0.88,
        duration: 2.35,
      });
    }

    const stepDt = Math.max(dt, 0.016);
    if (catHopTimer > 0) {
      catHopTimer = Math.max(0, catHopTimer - stepDt);
      const prog = 1 - catHopTimer / 1.35;
      const hopY = Math.abs(Math.sin(prog * Math.PI * 2)) * 0.36;
      setSpriteCell(catSpr.tex, 2, catFacingRight ? 1 : 0, 4, 2);
      catSpr.sprite.position.set(catPos.x, 0.5 + hopY, catPos.z);
    } else if (dt > 0) {
      if (catWait > 0) {
        catWait -= dt;
        const col = catMode === 'sleep' ? 3 : 2;
        setSpriteCell(catSpr.tex, col, catFacingRight ? 1 : 0, 4, 2);
        const breathe = catMode === 'sleep' ? Math.sin(t * 2.4) * 0.015 : Math.sin(t * 3.2) * 0.012;
        catSpr.sprite.position.set(catPos.x, 0.5 + breathe, catPos.z);
        if (catWait <= 0) {
          const cur = catNodes[catNodeIdx];
          const choices = cur.neighbors;
          catNextIdx = choices[Math.floor(Math.random() * choices.length)];
          catTarget.set(catNodes[catNextIdx].x, 0.5, catNodes[catNextIdx].z);
          catMode = 'walk';
        }
      } else {
        const dx = catTarget.x - catPos.x;
        const dz = catTarget.z - catPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.1) {
          catNodeIdx = catNextIdx;
          const node = catNodes[catNodeIdx];
          catMode = node.napSpot && Math.random() < 0.42 ? 'sleep' : 'sit';
          catWait = catMode === 'sleep' ? 3.8 + Math.random() * 2.5 : 1.9 + Math.random() * 2.0;
        } else {
          const spd = 1.25 * dt;
          catPos.x += (dx / dist) * spd;
          catPos.z += (dz / dist) * spd;
          catFacingRight = dx >= 0;
          catAnim += dt * 6.4;
          setSpriteCell(catSpr.tex, Math.floor(catAnim) % 2, catFacingRight ? 1 : 0, 4, 2);
          catSpr.sprite.position.set(catPos.x, 0.5 + Math.abs(Math.sin(catAnim)) * 0.045, catPos.z);
        }
      }
    }
    catShadow.position.set(catPos.x, 0.04, catPos.z);
    catEmotes.update(dt);

    const step = getStep();
    const done = getCompleted();
    const bob = Math.sin(t * 5.2) * 0.14;
    if (!done && !following && step <= 5) {
      exclaim.visible = true;
      exclaim.position.set(0.35, 2.85 + bob, -2.05);
    } else {
      exclaim.visible = false;
    }
  };

  return {
    scene,
    colliders,
    interactables,
    walkables,
    bounds: { minX: -5.1, maxX: 5.1, minZ: -3.9, maxZ: 4.15 },
    cameraClamp: { minX: -1.5, maxX: 1.5, minZ: -1.5, maxZ: 2.0 },
    cameraOffset: new THREE.Vector3(0, 9.2, 9.6),
    spawns: {
      inside: { x: 0, z: 2.35, dir: 'up' },
    },
    groundHeight: () => 0,
    update,
    dispose: () => {
      disposed = true;
      catEmotes.dispose();
      catSpr.tex.dispose();
      catSpr.sprite.material.dispose();
      partnerSpr.tex.dispose();
      partnerSpr.sprite.material.dispose();
      childSpr.tex.dispose();
      childSpr.sprite.material.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
