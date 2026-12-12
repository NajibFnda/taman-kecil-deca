import { useState } from 'react';
import { music, useMusic } from '../../audio/music';
import { setSfxEnabled, sfx } from '../../audio/sfx';
import { useGame } from '../../state/gameStore';
import { Modal } from '../ui/Modal';

interface HelpModalProps {
  onLockGate?: () => void;
}

export function HelpModal({ onLockGate }: HelpModalProps) {
  const closeModal = useGame((s) => s.closeModal);
  const soundOn = useGame((s) => s.soundOn);
  const setSoundOn = useGame((s) => s.setSoundOn);
  const motionPaused = useGame((s) => s.motionPaused);
  const setMotionPaused = useGame((s) => s.setMotionPaused);
  const restart = useGame((s) => s.restart);
  const musicState = useMusic();
  const [confirmRestart, setConfirmRestart] = useState(false);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSfxEnabled(next);
    if (!next) music.pause();
    else sfx.click();
  };

  return (
    <Modal width="md" onClose={closeModal} title="Kontrol & Pengaturan">
      <div className="space-y-5 text-sm text-ink">
        <section>
          <h3 className="font-pixel text-[11px] text-terracotta mb-2.5">Cara Bermain</h3>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-[2px] border-2 border-ink/25 bg-parchment-deep/70 p-2.5">
              <dt className="font-silk text-xs font-bold">Bergerak</dt>
              <dd className="mt-1 text-xs text-ink-soft">Tombol W A S D, Panah, klik lantai, atau D-pad di layar sentuh.</dd>
            </div>
            <div className="rounded-[2px] border-2 border-ink/25 bg-parchment-deep/70 p-2.5">
              <dt className="font-silk text-xs font-bold">Interaksi</dt>
              <dd className="mt-1 text-xs text-ink-soft">Tekan E, Spasi, klik langsung objeknya, atau tombol Interaksi.</dd>
            </div>
            <div className="rounded-[2px] border-2 border-ink/25 bg-parchment-deep/70 p-2.5">
              <dt className="font-silk text-xs font-bold">Emote Cepat</dt>
              <dd className="mt-1 text-xs text-ink-soft">Tekan tombol 1 sampai 4 atau ikon emote di kanan layar (Nanda ikut membalas!).</dd>
            </div>
            <div className="rounded-[2px] border-2 border-ink/25 bg-parchment-deep/70 p-2.5">
              <dt className="font-silk text-xs font-bold">Spot Seru Taman</dt>
              <dd className="mt-1 text-xs text-ink-soft">Dek Main & Foto, Dermaga Pancing, Pos Kembang Api, Air Mancur, dan Ayam Taman.</dd>
            </div>
          </dl>
        </section>

        <section className="space-y-2.5 border-t-2 border-ink/20 pt-4">
          <h3 className="font-pixel text-[11px] text-terracotta">Suara & Gerakan</h3>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Efek Suara</span>
            <button
              type="button"
              aria-pressed={soundOn}
              onClick={toggleSound}
              className={`pixel-btn !min-h-[44px] !py-1.5 ${soundOn ? 'gold' : ''}`}
            >
              {soundOn ? 'Aktif' : 'Mati'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Musik Latar</span>
            <button
              type="button"
              aria-pressed={musicState.playing}
              onClick={() => {
                sfx.click();
                music.toggle();
              }}
              className={`pixel-btn !min-h-[44px] !py-1.5 ${musicState.playing ? 'gold' : ''}`}
            >
              {musicState.playing ? 'Berputar' : 'Jeda'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Animasi Lingkungan 3D</span>
            <button
              type="button"
              aria-pressed={motionPaused}
              onClick={() => {
                sfx.click();
                setMotionPaused(!motionPaused);
              }}
              className={`pixel-btn !min-h-[44px] !py-1.5 ${motionPaused ? 'gold' : ''}`}
            >
              {motionPaused ? 'Dijeda' : 'Berjalan'}
            </button>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/20 pt-4">
          {!confirmRestart ? (
            <button
              type="button"
              onClick={() => setConfirmRestart(true)}
              className="pixel-btn ghost text-terracotta"
            >
              Ulang Petualangan dari Awal
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-terracotta">Yakin ulang dari Bab 1?</span>
              <button type="button" onClick={restart} className="pixel-btn primary">
                Ya, Ulang
              </button>
              <button type="button" onClick={() => setConfirmRestart(false)} className="pixel-btn">
                Batal
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {onLockGate && (
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  closeModal();
                  onLockGate();
                }}
                className="pixel-btn"
              >
                Keluar (Kunci Gerbang)
              </button>
            )}
            <button type="button" data-autofocus onClick={closeModal} className="pixel-btn">
              Tutup
            </button>
          </div>
        </section>
      </div>
    </Modal>
  );
}
