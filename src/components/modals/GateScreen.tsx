import { useCallback, useEffect, useState } from 'react';
import { initAudio, sfx } from '../../audio/sfx';
import { giftConfig } from '../../config/giftConfig';
import { enterVisitorMode, submitGatePin, type GateRole } from '../../lib/activityClient';
import { useGame } from '../../state/gameStore';
import { HeartPixelIcon } from './PixelIcons';

interface GateScreenProps {
  onUnlocked: (role: GateRole) => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

export function GateScreen({ onUnlocked }: GateScreenProps) {
  const playerOutfit = useGame((s) => s.playerOutfit);
  const decaPortraitSrc =
    playerOutfit === 'pink'
      ? '/sprites/portraits/deca-pink.png'
      : playerOutfit === 'ivory'
        ? '/sprites/portraits/deca-ivory.png'
        : '/sprites/portraits/deca.png';
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verify = useCallback(
    async (code: string) => {
      if (busy || !code) return;
      setBusy(true);
      setError(null);
      const res = await submitGatePin(code);
      setBusy(false);
      if (res.ok && res.role) {
        initAudio();
        sfx.chime();
        onUnlocked(res.role);
      } else {
        sfx.locked();
        setError(res.error || 'Sandi belum cocok.');
        setPin('');
      }
    },
    [busy, onUnlocked],
  );

  const pressDigit = useCallback(
    (d: string) => {
      if (busy) return;
      initAudio();
      sfx.click();
      setError(null);
      if (d === 'C') {
        setPin('');
        return;
      }
      if (d === '⌫') {
        setPin((p) => p.slice(0, -1));
        return;
      }
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + d;
        if (next.length === 4) {
          window.setTimeout(() => void verify(next), 120);
        }
        return next;
      });
    },
    [busy, verify],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (busy) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        pressDigit('⌫');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        pressDigit('C');
      } else if (e.key === 'Enter' && pin.length > 0) {
        e.preventDefault();
        void verify(pin);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, pin, pressDigit, verify]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gerbang Sandi Taman Kecil"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1612]/80 p-4 backdrop-blur-[2px]"
    >
      <div className="pixel-panel anim-pop w-full max-w-sm p-5 sm:p-6 text-center">
        <div className="mx-auto mb-3 inline-flex items-center gap-2 border-2 border-ink bg-parchment-deep px-3 py-1 font-silk text-[11px] text-ink">
          <HeartPixelIcon size={14} />
          <span>Pintu Rahasia</span>
        </div>

        <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-[3px] border-[2.5px] border-ink bg-parchment-deep p-1.5 shadow-[2px_2px_0_#2b2118]">
          <img
            src={decaPortraitSrc}
            alt={giftConfig.recipientName}
            width={72}
            height={72}
            className="h-full w-full object-contain"
          />
        </div>

        <h1 className="font-pixel text-sm sm:text-base leading-relaxed text-ink">
          {giftConfig.siteTitle}
        </h1>
        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-ink-soft">
          Masukkan 4 angka tanggal spesial kita untuk masuk ke taman.
        </p>

        {/* Indikator 4 digit PIN */}
        <div
          aria-label={`Sandi terisi ${pin.length} dari 4 angka`}
          className="mt-4 flex items-center justify-center gap-2.5"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`flex h-12 w-12 items-center justify-center rounded-[2px] border-[2.5px] border-ink font-pixel text-lg transition-colors ${
                  filled
                    ? 'bg-gold text-ink shadow-[2px_2px_0_#2b2118]'
                    : 'bg-[#fffdf8] text-ink-soft/40'
                }`}
              >
                {filled ? '●' : '·'}
              </div>
            );
          })}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-[2px] border-2 border-terracotta/50 bg-terracotta/15 px-3 py-1.5 text-xs font-medium text-terracotta-dark"
          >
            {error}
          </p>
        )}

        {busy && (
          <p role="status" className="mt-3 font-silk text-xs text-ink-soft">
            Membuka pintu taman...
          </p>
        )}

        {/* Keypad angka piksel ramah HP & desktop */}
        <div className="mx-auto mt-4 grid max-w-[244px] grid-cols-3 gap-2">
          {KEYS.map((k) => {
            const isAction = k === 'C' || k === '⌫';
            return (
              <button
                key={k}
                type="button"
                disabled={busy}
                onClick={() => pressDigit(k)}
                aria-label={k === 'C' ? 'Hapus semua' : k === '⌫' ? 'Hapus satu angka' : `Angka ${k}`}
                className={`pixel-btn !min-h-[48px] !px-0 font-pixel text-sm ${
                  isAction ? 'ghost !text-xs text-ink-soft' : ''
                }`}
              >
                {k}
              </button>
            );
          })}
        </div>

        {/* Mode Tamu: masuk tanpa sandi dengan konten demo aman */}
        <div className="mt-4 border-t-2 border-ink/15 pt-3.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              initAudio();
              sfx.click();
              void enterVisitorMode();
              onUnlocked('visitor');
            }}
            className="pixel-btn w-full !min-h-[42px] text-[10px]"
          >
            Masuk sebagai Tamu (Tanpa Sandi)
          </button>
          <p className="mt-1.5 text-[11px] leading-snug text-ink-soft">
            Bisa keliling taman &amp; main mini-game, tanpa membuka kenangan pribadi.
          </p>
        </div>
      </div>
    </div>
  );
}
