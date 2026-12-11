import { music } from '../../audio/music';
import { giftConfig } from '../../config/giftConfig';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';
import { HeartPixelIcon } from './PixelIcons';

export function CelebrationModal() {
  const closeModal = useGame((s) => s.closeModal);
  const openModal = useGame((s) => s.openModal);
  const openLaptop = useGame((s) => s.openLaptop);
  const soundOn = useGame((s) => s.soundOn);
  const restart = useGame((s) => s.restart);

  const startFeaturedMusic = () => {
    if (soundOn) music.playFeatured();
  };

  const handleExplore = () => {
    startFeaturedMusic();
    closeModal();
  };

  const handleReread = () => {
    startFeaturedMusic();
    openModal('letter');
  };

  const handleAlbum = () => {
    startFeaturedMusic();
    openLaptop('album');
  };

  const handleRestart = () => {
    if (soundOn) music.playGarden();
    restart();
  };

  return (
    <Modal width="md" onClose={handleExplore} ariaLabel={giftConfig.celebration.title}>
      <div className="text-center">
        <div className="mx-auto mb-3 inline-flex items-center gap-2 border-2 border-ink bg-[#3f5e36] px-3 py-1 font-silk text-[11px] text-[#fff8ec]">
          <HeartPixelIcon size={14} />
          <span>{giftConfig.celebration.kicker}</span>
        </div>

        <h2 className="font-pixel text-base sm:text-lg leading-relaxed text-ink">
          {giftConfig.celebration.title}
        </h2>

        <p className="mt-4 text-sm sm:text-base leading-relaxed text-ink">
          {giftConfig.celebration.text}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            data-autofocus
            onClick={handleExplore}
            className="pixel-btn primary sm:col-span-2"
          >
            {giftConfig.celebration.exploreLabel}
          </button>

          <button type="button" onClick={handleReread} className="pixel-btn">
            {giftConfig.celebration.rereadLabel}
          </button>

          <button type="button" onClick={handleAlbum} className="pixel-btn gold">
            {giftConfig.celebration.albumLabel}
          </button>

          <button type="button" onClick={handleRestart} className="pixel-btn ghost sm:col-span-2 text-ink-soft">
            {giftConfig.celebration.restartLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
