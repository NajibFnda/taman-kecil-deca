import { useEffect, useRef, useState } from 'react';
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

  const [isTouch, setIsTouch] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement>(null);
  const activePointer = useRef<number | null>(null);

  useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches;
      const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsTouch(Boolean(coarse || touch));
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Reset joystick saat modal terbuka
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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* Virtual thumbstick kiri bawah */}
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
        className="pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-[3px] border-ink bg-parchment/75 shadow-[3px_3px_0_#2b2118]"
      >
        <span aria-hidden="true" className="absolute top-2 font-pixel text-[9px] text-ink-soft">▲</span>
        <span aria-hidden="true" className="absolute bottom-2 font-pixel text-[9px] text-ink-soft">▼</span>
        <span aria-hidden="true" className="absolute left-2.5 font-pixel text-[9px] text-ink-soft">◀</span>
        <span aria-hidden="true" className="absolute right-2.5 font-pixel text-[9px] text-ink-soft">▶</span>

        <div
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
          className="h-11 w-11 rounded-full border-[3px] border-ink bg-gold shadow-[2px_2px_0_#2b2118]"
        />
      </div>

      {/* Tombol INTERAKSI kanan bawah */}
      <button
        type="button"
        disabled={!nearby}
        onClick={onInteract}
        aria-label={nearby ? nearby.label : 'Interaksi (dekati objek dulu)'}
        className={`pointer-events-auto pixel-btn min-h-[56px] min-w-[116px] flex-col gap-0.5 px-4 ${
          nearby ? 'primary' : 'opacity-65'
        }`}
      >
        <span className="font-pixel text-[10px]">INTERAKSI</span>
        {nearby && (
          <span className="max-w-[130px] truncate font-silk text-[10px] font-normal opacity-95">
            {nearby.label}
          </span>
        )}
      </button>
    </div>
  );
}
