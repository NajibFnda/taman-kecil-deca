import { giftConfig } from '../../config/giftConfig';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';
import { LetterContent } from './LetterContent';
import { EnvelopeIcon } from './PixelIcons';

interface LetterModalProps {
  isVisitor?: boolean;
  onRequestUnlock?: () => void;
}

export function LetterModal({ isVisitor = false, onRequestUnlock }: LetterModalProps) {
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
      {isVisitor && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-2 border-ink/30 bg-gold/25 px-3 py-2 text-xs text-ink">
          <span>Mode Tamu: Surat pribadi hanya terbuka jika masuk dengan sandi.</span>
          {onRequestUnlock && (
            <button
              type="button"
              onClick={() => {
                closeModal();
                onRequestUnlock();
              }}
              className="pixel-btn !min-h-[32px] !px-2.5 text-[10px]"
            >
              Masukkan Sandi
            </button>
          )}
        </div>
      )}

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
