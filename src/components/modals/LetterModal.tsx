import { giftConfig } from '../../config/giftConfig';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';
import { LetterContent } from './LetterContent';
import { EnvelopeIcon } from './PixelIcons';

export function LetterModal() {
  const completed = useGame((s) => s.completed);
  const finishLetter = useGame((s) => s.finishLetter);
  const closeModal = useGame((s) => s.closeModal);

  return (
    <Modal
      width="lg"
      onClose={closeModal}
      title={
        <span className="inline-flex items-center gap-2.5">
          <EnvelopeIcon size={22} />
          <span>{giftConfig.birthdayLetter.title}</span>
        </span>
      }
    >
      <div className="max-h-[60dvh] overflow-y-auto scroll-pixel pr-1">
        <LetterContent />
      </div>

      <div className="mt-5 flex justify-end">
        <button type="button" data-autofocus onClick={finishLetter} className="pixel-btn primary">
          {completed ? giftConfig.birthdayLetter.closeLabel : giftConfig.birthdayLetter.continueLabel}
        </button>
      </div>
    </Modal>
  );
}
