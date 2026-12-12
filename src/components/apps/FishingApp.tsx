import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { giftConfig, type RiverCatch } from '../../config/giftConfig';
import { getCachedPoseImage, loadPoseImage } from '../../game/spriteAssets';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';

interface FishingAppProps {
  onClose: () => void;
}

type FishingPhase = 'idle' | 'waiting' | 'bite' | 'caught' | 'missed';

const CANVAS_W = 480;
const CANVAS_H = 228;
const SWEET_MIN = 0.31;
const SWEET_MAX = 0.69;

function CatchItemPixelArt({ item }: { item: RiverCatch }) {
  if (item.kind === 'lotus') {
    return (
      <svg width="42" height="42" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
        <rect x="2" y="11" width="12" height="3" fill={item.accent} />
        <rect x="4" y="8" width="8" height="4" fill={item.color} />
        <rect x="6" y="5" width="4" height="5" fill="#f7b6c4" />
        <rect x="7" y="9" width="2" height="2" fill="#f4d35e" />
      </svg>
    );
  }
  if (item.kind === 'star') {
    return (
      <svg width="42" height="42" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
        <rect x="7" y="2" width="2" height="12" fill={item.color} />
        <rect x="2" y="7" width="12" height="2" fill={item.color} />
        <rect x="5" y="5" width="6" height="6" fill={item.color} />
        <rect x="7" y="6" width="2" height="4" fill={item.accent} />
        <rect x="6" y="7" width="4" height="2" fill={item.accent} />
      </svg>
    );
  }
  if (item.kind === 'duck') {
    return (
      <svg width="42" height="42" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
        <rect x="4" y="8" width="9" height="5" fill={item.color} />
        <rect x="7" y="4" width="5" height="5" fill={item.color} />
        <rect x="12" y="6" width="3" height="2" fill={item.accent} />
        <rect x="10" y="5" width="1" height="1" fill="#2b2118" />
        <rect x="6" y="10" width="4" height="2" fill="#e5ba32" />
      </svg>
    );
  }
  return (
    <svg width="42" height="42" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
      <rect x="2" y="6" width="3" height="4" fill={item.color} />
      <rect x="5" y="5" width="8" height="6" fill={item.color} />
      <rect x="7" y="6" width="3" height="4" fill={item.accent} />
      <rect x="11" y="6" width="1" height="1" fill="#2b2118" />
      <rect x="7" y="3" width="3" height="2" fill={item.color} />
    </svg>
  );
}

