import * as THREE from 'three';
import { setRainAmbience, sfx } from '../audio/sfx';
import { giftConfig } from '../config/giftConfig';
import { useGame, type EmoteId, type InteractId, type SceneId, type WorldOutfit } from '../state/gameStore';
import { EmoteBubbleManager } from './emoteBubbles';
import { buildGardenWorld } from './gardenScene';
import { buildInteriorWorld, INTERIOR_CHILD_POS, INTERIOR_PARTNER_POS } from './interiorScene';
import { createCharacterSheet, type Dir } from './pixelSprites';
import { loadSpriteTextureInto } from './spriteAssets';
import { makeTextures, smoothTexture } from './textures';
import type { Interactable, World } from './types';

const DIR_ROW: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
const PLAYER_RADIUS = 0.36;
const MOVE_SPEED = 5.2;

type DoorTransitionPhase =
  | 'open-and-align'
  | 'walk-in'
  | 'fade-out'
  | 'arrive-step'
  | 'walk-out-inside'
  | 'step-out-garden'
  | 'close-door';

interface ActiveDoorTransition {
  kind: 'enter-house' | 'exit-house';
  phase: DoorTransitionPhase;
  timer: number;
  startPos: THREE.Vector3;
}

export interface PromptProjection {
  id: InteractId;
  x: number;
  y: number;
  visible: boolean;
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private tex = makeTextures();
  private worlds: Record<SceneId, World>;
  private activeScene: SceneId = 'garden';

  private playerSprite: THREE.Sprite;
  private playerTex: THREE.CanvasTexture;
  private playerSitTex: THREE.CanvasTexture;
  private playerSitRightTex: THREE.CanvasTexture;
  private playerShadow: THREE.Mesh;
  private currentOutfit: WorldOutfit = 'default';
  private playerCrown: THREE.Group;
  private playerUmbrella: THREE.Group;
  private companionUmbrella: THREE.Group;
  private childUmbrella: THREE.Group;
  private accessoryDisposables: { dispose: () => void }[] = [];
  private playerPos = new THREE.Vector3(0, 0, 20.5);
  private playerDir: Dir = 'up';
  private playerMoving = false;
  private walkAnim = 0;
  private stepTimer = 0;
  private stepAlt = false;

  // Companion Nanda yang mengikuti Deca lintas ruangan (ruang tamu <-> taman)
  private companionSprite: THREE.Sprite;
  private companionTex: THREE.CanvasTexture;
  private companionSitTex: THREE.CanvasTexture;
  private companionSitRightTex: THREE.CanvasTexture;
  private companionShadow: THREE.Mesh;
  private companionPos = new THREE.Vector3(0.35, 0, -2.05);
  private companionDir: Dir = 'down';
  private companionWalkAnim = 0.85;
  private companionMounted = false;
  private companionInteractable: Interactable;
  // Companion Naca (anak perempuan 6 tahun berhijab) yang bisa ikut jalan-jalan bertiga
  private childSprite: THREE.Sprite;
  private childTex: THREE.CanvasTexture;
  private childSitTex: THREE.CanvasTexture;
  private childSitRightTex: THREE.CanvasTexture;
  private childShadow: THREE.Mesh;
  private childPos = new THREE.Vector3(-1.15, 0, -2.05);
  private childDir: Dir = 'down';
  private childWalkAnim = 0.85;
  private childMounted = false;
  private childInteractable: Interactable;
  private trail: { x: number; z: number }[] = [];

  // Gelembung emote 3D di atas Deca & balasan otomatis Nanda
  private emotes = new EmoteBubbleManager();
  private lastEmoteSeq = 0;
  private lastFwEmoteSeq = 0;
  private lastFlowerEmoteSeq = 0;
  private lastSwingSeq = 0;
  private lastPicnicSeq = 0;
  private lastSofaSeq = 0;
  private lastLanternSeq = 0;
  private lastChickenEmoteSeq = 0;
  private lastCatEmoteSeq = 0;
  private lastFaceCameraSeq = 0;
  private faceCameraLock = false;
  private formationSide: 1 | -1 = 1;
  private lastDoorTransitionSeq = 0;
  private activeTransition: ActiveDoorTransition | null = null;
  private wasRidingSwing = false;
  private wasSittingPicnic = false;
  private wasSittingSofa = false;
  private lastRainActive = false;
  private swingSeatPos = new THREE.Vector3();

  private keys = new Set<string>();
  private joy = { x: 0, y: 0 };
  private walkTarget: THREE.Vector3 | null = null;
  private pendingInteract: InteractId | null = null;
  private pointerDownPos: { x: number; y: number } | null = null;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private tmpVec = new THREE.Vector3();
  private tmpTint = new THREE.Color('#ffffff');
  private camLook = new THREE.Vector3(0, 1, 8);

  private rafId = 0;
  private lastTime = 0;
  private worldTime = 0;
  private disposed = false;
  private onPromptPos: (p: PromptProjection | null) => void;
  private nearestId: InteractId | null = null;
  private resizeObs: ResizeObserver;

  constructor(container: HTMLElement, onPromptPos: (p: PromptProjection | null) => void) {
    this.container = container;
    this.onPromptPos = onPromptPos;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('aria-label', 'Dunia 2.5D Taman Kecil untuk Deca');
    container.appendChild(this.renderer.domElement);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(34, w / h, 0.5, 125);
    this.renderer.setSize(w, h, false);

    // Bangun kedua dunia sekaligus agar transisi masuk/keluar rumah instan
    this.worlds = {
      garden: buildGardenWorld(
        this.tex,
        () => useGame.getState().step,
        () => useGame.getState().hasKey,
        () => useGame.getState().timeOfDay,
        () => useGame.getState().weather,
        () => useGame.getState().fountainSplashSeq,
        () => useGame.getState().flowerPetalSeq,
        () => useGame.getState().ridingSwing,
        () => useGame.getState().sittingPicnic,
        () => useGame.getState().lanternSeq,
        () => useGame.getState().fireworkSeq,
        () => useGame.getState().chickenPetSeq,
        () => useGame.getState().asepPetSeq,
        () => useGame.getState().ucupPetSeq,
        () => useGame.getState().dialogue?.portrait ?? null,
      ),
      interior: buildInteriorWorld(
        this.tex,
        () => useGame.getState().step,
        () => useGame.getState().completed,
        () => useGame.getState().partnerFollowing,
        () => useGame.getState().childFollowing,
        () => useGame.getState().catPetSeq,
        () => useGame.getState().bedroomDoorOpen,
        () => useGame.getState().timeOfDay,
        () => useGame.getState().cakeDesign,
        () => useGame.getState().cakeSeq,
        () => useGame.getState().savedStrips,
        () => useGame.getState().stripSeq,
        () => useGame.getState().sittingSofa,
        () => useGame.getState().playerOutfit,
        () => useGame.getState().dialogue?.portrait ?? null,
      ),
    };

    // Sprite pemain chibi 2D PNG ilustrasi (dengan dukungan 3 outfit & pose duduk asli!)
    const initOutfit = useGame.getState().playerOutfit;
    this.currentOutfit = initOutfit;
    const sheet = createCharacterSheet(giftConfig.characters.player);
    this.playerTex = smoothTexture(sheet, false);
    this.playerTex.repeat.set(1 / 4, 1 / 4);
    this.playerTex.offset.set(0, 1 - 1 / 4);
    loadSpriteTextureInto(this.playerTex, this.outfitSheetUrl(initOutfit), () => this.disposed);

    const sitFallback = document.createElement('canvas');
    sitFallback.width = 64;
    sitFallback.height = 88;
    this.playerSitTex = smoothTexture(sitFallback, false);
    loadSpriteTextureInto(this.playerSitTex, this.outfitSitUrl(initOutfit), () => this.disposed);
    this.playerSitRightTex = smoothTexture(sitFallback, false);
    loadSpriteTextureInto(this.playerSitRightTex, this.outfitSitRightUrl(initOutfit), () => this.disposed);

    const pMat = new THREE.SpriteMaterial({ map: this.playerTex, transparent: true, alphaTest: 0.08 });
    this.playerSprite = new THREE.Sprite(pMat);
    this.playerSprite.scale.set(1.56, 2.34, 1);

    const shGeo = new THREE.CircleGeometry(0.46, 18);
    shGeo.rotateX(-Math.PI / 2);
    const shMat = new THREE.MeshBasicMaterial({ color: '#1b1a18', transparent: true, opacity: 0.24, depthWrite: false });
    this.playerShadow = new THREE.Mesh(shGeo, shMat);

    // Aksesori 3D: Mahkota Ulang Tahun Emas & Payung Hujan Pastel
    this.playerCrown = this.buildBirthdayCrown();
    this.playerUmbrella = this.buildPastelUmbrella('#ff8fd6', '#fff4fa', 1.0);
    this.companionUmbrella = this.buildPastelUmbrella('#8cb396', '#f7f2e8', 1.02);
    this.childUmbrella = this.buildPastelUmbrella('#ffc2e6', '#fff7fb', 0.78);

    // Sprite Companion Nanda (ikut ganti baju couple-an sama Deca!)
    const compSheet = createCharacterSheet(giftConfig.characters.partner);
    this.companionTex = smoothTexture(compSheet, false);
    this.companionTex.repeat.set(1 / 4, 1 / 4);
    this.companionTex.offset.set(0, 1 - 1 / 4);
    loadSpriteTextureInto(this.companionTex, this.partnerSheetUrl(initOutfit), () => this.disposed);
    this.companionSitTex = smoothTexture(sitFallback, false);
    loadSpriteTextureInto(this.companionSitTex, this.partnerSitUrl(initOutfit), () => this.disposed);
    this.companionSitRightTex = smoothTexture(sitFallback, false);
    loadSpriteTextureInto(this.companionSitRightTex, this.partnerSitRightUrl(initOutfit), () => this.disposed);
    const cMat = new THREE.SpriteMaterial({ map: this.companionTex, transparent: true, alphaTest: 0.08 });
    this.companionSprite = new THREE.Sprite(cMat);
    this.companionSprite.scale.set(1.56, 2.34, 1);
    this.companionShadow = new THREE.Mesh(shGeo, shMat);
    this.companionInteractable = {
      id: 'partner',
      pos: this.companionPos,
      radius: 2.25,
      markerHeight: 2.15,
      hit: [this.companionSprite],
      active: () => this.companionMounted,
    };

    // Sprite Companion Naca (6 tahun berhijab, ikut ganti baju couple-an sama Deca & Nanda!)
    const childSheet = createCharacterSheet(giftConfig.characters.player);
    this.childTex = smoothTexture(childSheet, false);
    this.childTex.repeat.set(1 / 4, 1 / 4);
    this.childTex.offset.set(0, 1 - 1 / 4);
    loadSpriteTextureInto(this.childTex, this.childSheetUrl(initOutfit), () => this.disposed);
    this.childSitTex = smoothTexture(sitFallback, false);
    loadSpriteTextureInto(this.childSitTex, this.childSitUrl(initOutfit), () => this.disposed);
    this.childSitRightTex = smoothTexture(sitFallback, false);
    loadSpriteTextureInto(this.childSitRightTex, this.childSitRightUrl(initOutfit), () => this.disposed);
    const chMat = new THREE.SpriteMaterial({ map: this.childTex, transparent: true, alphaTest: 0.08 });
    this.childSprite = new THREE.Sprite(chMat);
    this.childSprite.scale.set(1.12, 1.68, 1);
    const chShGeo = new THREE.CircleGeometry(0.34, 16);
    chShGeo.rotateX(-Math.PI / 2);
    this.childShadow = new THREE.Mesh(chShGeo, shMat);
    this.childInteractable = {
      id: 'child',
      pos: this.childPos,
      radius: 2.25,
      markerHeight: 1.75,
      hit: [this.childSprite],
      active: () => this.childMounted,
    };

    this.mountPlayer('garden', 'start', true);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private outfitSheetUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/deca-ivory-sheet.png';
    if (o === 'pink') return '/sprites/deca-pink-sheet.png';
    return giftConfig.characters.playerSpriteSheet;
  }

