/** Ikon piksel SVG buatan sendiri (crispEdges), relevan dengan tiap kontrol & benda cerita. */

interface IconProps {
  className?: string;
  size?: number;
}

export function EnvelopeIcon({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="1" y="3" width="14" height="10" fill="#2b2118" />
      <rect x="2" y="4" width="12" height="8" fill="#f6ecd6" />
      <rect x="2" y="4" width="2" height="2" fill="#e8d6b3" />
      <rect x="12" y="4" width="2" height="2" fill="#e8d6b3" />
      <rect x="4" y="6" width="2" height="2" fill="#2b2118" />
      <rect x="10" y="6" width="2" height="2" fill="#2b2118" />
      <rect x="6" y="8" width="4" height="2" fill="#b5452f" />
    </svg>
  );
}

export function PadlockIcon({ className = '', size = 48 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="5" y="1" width="6" height="2" fill="#2b2118" />
      <rect x="4" y="2" width="2" height="5" fill="#2b2118" />
      <rect x="10" y="2" width="2" height="5" fill="#2b2118" />
      <rect x="5" y="2" width="6" height="1" fill="#8f8a7e" />
      <rect x="5" y="3" width="1" height="4" fill="#8f8a7e" />
      <rect x="10" y="3" width="1" height="4" fill="#8f8a7e" />
      <rect x="2" y="6" width="12" height="9" fill="#2b2118" />
      <rect x="3" y="7" width="10" height="7" fill="#c98e3a" />
      <rect x="3" y="7" width="10" height="2" fill="#e8b04a" />
      <rect x="7" y="9" width="2" height="2" fill="#2b2118" />
      <rect x="7" y="11" width="2" height="2" fill="#2b2118" />
    </svg>
  );
}

export function GoldenKeyIcon({ className = '', size = 56 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="1" y="4" width="6" height="6" fill="#2b2118" />
      <rect x="2" y="5" width="4" height="4" fill="#e8b04a" />
      <rect x="3" y="6" width="2" height="2" fill="#2b2118" />
      <rect x="7" y="6" width="8" height="3" fill="#2b2118" />
      <rect x="7" y="7" width="7" height="1" fill="#f7d488" />
      <rect x="10" y="9" width="2" height="3" fill="#2b2118" />
      <rect x="11" y="9" width="1" height="2" fill="#e8b04a" />
      <rect x="13" y="9" width="2" height="4" fill="#2b2118" />
      <rect x="14" y="9" width="1" height="3" fill="#e8b04a" />
      {/* Pita merah kecil di pangkal kunci */}
      <rect x="5" y="9" width="2" height="2" fill="#b5452f" />
      <rect x="4" y="11" width="2" height="2" fill="#b5452f" />
    </svg>
  );
}

export function LaptopIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="12" height="9" fill="#2b2118" />
      <rect x="3" y="3" width="10" height="7" fill="#f6ecd6" />
      <rect x="3" y="3" width="10" height="2" fill="#b5452f" />
      <rect x="1" y="11" width="14" height="3" fill="#2b2118" />
      <rect x="2" y="12" width="12" height="1" fill="#d9cbb0" />
    </svg>
  );
}

export function SoundIcon({ muted = false, className = '', size = 20 }: IconProps & { muted?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="2" y="6" width="3" height="4" fill="#2b2118" />
      <rect x="5" y="4" width="2" height="8" fill="#2b2118" />
      <rect x="7" y="2" width="2" height="12" fill="#2b2118" />
      {muted ? (
        <>
          <rect x="11" y="5" width="2" height="2" fill="#b5452f" />
          <rect x="13" y="7" width="2" height="2" fill="#b5452f" />
          <rect x="11" y="9" width="2" height="2" fill="#b5452f" />
          <rect x="13" y="5" width="2" height="2" fill="#b5452f" />
          <rect x="11" y="7" width="2" height="2" fill="#b5452f" />
          <rect x="13" y="9" width="2" height="2" fill="#b5452f" />
        </>
      ) : (
        <>
          <rect x="11" y="6" width="1" height="4" fill="#2b2118" />
          <rect x="13" y="4" width="1" height="8" fill="#2b2118" />
        </>
      )}
    </svg>
  );
}