export function FishingApp({ onClose }: FishingAppProps) {
  const timeOfDay = useGame((s) => s.timeOfDay);
  const partnerFollowing = useGame((s) => s.partnerFollowing);
  const totalCatches = useGame((s) => s.totalCatches);
  const recordFishCatch = useGame((s) => s.recordFishCatch);

  const [phase, setPhase] = useState<FishingPhase>('idle');
  const [cursor, setCursor] = useState(0.5);
  const [lastCatch, setLastCatch] = useState<RiverCatch | null>(null);
  const [statusMsg, setStatusMsg] = useState('Klik Lempar Kail untuk mulai memancing santai di tepi sungai.');
  const [spritesLoaded, setSpritesLoaded] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const waitTimerRef = useRef<number | null>(null);
  const phaseRef = useRef<FishingPhase>(phase);
  phaseRef.current = phase;
  const cursorRef = useRef(0.5);
  const dirRef = useRef(1);
  const biteStartRef = useRef(0);

  const riverCatches = giftConfig.fishing.catches;

  useEffect(() => {
    let alive = true;
    void Promise.all([
      loadPoseImage('/sprites/poses/default-right.png'),
      loadPoseImage('/sprites/poses/default-peace.png'),
      loadPoseImage('/sprites/poses/nanda-front.png'),
      loadPoseImage('/sprites/poses/nanda-jump.png'),
    ]).then(() => {
      if (alive) setSpritesLoaded((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, []);

  const clearWaitTimer = useCallback(() => {
    if (waitTimerRef.current !== null) {
      window.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearWaitTimer();
  }, [clearWaitTimer]);

  const castLine = useCallback(() => {
    clearWaitTimer();
    sfx.splash();
    setLastCatch(null);
    setPhase('waiting');
    setStatusMsg('Pelampung mengapung tenang... tunggu sampai air beriak!');

    const delayMs = 1450 + Math.floor(Math.random() * 1450);
    waitTimerRef.current = window.setTimeout(() => {
      waitTimerRef.current = null;
      sfx.bite();
      cursorRef.current = 0.14;
      dirRef.current = 1;
      biteStartRef.current = performance.now();
      setCursor(0.14);
      setPhase('bite');
      setStatusMsg('Ada tarikan! Tekan Tarik Kail pas penanda di zona hijau!');
    }, delayMs);
  }, [clearWaitTimer]);

  const reelIn = useCallback(() => {
    if (phaseRef.current !== 'bite') return;
    const pos = cursorRef.current;
    if (pos >= SWEET_MIN && pos <= SWEET_MAX) {
      sfx.catchGood();
      const item = riverCatches[Math.floor(Math.random() * riverCatches.length)];
      recordFishCatch(item.name);
      setLastCatch(item);
      setStatusMsg(`Dapat ${item.name}!`);
      setPhase('caught');
    } else {
      sfx.catchMiss();
      setPhase('missed');
      setStatusMsg('Ups, kailnya sedikit meleset. Tenang, coba lempar lagi ya!');
    }
  }, [recordFishCatch, riverCatches]);

  const handlePrimaryAction = useCallback(() => {
    if (phaseRef.current === 'bite') {
      reelIn();
    } else if (phaseRef.current === 'waiting') {
      clearWaitTimer();
      sfx.catchMiss();
      setPhase('missed');
      setStatusMsg('Terlalu cepat ditarik! Tunggu sampai pelampung bergoyang ya.');
    } else {
      castLine();
    }
  }, [castLine, clearWaitTimer, reelIn]);

  // Pintasan Space / Enter
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        const t = e.target as HTMLElement | null;
        if (t && t.tagName === 'BUTTON') return;
        e.preventDefault();
        handlePrimaryAction();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePrimaryAction]);

  // Loop animasi kanvas sungai + gerak penanda timing bar
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      if (phaseRef.current === 'bite') {
        cursorRef.current += dirRef.current * dt * 0.92;
        if (cursorRef.current >= 0.96) {
          cursorRef.current = 0.96;
          dirRef.current = -1;
        } else if (cursorRef.current <= 0.04) {
          cursorRef.current = 0.04;
          dirRef.current = 1;
        }
        setCursor(cursorRef.current);

        // Bila lewat 4.2 detik belum ditarik, ikan lolos pelan
        if (now - biteStartRef.current > 4200) {
          sfx.catchMiss();
          setPhase('missed');
          setStatusMsg('Tarikan terlepas karena terlalu lama. Yuk coba lempar lagi!');
        }
      }

      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          const W = CANVAS_W;
          const H = CANVAS_H;

          // 1. Langit sesuai waktu taman (Siang / Senja / Malam)
          const sky = ctx.createLinearGradient(0, 0, 0, H * 0.56);
          if (timeOfDay === 'night') {
            sky.addColorStop(0, '#121a36');
            sky.addColorStop(1, '#263664');
          } else if (timeOfDay === 'sunset') {
            sky.addColorStop(0, '#694474');
            sky.addColorStop(0.55, '#d4746a');
            sky.addColorStop(1, '#f7c57c');
          } else {
            sky.addColorStop(0, '#7bc4ec');
            sky.addColorStop(1, '#d3eefb');
          }
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, W, H * 0.56);

          if (timeOfDay === 'night') {
            ctx.fillStyle = '#f6ecc9';
            ctx.beginPath();
            ctx.arc(W - 68, 42, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 248, 214, 0.85)';
            for (let i = 0; i < 20; i++) {
              const sx = ((i * 67 + 23) % (W - 24)) + 12;
              const sy = ((i * 29 + 11) % 92) + 8;
              ctx.fillRect(sx, sy, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
            }
          } else if (timeOfDay === 'sunset') {
            ctx.fillStyle = '#ffe59c';
            ctx.beginPath();
            ctx.arc(W - 86, H * 0.52, 28, Math.PI, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#fae178';
            ctx.beginPath();
            ctx.arc(W - 64, 38, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.88)';
            for (const [cx, cy, r] of [[120, 38, 16], [138, 34, 14], [288, 46, 15]]) {
              ctx.beginPath();
              ctx.arc(cx, cy, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Bukit pepohonan lembut di seberang sungai
          ctx.fillStyle = timeOfDay === 'night' ? '#1f3631' : timeOfDay === 'sunset' ? '#4a5543' : '#57984b';
          ctx.beginPath();
          ctx.ellipse(W * 0.62, H * 0.58, W * 0.55, 34, 0, Math.PI, Math.PI * 2);
          ctx.fill();

          // 2. Sungai biru berkilau
          const river = ctx.createLinearGradient(0, H * 0.54, 0, H);
          if (timeOfDay === 'night') {
            river.addColorStop(0, '#1d3c63');
            river.addColorStop(1, '#122642');
          } else if (timeOfDay === 'sunset') {
            river.addColorStop(0, '#5a6b8c');
            river.addColorStop(1, '#364463');
          } else {
            river.addColorStop(0, '#4ca6d6');
            river.addColorStop(1, '#2f7ca8');
          }
          ctx.fillStyle = river;
          ctx.fillRect(0, H * 0.54, W, H * 0.46);

          // Kilau gelombang air berjalan
          ctx.fillStyle = timeOfDay === 'sunset' ? 'rgba(255, 212, 148, 0.35)' : 'rgba(255, 255, 255, 0.25)';
          for (let i = 0; i < 9; i++) {
            const wx = ((i * 64 + t * (16 + (i % 3) * 5)) % (W + 40)) - 20;
            const wy = H * 0.6 + (i % 4) * 20;
            ctx.fillRect(wx, wy, 26 + (i % 3) * 10, 2.5);
          }

          // Bayangan ikan berenang di bawah permukaan sungai
          ctx.fillStyle = 'rgba(18, 42, 62, 0.32)';
          for (let i = 0; i < 3; i++) {
            const fx = ((W - ((t * (22 + i * 7) + i * 160) % (W + 60))) + 30);
            const fy = H * 0.72 + i * 18 + Math.sin(t * 2 + i) * 3;
            ctx.beginPath();
            ctx.ellipse(fx, fy, 11, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // 3. Dermaga kayu di sisi kiri
          ctx.fillStyle = '#4e3321';
          ctx.fillRect(18, H * 0.66, 12, H * 0.34);
          ctx.fillRect(142, H * 0.66, 12, H * 0.34);
          ctx.fillStyle = '#8d5b37';
          ctx.fillRect(0, H * 0.6, 168, 16);
          ctx.strokeStyle = '#2b2118';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(-2, H * 0.6, 170, 16);
          for (let px = 22; px < 164; px += 24) {
            ctx.beginPath();
            ctx.moveTo(px, H * 0.6);
            ctx.lineTo(px, H * 0.6 + 16);
            ctx.stroke();
          }

          // 4. Karakter Deca (& Nanda jika sedang ikut berjalan!) di atas dermaga
          const nandaUrl =
            phaseRef.current === 'caught' ? '/sprites/poses/nanda-jump.png' : '/sprites/poses/nanda-front.png';
          const decaUrl =
            phaseRef.current === 'caught' ? '/sprites/poses/default-peace.png' : '/sprites/poses/default-right.png';
          const nImg = partnerFollowing ? getCachedPoseImage(nandaUrl) : null;
          const dImg = getCachedPoseImage(decaUrl);
          const dockTop = H * 0.6 + 2;

          if (nImg) {
            const nh = 96;
            const nw = (nImg.naturalWidth / nImg.naturalHeight) * nh;
            ctx.drawImage(nImg, 24, dockTop - nh + 4, nw, nh);
          }
          if (dImg) {
            const dh = 98;
            const dw = (dImg.naturalWidth / dImg.naturalHeight) * dh;
            ctx.drawImage(dImg, partnerFollowing ? 76 : 56, dockTop - dh + 4, dw, dh);
          }

          // 5. Joran bambu, benang pancing, dan pelampung di air
          const handX = partnerFollowing ? 124 : 104;
          const handY = dockTop - 36;
          const rodTipX = handX + 76;
          const rodTipY = handY - 38 + (phaseRef.current === 'bite' ? Math.sin(t * 28) * 4 : 0);

          ctx.strokeStyle = '#5c3b1e';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(handX, handY);
          ctx.quadraticCurveTo(handX + 42, handY - 34, rodTipX, rodTipY);
          ctx.stroke();

          const bobX = 308;
          const baseBobY = H * 0.72;
          const bobY =
            phaseRef.current === 'bite'
              ? baseBobY + Math.sin(t * 26) * 5 + 3
              : baseBobY + Math.sin(t * 3.2) * 2.5;

          if (phaseRef.current === 'waiting' || phaseRef.current === 'bite') {
            ctx.strokeStyle = 'rgba(255, 250, 240, 0.85)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(rodTipX, rodTipY);
            ctx.quadraticCurveTo((rodTipX + bobX) / 2, rodTipY + 34, bobX, bobY);
            ctx.stroke();

            // Riak air di sekitar pelampung
            const rippleR = phaseRef.current === 'bite' ? 14 + ((t * 36) % 24) : 10 + ((t * 10) % 14);
            ctx.strokeStyle =
              phaseRef.current === 'bite' ? 'rgba(255, 248, 220, 0.85)' : 'rgba(255, 255, 255, 0.45)';
            ctx.lineWidth = phaseRef.current === 'bite' ? 2.5 : 1.5;
            ctx.beginPath();
            ctx.ellipse(bobX, baseBobY + 4, rippleR, rippleR * 0.35, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Pelampung merah-putih
            ctx.fillStyle = '#d9463e';
            ctx.beginPath();
            ctx.arc(bobX, bobY, 6, Math.PI, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fffaf0';
            ctx.beginPath();
            ctx.arc(bobX, bobY, 6, 0, Math.PI);
            ctx.fill();
            ctx.strokeStyle = '#2b2118';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(bobX, bobY, 6, 0, Math.PI * 2);
            ctx.stroke();

            if (phaseRef.current === 'bite') {
              ctx.fillStyle = '#e8b04a';
              ctx.fillRect(bobX - 13, bobY - 38, 26, 24);
              ctx.strokeStyle = '#2b2118';
              ctx.lineWidth = 2.5;
              ctx.strokeRect(bobX - 13, bobY - 38, 26, 24);
              ctx.fillStyle = '#2b2118';
              ctx.font = 'bold 16px "Press Start 2P", monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('!', bobX, bobY - 25);
            }
          }

          // Kunang-kunang kecil saat malam
          if (timeOfDay === 'night') {
            ctx.fillStyle = '#ffe484';
            for (let i = 0; i < 6; i++) {
              const fx = 180 + i * 48 + Math.sin(t * 1.4 + i) * 14;
              const fy = 68 + (i % 3) * 26 + Math.cos(t * 1.8 + i) * 8;
              ctx.beginPath();
              ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [timeOfDay, partnerFollowing, spritesLoaded]);

  const actionLabel =
    phase === 'bite'
      ? 'Tarik Kail Sekarang!'
      : phase === 'waiting'
        ? 'Tunggu Tarikan...'
        : phase === 'idle'
          ? 'Lempar Kail'
          : 'Lempar Kail Lagi';

  return (
    <Modal width="lg" onClose={onClose} title={giftConfig.fishing.title}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-silk text-[11px] text-ink-soft">
          {partnerFollowing
            ? `${giftConfig.senderName} ikut menemani di dermaga`
            : 'Nikmati suasana tepi sungai taman'}
        </p>
        <p className="font-silk text-[11px] text-ink-soft">
          Total tangkapan: <strong className="text-ink">{totalCatches}</strong>
        </p>
      </div>

      <div className="space-y-3.5">
        {/* Kanvas Sungai Animasi */}
        <div className="overflow-hidden rounded-[2px] border-[3px] border-ink bg-[#1e2d4a] shadow-[3px_3px_0_#2b2118]">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            aria-label="Pemandangan dermaga memancing di tepi sungai taman"
            className="block aspect-[480/228] w-full"
          />
        </div>

        {/* Bilah Timing saat Ikan Menggigit */}
        <div className="rounded-[2px] border-2 border-ink bg-parchment-deep p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-silk text-[11px] font-bold text-ink">
              {phase === 'bite' ? 'ZONA TARIKAN AKTIF' : 'BILAH TIMING KAIL'}
            </span>
            <span className="font-silk text-[10px] text-ink-soft">
              Tips: tarik saat penanda di zona hijau!
            </span>
          </div>

          <div className="relative h-7 w-full overflow-hidden rounded-[2px] border-2 border-ink bg-[#d9cbb2]">
            {/* Zona hijau sasaran */}
            <div
              style={{
                left: `${SWEET_MIN * 100}%`,
                width: `${(SWEET_MAX - SWEET_MIN) * 100}%`,
              }}
              className="absolute inset-y-0 border-x-2 border-ink bg-[#4e8a48]"
            />
            {/* Penanda emas bergerak */}
            <div
              style={{ left: `calc(${cursor * 100}% - 7px)` }}
              className={`absolute top-0.5 bottom-0.5 w-3.5 rounded-[1px] border-2 border-ink transition-opacity ${
                phase === 'bite' ? 'bg-gold opacity-100' : 'bg-parchment opacity-45'
              }`}
            />
          </div>

          <p aria-live="polite" className="mt-2 text-xs sm:text-sm font-medium text-ink">
            {statusMsg}
          </p>
        </div>

        {/* Kartu Hasil Tangkapan Sungai */}
        {lastCatch && (
          <div className="rounded-[2px] border-[3px] border-ink bg-parchment p-3.5 shadow-[3px_3px_0_#2b2118]">
            <div className="flex items-center gap-3">
              <CatchItemPixelArt item={lastCatch} />
              <div className="min-w-0 flex-1">
                <p className="font-pixel text-[11px] text-ink">{lastCatch.name}</p>
                <p className="mt-1 font-read text-xs sm:text-sm text-ink-soft">{lastCatch.note}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tombol Aksi Utama */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            data-autofocus
            onClick={handlePrimaryAction}
            className={`pixel-btn flex-1 min-w-[200px] ${phase === 'bite' ? 'gold' : 'primary'}`}
          >
            {actionLabel}
          </button>
          <button type="button" onClick={onClose} className="pixel-btn">
            Selesai
          </button>
        </div>
      </div>
    </Modal>
  );
}
