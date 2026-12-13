import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { useGame, type CakeDesign, type CakeTopping } from '../../state/gameStore';
import { Modal } from '../ui/Modal';

const FROSTING_OPTS = [
  { hex: '#ffd2e4', label: 'Stroberi Pink' },
  { hex: '#fff4de', label: 'Vanila Krem' },
  { hex: '#b57b5c', label: 'Cokelat Hangat' },
  { hex: '#b8d6b2', label: 'Matcha Sage' },
  { hex: '#c8d9f5', label: 'Blueberry' },
];

const DRIP_OPTS = [
  { hex: '#ff7db4', label: 'Saus Stroberi' },
  { hex: '#5c3322', label: 'Cokelat Leleh' },
  { hex: '#e8a84a', label: 'Karamel Emas' },
  { hex: '#fffaf2', label: 'Krim Putih' },
];

const TOPPING_OPTS: { id: CakeTopping; label: string }[] = [
  { id: 'strawberry', label: 'Stroberi Segar' },
  { id: 'sakura', label: 'Bunga Sakura' },
  { id: 'stars', label: 'Bintang Emas' },
  { id: 'choco', label: 'Choco Sprinkles' },
];

const CANDLE_OPTS = [
  { hex: '#f7d55e', label: 'Emas' },
  { hex: '#ff82ce', label: 'Pink' },
  { hex: '#7cc9f0', label: 'Biru' },
  { hex: '#e05a6d', label: 'Ceri' },
];

