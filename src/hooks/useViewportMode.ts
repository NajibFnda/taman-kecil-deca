import { useEffect, useState } from 'react';

export interface ViewportMode {
  width: number;
  height: number;
  isTouch: boolean;
  /** Layar HP miring (lebar > tinggi dengan tinggi <= 540px). */
  isShortLandscape: boolean;
  /** Layar HP tegak (lebar < 640px). */
  isPhonePortrait: boolean;
  /** Mode HUD ringkas untuk HP portrait, HP landscape, dan layar sempit. */
  isCompactHud: boolean;
}

function readViewport(): ViewportMode {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      isTouch: false,
      isShortLandscape: false,
      isPhonePortrait: false,
      isCompactHud: false,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const touch = coarse || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isShortLandscape = width > height && height <= 540;
  const isPhonePortrait = width < 640 && height >= width;
  const isCompactHud = width < 768 || isShortLandscape || (touch && height <= 600);
  return { width, height, isTouch: touch, isShortLandscape, isPhonePortrait, isCompactHud };
}

export function useViewportMode(): ViewportMode {
  const [mode, setMode] = useState<ViewportMode>(readViewport);

  useEffect(() => {
    const update = () => {
      const next = readViewport();
      setMode((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.isTouch === next.isTouch &&
        prev.isShortLandscape === next.isShortLandscape &&
        prev.isPhonePortrait === next.isPhonePortrait &&
        prev.isCompactHud === next.isCompactHud
          ? prev
          : next,
      );
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return mode;
}
