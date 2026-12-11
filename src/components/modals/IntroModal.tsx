import { music } from '../../audio/music';
import { initAudio, setSfxEnabled, sfx } from '../../audio/sfx';
import { giftConfig } from '../../config/giftConfig';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';
import { HeartPixelIcon } from './PixelIcons';

export function IntroModal() {
  const step = useGame((s) => s.step);
  const completed = useGame((s) => s.completed);
  const soundOn = useGame((s) => s.soundOn);
  const start = useGame((s) => s.start);

  const handleStart = () => {
    initAudio();
    setSfxEnabled(soundOn);
    sfx.chime();
    if (soundOn) {
      if (completed && music.songs.some((s) => Boolean(s.src))) {
        music.playFeatured();
      } else {
        music.playGarden();
      }
    }
    start();
  };

  return (
    <Modal width="md" backdrop="dim" ariaLabel={giftConfig.siteTitle}>
      <div className="text-center">
        <div className="mx-auto mb-3 inline-flex items-center gap-2 border-2 border-ink bg-parchment-deep px-3 py-1 font-silk text-xs text-ink">
          <HeartPixelIcon size={14} />
          <span>{giftConfig.occasion}</span>
        </div>

        <h1 className="font-pixel text-lg sm:text-2xl leading-relaxed text-ink">
          {giftConfig.intro.title}
        </h1>
        <p className="mt-1 font-silk text-xs text-terracotta">
          untuk {giftConfig.recipientName}
        </p>

        <p className="mt-5 text-sm sm:text-base leading-relaxed text-ink">
          {giftConfig.intro.greeting}
        </p>

        <p className="mt-3 text-xs font-semibold text-ink-soft italic">
          {giftConfig.intro.signature}
        </p>

        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            data-autofocus
            onClick={handleStart}
            className="pixel-btn primary w-full sm:w-auto px-6"
          >
            {step > 1 ? giftConfig.intro.continueLabel : giftConfig.intro.startLabel}
          </button>
          <p className="text-xs text-ink-soft">
            Pakai tombol WASD / Panah atau klik tanah untuk berjalan, lalu tekan E untuk interaksi.
          </p>
        </div>
      </div>
    </Modal>
  );
}
