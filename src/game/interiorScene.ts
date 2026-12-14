import * as THREE from 'three';
import { giftConfig } from '../config/giftConfig';
import type { CakeDesign, Portrait, SavedStrip, TimeOfDay, WorldOutfit } from '../state/gameStore';
import { EmoteBubbleManager } from './emoteBubbles';
import { placeModel } from './modelLoader';
import { createCharacterSheet, createExclaimCanvas } from './pixelSprites';
import { loadSpriteTextureInto } from './spriteAssets';
import { repeated, smoothTexture, type Textures } from './textures';
import { box, boxAt, type Collider, type Interactable, type World } from './types';

export const INTERIOR_PARTNER_POS = new THREE.Vector3(1.45, 0, -2.15);
export const INTERIOR_CHILD_POS = new THREE.Vector3(-2.15, 0, -2.15);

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
 * Rumah Dollhouse 2 Ruangan yang Diperbesar (14.8m x 20.2m):
 * 1. Ruang Tamu Hangat (Selatan, z: -5.2 .. +5.4):
 *    Perapian bata, sofa teal + bantal + beruang, meja kopi + teh + kue ulang tahun,
 *    kursi baca, rak buku, meja kerja + laptop, Nanda, Naca, dan kucing Mochi.
 * 2. Pintu Kamar Berengsel 3D (z = -5.2, x = -0.45):
 *    Bisa dibuka & ditutup dengan animasi engsel halus, dinding pemisah otomatis turun
 *    bergaya dollhouse cutaway saat Deca masuk ke Kamar Tidur!
 * 3. Kamar Tidur Hangat (Utara, z: -14.8 .. -5.2):
 *    Kasur besar selimut sage, lampu peri dinding, jendela langit (ikut Siang/Senja/Malam),
 *    nakas + lampu tidur, lemari kayu, meja rias bercermin, dan sudut main & gambar Naca.
 */
