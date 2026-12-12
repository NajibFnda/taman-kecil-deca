import { useCallback, useEffect, useMemo, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { giftConfig } from '../../config/giftConfig';
import {
  clearAdminActivity,
  fetchAdminActivity,
  type ActivityEntry,
  type ActivitySummary,
} from '../../lib/activityClient';
import { Modal } from '../ui/Modal';

interface AdminLogModalProps {
  onEnterGarden: () => void;
  onLockGate: () => void;
}

type FilterId = 'all' | 'story' | 'media' | 'play' | 'wish';

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'story', label: 'Cerita & Bab' },
  { id: 'media', label: 'Surat & Album' },
  { id: 'play', label: 'Aktivitas' },
  { id: 'wish', label: 'Harapan' },
];

const TYPE_META: Record<string, { badge: string; group: FilterId; cls: string }> = {
  login: { badge: 'MASUK', group: 'story', cls: 'bg-gold/60 text-ink' },
  visitor: { badge: 'TAMU', group: 'story', cls: 'bg-parchment-deep text-ink-soft' },
  start: { badge: 'MULAI', group: 'story', cls: 'bg-gold/60 text-ink' },
  step: { badge: 'BAB', group: 'story', cls: 'bg-sage/45 text-ink' },
  candle: { badge: 'LILIN', group: 'story', cls: 'bg-gold/75 text-ink' },
  letter: { badge: 'SURAT', group: 'media', cls: 'bg-terracotta/25 text-terracotta-dark' },
  album: { badge: 'ALBUM', group: 'media', cls: 'bg-terracotta/20 text-terracotta-dark' },
  media: { badge: 'FOTO/VID', group: 'media', cls: 'bg-terracotta/20 text-terracotta-dark' },
  music: { badge: 'MUSIK', group: 'media', cls: 'bg-parchment-deep text-ink' },
  photobooth: { badge: 'FOTO BOOTH', group: 'play', cls: 'bg-gold/50 text-ink' },
  fishing: { badge: 'MANCING', group: 'play', cls: 'bg-sage/35 text-ink' },
  fireworks: { badge: 'KEMBANG API', group: 'play', cls: 'bg-gold/65 text-ink' },
  mochi: { badge: 'MOCHI', group: 'play', cls: 'bg-parchment-deep text-ink' },
  chicken: { badge: 'AYAM', group: 'play', cls: 'bg-parchment-deep text-ink' },
  naca: { badge: 'NACA', group: 'play', cls: 'bg-sage/40 text-ink' },
  nanda: { badge: 'NANDA', group: 'play', cls: 'bg-sage/40 text-ink' },
  arcade: { badge: 'ARCADE', group: 'play', cls: 'bg-parchment-deep text-ink' },
  wish: { badge: 'HARAPAN', group: 'wish', cls: 'bg-terracotta/30 text-terracotta-dark' },
  scene: { badge: 'TAMAN', group: 'play', cls: 'bg-parchment-deep text-ink-soft' },
};

function formatWib(ts: number | null): string {
  if (!ts) return 'Belum ada';
  try {
    return (
      new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date(ts)) + ' WIB'
    );
  } catch {
    return new Date(ts).toLocaleString('id-ID');
  }
}