export function MusicIcon({ playing = false, className = '', size = 20 }: IconProps & { playing?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="6" y="2" width="8" height="2" fill="#2b2118" />
      <rect x="6" y="4" width="2" height="8" fill="#2b2118" />
      <rect x="12" y="4" width="2" height="7" fill="#2b2118" />
      <rect x="3" y="10" width="5" height="4" fill={playing ? '#b5452f' : '#2b2118'} />
      <rect x="9" y="9" width="5" height="4" fill={playing ? '#b5452f' : '#2b2118'} />
    </svg>
  );
}

export function HelpIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="5" y="2" width="6" height="2" fill="#2b2118" />
      <rect x="4" y="4" width="2" height="2" fill="#2b2118" />
      <rect x="10" y="4" width="2" height="3" fill="#2b2118" />
      <rect x="7" y="7" width="3" height="2" fill="#2b2118" />
      <rect x="7" y="9" width="2" height="2" fill="#2b2118" />
      <rect x="7" y="12" width="2" height="2" fill="#2b2118" />
    </svg>
  );
}

export function PausePlayIcon({ paused = false, className = '', size = 20 }: IconProps & { paused?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      {paused ? (
        <>
          <rect x="4" y="3" width="2" height="10" fill="#2b2118" />
          <rect x="6" y="4" width="2" height="8" fill="#2b2118" />
          <rect x="8" y="5" width="2" height="6" fill="#2b2118" />
          <rect x="10" y="6" width="2" height="4" fill="#2b2118" />
          <rect x="12" y="7" width="1" height="2" fill="#2b2118" />
        </>
      ) : (
        <>
          <rect x="4" y="3" width="3" height="10" fill="#2b2118" />
          <rect x="9" y="3" width="3" height="10" fill="#2b2118" />
        </>
      )}
    </svg>
  );
}

export function PhotoIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="1" y="2" width="14" height="12" fill="#2b2118" />
      <rect x="2" y="3" width="12" height="10" fill="#f6ecd6" />
      <rect x="3" y="4" width="10" height="6" fill="#b9dcef" />
      <rect x="3" y="8" width="10" height="2" fill="#5c7e50" />
      <rect x="10" y="5" width="2" height="2" fill="#e8b04a" />
    </svg>
  );
}

export function CassetteIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="1" y="3" width="14" height="10" fill="#2b2118" />
      <rect x="2" y="4" width="12" height="8" fill="#e8b04a" />
      <rect x="3" y="6" width="10" height="4" fill="#2b2118" />
      <rect x="4" y="7" width="2" height="2" fill="#f6ecd6" />
      <rect x="10" y="7" width="2" height="2" fill="#f6ecd6" />
    </svg>
  );
}

export function NoteIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="12" height="12" fill="#2b2118" />
      <rect x="3" y="3" width="10" height="10" fill="#f4d35e" />
      <rect x="5" y="5" width="6" height="1" fill="#2b2118" />
      <rect x="5" y="7" width="6" height="1" fill="#2b2118" />
      <rect x="5" y="9" width="4" height="1" fill="#2b2118" />
      <rect x="10" y="10" width="3" height="3" fill="#c98e3a" />
    </svg>
  );
}

export function HeartPixelIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 10" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="2" y="1" width="3" height="2" fill="#b5452f" />
      <rect x="7" y="1" width="3" height="2" fill="#b5452f" />
      <rect x="1" y="2" width="10" height="3" fill="#b5452f" />
      <rect x="2" y="5" width="8" height="2" fill="#b5452f" />
      <rect x="4" y="7" width="4" height="1" fill="#b5452f" />
      <rect x="5" y="8" width="2" height="1" fill="#b5452f" />
    </svg>
  );
}