export function buildInteriorWorld(
  tex: Textures,
  getStep: () => number,
  getCompleted: () => boolean,
  getPartnerFollowing: () => boolean,
  getChildFollowing: () => boolean,
  getCatPetSeq: () => number,
  getBedroomDoorOpen: () => boolean,
  getTimeOfDay: () => TimeOfDay,
  getCakeDesign: () => CakeDesign,
  getCakeSeq: () => number,
  getSavedStrips: () => SavedStrip[],
  getStripSeq: () => number,
  getSittingSofa: () => boolean,
  getPlayerOutfit: () => WorldOutfit,
  getDialoguePortrait: () => Portrait | null,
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

  // Pencahayaan hangat merata di seluruh rumah dua ruangan
  const ambient = new THREE.HemisphereLight('#fff6e5', '#7c553b', 0.96);
  scene.add(ambient);

  const ceilingLight = new THREE.DirectionalLight('#fff5e0', 1.02);
  ceilingLight.position.set(4, 15, 5);
  ceilingLight.target.position.set(0, 0, -4.8);
  ceilingLight.castShadow = true;
  ceilingLight.shadow.mapSize.set(2048, 2048);
  ceilingLight.shadow.camera.left = -11;
  ceilingLight.shadow.camera.right = 11;
  ceilingLight.shadow.camera.top = 14;
  ceilingLight.shadow.camera.bottom = -13;
  ceilingLight.shadow.bias = -0.0006;
  scene.add(ceilingLight);
  scene.add(ceilingLight.target);

  const fireLight = new THREE.PointLight('#ff9f4d', 2.0, 10.5, 2);
  fireLight.position.set(-5.4, 1.15, -2.4);
  scene.add(fireLight);

  const deskLampLight = new THREE.PointLight('#ffe4ad', 1.25, 8.5, 2);
  deskLampLight.position.set(5.5, 2.0, 1.5);
  scene.add(deskLampLight);

  const bedroomMainLight = new THREE.PointLight('#ffe8c4', 1.55, 16, 1.7);
  bedroomMainLight.position.set(0, 4.1, -10.0);
  scene.add(bedroomMainLight);

  const bedsideLight = new THREE.PointLight('#ffd89b', 1.1, 8.5, 2);
  bedsideLight.position.set(-3.4, 1.9, -12.7);
  scene.add(bedsideLight);

  const vanityLight = new THREE.PointLight('#ffe5ba', 0.95, 7, 2);
  vanityLight.position.set(3.85, 2.1, -13.0);
  scene.add(vanityLight);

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
  const woodDark = stdMat('#4d3221', 0.8);
  const woodWarm = stdMat('#75472a', 0.76);
  const woodPanel = stdMat('#5c361f', 0.8);
  const brassMat = stdMat('#e4b94c', 0.32);

  // ------------------------------------------------------------------
  // 1. Lantai Kayu Madu Luas (Ruang Tamu + Kamar Tidur), Karpet, & Dinding Luar
  // ------------------------------------------------------------------
  const livingFloorMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.floor, 6.5, 4.5)), roughness: 0.78 }),
  );
  const bedroomFloorMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.floor, 6.5, 4.2)), roughness: 0.8, color: '#f4e6d4' }),
  );

  // Lantai Ruang Tamu (x: -7.4..+7.4, z: -5.2..+5.4) & Kamar Tidur (x: -7.4..+7.4, z: -14.8..-5.2)
  walkables.push(addBox(14.8, 0.45, 10.6, livingFloorMat, 0, -0.22, 0.1, false, true));
  walkables.push(addBox(14.8, 0.45, 9.6, bedroomFloorMat, 0, -0.22, -10.0, false, true));
  // Lis depan bingkai diorama rumah
  addBox(15.2, 0.52, 0.24, woodDark, 0, -0.22, 5.52, false, true);

  // Karpet ruang tamu, karpet kamar tidur, & tikar main Naca
  const rugMat = track(new THREE.MeshStandardMaterial({ map: tex.rug, roughness: 0.95 }));
  walkables.push(addBox(6.4, 0.04, 4.4, rugMat, -1.0, 0.02, 0.7, false, true));

  const bedroomRugMat = track(new THREE.MeshStandardMaterial({ map: tex.bedroomRug, roughness: 0.95 }));
  walkables.push(addBox(6.6, 0.04, 5.0, bedroomRugMat, -3.15, 0.02, -10.55, false, true));

  const playMatMesh = addMesh(
    new THREE.CylinderGeometry(1.72, 1.72, 0.04, 24),
    stdMat('#f2d7cd', 0.95),
    4.65,
    0.02,
    -8.85,
    false,
    true,
  );
  addMesh(new THREE.CylinderGeometry(1.42, 1.42, 0.045, 24), stdMat('#fbf4e9', 0.95), 4.65, 0.021, -8.85, false, true);
  walkables.push(playMatMesh);

  // Dinding luar Ruang Tamu (krem hangat) & Kamar Tidur (sage lembut)
  const wallMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.wallpaper, 5.5, 2)), roughness: 0.92 }),
  );
  const bedroomWallMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.bedroomWallpaper, 6, 2)), roughness: 0.92 }),
  );

  // Dinding samping Ruang Tamu
  addBox(0.4, 4.5, 10.8, wallMat, -7.4, 2.25, 0.1, false, true);
  addBox(0.4, 4.5, 10.8, wallMat, 7.4, 2.25, 0.1, false, true);
  addBox(0.1, 0.24, 10.4, woodDark, -7.18, 0.12, 0.1, false, true);
  addBox(0.1, 0.24, 10.4, woodDark, 7.18, 0.12, 0.1, false, true);
  addBox(0.48, 0.16, 10.9, woodDark, -7.4, 4.52, 0.1, false, false);
  addBox(0.48, 0.16, 10.9, woodDark, 7.4, 4.52, 0.1, false, false);

  // Dinding belakang & samping Kamar Tidur
  addBox(15.2, 4.5, 0.4, bedroomWallMat, 0, 2.25, -14.8, false, true);
  addBox(0.4, 4.5, 9.8, bedroomWallMat, -7.4, 2.25, -10.0, false, true);
  addBox(0.4, 4.5, 9.8, bedroomWallMat, 7.4, 2.25, -10.0, false, true);
  addBox(14.8, 0.24, 0.1, woodDark, 0, 0.12, -14.58, false, true);
  addBox(15.2, 0.16, 0.48, woodDark, 0, 4.52, -14.8, false, false);
  addBox(0.1, 0.24, 9.4, woodDark, -7.18, 0.12, -10.0, false, true);
  addBox(0.1, 0.24, 9.4, woodDark, 7.18, 0.12, -10.0, false, true);
  addBox(0.48, 0.16, 9.8, woodDark, -7.4, 4.52, -10.0, false, false);
  addBox(0.48, 0.16, 9.8, woodDark, 7.4, 4.52, -10.0, false, false);

  // ------------------------------------------------------------------
  // 2. Dinding Pemisah Tengah (z = -5.2) + Pintu Kamar Berengsel 3D + Cutaway Halus
  // ------------------------------------------------------------------
  // Bagian bawah dinding pemisah (y: 0..0.65) selalu tampil agar batas ruangan & pintu tetap jelas
  addBox(5.95, 0.65, 0.36, wallMat, -4.425, 0.325, -5.2, false, true);
  addBox(6.85, 0.65, 0.36, wallMat, 3.975, 0.325, -5.2, false, true);
  addBox(5.95, 0.22, 0.44, woodDark, -4.425, 0.11, -5.2, false, true);
  addBox(6.85, 0.22, 0.44, woodDark, 3.975, 0.11, -5.2, false, true);
  addBox(5.98, 0.08, 0.42, woodDark, -4.425, 0.66, -5.2, false, true);
  addBox(6.88, 0.08, 0.42, woodDark, 3.975, 0.66, -5.2, false, true);

  // Ambang kayu & keset lorong menuju kamar tidur
  walkables.push(addBox(2.02, 0.04, 0.56, woodDark, -0.45, 0.02, -5.2, false, true));
  walkables.push(addBox(1.55, 0.03, 0.72, stdMat('#89a894', 0.92), -0.45, 0.018, -4.55, false, true));

  // Bagian atas dinding pemisah (turun mulus saat Deca masuk ke Kamar Tidur agar pandangan 100% lega!)
  const dividerUpper = new THREE.Group();
  dividerUpper.position.set(0, 0.65, -5.2);
  scene.add(dividerUpper);

  // Sisi krem ruang tamu (z = +0.09) & sisi sage kamar tidur (z = -0.09)
  addBox(5.95, 3.85, 0.18, wallMat, -4.425, 1.925, 0.09, false, true, dividerUpper);
  addBox(5.95, 3.85, 0.18, bedroomWallMat, -4.425, 1.925, -0.09, false, true, dividerUpper);
  addBox(6.85, 3.85, 0.18, wallMat, 3.975, 1.925, 0.09, false, true, dividerUpper);
  addBox(6.85, 3.85, 0.18, bedroomWallMat, 3.975, 1.925, -0.09, false, true, dividerUpper);
  // Balok dinding di atas kusen pintu kamar (x: -1.45..+0.55)
  addBox(2.04, 1.38, 0.18, wallMat, -0.45, 3.16, 0.09, false, true, dividerUpper);
  addBox(2.04, 1.38, 0.18, bedroomWallMat, -0.45, 3.16, -0.09, false, true, dividerUpper);
  // Lis mahkota atas & kusen pintu kamar
  addBox(15.2, 0.16, 0.46, woodDark, 0, 3.87, 0, false, false, dividerUpper);
  addBox(0.18, 2.5, 0.44, woodDark, -1.45, 1.25, 0, true, true, dividerUpper);
  addBox(0.18, 2.5, 0.44, woodDark, 0.55, 1.25, 0, true, true, dividerUpper);
  addBox(2.26, 0.22, 0.46, woodDark, -0.45, 2.52, 0, true, true, dividerUpper);

  // Papan nama kayu "KAMAR TIDUR" di atas kusen pintu
  const roomPlaqueMat = track(new THREE.MeshStandardMaterial({ map: tex.roomPlaque, roughness: 0.72 }));
  addBox(1.42, 0.46, 0.06, roomPlaqueMat, -0.45, 2.94, 0.22, false, false, dividerUpper);

  // Lampu dinding hangat & bingkai lukisan di dinding ruang tamu
  for (const sx of [-2.28, 1.38]) {
    placeModel(
      dividerUpper,
      '/models/furniture/lampWall.glb',
      {
        x: sx,
        y: 2.1,
        z: 0.28,
        scale: 1.5,
        recolor: { metal: '#2b2725', lamp: '#fff4cc' },
        emissive: { lamp: { color: '#ffcf6e', intensity: 0.85 } },
        castShadow: false,
      },
      isDisposed,
    );
  }
  const artMat = track(new THREE.MeshStandardMaterial({ map: tex.bedroomArt, roughness: 0.65 }));
  addBox(1.9, 1.35, 0.08, woodDark, -4.55, 1.9, 0.22, false, false, dividerUpper);
  addBox(1.7, 1.15, 0.09, artMat, -4.55, 1.9, 0.23, false, false, dividerUpper);
  addBox(1.9, 1.35, 0.08, woodDark, 4.15, 1.9, 0.22, false, false, dividerUpper);
  addBox(1.7, 1.15, 0.09, artMat, 4.15, 1.9, 0.23, false, false, dividerUpper);

  // Daun Pintu Kamar 3D Berengsel (berayun terbuka ke arah Kamar Tidur!)
  const bedroomDoorPivot = new THREE.Group();
  bedroomDoorPivot.position.set(-1.36, 0, -5.2);
  scene.add(bedroomDoorPivot);
  addBox(1.82, 3.06, 0.13, woodWarm, 0.91, 1.53, 0, true, true, bedroomDoorPivot);
  addBox(1.46, 1.05, 0.16, woodPanel, 0.91, 0.82, 0, false, true, bedroomDoorPivot);
  addBox(1.46, 1.08, 0.16, woodPanel, 0.91, 2.22, 0, false, true, bedroomDoorPivot);
  addBox(1.22, 0.82, 0.18, woodWarm, 0.91, 0.82, 0, false, true, bedroomDoorPivot);
  addBox(1.22, 0.86, 0.18, woodWarm, 0.91, 2.22, 0, false, true, bedroomDoorPivot);
  // Gagang kuningan kedua sisi + engsel kiri
  addMesh(new THREE.SphereGeometry(0.085, 10, 10), brassMat, 1.56, 1.38, 0.12, false, false, bedroomDoorPivot);
  addMesh(new THREE.SphereGeometry(0.085, 10, 10), brassMat, 1.56, 1.38, -0.12, false, false, bedroomDoorPivot);
  addBox(0.07, 0.22, 0.16, brassMat, 0.04, 0.65, 0, false, false, bedroomDoorPivot);
  addBox(0.07, 0.22, 0.16, brassMat, 0.04, 2.42, 0, false, false, bedroomDoorPivot);

  const bedroomDoorHit = addBox(2.15, 3.0, 0.85, invisibleHitMat, -0.45, 1.5, -5.2, false, false);

  let bedroomDoorCurrent = getBedroomDoorOpen() ? 1 : 0;
  let dividerCutaway = 1;
  let playerInBedroomDoorway = false;
  bedroomDoorPivot.rotation.y = bedroomDoorCurrent * 1.54;

  // Collider dinding pemisah + collider daun pintu (nonaktif otomatis saat pintu kamar terbuka!)
  colliders.push(box(-7.6, -1.45, -5.45, -4.95));
  colliders.push(box(0.55, 7.6, -5.45, -4.95));
  colliders.push({ ...box(-1.45, 0.55, -5.45, -4.95), active: () => !getBedroomDoorOpen() });

  interactables.push({
    id: 'bedroom_door',
    pos: new THREE.Vector3(-0.45, 0, -5.2),
    radius: 2.35,
    markerHeight: 2.5,
    hit: [bedroomDoorHit, bedroomDoorPivot],
    active: () => !getBedroomDoorOpen() || !playerInBedroomDoorway,
  });

  // ------------------------------------------------------------------
  // 3. Perapian Bata Hangat di Dinding Barat Ruang Tamu (menghadap Timur)
  // ------------------------------------------------------------------
  const fpGroup = new THREE.Group();
  fpGroup.position.set(-6.55, 0, -2.4);
  fpGroup.rotation.y = Math.PI / 2;
  scene.add(fpGroup);
  const brickMat = track(
    new THREE.MeshStandardMaterial({ map: track(repeated(tex.brick, 2, 2.5)), roughness: 0.92 }),
  );
  const fpBase = addBox(2.4, 2.15, 1.15, brickMat, 0, 1.08, 0, true, true, fpGroup);
  addBox(1.75, 2.3, 0.95, brickMat, 0, 3.3, -0.1, true, true, fpGroup);
  addBox(2.68, 0.18, 1.32, woodDark, 0, 2.2, 0.06, true, true, fpGroup);
  addBox(1.25, 1.05, 0.48, stdMat('#1b1412', 0.95), 0, 0.54, 0.44, false, false, fpGroup);
  addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 8), woodDark, 0, 0.16, 0.54, false, false, fpGroup).rotation.z =
    Math.PI / 2;
  const fireMat = track(new THREE.SpriteMaterial({ map: tex.fire, transparent: true, alphaTest: 0.1 }));
  const fireSprite = new THREE.Sprite(fireMat);
  fireSprite.scale.set(0.88, 0.88, 1);
  fireSprite.position.set(0, 0.58, 0.66);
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

  colliders.push(boxAt(-6.55, -2.4, 1.38, 2.55));
  interactables.push({
    id: 'fireplace',
    pos: new THREE.Vector3(-5.6, 0, -2.4),
    radius: 2.1,
    markerHeight: 2.5,
    hit: [fpBase, fpGroup],
  });

  // ------------------------------------------------------------------
  // 4. Sofa Teal, Kursi Baca, & Meja Kopi + Kue Ulang Tahun Mini
  // ------------------------------------------------------------------
  placeModel(
    scene,
    '/models/furniture/loungeSofa.glb',
    {
      x: -5.95,
      y: 0,
      z: 1.55,
      rotY: Math.PI / 2,
      targetWidth: 2.95,
      recolor: { carpet: '#3f7f7a', wood: '#4d3221' },
    },
    isDisposed,
  );
  placeModel(
    scene,
    '/models/furniture/pillow.glb',
    { x: -6.14, y: 0.56, z: 0.72, rotY: Math.PI / 2 + 0.16, scale: 2.1, recolor: { carpet: '#de886f' } },
    isDisposed,
  );
  placeModel(
    scene,
    '/models/furniture/pillow.glb',
    { x: -6.14, y: 0.56, z: 1.52, rotY: Math.PI / 2 - 0.1, scale: 1.9, recolor: { carpet: '#f4efe5' } },
    isDisposed,
  );
  placeModel(
    scene,
    '/models/furniture/bear.glb',
    { x: -6.08, y: 0.84, z: 2.86, rotY: Math.PI / 2 - 0.35, targetHeight: 0.56 },
    isDisposed,
  );
  const sofaHit = addBox(1.55, 1.25, 3.0, invisibleHitMat, -5.95, 0.62, 1.55, false, false);
  colliders.push({ ...boxAt(-5.95, 1.55, 1.5, 3.0), active: () => !getSittingSofa() });
  interactables.push({
    id: 'sofa',
    pos: new THREE.Vector3(-4.85, 0, 1.55),
    radius: 2.35,
    markerHeight: 2.55,
    hit: [sofaHit],
  });
  const sofaRig = {
    seats: [
      { x: -5.56, y: 0.42, z: 1.5 }, // Tengah (solo / Naca saat bertiga)
      { x: -5.56, y: 0.42, z: 0.66 }, // Kiri/Utara (Deca saat berdua/bertiga)
      { x: -5.56, y: 0.42, z: 2.26 }, // Kanan/Selatan (Nanda saat berdua/bertiga)
    ],
    dismountPos: { x: -4.45, z: 1.55 },
  };

  // Lampu berdiri sudut selatan-barat ruang tamu
  placeModel(
    scene,
    '/models/furniture/lampRoundFloor.glb',
    {
      x: -6.35,
      y: 0,
      z: 4.1,
      targetHeight: 2.35,
      recolor: { metal: '#3b322c', lamp: '#fff5d1' },
      emissive: { lamp: { color: '#ffdb8a', intensity: 0.7 } },
    },
    isDisposed,
  );
  colliders.push(boxAt(-6.35, 4.1, 0.65, 0.65));

  // Kursi baca krem
  placeModel(
    scene,
    '/models/furniture/loungeDesignChair.glb',
    {
      x: 1.8,
      y: 0,
      z: 0.75,
      rotY: -0.45,
      targetWidth: 1.75,
      recolor: { carpetBlue: '#f4efe5', metal: '#4d3221' },
    },
    isDisposed,
  );
  colliders.push(boxAt(1.8, 0.75, 1.45, 1.35));

  // Meja kopi + set teh porselen + kue ulang tahun mini
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-2.5, 0, 0.95);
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
  // Helper kue ulang tahun 3D dinamis yang ikut berubah warna, lelehan, topping & lilin sesuai kreasi di Dapur!
  const liveCakeUpdaters: ((d: CakeDesign) => void)[] = [];
  const createLiveCake = (parent: THREE.Object3D, x: number, y: number, z: number, scale = 1) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.scale.setScalar(scale);
    parent.add(cg);

    const frostingMat = track(new THREE.MeshStandardMaterial({ color: '#ffd2e4', roughness: 0.72 }));
    const dripMat = track(new THREE.MeshStandardMaterial({ color: '#ff7db4', roughness: 0.55 }));
    const candleMat = track(new THREE.MeshStandardMaterial({ color: '#f7d55e', roughness: 0.5 }));
    const flameMat = stdMat('#ffbb44', 0.3, '#ffaa22', 1.3);

    // Piring porselen + bodi kue + lapisan lelehan krim atas
    addMesh(new THREE.CylinderGeometry(0.3, 0.28, 0.04, 16), porcelain, 0, 0.02, 0, false, true, cg);
    addMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 16), frostingMat, 0, 0.14, 0, true, false, cg);
    addMesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 16), dripMat, 0, 0.24, 0, false, false, cg);

    // Tiga lilin ulang tahun mungil menyala hangat
    for (const [cx, cz] of [[-0.07, -0.04], [0.07, -0.04], [0, 0.06]]) {
      addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), candleMat, cx, 0.35, cz, false, false, cg);
      addMesh(new THREE.SphereGeometry(0.032, 8, 8), flameMat, cx, 0.46, cz, false, false, cg);
    }

    // Grup topping dinamis (stroberi / sakura pink / bintang emas / choco sprinkles)
    const toppingGroup = new THREE.Group();
    cg.add(toppingGroup);

    const rebuildToppings = (d: CakeDesign) => {
      frostingMat.color.set(d.frosting);
      dripMat.color.set(d.drip);
      candleMat.color.set(d.candleColor);
      while (toppingGroup.children.length > 0) {
        const ch = toppingGroup.children[0];
        toppingGroup.remove(ch);
      }
      const count = 6;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const tx = Math.cos(ang) * 0.17;
        const tz = Math.sin(ang) * 0.17;
        if (d.topping === 'strawberry') {
          addMesh(new THREE.ConeGeometry(0.038, 0.07, 7), stdMat('#e03b4d', 0.45), tx, 0.295, tz, false, false, toppingGroup);
          addMesh(new THREE.SphereGeometry(0.022, 6, 6), stdMat('#3d8c40', 0.8), tx, 0.325, tz, false, false, toppingGroup);
        } else if (d.topping === 'sakura') {
          addMesh(new THREE.SphereGeometry(0.038, 7, 7), stdMat(i % 2 === 0 ? '#ff82ce' : '#ffc2e8', 0.55), tx, 0.29, tz, false, false, toppingGroup);
        } else if (d.topping === 'stars') {
          addMesh(new THREE.OctahedronGeometry(0.038, 0), stdMat('#f7d55e', 0.35, '#ffcf54', 0.5), tx, 0.3, tz, false, false, toppingGroup);
        } else {
          addMesh(new THREE.SphereGeometry(0.034, 7, 7), stdMat(i % 2 === 0 ? '#5c3322' : '#ff94c8', 0.5), tx, 0.288, tz, false, false, toppingGroup);
        }
      }
    };
    rebuildToppings(getCakeDesign());
    liveCakeUpdaters.push(rebuildToppings);
    return cg;
  };

  // Kue ulang tahun dinamis di meja kopi ruang tamu
  createLiveCake(tableGroup, 0.38, 0.68, -0.1, 1.0);

  // ------------------------------------------------------------------
  // 4b. Sudut Dapur Hangat & Meja Hias Kue Ulang Tahun (Utara-Timur Ruang Tamu)
  // ------------------------------------------------------------------
  const kitchenGroup = new THREE.Group();
  kitchenGroup.position.set(3.55, 0, -4.35);
  scene.add(kitchenGroup);
  const kitchenHit = addBox(2.65, 1.5, 1.05, invisibleHitMat, 0, 0.75, 0, false, false, kitchenGroup);
  // Kabinet dapur krem hangat + papan kayu countertop
  addBox(2.55, 0.86, 0.9, stdMat('#f4ede0', 0.86), 0, 0.43, 0, true, true, kitchenGroup);
  addBox(2.66, 0.09, 0.98, stdMat('#9c663d', 0.74), 0, 0.9, 0, true, true, kitchenGroup);
  for (const dx of [-0.78, 0, 0.78]) {
    addBox(0.68, 0.64, 0.04, stdMat('#e4d8c3', 0.88), dx, 0.43, 0.46, false, false, kitchenGroup);
    addMesh(new THREE.SphereGeometry(0.035, 8, 8), brassMat, dx + 0.22, 0.46, 0.49, false, false, kitchenGroup);
  }
  // Mangkuk adonan pink + toples tepung + pengocok di sisi kiri meja dapur
  addMesh(new THREE.CylinderGeometry(0.18, 0.12, 0.14, 12), stdMat('#ff9bd2', 0.55), -0.82, 1.01, 0.06, true, false, kitchenGroup);
  addMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 10), porcelain, -0.52, 1.06, -0.18, true, false, kitchenGroup);
  addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), woodWarm, -0.52, 1.19, -0.18, false, false, kitchenGroup);
  // Alas putar kue + Kue Ulang Tahun kustom Deca (lebih besar di meja dapur!)
  addMesh(new THREE.CylinderGeometry(0.12, 0.18, 0.1, 12), porcelain, 0.05, 0.99, 0.02, false, true, kitchenGroup);
  createLiveCake(kitchenGroup, 0.05, 1.04, 0.02, 1.22);
  // Tanaman herba kecil & cangkir di sisi kanan meja dapur
  placeModel(
    kitchenGroup,
    '/models/furniture/plantSmall1.glb',
    { x: 0.92, y: 0.94, z: -0.12, targetHeight: 0.48, recolor: { wood: '#b86446', plant: '#3f7d43' } },
    isDisposed,
  );
  addMesh(new THREE.CylinderGeometry(0.075, 0.06, 0.11, 10), stdMat('#ffd2e4', 0.45), 0.72, 1.0, 0.2, false, false, kitchenGroup);

  colliders.push(boxAt(3.55, -4.35, 2.66, 1.02));
  interactables.push({
    id: 'kitchen_cake',
    pos: new THREE.Vector3(3.55, 0, -3.55),
    radius: 2.25,
    markerHeight: 1.9,
    hit: [kitchenHit, kitchenGroup],
  });

  colliders.push(boxAt(-2.5, 0.95, 1.95, 1.25));
  interactables.push({
    id: 'teaset',
    pos: new THREE.Vector3(-2.5, 0, 0.95),
    radius: 1.9,
    markerHeight: 1.6,
    hit: [tableHit, tableModel],
  });

  // ------------------------------------------------------------------
  // 5. Rak Buku Tinggi & Meja Kerja + Laptop di Dinding Timur Ruang Tamu
  // ------------------------------------------------------------------
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(6.65, 0, -2.45);
  shelfGroup.rotation.y = -Math.PI / 2;
  scene.add(shelfGroup);
  const shelfHit = addBox(2.6, 2.75, 0.85, invisibleHitMat, 0, 1.38, 0, false, false, shelfGroup);
  for (const bx of [-0.62, 0.62]) {
    placeModel(
      shelfGroup,
      '/models/furniture/bookcaseOpen.glb',
      { x: bx, y: 0, z: 0, targetHeight: 2.7, recolor: { wood: '#543522' } },
      isDisposed,
    );
    for (const [ry, rxOff] of [[0.2, -0.18], [0.2, 0.2], [0.95, -0.15], [0.95, 0.22], [1.7, -0.18], [1.7, 0.18]]) {
      placeModel(
        shelfGroup,
        '/models/furniture/books.glb',
        { x: bx + rxOff, y: ry, z: 0.05, scale: 2.8, rotY: ry * 0.2 },
        isDisposed,
      );
    }
  }
  colliders.push(boxAt(6.65, -2.45, 0.95, 2.75));
  interactables.push({
    id: 'bookshelf',
    pos: new THREE.Vector3(5.8, 0, -2.45),
    radius: 2.1,
    markerHeight: 2.85,
    hit: [shelfHit, shelfGroup],
  });

  const deskGroup = new THREE.Group();
  deskGroup.position.set(6.0, 0, 1.75);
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
  placeModel(
    deskGroup,
    '/models/furniture/plantSmall2.glb',
    { x: 0.18, y: 0.96, z: -0.82, targetHeight: 0.56, recolor: { wood: '#b86446', plant: '#3f7d43' } },
    isDisposed,
  );

  // Tanaman pot besar di sudut kanan ruang tamu
  placeModel(
    scene,
    '/models/furniture/pottedPlant.glb',
    { x: 6.15, y: 0, z: 4.15, targetHeight: 1.45, recolor: { wood: '#b86446', woodDark: '#7a452e', plant: '#3b7b40' } },
    isDisposed,
  );
  colliders.push(boxAt(6.15, 4.15, 0.85, 0.85));

  colliders.push(boxAt(6.0, 1.75, 1.75, 2.65));
  interactables.push({
    id: 'laptop',
    pos: new THREE.Vector3(4.9, 0, 1.75),
    radius: 2.35,
    markerHeight: 2.3,
    hit: [deskHit, deskModel, laptopModel],
  });

  // ------------------------------------------------------------------
  // 6. KAMAR TIDUR HANGAT (Utara, z: -14.8 .. -5.2)
  // ------------------------------------------------------------------

  // 6a. Jendela Kamar Tidur & 2 Jendela Samping Ruang Tamu (bereaksi terhadap Siang / Senja / Malam!)
  const windowSkyMat = track(
    new THREE.MeshBasicMaterial({ color: '#9cd6f4' }),
  );
  // 2 Jendela 4-panel di dinding kiri & kanan Ruang Tamu (persis nuansa hangat interior video referensi!)
  for (const [wx, wz, sign] of [
    [-7.18, 1.45, 1],
    [7.18, 1.15, -1],
  ] as [number, number, number][]) {
    const lrWin = new THREE.Group();
    lrWin.position.set(wx, 2.25, wz);
    scene.add(lrWin);
    addBox(0.14, 1.88, 1.62, woodDark, 0, 0, 0, false, false, lrWin);
    addBox(0.16, 1.56, 1.32, windowSkyMat, sign * 0.02, 0, 0, false, false, lrWin);
    addBox(0.18, 1.6, 0.08, woodDark, sign * 0.04, 0, 0, false, false, lrWin);
    addBox(0.18, 0.08, 1.36, woodDark, sign * 0.04, 0.05, 0, false, false, lrWin);
    addBox(0.28, 0.12, 1.76, woodWarm, sign * 0.1, -0.96, 0, true, true, lrWin);
  }
  const windowGroup = new THREE.Group();
  windowGroup.position.set(0.35, 2.35, -14.56);
  scene.add(windowGroup);
  addBox(2.96, 2.15, 0.14, woodDark, 0, 0, 0, false, false, windowGroup);
  addBox(2.64, 1.84, 0.16, windowSkyMat, 0, 0, 0.02, false, false, windowGroup);
  addBox(0.08, 1.88, 0.18, woodDark, 0, 0, 0.04, false, false, windowGroup);
  addBox(2.68, 0.08, 0.18, woodDark, 0, 0.06, 0.04, false, false, windowGroup);
  addBox(3.12, 0.14, 0.34, woodWarm, 0, -1.08, 0.14, true, true, windowGroup);
  // Gorden pastel kiri & kanan + batang tirai
  const curtainMat = stdMat('#f4e8dc', 0.9);
  addBox(3.65, 0.08, 0.08, woodDark, 0, 1.2, 0.18, false, false, windowGroup);
  addBox(0.48, 2.48, 0.14, curtainMat, -1.52, -0.02, 0.16, false, true, windowGroup);
  addBox(0.48, 2.48, 0.14, curtainMat, 1.52, -0.02, 0.16, false, true, windowGroup);
  // Bintang kecil di balik kaca jendela saat malam
  const windowStarsMat = track(
    new THREE.MeshBasicMaterial({ color: '#fff8cf', transparent: true, opacity: 0 }),
  );
  for (const [sx, sy] of [[-0.85, 0.5], [-0.35, 0.25], [0.45, 0.55], [0.92, 0.18], [-0.55, -0.35], [0.68, -0.25]]) {
    addMesh(new THREE.SphereGeometry(0.045, 6, 6), windowStarsMat, sx, sy, 0.11, false, false, windowGroup);
  }
  placeModel(
    windowGroup,
    '/models/furniture/plantSmall2.glb',
    { x: 0.72, y: -1.0, z: 0.18, targetHeight: 0.48, recolor: { wood: '#b86446', plant: '#3f7d43' } },
    isDisposed,
  );

  // Lampu peri (fairy lights) berkilau lembut melintang di dinding belakang kamar tidur
  const fairyBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff6d6',
      emissive: new THREE.Color('#ffd074'),
      emissiveIntensity: 1.25,
      roughness: 0.25,
    }),
  );
  const fairyCordMat = stdMat('#524034', 0.9);
  const fairyCount = 17;
  for (let i = 0; i < fairyCount; i++) {
    const f = i / (fairyCount - 1);
    const fx = -6.2 + f * 12.4;
    const sag = Math.sin(f * Math.PI * 2) * 0.22;
    const fy = 3.82 - Math.abs(sag);
    addMesh(new THREE.SphereGeometry(0.075, 8, 8), fairyBulbMat, fx, fy, -14.52, false, false);
    if (i < fairyCount - 1) {
      addBox(0.76, 0.02, 0.02, fairyCordMat, fx + 0.38, fy + 0.04, -14.55, false, false);
    }
  }

  // 6a-2. Tali Foto Polaroid Hidup di Dinding Kamar Tidur (di atas sandaran kasur, di bawah lampu peri!)
  const polaroidGroup = new THREE.Group();
  polaroidGroup.position.set(-3.45, 2.75, -14.52);
  scene.add(polaroidGroup);
  addBox(3.5, 0.028, 0.02, stdMat('#6e4e35', 0.9), 0, 0.46, 0, false, false, polaroidGroup);
  const polaroidSlots: {
    photoMesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    ownedTex: THREE.Texture | null;
  }[] = [];
  const slotX = [-1.26, -0.42, 0.42, 1.26];
  for (let i = 0; i < 4; i++) {
    const holder = new THREE.Group();
    holder.position.set(slotX[i], 0.02, 0.02);
    holder.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.06;
    polaroidGroup.add(holder);
    // Penjepit kayu mungil
    addBox(0.07, 0.14, 0.06, woodWarm, 0, 0.46, 0.02, false, false, holder);
    // Bingkai putih polaroid + kanvas foto strip
    addBox(0.62, 0.92, 0.03, stdMat('#faf5ea', 0.8), 0, 0, 0, false, false, holder);
    const pMat = track(new THREE.MeshBasicMaterial({ map: tex.polaroidPlaceholder }));
    const pMesh = addBox(0.54, 0.84, 0.035, pMat, 0, 0, 0.008, false, false, holder);
    polaroidSlots.push({ photoMesh: pMesh, mat: pMat, ownedTex: null });
  }
  const polaroidHit = addBox(3.6, 1.4, 0.6, invisibleHitMat, -3.45, 2.75, -14.35, false, false);
  interactables.push({
    id: 'polaroid_wall',
    pos: new THREE.Vector3(-5.45, 0, -11.55),
    radius: 2.25,
    markerHeight: 2.6,
    hit: [polaroidHit, polaroidGroup],
  });

  const refreshPolaroidWall = () => {
    const strips = getSavedStrips();
    for (let i = 0; i < polaroidSlots.length; i++) {
      const slot = polaroidSlots[i];
      const item = strips[i];
      if (!item) {
        if (slot.ownedTex) {
          slot.ownedTex.dispose();
          slot.ownedTex = null;
        }
        slot.mat.map = tex.polaroidPlaceholder;
        slot.mat.needsUpdate = true;
        continue;
      }
      const img = new Image();
      img.onload = () => {
        if (isDisposed()) return;
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 384;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#faf5ea';
        ctx.fillRect(0, 0, c.width, c.height);
        const s = Math.min((c.width - 16) / img.width, (c.height - 16) / img.height);
        const dw = img.width * s;
        const dh = img.height * s;
        ctx.drawImage(img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
        const nt = smoothTexture(c, false);
        if (slot.ownedTex) slot.ownedTex.dispose();
        slot.ownedTex = nt;
        slot.mat.map = nt;
        slot.mat.needsUpdate = true;
      };
      img.src = item.dataUrl;
    }
  };
  refreshPolaroidWall();
  let lastCakeSeq = getCakeSeq();
  let lastStripSeq = getStripSeq();

  // 6b. Kasur Besar Hangat dengan Selimut Sage & Boneka Beruang
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-3.45, 0, -12.35);
  scene.add(bedGroup);
  const bedHit = addBox(3.0, 1.4, 3.35, invisibleHitMat, 0, 0.7, 0, false, false, bedGroup);
  // Rangka kayu & sandaran kepala tempat tidur
  addBox(2.96, 0.42, 3.28, woodWarm, 0, 0.34, 0, true, true, bedGroup);
  addBox(3.04, 1.85, 0.22, woodDark, 0, 0.95, -1.58, true, true, bedGroup);
  addBox(2.74, 1.15, 0.25, woodWarm, 0, 1.08, -1.56, false, true, bedGroup);
  addBox(3.02, 0.58, 0.16, woodDark, 0, 0.42, 1.62, true, true, bedGroup);
  for (const [lx, lz] of [[-1.4, -1.55], [1.4, -1.55], [-1.4, 1.55], [1.4, 1.55]]) {
    addBox(0.16, 0.3, 0.16, woodDark, lx, 0.15, lz, true, true, bedGroup);
  }
  // Kasur krem empuk + selimut sage lembut + lipatan seprai atas
  addBox(2.76, 0.34, 3.04, stdMat('#f9f4eb', 0.9), 0, 0.64, -0.02, true, true, bedGroup);
  addBox(2.84, 0.3, 2.15, stdMat('#789d85', 0.92), 0, 0.72, 0.44, true, true, bedGroup);
  addBox(2.86, 0.14, 0.44, stdMat('#f4ede1', 0.9), 0, 0.86, -0.45, false, true, bedGroup);
  // Dua bantal empuk & boneka beruang mungil
  placeModel(
    bedGroup,
    '/models/furniture/pillow.glb',
    { x: -0.68, y: 0.82, z: -1.02, rotY: 0.08, scale: 2.55, recolor: { carpet: '#f7f1e7' } },
    isDisposed,
  );
  placeModel(
    bedGroup,
    '/models/furniture/pillowBlue.glb',
    { x: 0.68, y: 0.82, z: -1.02, rotY: -0.08, scale: 2.55, recolor: { carpetBlue: '#e6c5b8' } },
    isDisposed,
  );
  placeModel(
    bedGroup,
    '/models/furniture/bear.glb',
    { x: -0.82, y: 0.84, z: 0.55, rotY: 0.45, targetHeight: 0.66 },
    isDisposed,
  );

  colliders.push(boxAt(-3.45, -12.35, 3.12, 3.48));
  interactables.push({
    id: 'bed',
    pos: new THREE.Vector3(-3.45, 0, -10.35),
    radius: 2.45,
    markerHeight: 2.15,
    hit: [bedHit, bedGroup],
  });

  // Dua nakas samping kasur + lampu tidur hangat
  for (const nx of [-5.65, -1.25]) {
    addBox(0.92, 0.82, 0.86, woodWarm, nx, 0.41, -13.7, true, true);
    addBox(0.98, 0.08, 0.92, woodDark, nx, 0.84, -13.7, true, true);
    addBox(0.76, 0.24, 0.04, woodPanel, nx, 0.56, -13.26, false, false);
    addMesh(new THREE.SphereGeometry(0.04, 8, 8), brassMat, nx, 0.56, -13.22, false, false);
    placeModel(
      scene,
      '/models/furniture/lampRoundTable.glb',
      {
        x: nx,
        y: 0.88,
        z: -13.72,
        targetHeight: 0.66,
        recolor: { metal: '#4d3221', lamp: '#fff5d1' },
        emissive: { lamp: { color: '#ffdb8a', intensity: 0.95 } },
      },
      isDisposed,
    );
    colliders.push(boxAt(nx, -13.7, 1.05, 0.98));
  }

  // 6c. Lemari Pakaian Kayu (Dinding Barat Kamar)
  const wardrobeGroup = new THREE.Group();
  wardrobeGroup.position.set(-6.55, 0, -8.55);
  scene.add(wardrobeGroup);
  const wardrobeHit = addBox(1.2, 2.85, 2.5, invisibleHitMat, 0, 1.42, 0, false, false, wardrobeGroup);
  addBox(1.12, 2.75, 2.4, woodWarm, 0, 1.375, 0, true, true, wardrobeGroup);
  addBox(1.24, 0.16, 2.54, woodDark, 0, 2.8, 0, true, true, wardrobeGroup);
  addBox(1.18, 0.14, 2.46, woodDark, 0, 0.07, 0, false, true, wardrobeGroup);
  // Dua daun pintu lemari + gagang kuningan
  addBox(0.06, 2.34, 1.04, woodPanel, 0.56, 1.4, -0.58, false, true, wardrobeGroup);
  addBox(0.06, 2.34, 1.04, woodPanel, 0.56, 1.4, 0.58, false, true, wardrobeGroup);
  addMesh(new THREE.SphereGeometry(0.055, 8, 8), brassMat, 0.62, 1.42, -0.14, false, false, wardrobeGroup);
  addMesh(new THREE.SphereGeometry(0.055, 8, 8), brassMat, 0.62, 1.42, 0.14, false, false, wardrobeGroup);
  placeModel(
    wardrobeGroup,
    '/models/furniture/plantSmall1.glb',
    { x: 0, y: 2.88, z: -0.65, targetHeight: 0.62, recolor: { wood: '#b86446', plant: '#3f7d43' } },
    isDisposed,
  );
  colliders.push(boxAt(-6.55, -8.55, 1.28, 2.58));
  interactables.push({
    id: 'wardrobe',
    pos: new THREE.Vector3(-5.6, 0, -8.55),
    radius: 2.15,
    markerHeight: 2.9,
    hit: [wardrobeHit, wardrobeGroup],
  });

  // 6d. Meja Rias & Cermin Berlampu Peri (Utara-Timur Kamar)
  const vanityGroup = new THREE.Group();
  vanityGroup.position.set(3.85, 0, -13.68);
  scene.add(vanityGroup);
  const vanityHit = addBox(2.3, 2.5, 1.5, invisibleHitMat, 0, 1.25, 0.1, false, false, vanityGroup);
  placeModel(
    vanityGroup,
    '/models/furniture/desk.glb',
    {
      x: 0,
      y: 0,
      z: 0,
      fitBox: [2.25, 0.9, 1.05],
      recolor: { wood: '#8c5d3c', metal: '#4d3221' },
    },
    isDisposed,
  );
  // Cermin berbingkai kayu + kaca berkilau + lampu rias kecil
  addBox(1.38, 1.42, 0.1, woodDark, 0, 1.66, -0.34, true, true, vanityGroup);
  addBox(1.16, 1.2, 0.12, stdMat('#d9ecf2', 0.15, '#cde4ed', 0.25), 0, 1.66, -0.32, false, false, vanityGroup);
  for (const bx of [-0.52, -0.18, 0.18, 0.52]) {
    addMesh(new THREE.SphereGeometry(0.055, 8, 8), fairyBulbMat, bx, 2.34, -0.26, false, false, vanityGroup);
  }
  // Botol parfum & kotak perhiasan mungil di atas meja rias
  addMesh(new THREE.CylinderGeometry(0.07, 0.08, 0.22, 8), stdMat('#e899a8', 0.25), -0.68, 1.02, 0.05, false, false, vanityGroup);
  addMesh(new THREE.CylinderGeometry(0.055, 0.06, 0.18, 8), stdMat('#f4d35e', 0.25), -0.48, 1.0, 0.12, false, false, vanityGroup);
  addBox(0.32, 0.16, 0.24, stdMat('#d9a391', 0.6), 0.64, 0.98, 0.04, true, false, vanityGroup);
  // Kursi rias empuk
  placeModel(
    vanityGroup,
    '/models/furniture/chairModernFrameCushion.glb',
    { x: 0, y: 0, z: 0.78, rotY: Math.PI, targetHeight: 1.08, recolor: { carpet: '#f4efe5', wood: '#5a3a26' } },
    isDisposed,
  );
  colliders.push(boxAt(3.85, -13.45, 2.38, 1.75));
  interactables.push({
    id: 'vanity',
    pos: new THREE.Vector3(3.85, 0, -12.15),
    radius: 2.3,
    markerHeight: 2.55,
    hit: [vanityHit, vanityGroup],
  });

  // Lampu lantai & tanaman pot di sudut kamar tidur
  placeModel(
    scene,
    '/models/furniture/lampRoundFloor.glb',
    {
      x: 6.35,
      y: 0,
      z: -13.65,
      targetHeight: 2.35,
      recolor: { metal: '#3b322c', lamp: '#fff5d1' },
      emissive: { lamp: { color: '#ffdb8a', intensity: 0.8 } },
    },
    isDisposed,
  );
  colliders.push(boxAt(6.35, -13.65, 0.65, 0.65));

  placeModel(
    scene,
    '/models/furniture/pottedPlant.glb',
    { x: 6.25, y: 0, z: -6.35, targetHeight: 1.38, recolor: { wood: '#b86446', woodDark: '#7a452e', plant: '#3b7b40' } },
    isDisposed,
  );
  colliders.push(boxAt(6.25, -6.35, 0.82, 0.82));

  // 6e. Sudut Main & Gambar Krayon Naca (Dinding Timur Kamar)
  const playGroup = new THREE.Group();
  playGroup.position.set(6.42, 0, -8.85);
  scene.add(playGroup);
  const playHit = addBox(1.8, 2.2, 2.4, invisibleHitMat, -0.35, 1.1, 0, false, false, playGroup);
  placeModel(
    playGroup,
    '/models/furniture/bookcaseClosedWide.glb',
    { x: 0, y: 0, z: 0, rotY: -Math.PI / 2, targetHeight: 1.25, recolor: { wood: '#875b3b' } },
    isDisposed,
  );
  // Balok mainan kayu warna-warni di atas rak rendah Naca
  addBox(0.24, 0.24, 0.24, stdMat('#e87484', 0.6), -0.05, 1.38, -0.45, true, false, playGroup);
  addBox(0.24, 0.24, 0.24, stdMat('#f7d55e', 0.6), 0.05, 1.38, -0.15, true, false, playGroup);
  addBox(0.22, 0.22, 0.22, stdMat('#7bb9d9', 0.6), 0, 1.6, -0.3, true, false, playGroup);
  placeModel(
    playGroup,
    '/models/furniture/books.glb',
    { x: 0, y: 1.26, z: 0.42, rotY: -Math.PI / 2, scale: 2.5 },
    isDisposed,
  );
  // Boneka beruang kecil Naca duduk di atas tikar main
  placeModel(
    scene,
    '/models/furniture/bear.glb',
    { x: 5.2, y: 0.04, z: -8.35, rotY: -1.1, targetHeight: 0.64 },
    isDisposed,
  );
  // Bingkai gambar krayon buatan Naca di dinding timur kamar
  const nacaArtMat = track(new THREE.MeshStandardMaterial({ map: tex.nacaDrawing, roughness: 0.72 }));
  addBox(0.08, 1.38, 1.9, woodDark, 7.16, 2.35, -8.85, false, false);
  addBox(0.09, 1.18, 1.7, nacaArtMat, 7.14, 2.35, -8.85, false, false);

  colliders.push(boxAt(6.42, -8.85, 1.15, 2.35));
  interactables.push({
    id: 'playcorner',
    pos: new THREE.Vector3(5.15, 0, -8.85),
    radius: 2.35,
    markerHeight: 2.15,
    hit: [playHit, playGroup],
  });

  // ------------------------------------------------------------------
  // 7. Avatar Nanda & Naca menunggu di Ruang Tamu (dengan jalur lapang ke pintu kamar)
  // ------------------------------------------------------------------
  const partnerOutfitUrl = (o: WorldOutfit) =>
    o === 'ivory'
      ? '/sprites/nanda-ivory-sheet.png'
      : o === 'pink'
        ? '/sprites/nanda-pink-sheet.png'
        : giftConfig.characters.partnerSpriteSheet;
  const childOutfitUrl = (o: WorldOutfit) =>
    o === 'ivory'
      ? '/sprites/naca-ivory-sheet.png'
      : o === 'pink'
        ? '/sprites/naca-pink-sheet.png'
        : giftConfig.characters.childSpriteSheet;

  let currentNpcOutfit: WorldOutfit = getPlayerOutfit();
  const partnerSheet = createCharacterSheet(giftConfig.characters.partner);
  const partnerSpr = makeSprite(partnerSheet, 4, 4, 1.56, 2.34);
  loadSpriteTextureInto(partnerSpr.tex, partnerOutfitUrl(currentNpcOutfit), isDisposed);
  partnerSpr.sprite.position.set(INTERIOR_PARTNER_POS.x, 1.1, INTERIOR_PARTNER_POS.z);
  scene.add(partnerSpr.sprite);

  colliders.push({
    ...boxAt(INTERIOR_PARTNER_POS.x, INTERIOR_PARTNER_POS.z, 0.75, 0.75),
    active: () => !getPartnerFollowing(),
  });
  interactables.push({
    id: 'partner',
    pos: INTERIOR_PARTNER_POS.clone(),
    radius: 2.3,
    markerHeight: 2.5,
    hit: [partnerSpr.sprite],
    active: () => !getPartnerFollowing(),
  });

  const childFallback = createCharacterSheet(giftConfig.characters.player);
  const childSpr = makeSprite(childFallback, 4, 4, 1.12, 1.68);
  loadSpriteTextureInto(childSpr.tex, childOutfitUrl(currentNpcOutfit), isDisposed);
  childSpr.sprite.position.set(INTERIOR_CHILD_POS.x, 0.78, INTERIOR_CHILD_POS.z);
  scene.add(childSpr.sprite);

  const childShadowGeo = track(new THREE.CircleGeometry(0.34, 16));
  childShadowGeo.rotateX(-Math.PI / 2);
  const childShadowMat = track(
    new THREE.MeshBasicMaterial({ color: '#1b1a18', transparent: true, opacity: 0.22, depthWrite: false }),
  );
  const childShadow = new THREE.Mesh(childShadowGeo, childShadowMat);
  childShadow.position.set(INTERIOR_CHILD_POS.x, 0.03, INTERIOR_CHILD_POS.z);
  scene.add(childShadow);

  colliders.push({
    ...boxAt(INTERIOR_CHILD_POS.x, INTERIOR_CHILD_POS.z, 0.62, 0.62),
    active: () => !getChildFollowing(),
  });
  interactables.push({
    id: 'child',
    pos: INTERIOR_CHILD_POS.clone(),
    radius: 2.2,
    markerHeight: 1.9,
    hit: [childSpr.sprite],
    active: () => !getChildFollowing(),
  });

  // ------------------------------------------------------------------
  // 8. Kucing Virtual "Mochi" jalan-jalan santai di ruang tamu yang lebih luas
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

  const catNodes: { x: number; z: number; neighbors: number[]; napSpot?: boolean }[] = [
    { x: -1.6, z: 2.55, neighbors: [1, 3, 4], napSpot: true },
    { x: 1.2, z: 2.65, neighbors: [0, 2, 3], napSpot: true },
    { x: 3.65, z: 3.25, neighbors: [1, 7] },
    { x: -0.1, z: 0.45, neighbors: [0, 1, 6, 8], napSpot: true },
    { x: -3.95, z: 2.95, neighbors: [0, 5], napSpot: true },
    { x: -4.2, z: -0.8, neighbors: [4, 8], napSpot: true },
    { x: 3.45, z: -1.35, neighbors: [3, 7] },
    { x: 3.65, z: 1.25, neighbors: [2, 6] },
    { x: -0.55, z: -3.35, neighbors: [3, 5], napSpot: true },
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
  // 9. Pintu Keluar ke Taman (keset & ambang kayu selatan)
  // ------------------------------------------------------------------
  const exitGroup = new THREE.Group();
  exitGroup.position.set(0, 0, 5.0);
  scene.add(exitGroup);
  const matMesh = addBox(2.2, 0.06, 0.96, stdMat('#b5452f', 0.9), 0, 0.03, -0.18, false, true, exitGroup);
  addBox(1.82, 0.07, 0.68, stdMat('#e8c78a', 0.9), 0, 0.035, -0.18, false, true, exitGroup);
  // Tiang rendah penanda ambang pintu keluar
  addBox(0.22, 0.55, 0.24, woodDark, -1.24, 0.275, 0.34, false, true, exitGroup);
  addBox(0.22, 0.55, 0.24, woodDark, 1.24, 0.275, 0.34, false, true, exitGroup);
  walkables.push(matMesh);

  interactables.push({
    id: 'exit',
    pos: new THREE.Vector3(0, 0, 4.72),
    radius: 1.85,
    markerHeight: 1.45,
    hit: [matMesh, exitGroup],
  });

  // ------------------------------------------------------------------
  // 10. Tanda seru emas (!)
  // ------------------------------------------------------------------
  const exclaimTex = track(smoothTexture(createExclaimCanvas(), false));
  const exclaimMat = track(new THREE.SpriteMaterial({ map: exclaimTex, transparent: true, alphaTest: 0.12 }));
  const exclaim = new THREE.Sprite(exclaimMat);
  exclaim.scale.set(0.45, 0.72, 1);
  scene.add(exclaim);

  const WINDOW_SKY_COLORS: Record<TimeOfDay, THREE.Color> = {
    day: new THREE.Color('#9cd6f4'),
    sunset: new THREE.Color('#f0a273'),
    night: new THREE.Color('#1d2b54'),
  };

  const update = (dt: number, t: number, player: THREE.Vector3) => {
    const animDt = Math.max(dt, 0.016);

    fireLight.intensity = 1.9 + Math.sin(t * 9) * 0.22 + Math.cos(t * 14.3) * 0.14;
    fireSprite.scale.set(0.84 + Math.sin(t * 7) * 0.05, 0.88 + Math.cos(t * 11) * 0.07, 1);
    steam.position.y = 1.15 + ((t * 0.45) % 0.42);
    fairyBulbMat.emissiveIntensity = 1.1 + Math.sin(t * 2.8) * 0.25;

    // Warna langit di jendela kamar tidur mengikuti waktu taman (Siang / Senja / Malam)
    const tod = getTimeOfDay();
    windowSkyMat.color.lerp(WINDOW_SKY_COLORS[tod], Math.min(1, animDt * 3.5));
    const targetStarAlpha = tod === 'night' ? 0.92 : tod === 'sunset' ? 0.25 : 0;
    windowStarsMat.opacity += (targetStarAlpha - windowStarsMat.opacity) * Math.min(1, animDt * 3.5);

    // Sinkronkan kue 3D & tali foto Polaroid kamar tidur secara otomatis saat diperbarui
    const cCakeSeq = getCakeSeq();
    if (cCakeSeq !== lastCakeSeq) {
      lastCakeSeq = cCakeSeq;
      const design = getCakeDesign();
      liveCakeUpdaters.forEach((fn) => fn(design));
    }
    const cStripSeq = getStripSeq();
    if (cStripSeq !== lastStripSeq) {
      lastStripSeq = cStripSeq;
      refreshPolaroidWall();
    }
    // Baju couple-an! Saat Deca ganti baju di lemari, Nanda & Naca di ruang tamu langsung ganti baju serasi!
    const nextOutfit = getPlayerOutfit();
    if (nextOutfit !== currentNpcOutfit) {
      currentNpcOutfit = nextOutfit;
      loadSpriteTextureInto(partnerSpr.tex, partnerOutfitUrl(nextOutfit), isDisposed);
      loadSpriteTextureInto(childSpr.tex, childOutfitUrl(nextOutfit), isDisposed);
    }

    // Animasi halus engsel pintu kamar tidur (berayun terbuka/tertutup 104 derajat!)
    const doorOpen = getBedroomDoorOpen();
    const doorTarget = doorOpen ? 1 : 0;
    if (Math.abs(doorTarget - bedroomDoorCurrent) > 0.001) {
      bedroomDoorCurrent += (doorTarget - bedroomDoorCurrent) * (1 - Math.exp(-animDt * 7.8));
      if (Math.abs(doorTarget - bedroomDoorCurrent) <= 0.002) bedroomDoorCurrent = doorTarget;
      bedroomDoorPivot.rotation.y = bedroomDoorCurrent * 1.54;
    }

    // Deteksi apakah Deca sedang berada tepat di ambang pintu kamar (cegah menutup pintu saat di tengahnya)
    playerInBedroomDoorway =
      Math.abs(player.z - -5.2) < 1.0 && player.x > -1.78 && player.x < 0.88;

    // Dollhouse cutaway mulus: saat Deca masuk ke Kamar Tidur (z < -5.2), dinding pemisah turun rapi
    const inBedroom = player.z < -5.2;
    const targetCutaway = inBedroom ? 0 : 1;
    dividerCutaway += (targetCutaway - dividerCutaway) * (1 - Math.exp(-animDt * 9.5));
    if (Math.abs(targetCutaway - dividerCutaway) < 0.003) dividerCutaway = targetCutaway;
    dividerUpper.visible = dividerCutaway > 0.025;
    dividerUpper.scale.y = Math.max(0.001, dividerCutaway);
    // Daun pintu tetap tinggi penuh saat terbuka (sejajar pandangan) & merendah rapi hanya jika ditutup dari dalam kamar
    const doorScaleY = !doorOpen && inBedroom ? Math.max(0.24, dividerCutaway) : 1;
    bedroomDoorPivot.scale.y += (doorScaleY - bedroomDoorPivot.scale.y) * (1 - Math.exp(-animDt * 9.5));

    const following = getPartnerFollowing();
    partnerSpr.sprite.visible = !following;
    if (!following) {
      const dx = player.x - INTERIOR_PARTNER_POS.x;
      const dz = player.z - INTERIOR_PARTNER_POS.z;
      const row = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? 2 : 3) : dz >= 0 ? 0 : 1;
      setSpriteCell(partnerSpr.tex, 0, row, 4, 4);
      partnerSpr.sprite.position.y = 1.1 + Math.sin(t * 2.5) * 0.025;
    }

    const childFollow = getChildFollowing();
    childSpr.sprite.visible = !childFollow;
    childShadow.visible = !childFollow;
    if (!childFollow) {
      const dx = player.x - INTERIOR_CHILD_POS.x;
      const dz = player.z - INTERIOR_CHILD_POS.z;
      const row = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? 2 : 3) : dz >= 0 ? 0 : 1;
      setSpriteCell(childSpr.tex, 0, row, 4, 4);
      childSpr.sprite.position.y = 0.78 + Math.sin(t * 3.1 + 0.8) * 0.024;
    }

    // Reaksi saat Deca mengelus Mochi: loncat senang + gelembung hati 3D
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

    const mochiTalking = getDialoguePortrait() === 'cat';
    if (catHopTimer > 0) {
      catHopTimer = Math.max(0, catHopTimer - animDt);
      const prog = 1 - catHopTimer / 1.35;
      const hopY = Math.abs(Math.sin(prog * Math.PI * 2)) * 0.36;
      setSpriteCell(catSpr.tex, 2, catFacingRight ? 1 : 0, 4, 2);
      catSpr.sprite.position.set(catPos.x, 0.5 + hopY, catPos.z);
    } else if (mochiTalking) {
      // Selama percakapan dengan Mochi masih terbuka, Mochi tetap duduk anteng di sini menatap Deca!
      catFacingRight = player.x >= catPos.x;
      catMode = 'sit';
      catWait = Math.max(catWait, 1.4);
      setSpriteCell(catSpr.tex, 2, catFacingRight ? 1 : 0, 4, 2);
      const breathe = Math.sin(t * 3.2) * 0.012;
      catSpr.sprite.position.set(catPos.x, 0.5 + breathe, catPos.z);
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
      exclaim.position.set(INTERIOR_PARTNER_POS.x, 2.85 + bob, INTERIOR_PARTNER_POS.z);
    } else {
      exclaim.visible = false;
    }
  };

  return {
    scene,
    colliders,
    interactables,
    walkables,
    bounds: { minX: -6.65, maxX: 6.65, minZ: -13.95, maxZ: 4.85 },
    cameraClamp: { minX: -3.2, maxX: 3.2, minZ: -10.8, maxZ: 2.3 },
    cameraOffset: new THREE.Vector3(0, 10.2, 10.6),
    spawns: {
      inside: { x: 0, z: 3.25, dir: 'up' },
      inside_entry: { x: 0, z: 4.55, dir: 'up' },
    },
    sofaRig,
    groundHeight: () => 0,
    update,
    dispose: () => {
      disposed = true;
      catEmotes.dispose();
      polaroidSlots.forEach((s) => s.ownedTex?.dispose());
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
