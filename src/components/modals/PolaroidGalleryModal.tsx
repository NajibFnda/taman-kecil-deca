import { useState } from 'react';
import { sfx } from '../../audio/sfx';
import { useGame, type SavedStrip } from '../../state/gameStore';
import { Modal } from '../ui/Modal';

export function PolaroidGalleryModal() {
  const closeModal = useGame((s) => s.closeModal);
  const savedStrips = useGame((s) => s.savedStrips);
  const deletePhotoboothStrip = useGame((s) => s.deletePhotoboothStrip);
  const [selected, setSelected] = useState<SavedStrip | null>(savedStrips[0] ?? null);

  const active = selected && savedStrips.some((s) => s.id === selected.id) ? selected : (savedStrips[0] ?? null);

  const handleDownload = (item: SavedStrip) => {
    sfx.click();
    const link = document.createElement('a');
    link.download = `polaroid-taman-kecil-${item.id}.jpg`;
    link.href = item.dataUrl;
    link.click();
  };

  return (
    <Modal title="Tali Foto Polaroid Kamar" onClose={closeModal} width="lg">
      {savedStrips.length === 0 ? (
        <div className="rounded-[3px] border-2 border-ink bg-[#fffaf0] p-6 text-center space-y-3">
          <p className="font-pixel text-xs text-terracotta">Tali Fotonya Masih Kosong</p>
          <p className="font-read text-sm text-ink-soft leading-relaxed max-w-md mx-auto">
            Yuk main ke <strong>Sudut Foto (Photobooth)</strong> di taman, boleh foto solo, berdua sama Nanda,
            atau bertiga sama Naca! Setiap hasil strip fotomu otomatis terpajang di tali lampu peri di atas kasur ini.
          </p>
          <div className="pt-2">
            <button type="button" onClick={closeModal} className="pixel-btn primary">
              Oke, Siap!
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 items-start">
          {active && (
            <div className="flex flex-col items-center gap-3 rounded-[3px] border-2 border-ink bg-[#fffaf0] p-3">
              <img
                src={active.dataUrl}
                alt={active.label}
                className="max-h-[380px] w-auto rounded-[2px] border-2 border-ink object-contain shadow-[3px_3px_0_#2b2118]"
              />
              <div className="text-center">
                <p className="font-read text-xs font-bold text-ink">{active.label}</p>
                <p className="font-read text-[11px] text-ink-soft">{active.createdAt}</p>
              </div>
              <div className="flex w-full gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(active)}
                  className="pixel-btn gold flex-1 justify-center !min-h-[36px] text-xs"
                >
                  Unduh
                </button>
                <button
                  type="button"
                  onClick={() => deletePhotoboothStrip(active.id)}
                  className="pixel-btn !min-h-[36px] !px-2.5 text-xs"
                  title="Lepas foto dari tali kamar"
                >
                  Lepas
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <p className="font-read text-xs sm:text-sm text-ink-soft">
              Ada <strong>{savedStrips.length}</strong> kenangan Photobooth yang tergantung di atas kasurmu (4 foto terbaru tampil langsung di dinding 3D):
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {savedStrips.map((strip) => {
                const isCur = active?.id === strip.id;
                return (
                  <button
                    key={strip.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setSelected(strip);
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-[3px] border-2 p-2 transition-transform hover:-translate-y-0.5 ${
                      isCur ? 'border-ink bg-gold/40 shadow-[3px_3px_0_#2b2118]' : 'border-ink/60 bg-[#fffaf0]'
                    }`}
                  >
                    <img
                      src={strip.dataUrl}
                      alt={strip.label}
                      className="h-28 w-auto rounded-[2px] border border-ink/40 object-contain"
                    />
                    <span className="font-read text-[10px] font-bold text-ink line-clamp-1">{strip.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end pt-2">
              <button type="button" onClick={closeModal} className="pixel-btn primary">
                Tutup Galeri
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
