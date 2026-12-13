import * as THREE from 'three';
import type { InteractId } from '../state/gameStore';

export interface Collider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Tinggi atas penghalang. Pemain yang berdiri lebih tinggi dari ini bisa lewat. */
  maxY: number;
  /** Opsional: bila mengembalikan false, penghalang dinonaktifkan sementara. */
  active?: () => boolean;
}

export interface Interactable {
  id: InteractId;
  /** Posisi acuan (boleh berupa referensi yang bergerak, misalnya ayam). */
  pos: THREE.Vector3;
  radius: number;
  /** Tinggi badge/penanda di atas pos. */
  markerHeight: number;
  /** Objek yang bisa diklik. */
  hit: THREE.Object3D[];
  /** Opsional: bila mengembalikan false, objek diabaikan. */
  active?: () => boolean;
}

export interface Spawn {
  x: number;
  z: number;
  dir: 'down' | 'up' | 'left' | 'right';
}

export interface World {
  scene: THREE.Scene;
  colliders: Collider[];
  interactables: Interactable[];
  /** Objek lantai untuk klik-untuk-berjalan. */
  walkables: THREE.Object3D[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  cameraClamp: { minX: number; maxX: number; minZ: number; maxZ: number };
  cameraOffset: THREE.Vector3;
  spawns: Record<string, Spawn>;
  groundHeight: (x: number, z: number) => number;
  /** Opsional: warna pencahayaan lingkungan untuk sprite 2D (siang/senja/malam + pendar lentera/api). */
  spriteTintAt?: (x: number, z: number, out: THREE.Color) => void;
  /** Opsional: buka/tutup pintu depan rumah eksterior dengan animasi engsel 3D (0 = tutup, 1 = terbuka). */
  setFrontDoorTarget?: (open: number, instant?: boolean) => void;
  /** Opsional: posisi ambang pintu masuk rumah (garden) untuk animasi berjalan melewati pintu. */
  doorAnchors?: {
    porch: { x: number; z: number };
    inside: { x: number; z: number };
  };
  /** Opsional: info dudukan & titik turun ayunan di depan rumah untuk animasi naik ayunan. */
  swingRig?: {
    getSeatPos: (out: THREE.Vector3) => void;
    dismountPos: { x: number; z: number };
    boost: () => void;
  };
  /** Opsional: titik duduk & titik bangun tikar piknik di sisi barat rumah. */
  picnicRig?: {
    seats: { x: number; y: number; z: number }[];
    dismountPos: { x: number; z: number };
  };
  /** Opsional: titik duduk & titik bangun sofa ruang tamu. */
  sofaRig?: {
    seats: { x: number; y: number; z: number }[];
    dismountPos: { x: number; z: number };
  };
  update: (dt: number, t: number, player: THREE.Vector3) => void;
  dispose: () => void;
}

export function box(minX: number, maxX: number, minZ: number, maxZ: number, maxY = 10): Collider {
  return { minX, maxX, minZ, maxZ, maxY };
}

/** Collider dari pusat dan ukuran. */
export function boxAt(x: number, z: number, w: number, d: number, maxY = 10): Collider {
  return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxY };
}
