import { giftConfig } from '../../config/giftConfig';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';
import { PadlockIcon } from './PixelIcons';

export function LockedDoorModal() {
  const seeLockedHint = useGame((s) => s.seeLockedHint);
  const closeModal = useGame((s) => s.closeModal);

  return (
    <Modal width="sm" onClose={closeModal} ariaLabel={giftConfig.lockedDoor.title}>
      <div className="flex flex-col items-center py-1 text-center">
        <div className="mb-4 rounded-[2px] border-[3px] border-ink bg-[#3b2c22] p-3 shadow-[3px_3px_0_#2b2118]">
          <PadlockIcon size={46} />
        </div>
        <p className="font-silk text-[10px] tracking-wide text-ink-soft uppercase">
          Sebuah pintu, sebuah rahasia
        </p>
        <h2 className="mt-1.5 font-pixel text-base sm:text-lg text-terracotta-dark">
          {giftConfig.lockedDoor.title}
        </h2>
        <p className="mt-3 text-sm text-ink leading-relaxed">
          {giftConfig.lockedDoor.text}
        </p>
        <div className="mt-6 flex w-full flex-col items-center gap-2">
          <button type="button" data-autofocus onClick={seeLockedHint} className="pixel-btn gold px-5">
            {giftConfig.lockedDoor.buttonLabel}
          </button>
          <button type="button" onClick={closeModal} className="pixel-btn ghost text-[10px] text-ink-soft">
            Kembali menjelajah
          </button>
        </div>
      </div>
    </Modal>
  );
}
