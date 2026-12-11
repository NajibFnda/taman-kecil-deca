import * as THREE from 'three';
import type { EmoteId } from '../state/gameStore';
import { smoothTexture } from './textures';

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

/** Membuat gelembung piksel retro berisi ikon emote (hati, senyum, musik, atau bintang). */
export function createEmoteCanvas(emote: EmoteId): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(64, 64);

  // Bingkai gelembung perkamen + ekor lancip di bawah
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(8, 4, 48, 44);
  ctx.fillRect(4, 8, 56, 36);
  ctx.fillRect(26, 48, 12, 5);
  ctx.fillRect(29, 53, 6, 5);

  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(10, 8, 44, 36);
  ctx.fillRect(8, 10, 48, 32);
  ctx.fillRect(28, 44, 8, 6);
  ctx.fillRect(30, 50, 4, 4);

  // Aksen bayangan dalam lembut di bagian bawah gelembung
  ctx.fillStyle = '#ede2cc';
  ctx.fillRect(10, 39, 44, 4);

  if (emote === 'heart') {
    ctx.fillStyle = '#d9485b';
    ctx.fillRect(20, 15, 9, 6);
    ctx.fillRect(35, 15, 9, 6);
    ctx.fillRect(17, 19, 30, 9);
    ctx.fillRect(20, 28, 24, 5);
    ctx.fillRect(24, 33, 16, 4);
    ctx.fillRect(28, 37, 8, 3);
    ctx.fillStyle = '#ff9eab';
    ctx.fillRect(21, 18, 4, 4);
  } else if (emote === 'smile') {
    ctx.fillStyle = '#f2be42';
    ctx.fillRect(20, 14, 24, 24);
    ctx.fillRect(17, 17, 30, 18);
    ctx.fillStyle = '#2b2118';
    // Mata melengkung senang
    ctx.fillRect(23, 21, 5, 3);
    ctx.fillRect(36, 21, 5, 3);
    // Pipi merona
    ctx.fillStyle = '#eb848e';
    ctx.fillRect(20, 26, 5, 3);
    ctx.fillRect(39, 26, 5, 3);
    // Senyum manis
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(26, 29, 12, 3);
    ctx.fillRect(24, 27, 3, 3);
    ctx.fillRect(37, 27, 3, 3);
  } else if (emote === 'music') {
    ctx.fillStyle = '#2b7a78';
    ctx.fillRect(25, 13, 18, 5);
    ctx.fillRect(25, 18, 4, 15);
    ctx.fillRect(39, 18, 4, 13);
    ctx.fillStyle = '#e8b04a';
    ctx.fillRect(18, 30, 11, 8);
    ctx.fillRect(32, 28, 11, 8);
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(20, 32, 7, 4);
    ctx.fillRect(34, 30, 7, 4);
  } else {
    // Sparkle / Bintang
    ctx.fillStyle = '#e8a832';
    ctx.fillRect(29, 12, 6, 28);
    ctx.fillRect(18, 23, 28, 6);
    ctx.fillRect(24, 18, 16, 16);
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(29, 18, 6, 16);
    ctx.fillRect(24, 23, 16, 6);
    // Kilau kecil di sudut
    ctx.fillStyle = '#ff85a1';
    ctx.fillRect(43, 14, 4, 4);
    ctx.fillRect(17, 34, 4, 4);
  }

  return c;
}

interface ActiveBubble {
  sprite: THREE.Sprite;
  scene: THREE.Scene;
  getAnchor: () => THREE.Vector3;
  heightOffset: number;
  baseScale: number;
  delay: number;
  age: number;
  duration: number;
  shown: boolean;
  onShow?: () => void;
}

/** Mengelola gelembung emote 3D melayang di atas karakter (Deca, Nanda, atau ayam taman). */
export class EmoteBubbleManager {
  private texCache = new Map<EmoteId, THREE.CanvasTexture>();
  private active: ActiveBubble[] = [];

  private getTexture(emote: EmoteId): THREE.CanvasTexture {
    let tex = this.texCache.get(emote);
    if (!tex) {
      tex = smoothTexture(createEmoteCanvas(emote), false);
      this.texCache.set(emote, tex);
    }
    return tex;
  }

  spawn(opts: {
    scene: THREE.Scene;
    emote: EmoteId;
    getAnchor: () => THREE.Vector3;
    heightOffset?: number;
    baseScale?: number;
    delay?: number;
    duration?: number;
    onShow?: () => void;
  }) {
    const mat = new THREE.SpriteMaterial({
      map: this.getTexture(opts.emote),
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 25;
    sprite.visible = false;
    opts.scene.add(sprite);

    this.active.push({
      sprite,
      scene: opts.scene,
      getAnchor: opts.getAnchor,
      heightOffset: opts.heightOffset ?? 2.45,
      baseScale: opts.baseScale ?? 0.92,
      delay: opts.delay ?? 0,
      age: 0,
      duration: opts.duration ?? 2.35,
      shown: false,
      onShow: opts.onShow,
    });
  }

  update(dt: number) {
    if (this.active.length === 0) return;
    const step = Math.max(dt, 0.001);
    for (let i = this.active.length - 1; i >= 0; i--) {
      const b = this.active[i];
      if (b.delay > 0) {
        b.delay -= step;
        continue;
      }
      if (!b.shown) {
        b.shown = true;
        b.sprite.visible = true;
        b.onShow?.();
      }
      b.age += step;
      if (b.age >= b.duration) {
        b.scene.remove(b.sprite);
        (b.sprite.material as THREE.Material).dispose();
        this.active.splice(i, 1);
        continue;
      }
      const p = b.age / b.duration;
      const anchor = b.getAnchor();
      const floatY = Math.sin(Math.min(1, p * 1.25) * (Math.PI / 2)) * 0.45 + Math.sin(b.age * 5) * 0.04;
      b.sprite.position.set(anchor.x, anchor.y + b.heightOffset + floatY, anchor.z + 0.15);

      // Pop-in elastis di awal, tahan penuh, lalu memudar halus di akhir
      let sc = b.baseScale;
      if (p < 0.14) {
        const k = p / 0.14;
        sc = b.baseScale * (0.25 + k * 0.88);
      } else if (p < 0.24) {
        const k = (p - 0.14) / 0.1;
        sc = b.baseScale * (1.13 - k * 0.13);
      }
      b.sprite.scale.set(sc, sc, 1);

      const mat = b.sprite.material as THREE.SpriteMaterial;
      mat.opacity = p < 0.1 ? p / 0.1 : p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
    }
  }

  clearScene(scene: THREE.Scene) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      if (this.active[i].scene === scene) {
        scene.remove(this.active[i].sprite);
        (this.active[i].sprite.material as THREE.Material).dispose();
        this.active.splice(i, 1);
      }
    }
  }

  dispose() {
    for (const b of this.active) {
      b.scene.remove(b.sprite);
      (b.sprite.material as THREE.Material).dispose();
    }
    this.active = [];
    this.texCache.forEach((t) => t.dispose());
    this.texCache.clear();
  }
}
