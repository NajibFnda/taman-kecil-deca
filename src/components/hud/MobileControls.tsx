import { useEffect, useRef, useState } from 'react';
import { useViewportMode } from '../../hooks/useViewportMode';
import { useGame } from '../../state/gameStore';

interface MobileControlsProps {
  onMove: (x: number, y: number) => void;
  onInteract: () => void;
}

export function MobileControls({ onMove, onInteract }: MobileControlsProps) {
  const started = useGame((s) => s.started);
  const modal = useGame((s) => s.modal);
  const dialogue = useGame((s) => s.dialogue);
  const nearby = useGame((s) => s.nearby);

  const { isTouch, isShortLandscape } = useViewportMode();
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement>(null);
  const activePointer = useRef<number | null>(null);

  // Reset joystick saat modal atau dialog terbuka
  useEffect(() => {
    if (modal || dialogue) {
      activePointer.current = null;
      setKnob({ x: 0, y: 0 });
      onMove(0, 0);
    }
  }, [modal, dialogue, onMove]);

  if (!isTouch || !started || modal || dialogue) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const r = pad.getBoundingClientRect();
    const maxR = r.width * 0.36;
    const dx = clientX - (r.left + r.width / 2);
    const dy = clientY - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 2 ? Math.sin(ang) * clamped : 0;
    setKnob({ x: kx, y: ky });
    onMove(kx / maxR, ky / maxR);
  };

  const release = () => {
    activePointer.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {/* Virtual thumbstick kiri bawah (lebih ramping saat HP landscape agar pandangan luas) */}
      <div
        ref={padRef}
        role="group"
        aria-label="Kendali arah"
        onPointerDown={(e) => {
          activePointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointer.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointer.current === e.pointerId) release();
        }}
        onPointerCancel={release}
        className={`pointer-events-auto relative flex touch-none items-center justify-center rounded-full border-ink bg-parchment/75 ${
          isShortLandscape
            ? 'h-[80px] w-[80px] border-2 shadow-[2px_2px_0_#2b2118]'
            : 'h-24 w-24 border-[2.5px] shadow-[3px_3px_0_#2b2118]'
        }`}
      >
        <span aria-hidden="true" className={`absolute font-pixel text-ink-soft ${isShortLandscape ? 'top-1 text-[7px]' : 'top-1.5 text-[8px]'}`}>▲</span>
        <span aria-hidden="true" className={`absolute font-pixel text-ink-soft ${isShortLandscape ? 'bottom-1 text-[7px]' : 'bottom-1.5 text-[8px]'}`}>▼</span>
        <span aria-hidden="true" className={`absolute font-pixel text-ink-soft ${isShortLandscape ? 'left-1.5 text-[7px]' : 'left-2 text-[8px]'}`}>◀</span>
        <span aria-hidden="true" className={`absolute font-pixel text-ink-soft ${isShortLandscape ? 'right-1.5 text-[7px]' : 'right-2 text-[8px]'}`}>▶</span>

        <div
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
          className={`rounded-full border-ink bg-gold ${
            isShortLandscape
              ? 'h-8 w-8 border-2 shadow-[1.5px_1.5px_0_#2b2118]'
              : 'h-9 w-9 border-[2.5px] shadow-[2px_2px_0_#2b2118]'
          }`}
        />
      </div>

      {/* Tombol INTERAKSI kanan bawah (kompak & nyaman jempol kanan, min-h 44px) */}
      <button
        type="button"
        disabled={!nearby}
        onClick={onInteract}
        aria-label={nearby ? nearby.label : 'Interaksi (dekati objek dulu)'}
        className={`pointer-events-auto pixel-btn flex-col gap-0.5 ${
          isShortLandscape
            ? '!min-h-[44px] min-w-[92px] max-w-[144px] !border-2 !px-3 !py-1 !shadow-[inset_0_0_0_1.5px_rgba(255,248,236,0.2),2px_2px_0_#2b2118]'
            : '!min-h-[48px] min-w-[100px] max-w-[156px] !px-3.5 !py-1.5'
        } ${nearby ? 'primary' : 'opacity-60'}`}
      >
        <span className={`font-pixel leading-tight ${isShortLandscape ? 'text-[8.5px]' : 'text-[9.5px]'}`}>
          INTERAKSI
        </span>
        {nearby && (
          <span className="max-w-[122px] truncate font-silk text-[9px] font-normal leading-tight opacity-95">
            {nearby.label}
          </span>
        )}
      </button>
    </div>
  );
}
