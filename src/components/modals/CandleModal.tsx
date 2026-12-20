import { useEffect, useRef, useState } from 'react';
import { music } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { giftConfig } from '../../config/giftConfig';
import { drawPoseImage, getCachedPoseImage, loadPoseImage, type PoseAssetSpec } from '../../game/spriteAssets';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vrot: number;
}

const STARS: [number, number, number, boolean][] = [
  [8, 12, 0, true], [18, 28, 0.4, false], [26, 9, 1.1, false], [37, 22, 0.7, true], [48, 10, 1.5, false],
  [61, 18, 0.3, false], [74, 11, 1.3, true], [86, 24, 0.9, false], [92, 14, 0.2, false], [12, 58, 1.2, true],
  [85, 58, 0.6, true], [72, 76, 1.4, false], [22, 78, 0.8, false], [55, 86, 0.5, false], [14, 38, 0.9, false],
  [88, 40, 1.1, false],
];

const CONFETTI_COLORS = ['#e8b04a', '#f4b8c1', '#b5452f', '#a9c49a', '#faf6ee', '#76b9e8'];

export function CandleModal() {
  const blowCandles = useGame((s) => s.blowCandles);
  const openModal = useGame((s) => s.openModal);
  const soundOn = useGame((s) => s.soundOn);
  const playerOutfit = useGame((s) => s.playerOutfit);
  const wearCrown = useGame((s) => s.wearCrown);

  const [blown, setBlown] = useState(false);
  const confettiRef = useRef<HTMLCanvasElement>(null);
  const avatarCanvasRef = useRef<HTMLCanvasElement>(null);

  const avatarSrc = blown ? '/sprites/poses/default-laugh.png' : '/sprites/poses/default-wish.png';

  useEffect(() => {
    let active = true;
    const c = avatarCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const spec: PoseAssetSpec = {
      url: avatarSrc,
      recolor: playerOutfit === 'default' ? undefined : playerOutfit,
      crown: wearCrown,
    };
    const paint = (img: HTMLImageElement) => {
      if (!active) return;
      ctx.clearRect(0, 0, c.width, c.height);
      drawPoseImage(ctx, img, spec, 0, 14, c.width, c.height - 14);
    };
    const cached = getCachedPoseImage(avatarSrc);
    if (cached) {
      paint(cached);
    } else {
      void loadPoseImage(avatarSrc).then((img) => {
        if (img) paint(img);
      });
    }
    return () => {
      active = false;
    };
  }, [avatarSrc, playerOutfit, wearCrown]);

  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const handleBlow = () => {
    if (blown) return;
    setBlown(true);
    sfx.blow();
    sfx.confetti();
    if (soundOn) music.playBirthday();
    blowCandles();
  };

  useEffect(() => {
    if (!blown || reducedMotion) return;
    const canvas = confettiRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const cx = canvas.width / 2;
    const cy = canvas.height * 0.48;
    const pieces: ConfettiPiece[] = Array.from({ length: 90 }, () => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 8.5;
      return {
        x: cx + (Math.random() - 0.5) * 80,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 4.5,
        size: 6 + Math.floor(Math.random() * 6),
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
      };
    });

    let raf = 0;
    let frames = 0;
    const tick = () => {
      frames += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.99;
        p.rot += p.vrot;
        if (p.y < canvas.height + 24) {
          alive += 1;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
        }
      }
      if (alive > 0 && frames < 240) raf = window.requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [blown, reducedMotion]);

  const candlePositions = [46, 62, 78, 94, 110];

  return (
    <Modal width="md" variant="bare" backdrop="night" ariaLabel={giftConfig.candle.title}>
      <canvas
        ref={confettiRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      />

      {/* Bingkai langit malam berbintang (terinspirasi frame_03) */}
      <div className="relative overflow-hidden rounded-[3px] border-[3px] border-parchment bg-[#15121d] px-5 py-7 sm:px-8 sm:py-8 text-center text-parchment shadow-[6px_6px_0_#0b090f]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {STARS.map(([x, y, delay, cross], i) =>
            cross ? (
              <svg
                key={i}
                width="10"
                height="10"
                viewBox="0 0 10 10"
                style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }}
                className="anim-twinkle absolute"
              >
                <rect x="4" y="1" width="2" height="8" fill="#f7e7b4" />
                <rect x="1" y="4" width="8" height="2" fill="#f7e7b4" />
              </svg>
            ) : (
              <span
                key={i}
                style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }}
                className="anim-twinkle absolute block h-1 w-1 bg-[#f7e7b4]"
              />
            ),
          )}
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <p className="font-silk text-[10px] tracking-widest text-gold uppercase">
            Satu hal kecil lagi
          </p>

          {!blown ? (
            <h2 className="mt-2 font-pixel text-sm sm:text-base leading-loose">
              <span className="block text-[#fffaf0]">Pejamkan mata.</span>
              <span className="block text-gold">Buat sebuah harapan.</span>
            </h2>
          ) : (
            <h2 className="mt-2 font-pixel text-sm sm:text-base leading-loose text-gold">
              {giftConfig.candle.afterText}
            </h2>
          )}

          {/* Avatar chibi Deca berhijab & kue ulang tahun */}
          <div className="relative my-4 flex flex-col items-center justify-center">
            <canvas
              ref={avatarCanvasRef}
              width={208}
              height={288}
              role="img"
              aria-label={
                blown
                  ? `${giftConfig.recipientName} tersenyum setelah meniup lilin`
                  : `${giftConfig.recipientName} memejamkan mata membuat harapan`
              }
              className="-mb-2 h-32 w-[92px] sm:h-36 sm:w-[104px] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            />
            <svg
              width="240"
              height="190"
              viewBox="0 0 160 132"
              shapeRendering="crispEdges"
              role="img"
              aria-label={blown ? 'Kue ulang tahun dengan lilin yang baru ditiup' : 'Kue ulang tahun dengan lima lilin menyala'}
              className="pixelated h-36 w-48 sm:h-44 sm:w-56"
            >
              <rect x="18" y="114" width="124" height="8" fill="#d7e0ef" />
              <rect x="14" y="112" width="132" height="4" fill="#ffffff" />
              <rect x="24" y="122" width="112" height="4" fill="#9fb0c9" />

              {/* Lapisan kue stroberi lembut */}
              <rect x="28" y="80" width="104" height="32" fill="#e98aa8" />
              <rect x="28" y="80" width="104" height="6" fill="#fffaf0" />
              <rect x="34" y="86" width="10" height="8" fill="#fffaf0" />
              <rect x="58" y="86" width="12" height="10" fill="#fffaf0" />
              <rect x="88" y="86" width="10" height="7" fill="#fffaf0" />
              <rect x="112" y="86" width="12" height="9" fill="#fffaf0" />
              <rect x="28" y="100" width="104" height="5" fill="#d16c8d" />

              <rect x="40" y="54" width="80" height="26" fill="#faf6ee" />
              <rect x="40" y="54" width="80" height="6" fill="#f4b8c8" />
              <rect x="48" y="60" width="8" height="6" fill="#f4b8c8" />
              <rect x="74" y="60" width="12" height="8" fill="#f4b8c8" />
              <rect x="102" y="60" width="10" height="6" fill="#f4b8c8" />
              <rect x="40" y="75" width="80" height="5" fill="#e2d7c2" />

              {/* Stroberi di atas kue */}
              {[36, 52, 102, 118].map((sx) => (
                <g key={sx}>
                  <rect x={sx} y={sx === 36 || sx === 118 ? 72 : 47} width="7" height="7" fill="#c93b4b" />
                  <rect x={sx + 2} y={sx === 36 || sx === 118 ? 70 : 45} width="3" height="2" fill="#5c9a45" />
                </g>
              ))}

              {/* 5 Lilin */}
              {candlePositions.map((cx, idx) => (
                <g key={cx}>
                  <rect x={cx} y="30" width="6" height="24" fill={idx % 2 ? '#e8b04a' : '#d5d2f0'} />
                  <rect x={cx} y="36" width="6" height="3" fill="#fff8ec" />
                  <rect x={cx} y="44" width="6" height="3" fill="#fff8ec" />
                  <rect x={cx + 2} y="26" width="2" height="4" fill="#2b2118" />
                  {!blown ? (
                    <g className="anim-flicker" style={{ animationDelay: `${idx * 0.11}s` }}>
                      <rect x={cx} y="14" width="6" height="12" fill="#f28b30" />
                      <rect x={cx + 1} y="10" width="4" height="6" fill="#f7c954" />
                      <rect x={cx + 2} y="18" width="2" height="6" fill="#fff8ec" />
                    </g>
                  ) : (
                    <g style={{ animation: reducedMotion ? 'none' : 'rise 1.4s ease-out forwards' }}>
                      <rect x={cx + 1} y="16" width="4" height="4" fill="#d9d4e3" opacity="0.7" />
                      <rect x={cx + 3} y="8" width="4" height="4" fill="#d9d4e3" opacity="0.45" />
                    </g>
                  )}
                </g>
              ))}
            </svg>
          </div>

          <p className="max-w-sm text-xs sm:text-sm leading-relaxed text-parchment/90">
            {blown
              ? 'Semua bab sudah terbuka. Saatnya merayakan hari spesialmu.'
              : 'Semoga yang kamu simpan di dalam hati menemukan jalannya untuk menjadi nyata.'}
          </p>

          <div className="mt-5 flex flex-col items-center gap-2.5" aria-live="polite">
            {!blown ? (
              <>
                <button type="button" data-autofocus onClick={handleBlow} className="pixel-btn px-6">
                  {giftConfig.candle.buttonLabel}
                </button>
                <p className="text-[11px] text-parchment/75">
                  Cukup sentuh tombolnya. Harapanmu tetap rahasia.
                </p>
              </>
            ) : (
              <button
                type="button"
                data-autofocus
                onClick={() => openModal('celebration')}
                className="pixel-btn primary px-6"
              >
                Buka Perayaan
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