export function AdminLogModal({ onEnterGarden, onLockGate }: AdminLogModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ActivitySummary | null>(null);
  const [logs, setLogs] = useState<ActivityEntry[]>([]);
  const [filter, setFilter] = useState<FilterId>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchAdminActivity();
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Gagal memuat log.');
      return;
    }
    setSummary(res.summary ?? null);
    setLogs(res.logs ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs;
    return logs.filter((entry) => (TYPE_META[entry.type]?.group ?? 'play') === filter);
  }, [logs, filter]);

  const handleClear = async () => {
    if (!confirmClear) {
      sfx.click();
      setConfirmClear(true);
      return;
    }
    setClearing(true);
    const res = await clearAdminActivity();
    setClearing(false);
    setConfirmClear(false);
    if (res.ok) {
      sfx.chime();
      await load();
    } else {
      setError(res.error || 'Gagal menghapus log.');
    }
  };

  return (
    <Modal width="xl" variant="bare" backdrop="dim" ariaLabel="Log Aktivitas Taman Kecil">
      <div className="pixel-panel flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden bg-parchment">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-ink bg-[#3f5e36] px-4 py-3 text-[#fffaf0]">
          <div>
            <p className="font-silk text-[10px] uppercase tracking-wider text-gold">
              Mode Admin • {giftConfig.senderName}
            </p>
            <h1 className="font-pixel text-xs sm:text-sm leading-relaxed">
              Log Aktivitas {giftConfig.recipientName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                void load();
              }}
              className="pixel-btn !min-h-[38px] !px-3 text-[10px]"
            >
              {loading ? 'Memuat...' : 'Muat Ulang'}
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onEnterGarden();
              }}
              className="pixel-btn gold !min-h-[38px] !px-3 text-[10px]"
            >
              Masuk ke Taman
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onLockGate();
              }}
              className="pixel-btn !min-h-[38px] !px-3 text-[10px]"
            >
              Kunci
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto scroll-pixel p-4 sm:p-5 space-y-4">
          {error && (
            <p role="alert" className="rounded-[2px] border-2 border-terracotta/50 bg-terracotta/15 px-3 py-2 text-xs text-terracotta-dark">
              {error}
            </p>
          )}

          {/* Ringkasan Progres */}
          {summary && (
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-[2px] border-2 border-ink bg-parchment-deep/80 p-3">
                <p className="font-silk text-[10px] uppercase text-ink-soft">Kunjungan &amp; Waktu</p>
                <p className="mt-1 font-pixel text-sm text-ink">{summary.totalVisits}× Masuk</p>
                <p className="mt-0.5 text-[11px] text-ink-soft">
                  Tamu tanpa sandi: {summary.visitorVisits ?? 0}×
                </p>
                <p className="mt-1 text-xs text-ink-soft">Terakhir: {formatWib(summary.lastVisitTs)}</p>
                {summary.lastDevice && (
                  <p className="mt-0.5 text-xs font-medium text-ink">Perangkat: {summary.lastDevice}</p>
                )}
              </div>

              <div className="rounded-[2px] border-2 border-ink bg-parchment-deep/80 p-3">
                <p className="font-silk text-[10px] uppercase text-ink-soft">Progres Cerita</p>
                <p className="mt-1 font-pixel text-sm text-terracotta-dark">
                  Bab {summary.highestStep} / 7
                </p>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-[2px] border border-ink bg-[#fffdf8]">
                  <div
                    className="h-full bg-sage transition-all"
                    style={{ width: `${Math.min(100, Math.round((summary.highestStep / 7) * 100))}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-ink-soft">
                  {giftConfig.quests[Math.min(summary.highestStep - 1, 6)]?.title}
                </p>
              </div>

              <div className="rounded-[2px] border-2 border-ink bg-parchment-deep/80 p-3">
                <p className="font-silk text-[10px] uppercase text-ink-soft">Aktivitas Dicoba</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5 font-silk text-[10px]">
                  {[
                    ['Surat', summary.openedLetter],
                    ['Album', summary.openedAlbum],
                    ['Photobooth', summary.openedPhotobooth],
                    ['Mancing', summary.playedFishing],
                    ['Kembang Api', summary.launchedFireworks],
                  ].map(([label, done]) => (
                    <span
                      key={String(label)}
                      className={`rounded-[2px] border border-ink px-1.5 py-0.5 ${
                        done ? 'bg-gold/70 font-bold text-ink' : 'bg-[#fffdf8] text-ink-soft/60'
                      }`}
                    >
                      {done ? '✓ ' : ''}
                      {label}
                    </span>
                  ))}
                  <span className="rounded-[2px] border border-ink bg-[#fffdf8] px-1.5 py-0.5 text-ink">
                    Mochi ×{summary.pettedMochi}
                  </span>
                  <span className="rounded-[2px] border border-ink bg-[#fffdf8] px-1.5 py-0.5 text-ink">
                    Ayam ×{summary.pettedChicken}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Harapan & Balasan Terbaru yang Ditulis */}
          {summary && (summary.wishText || summary.replyText) && (
            <section className="rounded-[2px] border-[2.5px] border-ink bg-gold/25 p-3.5 shadow-[2px_2px_0_#2b2118]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-pixel text-[11px] text-terracotta-dark">
                  Harapan &amp; Balasan {giftConfig.recipientName}
                </h2>
                {summary.replyMood && (
                  <span className="rounded-[2px] border border-ink bg-gold px-2 py-0.5 font-silk text-[10px] font-bold text-ink">
                    Suasana hati: {summary.replyMood}
                  </span>
                )}
              </div>
              {summary.wishText && (
                <div className="mt-2">
                  <p className="font-silk text-[10px] uppercase text-ink-soft">Harapan Ulang Tahun:</p>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                    {summary.wishText}
                  </p>
                </div>
              )}
              {summary.replyText && (
                <div className="mt-2">
                  <p className="font-silk text-[10px] uppercase text-ink-soft">
                    Balasan untuk {giftConfig.senderName}:
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                    {summary.replyText}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Filter & Daftar Timeline */}
          <section>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setFilter(f.id);
                    }}
                    className={`pixel-btn !min-h-[34px] !px-2.5 text-[10px] ${
                      filter === f.id ? 'gold' : ''
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="font-silk text-[11px] text-ink-soft">
                {filteredLogs.length} catatan
              </span>
            </div>

            {loading ? (
              <div className="rounded-[2px] border-2 border-dashed border-ink/35 bg-parchment-deep/50 p-6 text-center text-xs text-ink-soft">
                Memuat riwayat aktivitas...
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="rounded-[2px] border-2 border-dashed border-ink/35 bg-parchment-deep/50 p-6 text-center text-xs text-ink-soft">
                Belum ada catatan aktivitas untuk kategori ini. Aktivitas akan tercatat otomatis saat {giftConfig.recipientName} masuk menggunakan sandi penerima.
              </div>
            ) : (
              <ul className="space-y-2">
                {filteredLogs.map((entry) => {
                  const meta = TYPE_META[entry.type] ?? {
                    badge: entry.type.toUpperCase(),
                    group: 'play',
                    cls: 'bg-parchment-deep text-ink',
                  };
                  return (
                    <li
                      key={entry.id}
                      className="rounded-[2px] border-2 border-ink bg-[#fffdf8] px-3 py-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-[2px] border border-ink px-1.5 py-0.5 font-silk text-[9px] font-bold ${meta.cls}`}
                          >
                            {meta.badge}
                          </span>
                          {entry.step !== undefined && (
                            <span className="font-silk text-[10px] text-ink-soft">
                              Bab {entry.step}
                            </span>
                          )}
                        </div>
                        <span className="font-silk text-[10px] text-ink-soft">
                          {formatWib(entry.ts)} • {entry.device}
                        </span>
                      </div>
                      <p className="mt-1 text-xs sm:text-sm font-medium text-ink">{entry.label}</p>
                      {entry.detail && (
                        <p className="mt-1 whitespace-pre-wrap rounded-[2px] bg-parchment-deep/65 px-2.5 py-1.5 text-xs text-ink-soft">
                          {entry.detail}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink bg-parchment-deep/85 px-4 py-2.5">
          <p className="text-[11px] text-ink-soft">
            Kunjungan dari mode Admin tidak ikut dicatat di log.
          </p>
          <div className="flex items-center gap-2">
            {confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="pixel-btn ghost !min-h-[34px] !px-2.5 text-[10px]"
              >
                Batal
              </button>
            )}
            <button
              type="button"
              disabled={clearing}
              onClick={() => void handleClear()}
              className="pixel-btn !min-h-[34px] !px-3 text-[10px] text-terracotta-dark"
            >
              {clearing ? 'Menghapus...' : confirmClear ? 'Yakin Hapus Semua Log?' : 'Bersihkan Log Tes'}
            </button>
          </div>
        </footer>
      </div>
    </Modal>
  );
}
