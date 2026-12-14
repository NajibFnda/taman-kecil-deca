import { initAudio } from '../../audio/sfx';
import { useViewportMode } from '../../hooks/useViewportMode';
import { useGame, type EmoteId } from '../../state/gameStore';
import { HeartPixelIcon, MusicIcon, SmileEmoteIcon, SparkleEmoteIcon } from '../modals/PixelIcons';

const EMOTES: { id: EmoteId; label: string; keyHint: string }[] = [
  { id: 'heart', label: 'Kirim emote hati', keyHint: '1' },
  { id: 'smile', label: 'Kirim emote senang', keyHint: '2' },
  { id: 'music', label: 'Kirim emote musik', keyHint: '3' },
  { id: 'sparkle', label: 'Kirim emote bintang', keyHint: '4' },
];

export function EmoteBar() {
  const started = useGame((s) => s.started);
  const modal = useGame((s) => s.modal);
  const dialogue = useGame((s) => s.dialogue);
  const triggerEmote = useGame((s) => s.triggerEmote);
  const { isTouch, isShortLandscape, isCompactHud } = useViewportMode();

  if (!started || modal || dialogue) return null;

  // Di perangkat sentuh, letakkan EmoteBar rapi DI ATAS tombol INTERAKSI agar tidak pernah saling menumpuk!
  const positionClass = isTouch
    ? isShortLandscape
      ? 'right-[max(0.75rem,env(safe-area-inset-right))] bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+3.5rem)] flex-row gap-1.5'
      : 'right-[max(0.75rem,env(safe-area-inset-right))] bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.1rem)] flex-col gap-1.5'
    : 'right-4 bottom-4 flex-row gap-2';

  const iconSize = isCompactHud ? 15 : 18;

  return (
    <div
      role="group"
      aria-label="Emote cepat"
      className={`pointer-events-auto fixed z-20 flex ${positionClass}`}
    >
      {EMOTES.map((em) => (
        <button
          key={em.id}
          type="button"
          onClick={() => {
            initAudio();
            triggerEmote(em.id);
          }}
          aria-label={em.label}
          title={`${em.label} (Tombol ${em.keyHint})`}
          className="hud-btn pixel-btn pixel-icon-btn"
        >
          {em.id === 'heart' && <HeartPixelIcon size={iconSize} />}
          {em.id === 'smile' && <SmileEmoteIcon size={iconSize} />}
          {em.id === 'music' && <MusicIcon playing size={iconSize} />}
          {em.id === 'sparkle' && <SparkleEmoteIcon size={iconSize} />}
        </button>
      ))}
    </div>
  );
}
