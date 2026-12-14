import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const cache = new Map<string, Promise<THREE.Group>>();

function loadTemplate(url: string): Promise<THREE.Group> {
  const existing = cache.get(url);
  if (existing) return existing;

  const p = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                const keepLook =
                  m.name === 'WindowGlass' ||
                  m.name === 'LanternGlass' ||
                  m.name === 'BrassHardware' ||
                  m.name === 'GoldBrass' ||
                  m.name === 'ArcadeScreen' ||
                  m.name === 'ArcadeMarquee' ||
                  m.name === 'LaptopScreen' ||
                  m.name === 'LaptopSilver' ||
                  m.name === 'FountainWater' ||
                  m.name === 'CameraLens';
                if (!keepLook) {
                  // Pastikan tekstur warna sRGB terlihat hangat & tidak terlalu mengilap
                  m.roughness = Math.max(m.roughness, 0.72);
                  m.metalness = Math.min(m.metalness, 0.12);
                }
              }
            }
          }
        });
        resolve(root);
      },
      undefined,
      (err) => reject(err),
    );
  });

  cache.set(url, p);
  return p;
}

export interface PlaceModelOpts {
  x?: number;
  y?: number;
  z?: number;
  rotY?: number;
  /** Skala seragam (jika targetHeight / targetSize tidak diisi). */
  scale?: number;
  /** Skala otomatis agar tinggi model persis nilai ini (mempertahankan proporsi). */
  targetHeight?: number;
  /** Skala otomatis agar lebar X model persis nilai ini (mempertahankan proporsi). */
  targetWidth?: number;
  /** Skala non-seragam agar pas dimensi [w, h, d] persis (berguna untuk jembatan / tangga). */
  fitBox?: [number, number, number];
  /** Opsional: ganti warna material tertentu sesuai nama (mis. tint sofa jadi teal). */
  recolor?: Record<string, string>;
  /** Opsional: tambahkan cahaya emissive untuk material lampu tertentu. */
  emissive?: Record<string, { color: string; intensity: number }>;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Sembunyikan objek fallback sementara setelah model .glb berhasil dimuat. */
  hideOnLoad?: THREE.Object3D[];
  /** Pertahankan titik origin asli dari Blender (tanpa auto-center bounding box — penting untuk engsel pintu/rumah). */
  exactOrigin?: boolean;
  /** Callback setelah model .glb berhasil dimuat dan dipasang ke scene. */
  onLoad?: (root: THREE.Group) => void;
}

/**
 * Memuat model .glb dari `public/models/...`, memusatkan X/Z, menempelkan dasar ke y=0,
 * menerapkan skala/rotasi/bayangan, dan memasukkannya ke `parent`.
 * Mengembalikan Group kontainer segera (synchronous) agar bisa dipakai di raycast/scene graph.
 */
export function placeModel(
  parent: THREE.Object3D,
  url: string,
  opts: PlaceModelOpts = {},
  isDisposed?: () => boolean,
): THREE.Group {
  const holder = new THREE.Group();
  holder.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
  holder.rotation.y = opts.rotY ?? 0;
  parent.add(holder);

  loadTemplate(url)
    .then((tpl) => {
      if (isDisposed?.()) return;
      const clone = tpl.clone(true);

      // Clone material hanya bila ada recolor / emissive / pengaturan bayangan khusus
      if (opts.recolor || opts.emissive || opts.castShadow === false || opts.receiveShadow === false) {
        clone.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          if (opts.castShadow !== undefined) obj.castShadow = opts.castShadow;
          if (opts.receiveShadow !== undefined) obj.receiveShadow = opts.receiveShadow;
          if (opts.recolor || opts.emissive) {
            const swap = (m: THREE.Material) => {
              const hex = opts.recolor?.[m.name];
              const em = opts.emissive?.[m.name];
              if ((!hex && !em) || !(m instanceof THREE.MeshStandardMaterial)) return m;
              const copy = m.clone();
              if (hex) copy.color.set(hex);
              if (em) {
                copy.emissive.set(em.color);
                copy.emissiveIntensity = em.intensity;
              }
              return copy;
            };
            obj.material = Array.isArray(obj.material) ? obj.material.map(swap) : swap(obj.material);
          }
        });
      }

      const pivot = new THREE.Group();
      if (opts.exactOrigin) {
        pivot.add(clone);
        if (opts.scale) pivot.scale.setScalar(opts.scale);
      } else {
        // Hitung bounding box mentah lalu pusatkan X/Z dan tempelkan alas ke y=0
        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        clone.position.set(-center.x, -box.min.y, -center.z);
        pivot.add(clone);

        if (opts.fitBox) {
          const [tw, th, td] = opts.fitBox;
          pivot.scale.set(
            size.x > 0.001 ? tw / size.x : 1,
            size.y > 0.001 ? th / size.y : 1,
            size.z > 0.001 ? td / size.z : 1,
          );
        } else if (opts.targetHeight && size.y > 0.001) {
          pivot.scale.setScalar(opts.targetHeight / size.y);
        } else if (opts.targetWidth && size.x > 0.001) {
          pivot.scale.setScalar(opts.targetWidth / size.x);
        } else if (opts.scale) {
          pivot.scale.setScalar(opts.scale);
        }
      }

      holder.add(pivot);
      opts.hideOnLoad?.forEach((o) => {
        o.visible = false;
      });
      opts.onLoad?.(clone);
    })
    .catch(() => {
      // Jika .glb gagal dimuat, objek fallback tetap tampil tanpa error runtime
    });

  return holder;
}
