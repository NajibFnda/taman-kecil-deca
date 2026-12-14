import { useEffect, useRef, useState } from 'react';
import { music, useMusic } from '../../audio/music';
import { initAudio, setSfxEnabled, sfx } from '../../audio/sfx';
import { useViewportMode } from '../../hooks/useViewportMode';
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
  onOpenAdminLog?: () => void;
  isVisitor?: boolean;
}

export function TopControls({ onLockGate, onOpenAdminLog, isVisitor }: TopControlsProps) {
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

  const { width, isCompactHud, isPhonePortrait } = useViewportMode();
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const showAllGardenQuick = !isPhonePortrait && width >= 660;

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!isCompactHud && menuOpen) setMenuOpen(false);
  }, [isCompactHud, menuOpen]);

  if (!started) return null;

  const iconSize = isCompactHud ? 15 : 18;
  const isFollowing = partnerFollowing || childFollowing;
  const showNightActions = scene === 'garden' && (timeOfDay === 'night' || timeOfDay === 'sunset');
  const weatherLabel = weather === 'clear' ? 'Cerah' : weather === 'sakura' ? 'Sakura' : 'Hujan';
  const timeLabel = timeOfDay === 'day' ? 'Siang' : timeOfDay === 'sunset' ? 'Senja' : 'Malam';

  const weatherClass =
    weather === 'sakura'
      ? '!bg-[#ffd8ec] !text-ink hover:!bg-[#ffe6f3]'
      : weather === 'rain'
        ? '!bg-[#314e6b] !text-[#fffaf0] hover:!bg-[#3d6082]'
        : '';

  const timeClass =
    timeOfDay === 'night'
      ? '!bg-[#1f2948] !text-[#fffaf0] hover:!bg-[#29365c]'
      : timeOfDay === 'sunset'
        ? 'gold'
        : '';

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

  // Mode Desktop penuh: semua tombol dalam satu deret lapang seperti biasa
  if (!isCompactHud) {
    return (
      <nav aria-label="Aksi Cepat" className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
        {isFollowing && (
          <button
            type="button"
            onClick={() => {
              initAudio();
              triggerFaceCamera();
            }}
            aria-label="Hadapkan semua karakter ke kamera"
            title="Hadapkan semua karakter sejajar ke kamera (Tombol C)"
            className="pixel-btn gold px-3"
          >
            <span aria-hidden="true" className="font-pixel text-[11px] leading-none">
              ☺
            </span>
            <span className="text-xs">Hadap Kamera</span>
          </button>
        )}

        {completed && (
          <button
            type="button"
            onClick={() => openLaptop()}
            aria-label="Buka Laptop Kenangan"
            title="Buka Laptop Kenangan"
            className="pixel-btn gold px-3"
          >
            <LaptopIcon size={18} />
            <span>Kenangan</span>
          </button>
        )}

        {showNightActions && (
          <>
            <button
              type="button"
              onClick={() => {
                initAudio();
                launchLanterns();
              }}
              aria-label="Lepas lentera langit emas"
              title="Lepas Lentera Langit di taman"
              className="pixel-btn gold px-3"
            >
              <LanternIcon size={18} />
              <span>Lentera</span>
            </button>
            <button
              type="button"
              onClick={() => {
                initAudio();
                launchFireworks();
              }}
              aria-label="Nyalakan kembang api ulang tahun"
              title="Nyalakan Kembang Api di langit taman"
              className="pixel-btn primary px-3"
            >
              <FireworkIcon size={18} />
              <span>Kembang Api</span>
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
            aria-label={`Ubah cuaca taman (sekarang ${weatherLabel})`}
            title={`Cuaca: ${weatherLabel} (klik untuk ganti)`}
            className={`pixel-btn px-3 ${weatherClass}`}
          >
            <WeatherIcon mode={weather} size={18} />
            <span>{weatherLabel}</span>
          </button>
        )}

        {scene === 'garden' && (
          <button
            type="button"
            onClick={() => {
              initAudio();
              cycleTimeOfDay();
            }}
            aria-label={`Ubah suasana taman (sekarang ${timeLabel})`}
            title={`Suasana: ${timeLabel} (klik untuk ganti)`}
            className={`pixel-btn px-3 ${timeClass}`}
          >
            <TimeOfDayIcon mode={timeOfDay} size={18} />
            <span>{timeLabel}</span>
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

  // Mode HP Ringkas (Portrait & Landscape): selalu 1 baris ramping tanpa menumpuk + laci Menu berlabel jelas
  return (
    <nav ref={navRef} aria-label="Aksi Cepat" className="pointer-events-auto relative flex flex-col items-end">
      <div className="flex flex-nowrap items-center justify-end gap-1.5">
        {!isPhonePortrait && isFollowing && (
          <button
            type="button"
            onClick={() => {
              initAudio();
              triggerFaceCamera();
            }}
            aria-label="Hadapkan semua karakter ke kamera"
            title="Hadap Kamera"
            className="hud-btn pixel-btn gold"
          >
            <span aria-hidden="true" className="font-pixel text-[9px] leading-none">
              ☺
            </span>
            <span>Kamera</span>
          </button>
        )}

        {completed && (
          <button
            type="button"
            onClick={() => openLaptop()}
            aria-label="Buka Laptop Kenangan"
            title="Laptop Kenangan"
            className="hud-btn pixel-btn pixel-icon-btn gold"
          >
            <LaptopIcon size={iconSize} />
          </button>
        )}

        {showAllGardenQuick && showNightActions && (
          <>
            <button
              type="button"
              onClick={() => {
                initAudio();
                launchLanterns();
              }}
              aria-label="Lepas lentera langit emas"
              title="Lentera Langit"
              className="hud-btn pixel-btn pixel-icon-btn gold"
            >
              <LanternIcon size={iconSize} />
            </button>
            <button
              type="button"
              onClick={() => {
                initAudio();
                launchFireworks();
              }}
              aria-label="Nyalakan kembang api ulang tahun"
              title="Kembang Api"
              className="hud-btn pixel-btn pixel-icon-btn primary"
            >
              <FireworkIcon size={iconSize} />
            </button>
          </>
        )}

        {!isPhonePortrait && scene === 'garden' && (
          <>
            <button
              type="button"
              onClick={() => {
                initAudio();
                cycleWeather();
              }}
              aria-label={`Ubah cuaca taman (sekarang ${weatherLabel})`}
              title={`Cuaca: ${weatherLabel}`}
              className={`hud-btn pixel-btn pixel-icon-btn ${weatherClass}`}
            >
              <WeatherIcon mode={weather} size={iconSize} />
            </button>
            <button
              type="button"
              onClick={() => {
                initAudio();
                cycleTimeOfDay();
              }}
              aria-label={`Ubah suasana taman (sekarang ${timeLabel})`}
              title={`Suasana: ${timeLabel}`}
              className={`hud-btn pixel-btn pixel-icon-btn ${timeClass}`}
            >
              <TimeOfDayIcon mode={timeOfDay} size={iconSize} />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicState.playing ? 'Jeda musik latar' : 'Putar musik latar'}
          aria-pressed={musicState.playing}
          title={musicState.playing ? 'Jeda musik' : 'Putar musik'}
          className={`hud-btn pixel-btn pixel-icon-btn ${musicState.playing ? 'gold' : ''}`}
        >
          <MusicIcon playing={musicState.playing} size={iconSize} />
        </button>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-hud-menu"
          onClick={() => {
            sfx.click();
            setMenuOpen((v) => !v);
          }}
          className={`hud-btn pixel-btn ${menuOpen ? 'gold' : ''}`}
        >
          <span aria-hidden="true" className="font-pixel text-[9px] leading-none">
            {menuOpen ? '✕' : '☰'}
          </span>
          <span>Menu</span>
        </button>
      </div>

      {menuOpen && (
        <div
          id="mobile-hud-menu"
          role="region"
          aria-label="Menu Aksi & Pengaturan"
          className="pixel-panel anim-pop absolute right-0 top-full z-30 mt-1.5 w-[min(256px,calc(100vw-1.25rem))] max-h-[72dvh] overflow-y-auto p-2"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {isPhonePortrait && isFollowing && (
              <button
                type="button"
                onClick={() => {
                  initAudio();
                  triggerFaceCamera();
                  setMenuOpen(false);
                }}
                className="pixel-btn gold col-span-2 !min-h-[38px] !px-2.5 !py-1.5 !text-[9px]"
              >
                <span aria-hidden="true">☺</span>
                <span>Hadap Kamera</span>
              </button>
            )}

            {!showAllGardenQuick && showNightActions && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    initAudio();
                    launchLanterns();
                    setMenuOpen(false);
                  }}
                  className="pixel-btn gold !min-h-[38px] !px-2 !py-1.5 !text-[9px]"
                >
                  <LanternIcon size={14} />
                  <span>Lentera</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    initAudio();
                    launchFireworks();
                    setMenuOpen(false);
                  }}
                  className="pixel-btn primary !min-h-[38px] !px-2 !py-1.5 !text-[9px]"
                >
                  <FireworkIcon size={14} />
                  <span>Kembang Api</span>
                </button>
              </>
            )}

            {isPhonePortrait && scene === 'garden' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    initAudio();
                    cycleWeather();
                  }}
                  className={`pixel-btn !min-h-[38px] !px-2 !py-1.5 !text-[9px] ${weatherClass}`}
                >
                  <WeatherIcon mode={weather} size={14} />
                  <span>{weatherLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    initAudio();
                    cycleTimeOfDay();
                  }}
                  className={`pixel-btn !min-h-[38px] !px-2 !py-1.5 !text-[9px] ${timeClass}`}
                >
                  <TimeOfDayIcon mode={timeOfDay} size={14} />
                  <span>{timeLabel}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={!soundOn}
              className="pixel-btn !min-h-[38px] !px-2 !py-1.5 !text-[9px]"
            >
              <SoundIcon muted={!soundOn} size={14} />
              <span>{soundOn ? 'Suara On' : 'Suara Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sfx.click();
                setMotionPaused(!motionPaused);
              }}
              aria-pressed={motionPaused}
              className={`pixel-btn !min-h-[38px] !px-2 !py-1.5 !text-[9px] ${motionPaused ? 'gold' : ''}`}
            >
              <PausePlayIcon paused={motionPaused} size={14} />
              <span>{motionPaused ? 'Lanjut' : 'Jeda'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openModal('help');
              }}
              className="pixel-btn !min-h-[38px] !px-2 !py-1.5 !text-[9px]"
            >
              <HelpIcon size={14} />
              <span>Bantuan</span>
            </button>

            {onOpenAdminLog && (
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setMenuOpen(false);
                  onOpenAdminLog();
                }}
                className="pixel-btn gold !min-h-[38px] !px-2 !py-1.5 !text-[9px]"
              >
                <span>Log Admin</span>
              </button>
            )}

            {onLockGate && (
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  setMenuOpen(false);
                  onLockGate();
                }}
                className={`pixel-btn !min-h-[38px] !px-2 !py-1.5 !text-[9px] ${isVisitor ? 'gold' : ''}`}
              >
                <LockIcon size={14} />
                <span>{isVisitor ? 'Buka Sandi' : 'Keluar'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
