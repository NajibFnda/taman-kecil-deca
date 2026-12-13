import { useGame, type WorldOutfit } from '../../state/gameStore';
import { Modal } from '../ui/Modal';

const OUTFIT_OPTIONS: {
  id: WorldOutfit;
  name: string;
  desc: string;
  swatch: string;
  previewUrl: string;
}[] = [
  {
    id: 'default',
    name: 'Sage & Krem',
    desc: 'Outfit utama sweater sage lembut & hijab krem hangat.',
    swatch: '#9cb59f',
    previewUrl: '/sprites/poses/deca-sit.png',
  },
  {
    id: 'ivory',
    name: 'Serba Putih Gading',
    desc: 'Nuansa putih gading bersih yang anggun & manis.',
    swatch: '#f3ede2',
    previewUrl: '/sprites/poses/deca-ivory-sit.png',
  },
  {
    id: 'pink',
    name: 'Sakura Pink',
    desc: 'Sweater pink pastel serasi dengan taman bunga pink!',
    swatch: '#e8a8c7',
    previewUrl: '/sprites/poses/deca-pink-sit.png',
  },
];

export function WardrobeModal() {
  const closeModal = useGame((s) => s.closeModal);
  const playerOutfit = useGame((s) => s.playerOutfit);
  const wearCrown = useGame((s) => s.wearCrown);
  const setPlayerOutfit = useGame((s) => s.setPlayerOutfit);
  const setWearCrown = useGame((s) => s.setWearCrown);

  const active = OUTFIT_OPTIONS.find((o) => o.id === playerOutfit) ?? OUTFIT_OPTIONS[0];

  return (
    <Modal title="Lemari Pakaian Deca" onClose={closeModal} width="md">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-4 rounded-[3px] border-2 border-ink bg-parchment-deep/70 p-4">
          <div className="relative flex h-36 w-32 shrink-0 items-center justify-center rounded-[3px] border-2 border-ink bg-[#fffaf0]">
            {wearCrown && (
              <svg
                width="42"
                height="26"
                viewBox="0 0 24 16"
                shapeRendering="crispEdges"
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 drop-shadow-[0_2px_0_rgba(43,33,24,0.45)]"
              >
                <rect x="2" y="11" width="20" height="4" fill="#2b2118" />
                <rect x="3" y="12" width="18" height="2" fill="#f7d55e" />
                <rect x="3" y="5" width="4" height="7" fill="#e8b04a" />
                <rect x="10" y="2" width="4" height="10" fill="#f7d55e" />
                <rect x="17" y="5" width="4" height="7" fill="#e8b04a" />
                <rect x="7" y="8" width="3" height="4" fill="#e8b04a" />
                <rect x="14" y="8" width="3" height="4" fill="#e8b04a" />
                <rect x="11" y="6" width="2" height="2" fill="#ff7ac8" />
                <rect x="4" y="8" width="2" height="2" fill="#fff6fa" />
                <rect x="18" y="8" width="2" height="2" fill="#fff6fa" />
              </svg>
            )}
            <img
              src={active.previewUrl}
              alt={active.name}
              className="h-32 w-auto object-contain select-none"
            />
          </div>
          <div className="text-center sm:text-left">
            <p className="font-pixel text-[11px] text-terracotta mb-1">{active.name}</p>
            <p className="font-read text-xs sm:text-sm text-ink-soft leading-relaxed">{active.desc}</p>
            <p className="mt-2 font-read text-[11px] text-ink-soft">
              Pilihan bajumu langsung berubah di seluruh taman & rumah 3D!
            </p>
          </div>
        </div>

        <div>
          <p className="font-pixel text-[10px] uppercase tracking-wider text-ink-soft mb-2">
            Pilih Baju Jalan-Jalan
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {OUTFIT_OPTIONS.map((opt) => {
              const selected = opt.id === playerOutfit;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlayerOutfit(opt.id)}
                  className={`pixel-btn flex-col !items-start !justify-start gap-1.5 !p-3 text-left ${
                    selected ? 'gold' : ''
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="inline-block h-4 w-4 rounded-[2px] border-2 border-ink shrink-0"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    {selected && <span className="font-pixel text-[9px] text-ink">DIPAKAI</span>}
                  </div>
                  <span className="font-read text-xs font-bold text-ink">{opt.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[3px] border-2 border-ink bg-[#fffaf0] px-4 py-3">
          <div>
            <p className="font-read text-xs sm:text-sm font-bold text-ink">Mahkota Ulang Tahun Emas</p>
            <p className="font-read text-[11px] text-ink-soft">
              Pasang mahkota mungil berhias permata pink di atas kepala Deca.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWearCrown(!wearCrown)}
            className={`pixel-btn !min-h-[38px] !px-3.5 text-xs ${wearCrown ? 'primary' : 'gold'}`}
          >
            {wearCrown ? 'Lepas Mahkota' : 'Pakai Mahkota'}
          </button>
        </div>

        <div className="flex justify-end pt-1">
          <button type="button" onClick={closeModal} className="pixel-btn primary">
            Selesai Ganti Baju
          </button>
        </div>
      </div>
    </Modal>
  );
}
