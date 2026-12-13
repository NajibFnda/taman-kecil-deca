import { useGame, type WorldOutfit } from '../../state/gameStore';
import { Modal } from '../ui/Modal';

const OUTFIT_OPTIONS: {
  id: WorldOutfit;
  name: string;
  desc: string;
  swatch: string;
  decaUrl: string;
  nacaUrl: string;
  nandaUrl: string;
}[] = [
  {
    id: 'default',
    name: 'Sage & Krem',
    desc: 'Outfit utama serasi sage lembut & krem hangat untuk Deca, Naca, dan Nanda.',
    swatch: '#9cb59f',
    decaUrl: '/sprites/poses/deca-sit.png',
    nacaUrl: '/sprites/poses/naca-sit.png',
    nandaUrl: '/sprites/poses/nanda-sit.png',
  },
  {
    id: 'ivory',
    name: 'Serba Putih Gading',
    desc: 'Nuansa putih gading bersih yang anggun & couple-an sekeluarga.',
    swatch: '#f3ede2',
    decaUrl: '/sprites/poses/deca-ivory-sit.png',
    nacaUrl: '/sprites/poses/naca-ivory-sit.png',
    nandaUrl: '/sprites/poses/nanda-ivory-sit.png',
  },
  {
    id: 'pink',
    name: 'Sakura Pink',
    desc: 'Nuansa sakura pink pastel serasi bertiga dengan taman bunga pink!',
    swatch: '#e8a8c7',
    decaUrl: '/sprites/poses/deca-pink-sit.png',
    nacaUrl: '/sprites/poses/naca-pink-sit.png',
    nandaUrl: '/sprites/poses/nanda-pink-sit.png',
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
    <Modal title="Lemari Baju Couple Sekeluarga" onClose={closeModal} width="md">
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-3 rounded-[3px] border-2 border-ink bg-parchment-deep/70 p-4">
          <div className="flex items-end justify-center gap-2 sm:gap-4 rounded-[3px] border-2 border-ink bg-[#fffaf0] px-4 py-3 w-full">
            <div className="relative flex flex-col items-center">
              {wearCrown && (
                <svg
                  width="36"
                  height="22"
                  viewBox="0 0 24 16"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                  className="pointer-events-none -mb-2 drop-shadow-[0_2px_0_rgba(43,33,24,0.45)]"
                >
                  <rect x="2" y="11" width="20" height="4" fill="#2b2118" />
                  <rect x="3" y="12" width="18" height="2" fill="#f7d55e" />
                  <rect x="3" y="5" width="4" height="7" fill="#e8b04a" />
                  <rect x="10" y="2" width="4" height="10" fill="#f7d55e" />
                  <rect x="17" y="5" width="4" height="7" fill="#e8b04a" />
                  <rect x="7" y="8" width="3" height="4" fill="#e8b04a" />
                  <rect x="14" y="8" width="3" height="4" fill="#e8b04a" />
                  <rect x="11" y="6" width="2" height="2" fill="#ff7ac8" />
                </svg>
              )}
              <img src={active.decaUrl} alt="Deca" className="h-28 w-auto object-contain select-none" />
              <span className="font-read text-[10px] font-bold text-ink-soft mt-0.5">Deca</span>
            </div>
            <div className="flex flex-col items-center">
              <img src={active.nacaUrl} alt="Naca" className="h-22 w-auto object-contain select-none" />
              <span className="font-read text-[10px] font-bold text-ink-soft mt-0.5">Naca</span>
            </div>
            <div className="flex flex-col items-center">
              <img src={active.nandaUrl} alt="Nanda" className="h-28 w-auto object-contain select-none" />
              <span className="font-read text-[10px] font-bold text-ink-soft mt-0.5">Nanda</span>
            </div>
          </div>
          <div className="text-center">
            <p className="font-pixel text-[11px] text-terracotta mb-1">{active.name}</p>
            <p className="font-read text-xs sm:text-sm text-ink-soft leading-relaxed">{active.desc}</p>
            <p className="mt-1 font-read text-[11px] text-ink-soft">
              Begitu Deca ganti baju, Nanda & Naca langsung ikut ganti baju serasi di seluruh taman & rumah!
            </p>
          </div>
        </div>

        <div>
          <p className="font-pixel text-[10px] uppercase tracking-wider text-ink-soft mb-2">
            Pilih Baju Couple Sekeluarga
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
