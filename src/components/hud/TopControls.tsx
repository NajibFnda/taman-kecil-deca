import { music, useMusic } from '../../audio/music';
import { initAudio, setSfxEnabled, sfx } from '../../audio/sfx';
import { useGame } from '../../state/gameStore';
import {
  FireworkIcon,
  HelpIcon,
  LanternIcon,
  LaptopIcon,
  LockIcon,
  MusicIcon,
  PausePlayIcon,
  SoundIcon,
  TimeOfDayIcon,
  WeatherIcon,
} from '../modals/PixelIcons';

interface TopControlsProps {
  onLockGate?: () => void;
}

export function TopControls({ onLockGate }: TopControlsProps) {
  const started = useGame((s) => s.started);
  const completed = useGame((s) => s.completed);
  const partnerFollowing = useGame((s) => s.partnerFollowing);
  const childFollowing = useGame((s) => s.childFollowing);
  const triggerFaceCamera = useGame((s) => s.triggerFaceCamera);
  const scene = useGame((s) => s.scene);
  const timeOfDay = useGame((s) => s.timeOfDay);
  const cycleTimeOfDay = useGame((s) => s.cycleTimeOfDay);
  const weather = useGame((s) => s.weather);
  const cycleWeather = useGame((s) => s.cycleWeather);
  const launchFireworks = useGame((s) => s.launchFireworks);
  const launchLanterns = useGame((s) => s.launchLanterns);
  const soundOn = useGame((s) => s.soundOn);
  const setSoundOn = useGame((s) => s.setSoundOn);
  const motionPaused = useGame((s) => s.motionPaused);
  const setMotionPaused = useGame((s) => s.setMotionPaused);
  const openModal = useGame((s) => s.openModal);
  const openLaptop = useGame((s) => s.openLaptop);
  const musicState = useMusic();

  if (!started) return null;

  const toggleMusic = () => {
    initAudio();
    sfx.click();
    if (!soundOn) {
      setSoundOn(true);
      setSfxEnabled(true);
    }
    music.toggle();
  };

  const toggleSound = () => {
    initAudio();
    const next = !soundOn;
    setSoundOn(next);
    setSfxEnabled(next);
    if (!next) music.pause();
    else sfx.click();
  };

  return (
    <nav aria-label="Aksi Cepat" className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
      {(partnerFollowing || childFollowing) && (
        <button
          type="button"
          onClick={() => {
            initAudio();
            triggerFaceCamera();
          }}
          aria-label="Hadapkan semua karakter ke kamera"
          title="Hadapkan semua karakter sejajar ke kamera (Tombol C)"
          className="pixel-btn gold px-2.5 sm:px-3"
        >
          <span aria-hidden="true" className="font-pixel text-[11px] leading-none">
            ☺
          </span>
          <span className="text-[10px] sm:text-xs">Hadap Kamera</span>
        </button>
      )}

      {completed && (
        <button
          type="button"
          onClick={() => openLaptop()}
          aria-label="Buka Laptop Kenangan"
          title="Buka Laptop Kenangan"
          className="pixel-btn gold px-2.5 sm:px-3"
        >
          <LaptopIcon size={18} />
          <span className="hidden sm:inline">Kenangan</span>
        </button>
      )}

      {scene === 'garden' && (timeOfDay === 'night' || timeOfDay === 'sunset') && (
        <>
          <button
            type="button"
            onClick={() => {
              initAudio();
              launchLanterns();
            }}
            aria-label="Lepas lentera langit emas"
            title="Lepas Lentera Langit di taman"
            className="pixel-btn gold px-2.5 sm:px-3"
          >
            <LanternIcon size={18} />
            <span className="hidden sm:inline">Lentera</span>
          </button>
          <button
            type="button"
            onClick={() => {
              initAudio();
              launchFireworks();
            }}
            aria-label="Nyalakan kembang api ulang tahun"
            title="Nyalakan Kembang Api di langit taman"
            className="pixel-btn primary px-2.5 sm:px-3"
          >
            <FireworkIcon size={18} />
            <span className="hidden sm:inline">Kembang Api</span>
          </button>
        </>
      )}

      {scene === 'garden' && (
        <button
          type="button"
          onClick={() => {
            initAudio();
            cycleWeather();
          }}
          aria-label={`Ubah cuaca taman (sekarang ${
            weather === 'clear' ? 'Cerah' : weather === 'sakura' ? 'Sakura' : 'Hujan'
          })`}
          title={`Cuaca: ${weather === 'clear' ? 'Cerah' : weather === 'sakura' ? 'Angin Sakura' : 'Hujan Rintik'} (klik untuk ganti)`}
          className={`pixel-btn px-2.5 sm:px-3 ${
            weather === 'sakura'
              ? '!bg-[#ffd8ec] !text-ink hover:!bg-[#ffe6f3]'
              : weather === 'rain'
                ? '!bg-[#314e6b] !text-[#fffaf0] hover:!bg-[#3d6082]'
                : ''
          }`}
        >
          <WeatherIcon mode={weather} size={18} />
          <span className="hidden sm:inline">
            {weather === 'clear' ? 'Cerah' : weather === 'sakura' ? 'Sakura' : 'Hujan'}
          </span>
        </button>
      )}

      {scene === 'garden' && (
        <button
          type="button"
          onClick={() => {
            initAudio();
            cycleTimeOfDay();
          }}
          aria-label={`Ubah suasana taman (sekarang ${
            timeOfDay === 'day' ? 'Siang' : timeOfDay === 'sunset' ? 'Senja' : 'Malam'
          })`}
          title={`Suasana: ${timeOfDay === 'day' ? 'Siang' : timeOfDay === 'sunset' ? 'Senja' : 'Malam'} (klik untuk ganti)`}
          className={`pixel-btn px-2.5 sm:px-3 ${
            timeOfDay === 'night'
              ? '!bg-[#1f2948] !text-[#fffaf0] hover:!bg-[#29365c]'
              : timeOfDay === 'sunset'
                ? 'gold'
                : ''
          }`}
        >
          <TimeOfDayIcon mode={timeOfDay} size={18} />
          <span className="hidden sm:inline">
            {timeOfDay === 'day' ? 'Siang' : timeOfDay === 'sunset' ? 'Senja' : 'Malam'}
          </span>
        </button>
      )}

      <button
        type="button"
        onClick={toggleMusic}
        aria-label={musicState.playing ? 'Jeda musik latar' : 'Putar musik latar'}
        aria-pressed={musicState.playing}
        title={musicState.playing ? 'Jeda musik' : 'Putar musik'}
        className={`pixel-btn pixel-icon-btn ${musicState.playing ? 'gold' : ''}`}
      >
        <MusicIcon playing={musicState.playing} size={18} />
      </button>

      <button
        type="button"
        onClick={toggleSound}
        aria-label={soundOn ? 'Matikan suara' : 'Aktifkan suara'}
        aria-pressed={!soundOn}
        title={soundOn ? 'Suara aktif' : 'Suara mati'}
        className="pixel-btn pixel-icon-btn"
      >
        <SoundIcon muted={!soundOn} size={18} />
      </button>

      <button
        type="button"
        onClick={() => {
          sfx.click();
          setMotionPaused(!motionPaused);
        }}
        aria-label={motionPaused ? 'Lanjutkan animasi taman' : 'Jeda animasi taman'}
        aria-pressed={motionPaused}
        title={motionPaused ? 'Lanjutkan animasi' : 'Jeda animasi'}
        className={`pixel-btn pixel-icon-btn ${motionPaused ? 'gold' : ''}`}
      >
        <PausePlayIcon paused={motionPaused} size={18} />
      </button>

      <button
        type="button"
        onClick={() => openModal('help')}
        aria-label="Kontrol dan pengaturan"
        title="Kontrol & Pengaturan"
        className="pixel-btn pixel-icon-btn"
      >
        <HelpIcon size={18} />
      </button>

      {onLockGate && (
        <button
          type="button"
          onClick={() => {
            sfx.click();
            onLockGate();
          }}
          aria-label="Keluar dan kunci gerbang"
          title="Keluar / Kunci Gerbang"
          className="pixel-btn pixel-icon-btn"
        >
          <LockIcon size={18} />
        </button>
      )}
    </nav>
  );
}
