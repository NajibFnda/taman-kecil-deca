import { useEffect, useRef, useState } from 'react';
import { useViewportMode } from '../hooks/useViewportMode';
import { useGame } from '../state/gameStore';
import { GameEngine, type PromptProjection } from './engine';

interface WorldCanvasProps {
  engineRef: React.MutableRefObject<GameEngine | null>;
}

export function WorldCanvas({ engineRef }: WorldCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLButtonElement>(null);
  const lastResetRef = useRef<number>(-1);
  const [webglError, setWebglError] = useState<string | null>(null);

  const scene = useGame((s) => s.scene);
  const spawn = useGame((s) => s.spawn);
  const resetToken = useGame((s) => s.resetToken);
  const fading = useGame((s) => s.fading);
  const nearby = useGame((s) => s.nearby);
  const interact = useGame((s) => s.interact);
  const { isTouch } = useViewportMode();

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const onPromptPos = (p: PromptProjection | null) => {
      const btn = promptRef.current;
      if (!btn) return;
      if (!p || !p.visible) {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        return;
      }
      btn.style.opacity = '1';
      btn.style.pointerEvents = 'auto';
      btn.style.transform = `translate3d(${Math.round(p.x)}px, ${Math.round(p.y)}px, 0) translate(-50%, -100%)`;
    };

    try {
      const eng = new GameEngine(el, onPromptPos);
      engineRef.current = eng;
      setWebglError(null);
      return () => {
        eng.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglError('Browser atau perangkat ini belum mendukung WebGL untuk menampilkan taman 2.5D.');
    }
  }, [engineRef]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const isReset = lastResetRef.current !== -1 && resetToken !== lastResetRef.current;
    lastResetRef.current = resetToken;
    if (isReset || eng.getActiveScene() !== scene) {
      eng.mountPlayer(scene, spawn, true);
    }
  }, [scene, spawn, resetToken, engineRef]);

  if (webglError) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-parchment-deep p-6">
        <div className="pixel-panel max-w-md p-6 text-center">
          <p className="font-pixel text-xs text-terracotta mb-3">Taman 2.5D Tidak Bisa Dimuat</p>
          <p className="text-sm text-ink leading-relaxed">{webglError}</p>
          <p className="mt-3 text-xs text-ink-soft">
            Coba aktifkan akselerasi grafis di pengaturan browser, lalu muat ulang halaman.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden select-none">
      <div ref={hostRef} className="h-full w-full touch-none" />

      {/* Balon interaksi berekor melayang di atas objek terdekat */}
      <button
        ref={promptRef}
        type="button"
        disabled={!nearby}
        tabIndex={nearby ? 0 : -1}
        aria-hidden={!nearby}
        onClick={() => nearby && interact(nearby.id)}
        aria-label={nearby ? `${nearby.label} (tekan E)` : 'Interaksi'}
        style={{ opacity: 0, pointerEvents: 'none', left: 0, top: 0 }}
        className="hud-prompt fixed z-20 flex min-h-[44px] items-center gap-1.5 rounded-[3px] border-[2.5px] border-ink bg-parchment px-3 py-2 font-read text-xs sm:text-[13px] font-bold text-ink shadow-[inset_0_0_0_2px_#ede3ce,3px_3px_0_#2b2118] transition-opacity duration-100 hover:bg-[#fffdf7] active:translate-y-0.5"
      >
        {!isTouch && (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border-2 border-ink bg-parchment-deep font-pixel text-[9px] text-ink">
            E
          </span>
        )}
        <span className="whitespace-nowrap">{nearby?.label ?? ''}</span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1 rotate-45 border-b-2 border-r-2 border-ink bg-parchment"
        />
      </button>

      {/* Transisi halus masuk/keluar rumah */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-30 bg-ink transition-opacity duration-350 ${
          fading ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