function drawCakeCard(canvas: HTMLCanvasElement, d: CakeDesign) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Latar belakang kartu dapur pastel hangat
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#fff7ec');
  bg.addColorStop(1, '#f7e5d2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Bingkai dekoratif
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = '#e4c9a8';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Kilau bintang lembut di latar
  ctx.fillStyle = '#f2be52';
  for (const [sx, sy] of [[44, 52], [312, 48], [62, 134], [298, 128], [326, 200], [36, 205]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Alas piring porselen
  ctx.fillStyle = '#dfd5c5';
  ctx.beginPath();
  ctx.ellipse(w / 2, 246, 122, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fffdf8';
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w / 2, 238, 118, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Badan kue bundar 2 tingkat lembut
  const cx = w / 2;
  const cakeX = cx - 88;
  const cakeY = 148;
  const cakeW = 176;
  const cakeH = 88;

  ctx.fillStyle = d.frosting;
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cakeX, cakeY, cakeW, cakeH, [16, 16, 14, 14]);
  ctx.fill();
  ctx.stroke();

  // Garis krim tengah kue
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(cakeX + 4, cakeY + 46, cakeW - 8, 8);

  // Lelehan saus di puncak kue
  ctx.fillStyle = d.drip;
  ctx.beginPath();
  ctx.moveTo(cakeX, cakeY + 18);
  ctx.quadraticCurveTo(cakeX, cakeY, cakeX + 18, cakeY);
  ctx.lineTo(cakeX + cakeW - 18, cakeY);
  ctx.quadraticCurveTo(cakeX + cakeW, cakeY, cakeX + cakeW, cakeY + 18);
  const drips = [24, 38, 22, 42, 26, 36, 24];
  const step = cakeW / drips.length;
  for (let i = drips.length - 1; i >= 0; i--) {
    const xRight = cakeX + (i + 1) * step;
    const xMid = cakeX + (i + 0.5) * step;
    const xLeft = cakeX + i * step;
    ctx.quadraticCurveTo(xRight - 2, cakeY + drips[i], xMid, cakeY + drips[i]);
    ctx.quadraticCurveTo(xLeft + 2, cakeY + drips[i], xLeft, cakeY + 20);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Topping di atas kue
  const topXs = [cx - 62, cx - 32, cx, cx + 32, cx + 62];
  topXs.forEach((tx, idx) => {
    const ty = cakeY - 3 + (idx % 2) * 3;
    if (d.topping === 'strawberry') {
      ctx.fillStyle = '#e03b4d';
      ctx.beginPath();
      ctx.moveTo(tx, ty + 11);
      ctx.quadraticCurveTo(tx - 11, ty - 2, tx, ty - 12);
      ctx.quadraticCurveTo(tx + 11, ty - 2, tx, ty + 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#479447';
      ctx.beginPath();
      ctx.ellipse(tx, ty - 10, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.topping === 'sakura') {
      ctx.fillStyle = idx % 2 === 0 ? '#ff82ce' : '#ffc2e8';
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(tx + Math.cos(a) * 6, ty - 2 + Math.sin(a) * 6, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff099';
      ctx.beginPath();
      ctx.arc(tx, ty - 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.topping === 'stars') {
      ctx.fillStyle = '#f7d55e';
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const r = p % 2 === 0 ? 11 : 5;
        const a = (p * Math.PI) / 5 - Math.PI / 2;
        const px = tx + Math.cos(a) * r;
        const py = ty - 3 + Math.sin(a) * r;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#5c3322';
      ctx.beginPath();
      ctx.arc(tx, ty - 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = idx % 2 === 0 ? '#ff94c8' : '#ffe680';
      ctx.fillRect(tx - 3, ty - 4, 6, 2.5);
    }
  });

  // Tiga lilin ulang tahun menyala di puncak kue
  for (const lx of [cx - 34, cx, cx + 34]) {
    ctx.fillStyle = d.candleColor;
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2.5;
    ctx.fillRect(lx - 6, cakeY - 56, 12, 46);
    ctx.strokeRect(lx - 6, cakeY - 56, 12, 46);
    // Api lilin hangat
    ctx.fillStyle = '#ff9d3b';
    ctx.beginPath();
    ctx.ellipse(lx, cakeY - 68, 7, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff29e';
    ctx.beginPath();
    ctx.ellipse(lx, cakeY - 66, 3.8, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Papan cokelat/krem tulisan ucapan di depan kue
  const text = d.label.trim() || 'HBD Deca!';
  ctx.fillStyle = '#fffaf2';
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cx - 72, cakeY + 34, 144, 34, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3b2416';
  ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 22), cx, cakeY + 51);

  ctx.fillStyle = '#6e5442';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('DAPUR KUE TAMAN KECIL', cx, 36);
  ctx.fillText('Kreasi Spesial Ulang Tahun', cx, h - 26);
}

export function CakeStudioModal() {
  const closeModal = useGame((s) => s.closeModal);
  const savedCake = useGame((s) => s.cakeDesign);
  const setCakeDesign = useGame((s) => s.setCakeDesign);

  const [draft, setDraft] = useState<CakeDesign>(savedCake);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) drawCakeCard(canvasRef.current, draft);
  }, [draft]);

  const handleSave = () => {
    setCakeDesign(draft);
    closeModal();
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    sfx.click();
    const link = document.createElement('a');
    link.download = 'kue-ulang-tahun-deca.png';
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <Modal title="Dapur Hias Kue Ulang Tahun" onClose={closeModal} width="lg">
      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-5 items-start">
        <div className="flex flex-col items-center gap-3">
          <canvas
            ref={canvasRef}
            width={360}
            height={308}
            className="w-full max-w-[320px] rounded-[3px] border-[2.5px] border-ink bg-[#fff7ec]"
          />
          <button type="button" onClick={handleDownload} className="pixel-btn w-full justify-center text-xs">
            Unduh Kartu Kue PNG
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <p className="font-pixel text-[10px] text-ink-soft mb-1.5">1. Warna Krim Kue</p>
            <div className="flex flex-wrap gap-1.5">
              {FROSTING_OPTS.map((f) => (
                <button
                  key={f.hex}
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setDraft((p) => ({ ...p, frosting: f.hex }));
                  }}
                  className={`pixel-btn !min-h-[36px] !px-2.5 text-xs ${draft.frosting === f.hex ? 'gold' : ''}`}
                >
                  <span className="h-3.5 w-3.5 rounded-full border border-ink" style={{ backgroundColor: f.hex }} />
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-pixel text-[10px] text-ink-soft mb-1.5">2. Saus Lelehan Atas</p>
            <div className="flex flex-wrap gap-1.5">
              {DRIP_OPTS.map((d) => (
                <button
                  key={d.hex}
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setDraft((p) => ({ ...p, drip: d.hex }));
                  }}
                  className={`pixel-btn !min-h-[36px] !px-2.5 text-xs ${draft.drip === d.hex ? 'gold' : ''}`}
                >
                  <span className="h-3.5 w-3.5 rounded-full border border-ink" style={{ backgroundColor: d.hex }} />
                  <span>{d.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-pixel text-[10px] text-ink-soft mb-1.5">3. Topping Spesial</p>
            <div className="grid grid-cols-2 gap-1.5">
              {TOPPING_OPTS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setDraft((p) => ({ ...p, topping: t.id }));
                  }}
                  className={`pixel-btn !min-h-[36px] !px-2.5 text-xs justify-center ${
                    draft.topping === t.id ? 'gold' : ''
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <p className="font-pixel text-[10px] text-ink-soft mb-1.5">4. Warna Lilin</p>
              <div className="flex flex-wrap gap-1.5">
                {CANDLE_OPTS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setDraft((p) => ({ ...p, candleColor: c.hex }));
                    }}
                    className={`pixel-btn !min-h-[34px] !px-2 text-xs ${draft.candleColor === c.hex ? 'gold' : ''}`}
                  >
                    <span className="h-3 w-3 rounded-full border border-ink" style={{ backgroundColor: c.hex }} />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="cake-label-input" className="block font-pixel text-[10px] text-ink-soft mb-1.5">
                5. Tulisan di Kue
              </label>
              <input
                id="cake-label-input"
                type="text"
                maxLength={22}
                value={draft.label}
                onChange={(e) => setDraft((p) => ({ ...p, label: e.target.value }))}
                placeholder="HBD Deca!"
                className="w-full rounded-[3px] border-2 border-ink bg-[#fffdf8] px-3 py-2 font-read text-xs text-ink outline-none focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="pixel-btn">
              Batal
            </button>
            <button type="button" onClick={handleSave} className="pixel-btn primary">
              Taruh di Meja Rumah
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
