import { useState } from 'react';
import { getActiveLyricIndex, music, useMusic } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { useGame } from '../../state/gameStore';
import { MusicIcon } from '../modals/PixelIcons';

export function LyricsBar() {
  const started = useGame((s) => s.started);
  const modal = useGame((s) => s.modal);
  const dialogue = useGame((s) => s.dialogue);
  const toast = useGame((s) => s.toast);
  const musicState = useMusic();
  const [hidden, setHidden] = useState(false);

  const currentSong = music.songs[musicState.index] ?? music.songs[0];
  const lyrics = currentSong?.lyrics;

  if (!started || modal || dialogue || toast) return null;
  if (!musicState.playing || musicState.synth || !lyrics || lyrics.length === 0) return null;

  const activeIdx = getActiveLyricIndex(lyrics, musicState.currentTime);
  const activeLine = activeIdx >= 0 ? lyrics[activeIdx]?.text ?? '' : '';

  if (hidden) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-[8.5rem] z-20 flex justify-center px-4 sm:bottom-5">
        <button
          type="button"
          onClick={() => {
            sfx.click();
            setHidden(false);
          }}
          aria-label="Tampilkan subtitle lirik"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-[2px] border-2 border-ink bg-parchment/90 px-2.5 py-1 font-silk text-[11px] text-ink shadow-[2px_2px_0_#2b2118] hover:bg-parchment"
        >
          <MusicIcon playing size={14} />
          <span>Lirik</span>
        </button>
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-[8.5rem] z-20 flex justify-center px-3 sm:bottom-5 sm:px-20"
    >
      <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-[2px] border-[2.5px] border-ink bg-parchment/95 px-3 py-1.5 shadow-[3px_3px_0_#2b2118]">
        <span aria-hidden="true" className="shrink-0">
          <MusicIcon playing size={16} />
        </span>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-xs sm:text-sm font-semibold leading-snug text-ink">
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
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-ink/40 bg-parchment-deep/80 font-pixel text-[9px] text-ink-soft hover:bg-gold/50 hover:text-ink"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
