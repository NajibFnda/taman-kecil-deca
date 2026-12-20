import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { giftConfig } from '../../config/giftConfig';
import { portraitDataUrl } from '../../game/pixelSprites';
import { useGame } from '../../state/gameStore';

export function DialogueBox() {
  const dialogue = useGame((s) => s.dialogue);
  const setDialogue = useGame((s) => s.setDialogue);
  const playerOutfit = useGame((s) => s.playerOutfit);

  const [lineIdx, setLineIdx] = useState(0);
  const [shown, setShown] = useState(0);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | null>(null);

  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const portraitSrc = useMemo(() => {
    if (!dialogue) return '';
    const p = dialogue.portrait;
    if (p === 'player' || p === 'partner' || p === 'child') {
      const base = p === 'player' ? 'deca' : p === 'partner' ? 'nanda' : 'naca';
      if (playerOutfit === 'pink') return `/sprites/portraits/${base}-pink.png`;
      if (playerOutfit === 'ivory') return `/sprites/portraits/${base}-ivory.png`;
    }
    const customUrl = giftConfig.characters.portraits?.[p];
    if (customUrl) return customUrl;
    if (p === 'cat' || p === 'child' || p === 'asep' || p === 'ucup') return '';
    const pal = giftConfig.characters[p];
    return portraitDataUrl(pal, 6, 'smile');
  }, [dialogue, playerOutfit]);

  useEffect(() => {
    setLineIdx(0);
    setShown(0);
  }, [dialogue]);

  const currentLine = dialogue?.lines[lineIdx] ?? '';
  const fullyShown = shown >= currentLine.length;
  const isLast = dialogue ? lineIdx >= dialogue.lines.length - 1 : true;

  // Efek mesin ketik hangat
  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (!dialogue) return;
    if (reducedMotion) {
      setShown(currentLine.length);
      return;
    }
    setShown(0);
    let i = 0;
    timerRef.current = window.setInterval(() => {
      i += 1;
      setShown(i);
      if (i % 3 === 1 && currentLine[i - 1] !== ' ') sfx.talk();
      if (i >= currentLine.length && timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }, 26);
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [dialogue, lineIdx, currentLine, reducedMotion]);

  const advance = () => {
    if (!dialogue) return;
    if (!fullyShown) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setShown(currentLine.length);
      return;
    }
    if (!isLast) {
      sfx.click();
      setLineIdx((v) => v + 1);
      return;
    }
    if (dialogue.action) {
      const fn = dialogue.action.run;
      setDialogue(null);
      fn();
    } else {
      sfx.close();
      setDialogue(null);
    }
  };

  useEffect(() => {
    if (!dialogue) return;
    nextBtnRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        sfx.close();
        setDialogue(null);
      } else if (e.key === 'Enter' || e.key === ' ' || e.code === 'KeyE') {
        // Biarkan tombol yang difokus menangani klik Enter/Space sendiri agar tidak ganda
        if (document.activeElement === nextBtnRef.current && (e.key === 'Enter' || e.key === ' ')) return;
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!dialogue) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 sm:p-5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Dialog dengan ${dialogue.speaker}`}
        className="pixel-panel anim-pop w-full max-w-2xl p-4 sm:p-5"
      >
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="shrink-0 rounded-[2px] border-[2.5px] border-ink bg-parchment-deep p-1">
            <img
              src={portraitSrc}
              alt={`Potret ${dialogue.speaker}`}
              width={64}
              height={64}
              className="h-15 w-15 sm:h-16 sm:w-16 object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-block rounded-[2px] border-2 border-ink bg-gold px-2.5 py-0.5 font-pixel text-[10px] text-ink">
                {dialogue.speaker}
              </span>
              <span className="font-silk text-xs text-ink-soft">
                {lineIdx + 1}/{dialogue.lines.length}
              </span>
            </div>

            <p className="min-h-[3.5rem] text-sm sm:text-base leading-relaxed text-ink" aria-live="polite">
              {currentLine.slice(0, shown)}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              sfx.close();
              setDialogue(null);
            }}
            className="pixel-btn ghost text-[10px]"
          >
            Tutup
          </button>
          {isLast && fullyShown && dialogue.secondaryAction && (
            <button
              type="button"
              onClick={() => {
                const fn = dialogue.secondaryAction!.run;
                setDialogue(null);
                fn();
              }}
              className="pixel-btn text-[10px]"
            >
              {dialogue.secondaryAction.label}
            </button>
          )}
          <button
            ref={nextBtnRef}
            type="button"
            onClick={advance}
            className={`pixel-btn ${isLast && dialogue.action ? 'primary' : 'gold'}`}
          >
            {!fullyShown
              ? 'Tampilkan Semua'
              : !isLast
                ? 'Lanjut'
                : dialogue.action
                  ? dialogue.action.label
                  : 'Selesai'}
          </button>
        </div>
      </div>
    </div>
  );
}
