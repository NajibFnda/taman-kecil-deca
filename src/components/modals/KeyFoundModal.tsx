import { giftConfig } from '../../config/giftConfig';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';
import { GoldenKeyIcon } from './PixelIcons';

export function KeyFoundModal() {
  const keepKey = useGame((s) => s.keepKey);

  return (
    <Modal width="sm" onClose={keepKey} ariaLabel={giftConfig.keyFound.title}>
      <div className="flex flex-col items-center text-center">
        <div className="mb-3 rounded-[2px] border-[3px] border-ink bg-gold/25 p-3 shadow-[3px_3px_0_#2b2118]">
          <GoldenKeyIcon size={56} className="anim-bob" />
        </div>
        <h2 className="font-pixel text-sm sm:text-base leading-relaxed text-ink">
          {giftConfig.keyFound.title}
        </h2>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-ink">
          {giftConfig.keyFound.text}
        </p>
        <div className="mt-6 flex w-full justify-center">
          <button type="button" data-autofocus onClick={keepKey} className="pixel-btn primary">
            {giftConfig.keyFound.buttonLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
