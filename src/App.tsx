import { useCallback, useEffect, useRef, useState } from 'react';
import { music } from './audio/music';
import { setRainAmbience, setSfxEnabled, sfx } from './audio/sfx';
import { FishingApp } from './components/apps/FishingApp';
import { PhotoboothApp } from './components/apps/PhotoboothApp';
import { RetroLaptopOS } from './components/apps/RetroLaptopOS';
import { TetrisArcade } from './components/apps/TetrisArcade';
import { EmoteBar } from './components/hud/EmoteBar';
import { LyricsBar } from './components/hud/LyricsBar';
import { MobileControls } from './components/hud/MobileControls';
import { QuestTracker } from './components/hud/QuestTracker';
import { TopControls } from './components/hud/TopControls';
import { AdminLogModal } from './components/modals/AdminLogModal';
import { CakeStudioModal } from './components/modals/CakeStudioModal';
import { CandleModal } from './components/modals/CandleModal';
import { CelebrationModal } from './components/modals/CelebrationModal';
import { ClueModal } from './components/modals/ClueModal';
import { DialogueBox } from './components/modals/DialogueBox';
import { GateScreen } from './components/modals/GateScreen';
import { HelpModal } from './components/modals/HelpModal';
import { IntroModal } from './components/modals/IntroModal';
import { KeyFoundModal } from './components/modals/KeyFoundModal';
import { LetterModal } from './components/modals/LetterModal';
import { LockedDoorModal } from './components/modals/LockedDoorModal';
import { PolaroidGalleryModal } from './components/modals/PolaroidGalleryModal';
import { WardrobeModal } from './components/modals/WardrobeModal';
import {
  applyPrivateGiftOverrides,
  giftConfig,
  resetGiftConfigToPublic,
} from './config/giftConfig';
import type { GameEngine } from './game/engine';
import { WorldCanvas } from './game/WorldCanvas';
import {
  clearGateSession,
  fetchPrivateMemories,
  verifyStoredGate,
  type GateRole,
} from './lib/activityClient';
import { useGame } from './state/gameStore';

export function App() {
  const engineRef = useRef<GameEngine | null>(null);
  const modal = useGame((s) => s.modal);
  const dialogue = useGame((s) => s.dialogue);
  const closeModal = useGame((s) => s.closeModal);
  const toast = useGame((s) => s.toast);
  const soundOn = useGame((s) => s.soundOn);

  const [gateState, setGateState] = useState<'checking' | 'locked' | GateRole>('checking');
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  useEffect(() => {
    document.title = giftConfig.siteTitle;
  }, []);

  useEffect(() => {
    setSfxEnabled(soundOn);
  }, [soundOn]);

  const loadPrivateContent = useCallback(async () => {
    const memories = await fetchPrivateMemories();
    applyPrivateGiftOverrides(memories);
    music.setSongs(giftConfig.songs);
  }, []);

  useEffect(() => {
    let active = true;
    void verifyStoredGate().then(async (role) => {
      if (!active) return;
      if (role === 'admin' || role === 'guest') {
        await loadPrivateContent();
        if (!active) return;
        setGateState(role);
        setShowAdminPanel(role === 'admin');
      } else if (role === 'visitor') {
        resetGiftConfigToPublic();
        music.setSongs(giftConfig.songs);
        setGateState('visitor');
      } else {
        resetGiftConfigToPublic();
        music.setSongs(giftConfig.songs);
        setGateState('locked');
      }
    });
    return () => {
      active = false;
    };
  }, [loadPrivateContent]);

  const handleGateUnlocked = useCallback(
    (role: GateRole) => {
      if (role === 'visitor') {
        resetGiftConfigToPublic();
        music.setSongs(giftConfig.songs);
        setGateState('visitor');
        setShowAdminPanel(false);
        return;
      }
      void loadPrivateContent().finally(() => {
        setGateState(role);
        setShowAdminPanel(role === 'admin');
      });
    },
    [loadPrivateContent],
  );

  const handleLockGate = useCallback(() => {
    music.pause();
    setRainAmbience(false);
    clearGateSession();
    resetGiftConfigToPublic();
    music.setSongs(giftConfig.songs);
    setShowAdminPanel(false);
    setGateState('locked');
  }, []);

  const handleMobileMove = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystick(x, y);
  }, []);

  const handleMobileInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);

  const isUnlocked = gateState === 'guest' || gateState === 'admin' || gateState === 'visitor';
  const isVisitor = gateState === 'visitor';

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      {isUnlocked && modal !== 'intro' && <h1 className="sr-only">{giftConfig.siteTitle}</h1>}

      {/* Dunia 2.5D Three.js */}
      <WorldCanvas engineRef={engineRef} />

      {/* Gerbang Sandi saat pertama masuk */}
      {gateState === 'checking' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1612]/75 p-4">
          <div className="pixel-panel px-5 py-4 font-silk text-xs text-ink">
            Menyiapkan Taman Kecil...
          </div>
        </div>
      )}
      {gateState === 'locked' && <GateScreen onUnlocked={handleGateUnlocked} />}

      {/* Panel Log Aktivitas (khusus mode Admin) */}
      {gateState === 'admin' && showAdminPanel && (
        <AdminLogModal
          onEnterGarden={() => setShowAdminPanel(false)}
          onLockGate={handleLockGate}
        />
      )}

      {/* Tombol pintas untuk membuka ulang Panel Log saat Admin berada di dalam taman */}
      {gateState === 'admin' && !showAdminPanel && (
        <button
          type="button"
          onClick={() => {
            sfx.click();
            setShowAdminPanel(true);
          }}
          className="pixel-btn gold fixed bottom-4 left-3 z-30 !min-h-[38px] !px-3 text-[10px]"
        >
          Log Admin
        </button>
      )}

      {/* Tombol pintas untuk memasukkan sandi jika sedang dalam Mode Tamu */}
      {isVisitor && !modal && !dialogue && (
        <button
          type="button"
          onClick={() => {
            sfx.click();
            handleLockGate();
          }}
          className="pixel-btn fixed bottom-32 left-3 z-20 !min-h-[36px] !px-2.5 text-[10px] sm:bottom-4"
        >
          Buka Sandi
        </button>
      )}

      {/* HUD & Modal hanya tampil setelah gerbang sandi terbuka */}
      {isUnlocked && !showAdminPanel && (
        <>
          {/* HUD Atas: Pelacak Petualangan & Tombol Aksi Cepat */}
          <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4 pt-[max(0.625rem,env(safe-area-inset-top))]">
            <QuestTracker />
            <TopControls onLockGate={handleLockGate} />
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
          {modal === 'letter' && <LetterModal isVisitor={isVisitor} onRequestUnlock={handleLockGate} />}
          {modal === 'candle' && <CandleModal />}
          {modal === 'celebration' && <CelebrationModal />}
          {modal === 'help' && <HelpModal onLockGate={handleLockGate} />}
          {modal === 'laptop' && (
            <RetroLaptopOS onClose={closeModal} isVisitor={isVisitor} onRequestUnlock={handleLockGate} />
          )}
          {modal === 'tetris' && <TetrisArcade onClose={closeModal} />}
          {modal === 'photobooth' && <PhotoboothApp onClose={closeModal} />}
          {modal === 'fishing' && <FishingApp onClose={closeModal} />}
          {modal === 'wardrobe' && <WardrobeModal />}
          {modal === 'cake' && <CakeStudioModal />}
          {modal === 'polaroids' && <PolaroidGalleryModal />}
        </>
      )}
    </main>
  );
}

export default App;