export function TimeOfDayIcon({ mode, className = '', size = 18 }: IconProps & { mode: 'day' | 'sunset' | 'night' }) {
  if (mode === 'night') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
        <rect x="4" y="2" width="5" height="2" fill="#2b2118" />
        <rect x="2" y="4" width="4" height="8" fill="#2b2118" />
        <rect x="4" y="12" width="7" height="2" fill="#2b2118" />
        <rect x="4" y="3" width="4" height="2" fill="#f7d55e" />
        <rect x="3" y="5" width="3" height="6" fill="#f7d55e" />
        <rect x="4" y="11" width="6" height="2" fill="#f7d55e" />
        <rect x="11" y="3" width="2" height="2" fill="#f7d55e" />
        <rect x="12" y="7" width="1" height="1" fill="#fffaf0" />
      </svg>
    );
  }
  if (mode === 'sunset') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
        <rect x="5" y="4" width="6" height="6" fill="#e67e45" />
        <rect x="6" y="5" width="4" height="4" fill="#f7d55e" />
        <rect x="2" y="10" width="12" height="2" fill="#2b2118" />
        <rect x="4" y="13" width="8" height="1" fill="#8f3322" />
        <rect x="7" y="1" width="2" height="2" fill="#e67e45" />
        <rect x="2" y="6" width="2" height="2" fill="#e67e45" />
        <rect x="12" y="6" width="2" height="2" fill="#e67e45" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="5" y="5" width="6" height="6" fill="#e8b04a" />
      <rect x="6" y="6" width="4" height="4" fill="#fae178" />
      <rect x="7" y="1" width="2" height="3" fill="#2b2118" />
      <rect x="7" y="12" width="2" height="3" fill="#2b2118" />
      <rect x="1" y="7" width="3" height="2" fill="#2b2118" />
      <rect x="12" y="7" width="3" height="2" fill="#2b2118" />
      <rect x="3" y="3" width="2" height="2" fill="#2b2118" />
      <rect x="11" y="3" width="2" height="2" fill="#2b2118" />
      <rect x="3" y="11" width="2" height="2" fill="#2b2118" />
      <rect x="11" y="11" width="2" height="2" fill="#2b2118" />
    </svg>
  );
}

export function WishPenIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="10" height="12" fill="#2b2118" />
      <rect x="3" y="3" width="8" height="10" fill="#faf6ee" />
      <rect x="5" y="5" width="2" height="2" fill="#b83240" />
      <rect x="8" y="5" width="2" height="2" fill="#b83240" />
      <rect x="4" y="6" width="7" height="2" fill="#b83240" />
      <rect x="6" y="8" width="3" height="1" fill="#b83240" />
      <rect x="4" y="10" width="6" height="1" fill="#2b2118" />
      <rect x="11" y="8" width="3" height="2" fill="#e8b04a" />
      <rect x="10" y="10" width="3" height="2" fill="#c98e3a" />
    </svg>
  );
}

export function FireworkIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="7" y="1" width="2" height="4" fill="#ffe066" />
      <rect x="7" y="11" width="2" height="4" fill="#ff85b3" />
      <rect x="1" y="7" width="4" height="2" fill="#6ce5ff" />
      <rect x="11" y="7" width="4" height="2" fill="#ffe066" />
      <rect x="3" y="3" width="2" height="2" fill="#ff85b3" />
      <rect x="11" y="3" width="2" height="2" fill="#7ef5a2" />
      <rect x="3" y="11" width="2" height="2" fill="#ffe066" />
      <rect x="11" y="11" width="2" height="2" fill="#6ce5ff" />
      <rect x="6" y="6" width="4" height="4" fill="#fffaf0" />
    </svg>
  );
}

