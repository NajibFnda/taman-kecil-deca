import { initAudio } from '../../audio/sfx';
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

  if (!started || modal || dialogue) return null;

  return (
    <div
      role="group"
      aria-label="Emote cepat"
      className="pointer-events-auto fixed right-2.5 bottom-24 z-20 flex flex-col gap-1.5 sm:right-4 sm:bottom-4 sm:flex-row sm:gap-2"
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
          className="pixel-btn pixel-icon-btn !h-11 !w-11"
        >
          {em.id === 'heart' && <HeartPixelIcon size={18} />}
          {em.id === 'smile' && <SmileEmoteIcon size={18} />}
          {em.id === 'music' && <MusicIcon playing size={18} />}
          {em.id === 'sparkle' && <SparkleEmoteIcon size={18} />}
        </button>
      ))}
    </div>
  );
}
