import { giftConfig } from '../../config/giftConfig';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';
import { EnvelopeIcon } from './PixelIcons';

export function ClueModal() {
  const saveClue = useGame((s) => s.saveClue);
  const closeModal = useGame((s) => s.closeModal);
  const step = useGame((s) => s.step);

  return (
    <Modal
      width="md"
      onClose={closeModal}
      title={
        <span className="inline-flex items-center gap-2.5">
          <EnvelopeIcon size={22} />
          <span>{giftConfig.clueLetter.title}</span>
        </span>
      }
    >
      <div className="paper-lines rounded-[2px] border-2 border-ink/25 p-5 font-read text-sm sm:text-base leading-8 text-ink">
        {giftConfig.clueLetter.paragraphs.map((p, i) => (
          <p key={i} className={i > 0 ? 'mt-4' : ''}>
            {p}
          </p>
        ))}
        <p className="mt-4 text-right font-semibold italic text-terracotta">
          {giftConfig.clueLetter.signature}
        </p>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          data-autofocus
          onClick={step === 1 ? saveClue : closeModal}
          className="pixel-btn primary"
        >
          {step === 1 ? giftConfig.clueLetter.buttonLabel : 'Tutup Petunjuk'}
        </button>
      </div>
    </Modal>
  );
}