export function SmileEmoteIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="4" y="2" width="8" height="12" fill="#f2be42" />
      <rect x="2" y="4" width="12" height="8" fill="#f2be42" />
      <rect x="4" y="1" width="8" height="1" fill="#2b2118" />
      <rect x="4" y="14" width="8" height="1" fill="#2b2118" />
      <rect x="1" y="4" width="1" height="8" fill="#2b2118" />
      <rect x="14" y="4" width="1" height="8" fill="#2b2118" />
      <rect x="5" y="6" width="2" height="2" fill="#2b2118" />
      <rect x="9" y="6" width="2" height="2" fill="#2b2118" />
      <rect x="4" y="8" width="2" height="1" fill="#d96b76" />
      <rect x="10" y="8" width="2" height="1" fill="#d96b76" />
      <rect x="6" y="10" width="4" height="2" fill="#2b2118" />
    </svg>
  );
}

export function SparkleEmoteIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="7" y="1" width="2" height="14" fill="#d48c1d" />
      <rect x="1" y="7" width="14" height="2" fill="#d48c1d" />
      <rect x="5" y="5" width="6" height="6" fill="#f2be42" />
      <rect x="7" y="4" width="2" height="8" fill="#fff3b0" />
      <rect x="4" y="7" width="8" height="2" fill="#fff3b0" />
      <rect x="12" y="2" width="2" height="2" fill="#b5452f" />
    </svg>
  );
}

export function LockIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="5" y="2" width="6" height="2" fill="#2b2118" />
      <rect x="4" y="4" width="2" height="3" fill="#2b2118" />
      <rect x="10" y="4" width="2" height="3" fill="#2b2118" />
      <rect x="3" y="7" width="10" height="7" fill="#e8b04a" />
      <rect x="3" y="7" width="10" height="1" fill="#2b2118" />
      <rect x="3" y="13" width="10" height="1" fill="#2b2118" />
      <rect x="2" y="8" width="1" height="5" fill="#2b2118" />
      <rect x="13" y="8" width="1" height="5" fill="#2b2118" />
      <rect x="7" y="9" width="2" height="3" fill="#2b2118" />
    </svg>
  );
}

export function LanternIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="5" y="2" width="6" height="1" fill="#2b2118" />
      <rect x="4" y="3" width="8" height="8" fill="#2b2118" />
      <rect x="5" y="3" width="6" height="7" fill="#ffba49" />
      <rect x="6" y="4" width="4" height="5" fill="#ffe694" />
      <rect x="7" y="6" width="2" height="2" fill="#fffaf0" />
      <rect x="5" y="11" width="6" height="1" fill="#7a4522" />
      <rect x="7" y="12" width="2" height="2" fill="#ff9e36" />
    </svg>
  );
}

export function WeatherIcon({ mode, className = '', size = 18 }: IconProps & { mode: 'clear' | 'sakura' | 'rain' }) {
  if (mode === 'sakura') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
        <rect x="6" y="2" width="4" height="3" fill="#ff85cf" />
        <rect x="2" y="6" width="4" height="3" fill="#ff85cf" />
        <rect x="10" y="6" width="4" height="3" fill="#ff85cf" />
        <rect x="4" y="10" width="3" height="4" fill="#ffb8e5" />
        <rect x="9" y="10" width="3" height="4" fill="#ffb8e5" />
        <rect x="6" y="6" width="4" height="4" fill="#ffe680" />
      </svg>
    );
  }
  if (mode === 'rain') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
        <rect x="4" y="3" width="8" height="2" fill="#2b2118" />
        <rect x="2" y="5" width="12" height="4" fill="#2b2118" />
        <rect x="4" y="4" width="8" height="4" fill="#9bc2db" />
        <rect x="3" y="6" width="10" height="2" fill="#d3e9f7" />
        <rect x="4" y="11" width="2" height="3" fill="#4fa3d1" />
        <rect x="8" y="10" width="2" height="3" fill="#4fa3d1" />
        <rect x="11" y="12" width="2" height="2" fill="#4fa3d1" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <rect x="5" y="4" width="6" height="6" fill="#f7d55e" />
      <rect x="3" y="8" width="10" height="4" fill="#2b2118" />
      <rect x="4" y="9" width="8" height="2" fill="#fffaf0" />
      <rect x="6" y="7" width="4" height="2" fill="#fffaf0" />
    </svg>
  );
}
