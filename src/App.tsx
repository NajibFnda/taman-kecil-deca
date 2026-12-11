import { useCallback, useEffect, useRef } from 'react';
import { setSfxEnabled } from './audio/sfx';
import { FishingApp } from './components/apps/FishingApp';
import { PhotoboothApp } from './components/apps/PhotoboothApp';
import { RetroLaptopOS } from './components/apps/RetroLaptopOS';
import { TetrisArcade } from './components/apps/TetrisArcade';
import { EmoteBar } from './components/hud/EmoteBar';
import { LyricsBar } from './components/hud/LyricsBar';
import { MobileControls } from './components/hud/MobileControls';
import { QuestTracker } from './components/hud/QuestTracker';
import { TopControls } from './components/hud/TopControls';
import { CandleModal } from './components/modals/CandleModal';
import { CelebrationModal } from './components/modals/CelebrationModal';
import { ClueModal } from './components/modals/ClueModal';
import { DialogueBox } from './components/modals/DialogueBox';
import { HelpModal } from './components/modals/HelpModal';
import { IntroModal } from './components/modals/IntroModal';
import { KeyFoundModal } from './components/modals/KeyFoundModal';
import { LetterModal } from './components/modals/LetterModal';
import { LockedDoorModal } from './components/modals/LockedDoorModal';
import { giftConfig } from './config/giftConfig';
import type { GameEngine } from './game/engine';
import { WorldCanvas } from './game/WorldCanvas';
import { useGame } from './state/gameStore';

export function App() {
  const engineRef = useRef<GameEngine | null>(null);
  const modal = useGame((s) => s.modal);
  const closeModal = useGame((s) => s.closeModal);
  const toast = useGame((s) => s.toast);
  const soundOn = useGame((s) => s.soundOn);

  useEffect(() => {
    document.title = giftConfig.siteTitle;
  }, []);

  useEffect(() => {
    setSfxEnabled(soundOn);
  }, [soundOn]);

  const handleMobileMove = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystick(x, y);
  }, []);

  const handleMobileInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      {modal !== 'intro' && <h1 className="sr-only">{giftConfig.siteTitle}</h1>}

      {/* Dunia 2.5D Three.js */}
      <WorldCanvas engineRef={engineRef} />

      {/* HUD Atas: Pelacak Petualangan & Tombol Aksi Cepat */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <QuestTracker />
        <TopControls />
      </header>

      {/* Emote Cepat (1-4) untuk Deca & balasan otomatis Nanda */}
      <EmoteBar />

      {/* Subtitle Lirik Tersinkron saat musik berjalan di taman */}
      <LyricsBar />

      {/* Kontrol Sentuh Otomatis di Perangkat Touch */}
      <MobileControls onMove={handleMobileMove} onInteract={handleMobileInteract} />

      {/* Notifikasi Singkat (Toast) */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4"
      >
        {toast && (
          <div className="pixel-panel anim-pop max-w-md px-4 py-2.5 text-center text-xs sm:text-sm font-medium text-ink">
            {toast.text}
          </div>
        )}
      </div>

      {/* Kotak Dialog RPG */}
      <DialogueBox />

      {/* Modal Cerita & Mini-App */}
      {modal === 'intro' && <IntroModal />}
      {modal === 'clue' && <ClueModal />}
      {modal === 'locked' && <LockedDoorModal />}
      {modal === 'key' && <KeyFoundModal />}
      {modal === 'letter' && <LetterModal />}
      {modal === 'candle' && <CandleModal />}
      {modal === 'celebration' && <CelebrationModal />}
      {modal === 'help' && <HelpModal />}
      {modal === 'laptop' && <RetroLaptopOS onClose={closeModal} />}
      {modal === 'tetris' && <TetrisArcade onClose={closeModal} />}
      {modal === 'photobooth' && <PhotoboothApp onClose={closeModal} />}
      {modal === 'fishing' && <FishingApp onClose={closeModal} />}
    </main>
  );
}

export default App;