  private outfitSitUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/poses/deca-ivory-sit.png';
    if (o === 'pink') return '/sprites/poses/deca-pink-sit.png';
    return '/sprites/poses/deca-sit.png';
  }

  private outfitSitRightUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/poses/deca-ivory-sit-right.png';
    if (o === 'pink') return '/sprites/poses/deca-pink-sit-right.png';
    return '/sprites/poses/deca-sit-right.png';
  }

  private partnerSheetUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/nanda-ivory-sheet.png';
    if (o === 'pink') return '/sprites/nanda-pink-sheet.png';
    return giftConfig.characters.partnerSpriteSheet;
  }

  private partnerSitUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/poses/nanda-ivory-sit.png';
    if (o === 'pink') return '/sprites/poses/nanda-pink-sit.png';
    return '/sprites/poses/nanda-sit.png';
  }

  private partnerSitRightUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/poses/nanda-ivory-sit-right.png';
    if (o === 'pink') return '/sprites/poses/nanda-pink-sit-right.png';
    return '/sprites/poses/nanda-sit-right.png';
  }

  private childSheetUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/naca-ivory-sheet.png';
    if (o === 'pink') return '/sprites/naca-pink-sheet.png';
    return giftConfig.characters.childSpriteSheet;
  }

  private childSitUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/poses/naca-ivory-sit.png';
    if (o === 'pink') return '/sprites/poses/naca-pink-sit.png';
    return '/sprites/poses/naca-sit.png';
  }

  private childSitRightUrl(o: WorldOutfit): string {
    if (o === 'ivory') return '/sprites/poses/naca-ivory-sit-right.png';
    if (o === 'pink') return '/sprites/poses/naca-pink-sit-right.png';
    return '/sprites/poses/naca-sit-right.png';
  }

  private trackAcc<T extends { dispose: () => void }>(item: T): T {
    this.accessoryDisposables.push(item);
    return item;
  }

  private buildBirthdayCrown(): THREE.Group {
    const g = new THREE.Group();
    const goldMat = this.trackAcc(
      new THREE.MeshStandardMaterial({
        color: '#f7d55e',
        emissive: new THREE.Color('#f0b63a'),
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.35,
      }),
    );
    const gemPink = this.trackAcc(
      new THREE.MeshStandardMaterial({ color: '#ff70c4', emissive: new THREE.Color('#ff7ac8'), emissiveIntensity: 0.55, roughness: 0.25 }),
    );
    const pearl = this.trackAcc(new THREE.MeshStandardMaterial({ color: '#fff8fc', roughness: 0.25 }));

    const band = new THREE.Mesh(this.trackAcc(new THREE.CylinderGeometry(0.18, 0.15, 0.12, 8)), goldMat);
    band.position.y = 0.06;
    g.add(band);
    const spireGeo = this.trackAcc(new THREE.ConeGeometry(0.055, 0.17, 5));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(spireGeo, goldMat);
      sp.position.set(Math.cos(a) * 0.145, 0.18, Math.sin(a) * 0.145);
      g.add(sp);
    }
    const ruby = new THREE.Mesh(this.trackAcc(new THREE.SphereGeometry(0.042, 8, 8)), gemPink);
    ruby.position.set(0, 0.09, 0.175);
    g.add(ruby);
    for (const px of [-0.11, 0.11]) {
      const pr = new THREE.Mesh(this.trackAcc(new THREE.SphereGeometry(0.028, 6, 6)), pearl);
      pr.position.set(px, 0.09, 0.14);
      g.add(pr);
    }
    g.visible = false;
    return g;
  }

  private buildPastelUmbrella(canopyHex: string, trimHex: string, scale = 1): THREE.Group {
    const g = new THREE.Group();
    const canopyMat = this.trackAcc(new THREE.MeshStandardMaterial({ color: canopyHex, roughness: 0.65, side: THREE.DoubleSide }));
    const trimMat = this.trackAcc(new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.7 }));
    const woodMat = this.trackAcc(new THREE.MeshStandardMaterial({ color: '#5c3a24', roughness: 0.8 }));

    const dome = new THREE.Mesh(
      this.trackAcc(new THREE.SphereGeometry(0.84, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      canopyMat,
    );
    dome.position.y = 0.52;
    g.add(dome);
    const rim = new THREE.Mesh(this.trackAcc(new THREE.TorusGeometry(0.83, 0.035, 6, 18)), trimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.57;
    g.add(rim);
    const tip = new THREE.Mesh(this.trackAcc(new THREE.ConeGeometry(0.05, 0.16, 6)), woodMat);
    tip.position.y = 1.42;
    g.add(tip);
    const shaft = new THREE.Mesh(this.trackAcc(new THREE.CylinderGeometry(0.024, 0.024, 1.38, 6)), woodMat);
    shaft.position.y = 0.68;
    g.add(shaft);
    g.scale.setScalar(scale);
    g.rotation.z = -0.14;
    g.visible = false;
    return g;
  }

  private get world(): World {
    return this.worlds[this.activeScene];
  }

  getActiveScene(): SceneId {
    return this.activeScene;
  }

  mountPlayer(sceneId: SceneId, spawnKey: string, snapCamera = false, keepTransition = false) {
    if (!keepTransition) {
      this.activeTransition = null;
      this.worlds.garden.setFrontDoorTarget?.(0, true);
    }
    this.wasRidingSwing = false;
    this.wasSittingPicnic = false;
    this.wasSittingSofa = false;
    this.setSittingMode('none');
    const stNow = useGame.getState();
    if (stNow.ridingSwing || stNow.sittingPicnic || stNow.sittingSofa) {
      useGame.setState({ ridingSwing: false, sittingPicnic: false, sittingSofa: false });
    }
    // Lepas dari scene lama
    this.emotes.clearScene(this.worlds[this.activeScene].scene);
    this.worlds[this.activeScene].scene.remove(
      this.playerSprite,
      this.playerShadow,
      this.playerCrown,
      this.playerUmbrella,
      this.companionSprite,
      this.companionShadow,
      this.companionUmbrella,
      this.childSprite,
      this.childShadow,
      this.childUmbrella,
    );
    this.companionMounted = false;
    this.childMounted = false;
    this.activeScene = sceneId;
    const w = this.world;
    w.scene.add(this.playerSprite, this.playerShadow, this.playerCrown, this.playerUmbrella, this.companionUmbrella, this.childUmbrella);

    const sp = w.spawns[spawnKey] ?? Object.values(w.spawns)[0];
    this.playerPos.set(sp.x, w.groundHeight(sp.x, sp.z), sp.z);
    this.playerDir = sp.dir;
    this.walkTarget = null;
    this.pendingInteract = null;
    this.keys.clear();
    this.trail = [{ x: sp.x, z: sp.z }];
    this.syncPlayerVisual(0);

    // Jika Nanda dan/atau Naca sedang mengikuti Deca, susun sejajar rapi (Naca di tengah saat bertiga!)
    const st = useGame.getState();
    this.faceCameraLock = false;
    const bothFollow = st.partnerFollowing && st.childFollowing;
    const spawnSide: 1 | -1 = sp.x > w.bounds.maxX - 2.4 ? -1 : 1;
    this.formationSide = spawnSide;

    if (st.childFollowing) {
      const childGap = bothFollow ? 0.88 : 0.96;
      const nx = THREE.MathUtils.clamp(sp.x + spawnSide * childGap, w.bounds.minX + 0.5, w.bounds.maxX - 0.5);
      const nz = THREE.MathUtils.clamp(sp.z + 0.04, w.bounds.minZ + 0.5, w.bounds.maxZ - 0.5);
      this.childPos.set(nx, w.groundHeight(nx, nz), nz);
      this.childDir = sp.dir;
      this.childWalkAnim = 0.85;
      this.trail.unshift({ x: nx, z: nz });
      w.scene.add(this.childSprite, this.childShadow);
      this.childMounted = true;
      this.syncChildVisual(0);
    }

    if (st.partnerFollowing) {
      const partnerGap = bothFollow ? 1.76 : 1.08;
      const cx = THREE.MathUtils.clamp(sp.x + spawnSide * partnerGap, w.bounds.minX + 0.5, w.bounds.maxX - 0.5);
      const cz = THREE.MathUtils.clamp(sp.z, w.bounds.minZ + 0.5, w.bounds.maxZ - 0.5);
      this.companionPos.set(cx, w.groundHeight(cx, cz), cz);
      this.companionDir = sp.dir;
      this.companionWalkAnim = 0.85;
      this.trail.unshift({ x: cx, z: cz });
      w.scene.add(this.companionSprite, this.companionShadow);
      this.companionMounted = true;
      this.syncCompanionVisual(0);
    }

    if (snapCamera) {
      const cx = THREE.MathUtils.clamp(this.playerPos.x, w.cameraClamp.minX, w.cameraClamp.maxX);
      const cz = THREE.MathUtils.clamp(this.playerPos.z, w.cameraClamp.minZ, w.cameraClamp.maxZ);
      this.camera.position.set(cx + w.cameraOffset.x, this.playerPos.y + w.cameraOffset.y, cz + w.cameraOffset.z);
      this.camLook.set(cx, this.playerPos.y + 0.8, cz - 0.5);
      this.camera.lookAt(this.camLook);
    }
  }

  setJoystick(x: number, y: number) {
    this.joy.x = x;
    this.joy.y = y;
    if (Math.abs(x) > 0.08 || Math.abs(y) > 0.08) {
      const s = useGame.getState();
      if (s.ridingSwing) s.setRidingSwing(false);
      if (s.sittingPicnic) s.setSittingPicnic(false);
      if (s.sittingSofa) s.setSittingSofa(false);
      this.walkTarget = null;
      this.pendingInteract = null;
      this.faceCameraLock = false;
    }
  }

  triggerInteract() {
    const s = useGame.getState();
    if (s.ridingSwing) {
      s.setRidingSwing(false);
      return;
    }
    if (s.sittingPicnic) {
      s.setSittingPicnic(false);
      return;
    }
    if (s.sittingSofa) {
      s.setSittingSofa(false);
      return;
    }
    if (this.nearestId) {
      s.interact(this.nearestId);
    }
  }

  private resize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    // Perlebar FOV sedikit pada layar sempit (ponsel) agar taman tetap terlihat lapang
    this.camera.fov = w < 520 ? 42 : 34;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private canControl(): boolean {
    const s = useGame.getState();
    return s.started && !s.modal && !s.dialogue && !s.fading && !s.doorTransition && this.activeTransition === null;
  }

  private onBlur = () => {
    this.keys.clear();
    this.joy = { x: 0, y: 0 };
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.canControl()) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;

    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
      const s = useGame.getState();
      if (s.ridingSwing) s.setRidingSwing(false);
      if (s.sittingPicnic) s.setSittingPicnic(false);
      if (s.sittingSofa) s.setSittingSofa(false);
      this.keys.add(code);
      this.walkTarget = null;
      this.pendingInteract = null;
      this.faceCameraLock = false;
      return;
    }

    if (code === 'KeyE' || code === 'Space') {
      const s = useGame.getState();
      if (s.ridingSwing) {
        e.preventDefault();
        s.setRidingSwing(false);
        return;
      }
      if (s.sittingPicnic) {
        e.preventDefault();
        s.setSittingPicnic(false);
        return;
      }
      if (s.sittingSofa) {
        e.preventDefault();
        s.setSittingSofa(false);
        return;
      }
      if (this.nearestId) {
        e.preventDefault();
        s.interact(this.nearestId);
      }
      return;
    }

    const emoteKeys: Record<string, EmoteId> = {
      Digit1: 'heart',
      Digit2: 'smile',
      Digit3: 'music',
      Digit4: 'sparkle',
    };
    if (emoteKeys[code]) {
      e.preventDefault();
      useGame.getState().triggerEmote(emoteKeys[code]);
      return;
    }

    if (code === 'KeyC') {
      const st = useGame.getState();
      if (st.partnerFollowing || st.childFollowing) {
        e.preventDefault();
        st.triggerFaceCamera();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (!this.canControl()) return;
    if (e.button !== 0) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.pointerDownPos || !this.canControl()) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    this.pointerDownPos = null;
    if (Math.hypot(dx, dy) > 10) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);

    // 1. Cek apakah mengklik objek interaktif
    const w = this.world;
    const hitList: { obj: THREE.Object3D; item: Interactable }[] = [];
    for (const item of w.interactables) {
      if (item.active && !item.active()) continue;
      for (const obj of item.hit) hitList.push({ obj, item });
    }
    if (this.companionMounted) {
      hitList.push({ obj: this.companionSprite, item: this.companionInteractable });
    }
    if (this.childMounted) {
      hitList.push({ obj: this.childSprite, item: this.childInteractable });
    }
    const hits = this.raycaster.intersectObjects(
      hitList.map((h) => h.obj),
      true,
    );
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const found = hitList.find((h) => h.obj === hitObj || this.isDescendant(hitObj, h.obj));
      if (found) {
        const dist = Math.hypot(this.playerPos.x - found.item.pos.x, this.playerPos.z - found.item.pos.z);
        if (
          found.item.id === 'cat' ||
          found.item.id === 'cat_asep' ||
          found.item.id === 'cat_ucup' ||
          found.item.id === 'polaroid_wall' ||
          dist <= found.item.radius + 1.0
        ) {
          useGame.getState().interact(found.item.id);
        } else {
          this.walkTarget = new THREE.Vector3(found.item.pos.x, 0, found.item.pos.z);
          this.pendingInteract = found.item.id;
        }
        return;
      }
    }

    // 2. Jika tidak, jalan menuju titik lantai yang diklik
    const groundHits = this.raycaster.intersectObjects(w.walkables, false);
    if (groundHits.length > 0) {
      const s = useGame.getState();
      if (s.ridingSwing) s.setRidingSwing(false);
      if (s.sittingPicnic) s.setSittingPicnic(false);
      if (s.sittingSofa) s.setSittingSofa(false);
      const pt = groundHits[0].point;
      this.walkTarget = new THREE.Vector3(pt.x, 0, pt.z);
      this.pendingInteract = null;
      this.faceCameraLock = false;
    }
  };

  private isDescendant(child: THREE.Object3D, parent: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = child;
    while (cur) {
      if (cur === parent) return true;
      cur = cur.parent;
    }
    return false;
  }

  private blocked(x: number, z: number, y: number): boolean {
    const w = this.world;
    if (x < w.bounds.minX || x > w.bounds.maxX || z < w.bounds.minZ || z > w.bounds.maxZ) return true;
    for (const c of w.colliders) {
      if (c.active && !c.active()) continue;
      if (y > c.maxY) continue;
      if (
        x + PLAYER_RADIUS > c.minX &&
        x - PLAYER_RADIUS < c.maxX &&
        z + PLAYER_RADIUS > c.minZ &&
        z - PLAYER_RADIUS < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  private syncPlayerVisual(frame: number) {
    const row = DIR_ROW[this.playerDir];
    this.playerTex.offset.set(frame / 4, 1 - (row + 1) / 4);
    this.playerSprite.position.set(this.playerPos.x, this.playerPos.y + 1.1, this.playerPos.z);
    this.playerShadow.position.set(this.playerPos.x, this.playerPos.y + 0.03, this.playerPos.z);
  }

  private syncCompanionVisual(frame: number) {
    const row = DIR_ROW[this.companionDir];
    this.companionTex.offset.set(frame / 4, 1 - (row + 1) / 4);
    this.companionSprite.position.set(this.companionPos.x, this.companionPos.y + 1.1, this.companionPos.z);
    this.companionShadow.position.set(this.companionPos.x, this.companionPos.y + 0.03, this.companionPos.z);
  }

  private syncChildVisual(frame: number) {
    const row = DIR_ROW[this.childDir];
    this.childTex.offset.set(frame / 4, 1 - (row + 1) / 4);
    this.childSprite.position.set(this.childPos.x, this.childPos.y + 0.78, this.childPos.z);
    this.childShadow.position.set(this.childPos.x, this.childPos.y + 0.03, this.childPos.z);
  }

  private updateSpriteLighting() {
    const pMat = this.playerSprite.material as THREE.SpriteMaterial;
    const cMat = this.companionSprite.material as THREE.SpriteMaterial;
    const chMat = this.childSprite.material as THREE.SpriteMaterial;
    if (this.world.spriteTintAt) {
      this.world.spriteTintAt(this.playerPos.x, this.playerPos.z, this.tmpTint);
      pMat.color.copy(this.tmpTint);
      if (this.companionMounted) {
        this.world.spriteTintAt(this.companionPos.x, this.companionPos.z, this.tmpTint);
        cMat.color.copy(this.tmpTint);
      }
      if (this.childMounted) {
        this.world.spriteTintAt(this.childPos.x, this.childPos.z, this.tmpTint);
        chMat.color.copy(this.tmpTint);
      }
    } else {
      pMat.color.set('#ffffff');
      cMat.color.set('#ffffff');
      chMat.color.set('#ffffff');
    }
  }

  private sampleTrailAt(desiredGap: number, fallbackX: number, fallbackZ: number): { x: number; z: number } {
    // Mulai dari posisi live playerPos setiap frame agar target trail mengalir kontinu tanpa loncatan 0.08m!
    let accum = 0;
    let ax = this.playerPos.x;
    let az = this.playerPos.z;
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const b = this.trail[i];
      const seg = Math.hypot(ax - b.x, az - b.z);
      if (seg > 0.0001) {
        if (accum + seg >= desiredGap) {
          const remain = desiredGap - accum;
          const ratio = remain / seg;
          return { x: ax + (b.x - ax) * ratio, z: az + (b.z - az) * ratio };
        }
        accum += seg;
        ax = b.x;
        az = b.z;
      }
    }
    if (this.trail.length > 0) return { x: this.trail[0].x, z: this.trail[0].z };
    return { x: fallbackX, z: fallbackZ };
  }

  private canStandAt(x: number, z: number): boolean {
    const w = this.world;
    if (x < w.bounds.minX + 0.25 || x > w.bounds.maxX - 0.25 || z < w.bounds.minZ + 0.25 || z > w.bounds.maxZ - 0.25) {
      return false;
    }
    const y = w.groundHeight(x, z);
    return !this.blocked(x, z, y);
  }

  private pickSideOffset(gaps: number[]): 1 | -1 | 0 {
    const check = (side: 1 | -1) =>
      gaps.every((g) => this.canStandAt(this.playerPos.x + side * g, this.playerPos.z));
    if (check(this.formationSide)) return this.formationSide;
    const alt: 1 | -1 = this.formationSide === 1 ? -1 : 1;
    if (check(alt)) {
      this.formationSide = alt;
      return alt;
    }
    return 0;
  }

  private updateFamily(dt: number) {
    const state = useGame.getState();
    const w = this.world;

    // Deteksi tombol Hadap Kamera: bariskan semua karakter sebelahan & menghadap depan
    if (state.faceCameraSeq !== this.lastFaceCameraSeq) {
      this.lastFaceCameraSeq = state.faceCameraSeq;
      this.faceCameraLock = true;
      this.walkTarget = null;
      this.pendingInteract = null;
      this.playerDir = 'down';
      this.syncPlayerVisual(0);
    }

    // Mount / unmount Nanda
    if (!state.partnerFollowing) {
      if (this.companionMounted) {
        w.scene.remove(this.companionSprite, this.companionShadow);
        this.companionMounted = false;
      }
    } else if (!this.companionMounted) {
      if (this.activeScene === 'interior') {
        this.companionPos.copy(INTERIOR_PARTNER_POS);
      } else {
        this.companionPos.set(this.playerPos.x + 1.08, this.playerPos.y, this.playerPos.z);
      }
      this.companionDir = 'down';
      this.companionWalkAnim = 0.85;
      if (this.trail.length === 0) {
        this.trail = [
          { x: this.companionPos.x, z: this.companionPos.z },
          { x: this.playerPos.x, z: this.playerPos.z },
        ];
      }
      w.scene.add(this.companionSprite, this.companionShadow);
      this.companionMounted = true;
      this.syncCompanionVisual(0);
    }

    // Mount / unmount Naca
    if (!state.childFollowing) {
      if (this.childMounted) {
        w.scene.remove(this.childSprite, this.childShadow);
        this.childMounted = false;
      }
    } else if (!this.childMounted) {
      if (this.activeScene === 'interior') {
        this.childPos.copy(INTERIOR_CHILD_POS);
      } else {
        this.childPos.set(this.playerPos.x + 0.88, this.playerPos.y, this.playerPos.z + 0.04);
      }
      this.childDir = 'down';
      this.childWalkAnim = 0.85;
      if (this.trail.length === 0) {
        this.trail = [
          { x: this.childPos.x, z: this.childPos.z },
          { x: this.playerPos.x, z: this.playerPos.z },
        ];
      }
      w.scene.add(this.childSprite, this.childShadow);
      this.childMounted = true;
      this.syncChildVisual(0);
    }

    if (!this.companionMounted && !this.childMounted) {
      this.faceCameraLock = false;
      return;
    }

    // Saat sedang duduk di ayunan, tikar piknik, atau sofa ruang tamu, posisi & pose duduk disinkronkan oleh syncSeatedCharacters()
    if (
      ((state.ridingSwing || state.sittingPicnic) && this.activeScene === 'garden') ||
      (state.sittingSofa && this.activeScene === 'interior')
    ) {
      return;
    }

    // Catat jejak langkah Deca (breadcrumb) untuk jalan menyamping & area sempit
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(this.playerPos.x - last.x, this.playerPos.z - last.z) >= 0.08) {
      this.trail.push({ x: this.playerPos.x, z: this.playerPos.z });
      if (this.trail.length > 160) this.trail.shift();
    }

    const both = this.companionMounted && this.childMounted;
    const allowFamilyMove = this.canControl() || this.activeTransition !== null;
    // Saat jalan ke depan/belakang (down/up) atau saat Hadap Kamera aktif -> formasi sebelahan (Naca di tengah!)
    // Saat sedang melewati pintu (activeTransition), baris beriringan mengikuti trail agar lewat ambang pintu rapi!
    const wantSideBySide =
      this.activeTransition === null &&
      (this.faceCameraLock || this.playerDir === 'down' || this.playerDir === 'up');
    const side: 1 | -1 | 0 = wantSideBySide
      ? this.pickSideOffset(both ? [0.88, 1.76] : this.childMounted ? [0.95] : [1.08])
      : 0;

    // 1. Hitung target Naca (SAAT BERTIGA SELALU DI TENGAH antara Deca & Nanda!)
    if (this.childMounted) {
      const target =
        side !== 0
          ? { x: this.playerPos.x + side * (both ? 0.88 : 0.95), z: this.playerPos.z + 0.04 }
          : this.sampleTrailAt(1.05, this.childPos.x, this.childPos.z);

      const dx = target.x - this.childPos.x;
      const dz = target.z - this.childPos.z;
      const dist = Math.hypot(dx, dz);
      let movedChild = 0;

      if (dist > 0.015 && allowFamilyMove) {
        const catchup = dist > 1.8 ? 1.24 : 1.05;
        const move = Math.min(dist, MOVE_SPEED * catchup * dt);
        this.childPos.x += (dx / dist) * move;
        this.childPos.z += (dz / dist) * move;
        movedChild = move;
      }
      this.childPos.y = w.groundHeight(this.childPos.x, this.childPos.z);

      const inSideSync = side !== 0 && this.playerMoving && !this.faceCameraLock;
      const childWalking =
        allowFamilyMove &&
        (inSideSync || (this.playerMoving && !this.faceCameraLock && movedChild > 0.004) || dist > 0.05);

      if (childWalking) {
        if (inSideSync || (side !== 0 && dist < 0.7 && (this.playerDir === 'down' || this.playerDir === 'up'))) {
          this.childDir = this.faceCameraLock ? 'down' : this.playerDir;
        } else if (Math.abs(dx) > Math.abs(dz)) {
          this.childDir = dx < 0 ? 'left' : 'right';
        } else if (dist > 0.02) {
          this.childDir = dz < 0 ? 'up' : 'down';
        }
        if (this.playerMoving && !this.faceCameraLock) {
          this.childWalkAnim = this.walkAnim;
        } else {
          this.childWalkAnim += dt * 7.6;
        }
        this.syncChildVisual(Math.floor(this.childWalkAnim) % 4);
      } else {
        this.childWalkAnim = 0.85;
        if (this.faceCameraLock) {
          this.childDir = 'down';
        } else if (side !== 0) {
          this.childDir = this.playerDir;
        } else {
          const px = this.playerPos.x - this.childPos.x;
          const pz = this.playerPos.z - this.childPos.z;
          if (Math.hypot(px, pz) > 0.25) {
            this.childDir = Math.abs(px) > Math.abs(pz) ? (px < 0 ? 'left' : 'right') : pz >= 0 ? 'down' : 'up';
          }
        }
        this.syncChildVisual(0);
      }
    }

    // 2. Hitung target Nanda (di luar Naca saat bertiga, atau tepat di samping Deca saat berdua!)
    if (this.companionMounted) {
      const target =
        side !== 0
          ? { x: this.playerPos.x + side * (both ? 1.76 : 1.08), z: this.playerPos.z }
          : this.sampleTrailAt(both ? 2.15 : 1.28, this.companionPos.x, this.companionPos.z);

      const dx = target.x - this.companionPos.x;
      const dz = target.z - this.companionPos.z;
      const dist = Math.hypot(dx, dz);
      let movedPartner = 0;

      if (dist > 0.015 && allowFamilyMove) {
        const catchup = dist > 1.8 ? 1.24 : 1.05;
        const move = Math.min(dist, MOVE_SPEED * catchup * dt);
        this.companionPos.x += (dx / dist) * move;
        this.companionPos.z += (dz / dist) * move;
        movedPartner = move;
      }
      this.companionPos.y = w.groundHeight(this.companionPos.x, this.companionPos.z);

      const inSideSync = side !== 0 && this.playerMoving && !this.faceCameraLock;
      const partnerWalking =
        allowFamilyMove &&
        (inSideSync || (this.playerMoving && !this.faceCameraLock && movedPartner > 0.004) || dist > 0.05);

      if (partnerWalking) {
        if (inSideSync || (side !== 0 && dist < 0.7 && (this.playerDir === 'down' || this.playerDir === 'up'))) {
          this.companionDir = this.faceCameraLock ? 'down' : this.playerDir;
        } else if (Math.abs(dx) > Math.abs(dz)) {
          this.companionDir = dx < 0 ? 'left' : 'right';
        } else if (dist > 0.02) {
          this.companionDir = dz < 0 ? 'up' : 'down';
        }
        if (this.playerMoving && !this.faceCameraLock) {
          this.companionWalkAnim = this.walkAnim;
        } else {
          this.companionWalkAnim += dt * 7.6;
        }
        this.syncCompanionVisual(Math.floor(this.companionWalkAnim) % 4);
      } else {
        this.companionWalkAnim = 0.85;
        if (this.faceCameraLock) {
          this.companionDir = 'down';
        } else if (side !== 0) {
          this.companionDir = this.playerDir;
        } else {
          const px = this.playerPos.x - this.companionPos.x;
          const pz = this.playerPos.z - this.companionPos.z;
          if (Math.hypot(px, pz) > 0.25) {
            this.companionDir = Math.abs(px) > Math.abs(pz) ? (px < 0 ? 'left' : 'right') : pz >= 0 ? 'down' : 'up';
          }
        }
        this.syncCompanionVisual(0);
      }
    }
  }

  private updateDoorTransition(dt: number) {
    const st = useGame.getState();
    const pending = st.doorTransition;

    if (pending && pending.seq !== this.lastDoorTransitionSeq) {
      this.lastDoorTransitionSeq = pending.seq;
      this.keys.clear();
      this.walkTarget = null;
      this.pendingInteract = null;
      this.faceCameraLock = false;
      this.stepTimer = 0.16;

      if (pending.kind === 'enter-house') {
        sfx.doorOpen();
        this.worlds.garden.setFrontDoorTarget?.(1);
        this.activeTransition = {
          kind: 'enter-house',
          phase: 'open-and-align',
          timer: 0,
          startPos: this.playerPos.clone(),
        };
      } else {
        sfx.doorOpen();
        this.activeTransition = {
          kind: 'exit-house',
          phase: 'walk-out-inside',
          timer: 0,
          startPos: this.playerPos.clone(),
        };
      }
    }

    const tr = this.activeTransition;
    if (!tr) return;

    const animDt = Math.max(dt, 0.016);
    tr.timer += animDt;
    const gardenAnchors = this.worlds.garden.doorAnchors ?? {
      porch: { x: 0, z: -12.05 },
      inside: { x: 0, z: -14.35 },
    };

    const advanceWalkAnim = (dir: Dir, moving: boolean) => {
      this.playerDir = dir;
      this.playerMoving = moving;
      if (moving) {
        this.walkAnim += animDt * 7.8;
        this.syncPlayerVisual(Math.floor(this.walkAnim) % 4);
        this.stepTimer += animDt;
        if (this.stepTimer >= 0.25) {
          this.stepTimer = 0;
          this.stepAlt = !this.stepAlt;
          sfx.step(this.stepAlt);
        }
      } else {
        this.walkAnim = 0.85;
        this.syncPlayerVisual(0);
      }
    };

    if (tr.kind === 'enter-house') {
      if (tr.phase === 'open-and-align') {
        // Sambil daun pintu berayun terbuka ke dalam, arahkan Deca rapi ke tengah beranda menghadap pintu
        const dx = gardenAnchors.porch.x - this.playerPos.x;
        const dz = gardenAnchors.porch.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.08) {
          const step = Math.min(dist, MOVE_SPEED * 0.9 * animDt);
          this.playerPos.x += (dx / dist) * step;
          this.playerPos.z += (dz / dist) * step;
          this.playerPos.y = this.world.groundHeight(this.playerPos.x, this.playerPos.z);
          advanceWalkAnim(Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? 'left' : 'right') : dz < 0 ? 'up' : 'down', true);
        } else {
          this.playerPos.x = gardenAnchors.porch.x;
          this.playerPos.z = gardenAnchors.porch.z;
          this.playerPos.y = this.world.groundHeight(this.playerPos.x, this.playerPos.z);
          advanceWalkAnim('up', false);
        }
        if (tr.timer >= 0.52) {
          tr.phase = 'walk-in';
          tr.timer = 0;
          tr.startPos.copy(this.playerPos);
        }
      } else if (tr.phase === 'walk-in') {
        // Deca berjalan melewati pintu depan yang sudah terbuka menuju ruang lorong hangat!
        const dur = 0.52;
        const p = Math.min(1, tr.timer / dur);
        this.playerPos.x = THREE.MathUtils.lerp(tr.startPos.x, gardenAnchors.inside.x, p);
        this.playerPos.z = THREE.MathUtils.lerp(tr.startPos.z, gardenAnchors.inside.z, p);
        this.playerPos.y = this.world.groundHeight(this.playerPos.x, this.playerPos.z);
        advanceWalkAnim('up', true);
        if (p >= 1) {
          tr.phase = 'fade-out';
          tr.timer = 0;
          useGame.setState({ fading: true });
        }
      } else if (tr.phase === 'fade-out') {
        this.playerPos.z -= animDt * 1.1;
        advanceWalkAnim('up', true);
        if (tr.timer >= 0.34) {
          this.worlds.garden.setFrontDoorTarget?.(0, true);
          this.mountPlayer('interior', 'inside_entry', true, true);
          useGame.setState({ scene: 'interior', spawn: 'inside', fading: false });
          tr.phase = 'arrive-step';
          tr.timer = 0;
          tr.startPos.copy(this.playerPos);
        }
      } else if (tr.phase === 'arrive-step') {
        // Melangkah masuk lembut dari ambang keset ke tengah Ruang Tamu
        const dur = 0.36;
        const p = Math.min(1, tr.timer / dur);
        this.playerPos.x = 0;
        this.playerPos.z = THREE.MathUtils.lerp(tr.startPos.z, 3.25, p);
        this.playerPos.y = 0;
        advanceWalkAnim('up', p < 1);
        if (p >= 1) {
          this.activeTransition = null;
          advanceWalkAnim('up', false);
          useGame.setState({ doorTransition: null });
        }
      }
      return;
    }

    // Animasi keluar dari rumah ke taman: jalan ke ambang -> keluar pintu terbuka -> pintu menutup di belakang!
    if (tr.phase === 'walk-out-inside') {
      const dur = 0.34;
      const p = Math.min(1, tr.timer / dur);
      this.playerPos.x = THREE.MathUtils.lerp(tr.startPos.x, 0, p);
      this.playerPos.z = THREE.MathUtils.lerp(tr.startPos.z, 4.95, p);
      this.playerPos.y = 0;
      advanceWalkAnim('down', true);
      if (p >= 1) {
        tr.phase = 'fade-out';
        tr.timer = 0;
        useGame.setState({ fading: true });
      }
    } else if (tr.phase === 'fade-out') {
      advanceWalkAnim('down', true);
      if (tr.timer >= 0.32) {
        this.worlds.garden.setFrontDoorTarget?.(1, true);
        this.mountPlayer('garden', 'door', true, true);
        // Mulai dari dalam lorong pintu terbuka agar Deca terlihat berjalan KELUAR melewati pintu!
        this.playerPos.set(gardenAnchors.inside.x, this.worlds.garden.groundHeight(0, gardenAnchors.inside.z), gardenAnchors.inside.z + 0.15);
        this.playerDir = 'down';
        this.trail = [{ x: this.playerPos.x, z: this.playerPos.z - 0.5 }];
        if (this.childMounted) {
          this.childPos.set(this.playerPos.x, this.playerPos.y, this.playerPos.z - 0.35);
          this.syncChildVisual(0);
        }
        if (this.companionMounted) {
          this.companionPos.set(this.playerPos.x, this.playerPos.y, this.playerPos.z - 0.65);
          this.syncCompanionVisual(0);
        }
        this.syncPlayerVisual(0);
        useGame.setState({ scene: 'garden', spawn: 'door', fading: false });
        tr.phase = 'step-out-garden';
        tr.timer = 0;
        tr.startPos.copy(this.playerPos);
      }
    } else if (tr.phase === 'step-out-garden') {
      const dur = 0.58;
      const p = Math.min(1, tr.timer / dur);
      this.playerPos.x = THREE.MathUtils.lerp(tr.startPos.x, 0, p);
      this.playerPos.z = THREE.MathUtils.lerp(tr.startPos.z, -11.35, p);
      this.playerPos.y = this.world.groundHeight(this.playerPos.x, this.playerPos.z);
      advanceWalkAnim('down', p < 1);
      if (p >= 1) {
        tr.phase = 'close-door';
        tr.timer = 0;
        this.worlds.garden.setFrontDoorTarget?.(0);
        sfx.doorClose();
      }
    } else if (tr.phase === 'close-door') {
      advanceWalkAnim('down', false);
      if (tr.timer >= 0.42) {
        this.activeTransition = null;
        useGame.setState({ doorTransition: null });
      }
    }
  }

  private setSittingMode(mode: 'none' | 'front' | 'right') {
    const pMat = this.playerSprite.material as THREE.SpriteMaterial;
    const cMat = this.companionSprite.material as THREE.SpriteMaterial;
    const chMat = this.childSprite.material as THREE.SpriteMaterial;
    if (mode !== 'none') {
      const pTex = mode === 'right' ? this.playerSitRightTex : this.playerSitTex;
      const cTex = mode === 'right' ? this.companionSitRightTex : this.companionSitTex;
      const chTex = mode === 'right' ? this.childSitRightTex : this.childSitTex;
      const adultW = mode === 'right' ? 1.46 : 1.48;
      const adultH = mode === 'right' ? 2.02 : 2.04;
      const childW = mode === 'right' ? 1.04 : 1.06;
      const childH = mode === 'right' ? 1.44 : 1.46;

      if (pMat.map !== pTex) {
        pMat.map = pTex;
        pMat.needsUpdate = true;
      }
      this.playerSprite.scale.set(adultW, adultH, 1);
      if (cMat.map !== cTex) {
        cMat.map = cTex;
        cMat.needsUpdate = true;
      }
      this.companionSprite.scale.set(adultW, adultH, 1);
      if (chMat.map !== chTex) {
        chMat.map = chTex;
        chMat.needsUpdate = true;
      }
      this.childSprite.scale.set(childW, childH, 1);
    } else {
      if (pMat.map !== this.playerTex) {
        pMat.map = this.playerTex;
        pMat.needsUpdate = true;
      }
      this.playerSprite.scale.set(1.56, 2.34, 1);
      if (cMat.map !== this.companionTex) {
        cMat.map = this.companionTex;
        cMat.needsUpdate = true;
      }
      this.companionSprite.scale.set(1.56, 2.34, 1);
      if (chMat.map !== this.childTex) {
        chMat.map = this.childTex;
        chMat.needsUpdate = true;
      }
      this.childSprite.scale.set(1.12, 1.68, 1);
    }
  }

  private dismountSeatNow(dPos: { x: number; z: number }) {
    this.setSittingMode('none');
    const dy = this.world.groundHeight(dPos.x, dPos.z);
    this.playerPos.set(dPos.x, dy, dPos.z);
    this.playerDir = 'down';
    this.trail = [{ x: dPos.x, z: dPos.z }];
    this.syncPlayerVisual(0);
    if (this.childMounted) {
      const cx = dPos.x + 0.85;
      this.childPos.set(cx, this.world.groundHeight(cx, dPos.z), dPos.z + 0.04);
      this.childDir = 'down';
      this.syncChildVisual(0);
    }
    if (this.companionMounted) {
      const px = dPos.x + (this.childMounted ? 1.65 : 1.0);
      this.companionPos.set(px, this.world.groundHeight(px, dPos.z), dPos.z);
      this.companionDir = 'down';
      this.syncCompanionVisual(0);
    }
  }

  private dismountSwingNow() {
    if (!this.wasRidingSwing) return;
    this.wasRidingSwing = false;
    const dPos = this.world.swingRig?.dismountPos ?? { x: this.playerPos.x, z: this.playerPos.z + 1.35 };
    this.dismountSeatNow(dPos);
  }

  private dismountPicnicNow() {
    if (!this.wasSittingPicnic) return;
    this.wasSittingPicnic = false;
    const dPos = this.world.picnicRig?.dismountPos ?? { x: this.playerPos.x, z: this.playerPos.z + 1.6 };
    this.dismountSeatNow(dPos);
  }

  private dismountSofaNow() {
    if (!this.wasSittingSofa) return;
    this.wasSittingSofa = false;
    const dPos = this.world.sofaRig?.dismountPos ?? { x: this.playerPos.x + 1.2, z: this.playerPos.z };
    this.dismountSeatNow(dPos);
  }

  private syncSeatedCharacters() {
    const st = useGame.getState();
    const swRig = this.world.swingRig;
    const picRig = this.world.picnicRig;
    const sfRig = this.world.sofaRig;
    const riding = st.ridingSwing && this.activeScene === 'garden' && !!swRig;
    const picnicking = !riding && st.sittingPicnic && this.activeScene === 'garden' && !!picRig;
    const onSofa = st.sittingSofa && this.activeScene === 'interior' && !!sfRig;

    if (riding && swRig) {
      if (this.wasSittingPicnic) this.wasSittingPicnic = false;
      if (this.wasSittingSofa) this.wasSittingSofa = false;
      if (!this.wasRidingSwing) {
        this.wasRidingSwing = true;
        this.walkTarget = null;
        this.pendingInteract = null;
        this.faceCameraLock = false;
        this.playerMoving = false;
        swRig.boost();
      }
      this.setSittingMode('front');
      swRig.getSeatPos(this.swingSeatPos);
      const seat = this.swingSeatPos;
      const groundY = this.world.groundHeight(seat.x, seat.z) + 0.065;
      const both = this.companionMounted && this.childMounted;

      // Pose duduk asli di atas bantalan ayunan (kaki menggantung manis di tepi bangku, Naca di tengah saat bertiga!)
      const playerOffsetX = both ? -0.52 : this.companionMounted || this.childMounted ? -0.36 : 0;
      this.playerPos.set(seat.x + playerOffsetX, seat.y, seat.z + 0.14);
      this.playerDir = 'down';
      this.playerSprite.position.set(this.playerPos.x, seat.y + 0.56, this.playerPos.z);
      this.playerShadow.position.set(this.playerPos.x, groundY, seat.z);

      if (this.childMounted) {
        const childOffsetX = both ? 0 : 0.36;
        this.childPos.set(seat.x + childOffsetX, seat.y, seat.z + 0.18);
        this.childDir = 'down';
        this.childSprite.position.set(this.childPos.x, seat.y + 0.4, this.childPos.z);
        this.childShadow.position.set(this.childPos.x, groundY, seat.z);
      }
      if (this.companionMounted) {
        const partnerOffsetX = both ? 0.52 : 0.36;
        this.companionPos.set(seat.x + partnerOffsetX, seat.y, seat.z + 0.14);
        this.companionDir = 'down';
        this.companionSprite.position.set(this.companionPos.x, seat.y + 0.56, this.companionPos.z);
        this.companionShadow.position.set(this.companionPos.x, groundY, seat.z);
      }
      return;
    }

    if (picnicking && picRig) {
      if (this.wasRidingSwing) this.wasRidingSwing = false;
      if (!this.wasSittingPicnic) {
        this.wasSittingPicnic = true;
        this.walkTarget = null;
        this.pendingInteract = null;
        this.faceCameraLock = false;
        this.playerMoving = false;
      }
      this.setSittingMode('front');
      const both = this.companionMounted && this.childMounted;
      const centerSeat = picRig.seats[0];
      const leftSeat = picRig.seats[1];
      const rightSeat = picRig.seats[2];

      const pSeat = both || this.companionMounted || this.childMounted ? leftSeat : centerSeat;
      this.playerPos.set(pSeat.x, pSeat.y, pSeat.z);
      this.playerDir = 'down';
      this.playerSprite.position.set(pSeat.x, pSeat.y + 0.82, pSeat.z);
      this.playerShadow.position.set(pSeat.x, pSeat.y - 0.04, pSeat.z);

      if (this.childMounted) {
        const cSeat = both ? centerSeat : rightSeat;
        this.childPos.set(cSeat.x, cSeat.y, cSeat.z);
        this.childDir = 'down';
        this.childSprite.position.set(cSeat.x, cSeat.y + 0.6, cSeat.z);
        this.childShadow.position.set(cSeat.x, cSeat.y - 0.04, cSeat.z);
      }
      if (this.companionMounted) {
        this.companionPos.set(rightSeat.x, rightSeat.y, rightSeat.z);
        this.companionDir = 'down';
        this.companionSprite.position.set(rightSeat.x, rightSeat.y + 0.82, rightSeat.z);
        this.companionShadow.position.set(rightSeat.x, rightSeat.y - 0.04, rightSeat.z);
      }
      return;
    }

    if (onSofa && sfRig) {
      if (!this.wasSittingSofa) {
        this.wasSittingSofa = true;
        this.walkTarget = null;
        this.pendingInteract = null;
        this.faceCameraLock = false;
        this.playerMoving = false;
      }
      this.setSittingMode('right');
      const both = this.companionMounted && this.childMounted;
      const centerSeat = sfRig.seats[0];
      const northSeat = sfRig.seats[1];
      const southSeat = sfRig.seats[2];

      // Duduk menghadap kanan (ke arah meja kopi & kue) di atas sofa teal (Naca selalu di tengah saat bertiga!)
      const pSeat = both || this.companionMounted || this.childMounted ? northSeat : centerSeat;
      this.playerPos.set(pSeat.x, pSeat.y, pSeat.z);
      this.playerDir = 'right';
      this.playerSprite.position.set(pSeat.x, pSeat.y + 0.66, pSeat.z);
      this.playerShadow.position.set(pSeat.x + 0.48, 0.03, pSeat.z);

      if (this.childMounted) {
        const cSeat = both ? centerSeat : southSeat;
        this.childPos.set(cSeat.x, cSeat.y, cSeat.z);
        this.childDir = 'right';
        this.childSprite.position.set(cSeat.x, cSeat.y + 0.48, cSeat.z);
        this.childShadow.position.set(cSeat.x + 0.44, 0.03, cSeat.z);
      }
      if (this.companionMounted) {
        this.companionPos.set(southSeat.x, southSeat.y, southSeat.z);
        this.companionDir = 'right';
        this.companionSprite.position.set(southSeat.x, southSeat.y + 0.66, southSeat.z);
        this.companionShadow.position.set(southSeat.x + 0.48, 0.03, southSeat.z);
      }
      return;
    }

    if (this.wasRidingSwing) {
      this.dismountSwingNow();
    } else if (this.wasSittingPicnic) {
      this.dismountPicnicNow();
    } else if (this.wasSittingSofa) {
      this.dismountSofaNow();
    }
  }

  private syncAccessoriesAndAudio() {
    const st = useGame.getState();

    // Sinkronkan baju couple sekeluarga (Deca, Nanda, & Naca!) saat diganti lewat Lemari Kamar Tidur
    if (st.playerOutfit !== this.currentOutfit) {
      this.currentOutfit = st.playerOutfit;
      loadSpriteTextureInto(this.playerTex, this.outfitSheetUrl(st.playerOutfit), () => this.disposed);
      loadSpriteTextureInto(this.playerSitTex, this.outfitSitUrl(st.playerOutfit), () => this.disposed);
      loadSpriteTextureInto(this.playerSitRightTex, this.outfitSitRightUrl(st.playerOutfit), () => this.disposed);
      loadSpriteTextureInto(this.companionTex, this.partnerSheetUrl(st.playerOutfit), () => this.disposed);
      loadSpriteTextureInto(this.companionSitTex, this.partnerSitUrl(st.playerOutfit), () => this.disposed);
      loadSpriteTextureInto(this.companionSitRightTex, this.partnerSitRightUrl(st.playerOutfit), () => this.disposed);
      loadSpriteTextureInto(this.childTex, this.childSheetUrl(st.playerOutfit), () => this.disposed);
      loadSpriteTextureInto(this.childSitTex, this.childSitUrl(st.playerOutfit), () => this.disposed);
      loadSpriteTextureInto(this.childSitRightTex, this.childSitRightUrl(st.playerOutfit), () => this.disposed);
    }

    // Mahkota ulang tahun 3D di puncak kepala Deca
    const seated = this.wasRidingSwing || this.wasSittingPicnic || this.wasSittingSofa;
    this.playerCrown.visible = st.wearCrown;
    if (st.wearCrown) {
      const bob = Math.sin(this.worldTime * 3.5) * 0.025;
      this.playerCrown.position.set(
        this.playerSprite.position.x,
        this.playerSprite.position.y + (seated ? 0.9 : 1.06) + bob,
        this.playerSprite.position.z + 0.08,
      );
      this.playerCrown.rotation.y = Math.sin(this.worldTime * 1.4) * 0.25;
    }

    // Payung pastel 3D otomatis terbuka saat hujan rintik di taman!
    const showRainGear = st.weather === 'rain' && this.activeScene === 'garden';
    this.playerUmbrella.visible = showRainGear;
    if (showRainGear) {
      this.playerUmbrella.position.set(
        this.playerSprite.position.x + 0.22,
        this.playerSprite.position.y + (seated ? 0.52 : 0.65),
        this.playerSprite.position.z - 0.06,
      );
    }
    this.companionUmbrella.visible = showRainGear && this.companionMounted;
    if (this.companionUmbrella.visible) {
      this.companionUmbrella.position.set(
        this.companionSprite.position.x + 0.22,
        this.companionSprite.position.y + (seated ? 0.52 : 0.65),
        this.companionSprite.position.z - 0.06,
      );
    }
    this.childUmbrella.visible = showRainGear && this.childMounted;
    if (this.childUmbrella.visible) {
      this.childUmbrella.position.set(
        this.childSprite.position.x + 0.16,
        this.childSprite.position.y + (seated ? 0.36 : 0.48),
        this.childSprite.position.z - 0.05,
      );
    }

    // Suara hujan rintik halus otomatis menyala saat hujan di taman
    const rainAudioActive = showRainGear && st.started;
    if (rainAudioActive !== this.lastRainActive) {
      this.lastRainActive = rainAudioActive;
      setRainAmbience(rainAudioActive);
    }
  }

  private updateMovement(dt: number) {
    if (this.activeTransition) return;
    const st = useGame.getState();
    if (
      ((st.ridingSwing || st.sittingPicnic) && this.activeScene === 'garden') ||
      (st.sittingSofa && this.activeScene === 'interior')
    ) {
      this.playerMoving = false;
      return;
    }
    if (this.wasRidingSwing) {
      this.dismountSwingNow();
    }
    if (this.wasSittingPicnic) {
      this.dismountPicnicNow();
    }
    if (this.wasSittingSofa) {
      this.dismountSofaNow();
    }
    if (!this.canControl()) {
      this.playerMoving = false;
      this.syncPlayerVisual(0);
      return;
    }

    let vx = 0;
    let vz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) vx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) vx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) vz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) vz += 1;

    if (vx === 0 && vz === 0 && (Math.abs(this.joy.x) > 0.08 || Math.abs(this.joy.y) > 0.08)) {
      vx = this.joy.x;
      vz = this.joy.y;
    }

    if (vx === 0 && vz === 0 && this.walkTarget) {
      const dx = this.walkTarget.x - this.playerPos.x;
      const dz = this.walkTarget.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (this.pendingInteract) {
        const targetObj = this.world.interactables.find((i) => i.id === this.pendingInteract);
        if (targetObj && dist <= targetObj.radius * 0.85) {
          const id = this.pendingInteract;
          this.walkTarget = null;
          this.pendingInteract = null;
          this.playerMoving = false;
          useGame.getState().interact(id);
          this.syncPlayerVisual(0);
          return;
        }
      }
      if (dist < 0.25) {
        this.walkTarget = null;
        this.pendingInteract = null;
      } else {
        vx = dx / dist;
        vz = dz / dist;
      }
    }

    const len = Math.hypot(vx, vz);
    if (len > 0.05) {
      const nx = vx / Math.max(1, len);
      const nz = vz / Math.max(1, len);
      const stepX = nx * MOVE_SPEED * dt;
      const stepZ = nz * MOVE_SPEED * dt;

      const prevX = this.playerPos.x;
      const prevZ = this.playerPos.z;
      const curY = this.playerPos.y;

      if (!this.blocked(this.playerPos.x + stepX, this.playerPos.z, curY)) {
        this.playerPos.x += stepX;
      }
      if (!this.blocked(this.playerPos.x, this.playerPos.z + stepZ, curY)) {
        this.playerPos.z += stepZ;
      }

      this.playerPos.y = this.world.groundHeight(this.playerPos.x, this.playerPos.z);

      // Jika klik-untuk-berjalan mentok penghalang, hentikan agar tidak diam di tempat
      const movedDist = Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ);
      if (this.walkTarget && movedDist < 0.002) {
        this.walkTarget = null;
        this.pendingInteract = null;
      }

      if (Math.abs(nx) > Math.abs(nz)) {
        this.playerDir = nx < 0 ? 'left' : 'right';
      } else {
        this.playerDir = nz < 0 ? 'up' : 'down';
      }

      this.playerMoving = movedDist > 0.002;
      if (this.playerMoving) {
        this.walkAnim += dt * 7.6;
        const frame = Math.floor(this.walkAnim) % 4;
        this.syncPlayerVisual(frame);
      } else {
        this.walkAnim = 0.85;
        this.syncPlayerVisual(0);
      }

      this.stepTimer += dt;
      if (this.playerMoving && this.stepTimer >= 0.26) {
        this.stepTimer = 0;
        this.stepAlt = !this.stepAlt;
        sfx.step(this.stepAlt);
      }
    } else {
      this.playerMoving = false;
      this.walkAnim = 0.85;
      this.stepTimer = 0.2;
      this.syncPlayerVisual(0);
    }
  }

  private updateInteractables() {
    const state = useGame.getState();
    if (!this.canControl() || this.faceCameraLock) {
      if (this.nearestId !== null) {
        this.nearestId = null;
        state.setNearby(null);
      }
      this.onPromptPos(null);
      return;
    }

    let best: Interactable | null = null;
    let bestScore = Infinity;

    for (const item of this.world.interactables) {
      if (item.active && !item.active()) continue;
      const dist = Math.hypot(this.playerPos.x - item.pos.x, this.playerPos.z - item.pos.z);
      if (dist <= item.radius) {
        // Benda penting lebih diprioritaskan daripada ayam/kucing, tetapi keduanya tetap menang dari Nanda yang menempel di belakang
        const score =
          item.id === 'chicken' || item.id === 'cat' || item.id === 'cat_asep' || item.id === 'cat_ucup'
            ? dist + 0.75
            : dist;
        if (score < bestScore) {
          bestScore = score;
          best = item;
        }
      }
    }

    // Cek juga Companion Nanda & Naca yang berjalan di belakang Deca (prioritas lembut agar tidak menutupi objek)
    if (this.companionMounted) {
      const dist = Math.hypot(this.playerPos.x - this.companionPos.x, this.playerPos.z - this.companionPos.z);
      if (dist <= this.companionInteractable.radius) {
        const score = dist + 1.85;
        if (score < bestScore) {
          bestScore = score;
          best = this.companionInteractable;
        }
      }
    }
    if (this.childMounted) {
      const dist = Math.hypot(this.playerPos.x - this.childPos.x, this.playerPos.z - this.childPos.z);
      if (dist <= this.childInteractable.radius) {
        const score = dist + 1.95;
        if (score < bestScore) {
          bestScore = score;
          best = this.childInteractable;
        }
      }
    }

    if (best) {
      const label = state.labelFor(best.id);
      if (label) {
        this.nearestId = best.id;
        state.setNearby({ id: best.id, label });
        this.tmpVec.set(best.pos.x, best.pos.y + best.markerHeight, best.pos.z);
        this.tmpVec.project(this.camera);
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
        const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
        const visible = this.tmpVec.z < 1 && sx > -40 && sx < w + 40 && sy > -20 && sy < h + 20;
        const padX = w < 640 ? 72 : 88;
        const padTop = h < 540 ? 52 : 72;
        const padBot = h < 540 ? 64 : 90;
        this.onPromptPos({
          id: best.id,
          x: Math.max(padX, Math.min(w - padX, sx)),
          y: Math.max(padTop, Math.min(h - padBot, sy)),
          visible,
        });
        return;
      }
    }

    if (this.nearestId !== null) {
      this.nearestId = null;
      state.setNearby(null);
    }
    this.onPromptPos(null);
  }

  private updateCamera(dt: number, paused: boolean) {
    const state = useGame.getState();
    const w = this.world;

    if (!state.started && this.activeScene === 'garden') {
      // Kamera mengorbit pelan mengelilingi taman luas saat layar pembuka
      const ang = paused ? 0.35 : this.worldTime * 0.14;
      const rad = 22.0;
      this.camera.position.set(Math.sin(ang) * rad, 13.8, 3.5 + Math.cos(ang) * rad);
      this.camLook.set(0, 1.2, 2.0);
      this.camera.lookAt(this.camLook);
      return;
    }

    const cx = THREE.MathUtils.clamp(this.playerPos.x, w.cameraClamp.minX, w.cameraClamp.maxX);
    const cz = THREE.MathUtils.clamp(this.playerPos.z, w.cameraClamp.minZ, w.cameraClamp.maxZ);
    const doorZoom =
      this.activeScene === 'garden' &&
      this.activeTransition !== null &&
      (this.activeTransition.phase === 'open-and-align' ||
        this.activeTransition.phase === 'walk-in' ||
        this.activeTransition.phase === 'step-out-garden')
        ? 0.78
        : 1;
    const desiredX = cx + w.cameraOffset.x * doorZoom;
    const desiredY = this.playerPos.y + w.cameraOffset.y * doorZoom;
    const desiredZ = cz + w.cameraOffset.z * doorZoom;

    const k = 1 - Math.exp(-dt * 6.5);
    this.camera.position.x += (desiredX - this.camera.position.x) * k;
    this.camera.position.y += (desiredY - this.camera.position.y) * k;
    this.camera.position.z += (desiredZ - this.camera.position.z) * k;

    const lx = cx;
    const ly = this.playerPos.y + 0.85;
    const lz = cz - 0.6;
    this.camLook.x += (lx - this.camLook.x) * k;
    this.camLook.y += (ly - this.camLook.y) * k;
    this.camLook.z += (lz - this.camLook.z) * k;
    this.camera.lookAt(this.camLook);
  }

  private updateEmotes(dt: number) {
    const s = useGame.getState();
    const scene = this.world.scene;

    if (s.emoteEvent && s.emoteEvent.seq !== this.lastEmoteSeq) {
      this.lastEmoteSeq = s.emoteEvent.seq;
      const emote = s.emoteEvent.id;
      this.emotes.spawn({
        scene,
        emote,
        getAnchor: () => this.playerPos,
        heightOffset: 2.95,
      });

      // Jika Nanda berada di ruangan yang sama (ikut jalan atau dekat di ruang tamu), Nanda membalas otomatis!
      const partnerPresent =
        this.companionMounted ||
        (this.activeScene === 'interior' && this.playerPos.distanceTo(INTERIOR_PARTNER_POS) < 9.5);
      if (partnerPresent) {
        const reply: EmoteId = emote === 'sparkle' ? 'heart' : emote;
        this.emotes.spawn({
          scene,
          emote: reply,
          getAnchor: () => (this.companionMounted ? this.companionPos : INTERIOR_PARTNER_POS),
          heightOffset: 2.95,
          delay: 0.44,
          onShow: () => sfx.emoteReply(),
        });
      }
      // Jika Naca berada di ruangan yang sama, Naca ikut membalas emote dengan ceria!
      const childPresent =
        this.childMounted ||
        (this.activeScene === 'interior' && this.playerPos.distanceTo(INTERIOR_CHILD_POS) < 9.5);
      if (childPresent) {
        const childReply: EmoteId = emote === 'music' ? 'smile' : emote;
        this.emotes.spawn({
          scene,
          emote: childReply,
          getAnchor: () => (this.childMounted ? this.childPos : INTERIOR_CHILD_POS),
          heightOffset: 2.25,
          baseScale: 0.78,
          delay: 0.72,
        });
      }
    }

    if (s.fireworkSeq !== this.lastFwEmoteSeq) {
      this.lastFwEmoteSeq = s.fireworkSeq;
      if (this.activeScene === 'garden') {
        this.emotes.spawn({
          scene,
          emote: 'sparkle',
          getAnchor: () => this.playerPos,
          heightOffset: 2.95,
          delay: 0.35,
        });
        if (this.companionMounted) {
          this.emotes.spawn({
            scene,
            emote: 'heart',
            getAnchor: () => this.companionPos,
            heightOffset: 2.95,
            delay: 0.7,
            onShow: () => sfx.emoteReply(),
          });
        }
      }
    }

    if (s.flowerPetalSeq !== this.lastFlowerEmoteSeq) {
      this.lastFlowerEmoteSeq = s.flowerPetalSeq;
      if (this.activeScene === 'garden') {
        this.emotes.spawn({
          scene,
          emote: 'heart',
          getAnchor: () => this.playerPos,
          heightOffset: 2.95,
          delay: 0.15,
        });
        if (this.companionMounted) {
          this.emotes.spawn({
            scene,
            emote: 'smile',
            getAnchor: () => this.companionPos,
            heightOffset: 2.95,
            delay: 0.45,
          });
        }
        if (this.childMounted) {
          this.emotes.spawn({
            scene,
            emote: 'sparkle',
            getAnchor: () => this.childPos,
            heightOffset: 2.25,
            baseScale: 0.78,
            delay: 0.65,
          });
        }
      }
    }

    if (s.swingSeq !== this.lastSwingSeq) {
      this.lastSwingSeq = s.swingSeq;
      if (this.activeScene === 'garden') {
        this.emotes.spawn({
          scene,
          emote: 'sparkle',
          getAnchor: () => this.playerPos,
          heightOffset: 2.95,
          delay: 0.15,
        });
        if (this.companionMounted) {
          this.emotes.spawn({
            scene,
            emote: 'heart',
            getAnchor: () => this.companionPos,
            heightOffset: 2.95,
            delay: 0.45,
          });
        }
        if (this.childMounted) {
          this.emotes.spawn({
            scene,
            emote: 'smile',
            getAnchor: () => this.childPos,
            heightOffset: 2.25,
            baseScale: 0.78,
            delay: 0.65,
          });
        }
      }
    }

    if (s.picnicSeq !== this.lastPicnicSeq) {
      this.lastPicnicSeq = s.picnicSeq;
      if (this.activeScene === 'garden') {
        this.emotes.spawn({ scene, emote: 'heart', getAnchor: () => this.playerPos, heightOffset: 2.55, delay: 0.18 });
        if (this.companionMounted) {
          this.emotes.spawn({ scene, emote: 'smile', getAnchor: () => this.companionPos, heightOffset: 2.55, delay: 0.45 });
        }
        if (this.childMounted) {
          this.emotes.spawn({ scene, emote: 'sparkle', getAnchor: () => this.childPos, heightOffset: 1.95, baseScale: 0.78, delay: 0.65 });
        }
      }
    }

    if (s.sofaSeq !== this.lastSofaSeq) {
      this.lastSofaSeq = s.sofaSeq;
      if (this.activeScene === 'interior') {
        this.emotes.spawn({ scene, emote: 'heart', getAnchor: () => this.playerPos, heightOffset: 2.45, delay: 0.18 });
        if (this.companionMounted) {
          this.emotes.spawn({ scene, emote: 'smile', getAnchor: () => this.companionPos, heightOffset: 2.45, delay: 0.45 });
        }
        if (this.childMounted) {
          this.emotes.spawn({ scene, emote: 'sparkle', getAnchor: () => this.childPos, heightOffset: 1.85, baseScale: 0.78, delay: 0.65 });
        }
      }
    }

    if (s.lanternSeq !== this.lastLanternSeq) {
      this.lastLanternSeq = s.lanternSeq;
      if (this.activeScene === 'garden') {
        this.emotes.spawn({ scene, emote: 'sparkle', getAnchor: () => this.playerPos, heightOffset: 2.95, delay: 0.25 });
        if (this.companionMounted) {
          this.emotes.spawn({ scene, emote: 'heart', getAnchor: () => this.companionPos, heightOffset: 2.95, delay: 0.6 });
        }
        if (this.childMounted) {
          this.emotes.spawn({ scene, emote: 'sparkle', getAnchor: () => this.childPos, heightOffset: 2.25, baseScale: 0.78, delay: 0.85 });
        }
      }
    }

    if (s.chickenPetSeq !== this.lastChickenEmoteSeq) {
      this.lastChickenEmoteSeq = s.chickenPetSeq;
      if (this.companionMounted) {
        this.emotes.spawn({
          scene,
          emote: 'smile',
          getAnchor: () => this.companionPos,
          heightOffset: 2.95,
          delay: 0.32,
        });
      }
    }

    if (s.catPetSeq !== this.lastCatEmoteSeq) {
      this.lastCatEmoteSeq = s.catPetSeq;
      if (this.activeScene === 'interior') {
        this.emotes.spawn({
          scene,
          emote: 'smile',
          getAnchor: () => (this.companionMounted ? this.companionPos : INTERIOR_PARTNER_POS),
          heightOffset: 2.95,
          delay: 0.35,
        });
      }
    }

    this.emotes.update(dt);
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    const paused = useGame.getState().motionPaused;
    if (!paused) this.worldTime += dt;

    this.updateDoorTransition(dt);
    this.updateMovement(dt);
    this.updateFamily(dt);
    this.world.update(paused ? 0 : dt, this.worldTime, this.playerPos);
    this.syncSeatedCharacters();
    this.syncAccessoriesAndAudio();
    this.updateEmotes(dt);
    this.updateSpriteLighting();
    this.updateCamera(dt, paused);
    this.updateInteractables();

    this.renderer.render(this.world.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.resizeObs.disconnect();

    setRainAmbience(false);
    this.emotes.dispose();
    this.worlds.garden.dispose();
    this.worlds.interior.dispose();
    this.playerTex.dispose();
    this.playerSitTex.dispose();
    this.playerSitRightTex.dispose();
    (this.playerSprite.material as THREE.Material).dispose();
    this.companionTex.dispose();
    this.companionSitTex.dispose();
    this.companionSitRightTex.dispose();
    (this.companionSprite.material as THREE.Material).dispose();
    this.childTex.dispose();
    this.childSitTex.dispose();
    this.childSitRightTex.dispose();
    (this.childSprite.material as THREE.Material).dispose();
    this.accessoryDisposables.forEach((d) => d.dispose());
    this.childShadow.geometry.dispose();
    this.playerShadow.geometry.dispose();
    (this.playerShadow.material as THREE.Material).dispose();
    Object.values(this.tex).forEach((t) => t.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
