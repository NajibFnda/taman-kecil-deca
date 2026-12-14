import { useState } from 'react';
import { getActiveLyricIndex, music, useMusic } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { useViewportMode } from '../../hooks/useViewportMode';
import { useGame } from '../../state/gameStore';
import { MusicIcon } from '../modals/PixelIcons';

export function LyricsBar() {
  const started = useGame((s) => s.started);
  const modal = useGame((s) => s.modal);
  const dialogue = useGame((s) => s.dialogue);
  const toast = useGame((s) => s.toast);
  const musicState = useMusic();
  const [hidden, setHidden] = useState(false);
  const { isTouch, isShortLandscape, isCompactHud } = useViewportMode();

  const currentSong = music.songs[musicState.index] ?? music.songs[0];
  const lyrics = currentSong?.lyrics;

  if (!started || modal || dialogue || toast) return null;
  if (!musicState.playing || musicState.synth || !lyrics || lyrics.length === 0) return null;

  const activeIdx = getActiveLyricIndex(lyrics, musicState.currentTime);
  const activeLine = activeIdx >= 0 ? lyrics[activeIdx]?.text ?? '' : '';

  // Posisi aman: di HP landscape tepat di tengah bawah di antara joystick & tombol INTERAKSI; di HP portrait di atas kontrol sentuh
  const wrapperClass = isTouch
    ? isShortLandscape
      ? 'bottom-[max(0.75rem,env(safe-area-inset-bottom))] px-[6.5rem]'
      : 'bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+6.75rem)] px-3'
    : 'bottom-5 px-20';

  if (hidden) {
    return (
      <div className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center ${wrapperClass}`}>
        <button
          type="button"
          onClick={() => {
            sfx.click();
            setHidden(false);
          }}
          aria-label="Tampilkan subtitle lirik"
          className="hud-btn pointer-events-auto inline-flex items-center gap-1.5 rounded-[2px] border-2 border-ink bg-parchment/90 px-2 py-1 font-silk text-[10px] text-ink shadow-[2px_2px_0_#2b2118] hover:bg-parchment"
        >
          <MusicIcon playing size={13} />
          <span>Lirik</span>
        </button>
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center ${wrapperClass}`}
    >
      <div
        className={`pointer-events-auto flex items-center gap-1.5 rounded-[2px] border-ink bg-parchment/95 ${
          isCompactHud
            ? 'max-w-[min(250px,52vw)] border-2 px-2 py-1 shadow-[2px_2px_0_#2b2118]'
            : 'max-w-md border-[2.5px] px-3 py-1.5 shadow-[3px_3px_0_#2b2118]'
        }`}
      >
        <span aria-hidden="true" className="shrink-0">
          <MusicIcon playing size={isCompactHud ? 13 : 16} />
        </span>
        <div className="min-w-0 flex-1 text-center">
          <p className={`truncate font-semibold leading-snug text-ink ${isCompactHud ? 'text-[11px]' : 'text-sm'}`}>
            {activeLine ? activeLine : `${currentSong.title} • ${currentSong.artist}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            sfx.click();
            setHidden(true);
          }}
          aria-label="Sembunyikan subtitle lirik"
          title="Sembunyikan lirik"
          className="hud-btn inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-ink/40 bg-parchment-deep/80 font-pixel text-[8px] text-ink-soft hover:bg-gold/50 hover:text-ink"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
