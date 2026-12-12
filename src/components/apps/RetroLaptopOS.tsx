import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { formatTime, getActiveLyricIndex, music, useMusic } from '../../audio/music';
import { initAudio, sfx } from '../../audio/sfx';
import { giftConfig, type Photo } from '../../config/giftConfig';
import { trackActivity } from '../../lib/activityClient';

function isVideoMedia(item?: Photo): boolean {
  if (!item) return false;
  if (item.type === 'video') return true;
  if (item.type === 'image') return false;
  return Boolean(item.src && /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(item.src));
}
import { useGame, type LaptopTab } from '../../state/gameStore';
import { LetterContent } from '../modals/LetterContent';
import {
  CassetteIcon,
  EnvelopeIcon,
  LaptopIcon,
  PhotoIcon,
  WishPenIcon,
} from '../modals/PixelIcons';
import { Modal } from '../ui/Modal';
import { placeholderPhoto } from './placeholderPhotos';

interface RetroLaptopOSProps {
  onClose: () => void;
  isVisitor?: boolean;
  onRequestUnlock?: () => void;
}

const TABS: { id: LaptopTab; label: string; icon: () => React.ReactNode }[] = [
  { id: 'letter', label: 'Surat', icon: () => <EnvelopeIcon size={22} /> },
  { id: 'album', label: 'Album', icon: () => <PhotoIcon size={22} /> },
  { id: 'music', label: 'Musik', icon: () => <CassetteIcon size={22} /> },
  { id: 'wish', label: 'Harapan', icon: () => <WishPenIcon size={22} /> },
];

const MOOD_OPTIONS = ['Terharu', 'Senang Banget', 'Makasih Banyak', 'Mau Jalan Bareng'];

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push('');
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${line} ${words[i]}`;
      if (ctx.measureText(test).width <= maxW) {
        line = test;
      } else {
        out.push(line);
        line = words[i];
      }
    }
    out.push(line);
  }
  return out;
}

const EQ_HEIGHTS = [42, 68, 52, 84, 96, 62, 74, 48, 88, 60, 72, 44];

/** Ilustrasi kaset retro besar (ungu/putih/oranye) dengan gulungan pita berputar (frame_05). */
function RetroCassetteArt({ playing }: { playing: boolean }) {
  return (
    <div className="mx-auto w-full max-w-[270px]">
      <div className="rounded-[4px] border-[3px] border-ink bg-[#6256c7] p-3 shadow-[5px_5px_0_#2b2118]">
        {/* Pita label atas putih + garis merah */}
        <div className="rounded-[2px] border-2 border-ink bg-[#faf6ee] px-2 py-1.5">
          <div className="h-1.5 w-full bg-[#d44a4a]" />
          <div className="mt-1 h-1 w-2/3 bg-[#e8b04a]" />
        </div>

        {/* Jendela pita dengan dua gulungan putih berjeruji mengapit jendela pita oranye */}
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[2px] border-2 border-ink bg-[#231f3a] px-3 py-2.5">
          {[0, 1].map((reel) => (
            <div
              key={reel}
              aria-hidden="true"
              className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[3px] border-ink bg-[#f5f3fa] ${
                reel === 0 ? 'order-1' : 'order-3'
              } ${playing ? 'anim-spin' : ''}`}
            >
              <span className="h-6 w-1.5 bg-[#231f3a]" />
              <span className="absolute h-1.5 w-6 bg-[#231f3a]" />
              <span className="absolute h-3 w-3 rounded-full border-2 border-[#231f3a] bg-[#6256c7]" />
            </div>
          ))}
          <div className="order-2 h-8 flex-1 rounded-[1px] border-2 border-ink bg-[#c96e3a]" />
        </div>

        {/* Trapesium bawah kaset */}
        <div className="mx-auto mt-2.5 flex h-4 w-3/4 items-center justify-around rounded-t-[2px] border-2 border-ink bg-[#352f63]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#faf6ee]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#faf6ee]" />
        </div>
      </div>

      {/* Equalizer bar emas menari saat musik diputar */}
      <div
        aria-hidden="true"
        className="mt-3.5 flex h-8 items-end justify-center gap-1"
      >
        {EQ_HEIGHTS.map((h, i) => (
          <span
            key={i}
            style={{
              height: `${playing ? h : 28}%`,
              animationDelay: `${i * 0.08}s`,
            }}
            className={`w-3.5 rounded-[1px] border-2 border-ink bg-gold transition-[height] duration-200 ${
              playing ? 'anim-eq' : ''
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function RetroLaptopOS({ onClose, isVisitor = false, onRequestUnlock }: RetroLaptopOSProps) {
  const activeTab = useGame((s) => s.laptopTab);
  const setLaptopTab = useGame((s) => s.setLaptopTab);
  const wishText = useGame((s) => s.wishText);
  const replyText = useGame((s) => s.replyText);
  const replyMood = useGame((s) => s.replyMood);
  const setWishDraft = useGame((s) => s.setWishDraft);
  const showToast = useGame((s) => s.showToast);
  const musicState = useMusic();

  const photos = giftConfig.photos;
  const [photoIdx, setPhotoIdx] = useState(0);
  const [imgLoading, setImgLoading] = useState(false);
  const [imgErrorIdx, setImgErrorIdx] = useState<Record<number, boolean>>({});
  const [videoPaused, setVideoPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [wishFeedback, setWishFeedback] = useState<string | null>(null);
  const [wishSentOk, setWishSentOk] = useState(false);
  const [sendingWish, setSendingWish] = useState(false);
  const [showWaFallback, setShowWaFallback] = useState(false);
  const [exportingCard, setExportingCard] = useState(false);

  const volId = useId();
  const baseId = useId();
  const wishFieldId = useId();
  const replyFieldId = useId();

  const buildShareText = () => {
    const wishClean = wishText.trim() || '(Masih disimpan diam-diam di hati)';
    const replyClean = replyText.trim() || `Makasih banyak ya ${giftConfig.senderName} buat Taman Kecil-nya!`;
    return [
      `Kartu Harapan • ${giftConfig.siteTitle}`,
      `Suasana hati: ${replyMood}`,
      '',
      `Harapan ${giftConfig.recipientName}:`,
      wishClean,
      '',
      `Balasan untuk ${giftConfig.senderName}:`,
      replyClean,
    ].join('\n');
  };

  const handleCopyWish = async () => {
    sfx.click();
    const txt = buildShareText();
    try {
      await navigator.clipboard.writeText(txt);
      setWishFeedback('Teks harapan & balasan berhasil disalin!');
      showToast('Pesan berhasil disalin!');
      trackActivity({
        type: 'wish',
        label: 'Menyalin teks Harapan & Balasan',
        detail: txt,
        wishText: wishText.trim(),
        replyText: replyText.trim(),
        replyMood,
      });
    } catch {
      setWishFeedback('Salin manual dari kotak teks ya, browser membatasi akses clipboard.');
    }
  };

  const handleWhatsAppShare = () => {
    sfx.click();
    const txt = buildShareText();
    const num = giftConfig.laptop.whatsappNumber.replace(/\D/g, '');
    const url = num
      ? `https://wa.me/${num}?text=${encodeURIComponent(txt)}`
      : `https://wa.me/?text=${encodeURIComponent(txt)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setWishFeedback('Membuka WhatsApp dengan pesan balasan siap kirim.');
    trackActivity({
      type: 'wish',
      label: 'Klik Kirim Harapan via WhatsApp (wa.me)',
      detail: txt,
      wishText: wishText.trim(),
      replyText: replyText.trim(),
      replyMood,
    });
  };

  const renderWishCardBlob = async (): Promise<Blob | null> => {
    await (document.fonts?.ready ?? Promise.resolve());
    const W = 760;
    const H = 960;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    // Latar kertas perkamen hangat + bingkai ganda piksel
    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = '#d9ccb2';
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Pita judul atas hangat
    ctx.fillStyle = '#9d6738';
    ctx.fillRect(34, 34, W - 68, 72);
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(34, 104, W - 68, 4);
    ctx.fillStyle = '#fffaf0';
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Press Start 2P", monospace';
    ctx.fillText(`KARTU HARAPAN • ${giftConfig.recipientName.toUpperCase()}`, W / 2, 78);

    // Avatar chibi Deca PNG di tengah atas
    const avatar = await new Promise<HTMLImageElement | null>((resolve) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = '/sprites/poses/default-heart.png';
    });
    if (avatar) {
      const ah = 185;
      const aw = (avatar.naturalWidth / Math.max(1, avatar.naturalHeight)) * ah;
      ctx.drawImage(avatar, (W - aw) / 2, 126, aw, ah);
    }

    // Lencana suasana hati
    const moodLabel = `Perasaan hari ini: ${replyMood}`;
    ctx.fillStyle = '#e8b04a';
    ctx.fillRect(W / 2 - 190, 326, 380, 38);
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 3;
    ctx.strokeRect(W / 2 - 190, 326, 380, 38);
    ctx.fillStyle = '#2b2118';
    ctx.font = 'bold 14px "Silkscreen", monospace';
    ctx.fillText(moodLabel, W / 2, 350);

    // Kotak Harapan Ulang Tahun
    const drawSection = (title: string, body: string, yTop: number, boxH: number) => {
      ctx.fillStyle = '#f2ead9';
      ctx.fillRect(62, yTop, W - 124, boxH);
      ctx.strokeStyle = '#2b2118';
      ctx.lineWidth = 3;
      ctx.strokeRect(62, yTop, W - 124, boxH);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#8f3322';
      ctx.font = 'bold 13px "Press Start 2P", monospace';
      ctx.fillText(title, 86, yTop + 34);

      ctx.fillStyle = '#2b2118';
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      const lines = wrapLines(ctx, body, W - 172).slice(0, 5);
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 86, yTop + 68 + idx * 30);
      });
    };

    const wishBody = wishText.trim() || 'Semoga tahun ini selalu penuh ketenangan, tawa kecil, dan hal-hal baik.';
    const replyBody = replyText.trim() || `Terima kasih banyak, ${giftConfig.senderName}, sudah membuat taman kecil ini.`;
    drawSection(`HARAPAN ${giftConfig.recipientName.toUpperCase()}`, wishBody, 390, 220);
    drawSection(`BALASAN UNTUK ${giftConfig.senderName.toUpperCase()}`, replyBody, 632, 220);

    const dateStr = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5c4b3a';
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${giftConfig.gardenName} • ${dateStr}`, W / 2, 896);

    return new Promise<Blob | null>((resolve) => {
      c.toBlob((blob) => resolve(blob), 'image/png');
    });
  };

  const handleDownloadWishCard = async () => {
    if (exportingCard) return;
    setExportingCard(true);
    sfx.chime();
    try {
      const blob = await renderWishCardBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kartu-harapan-deca.png';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setWishFeedback('Kartu harapan PNG berhasil diunduh!');
      showToast('Kartu harapan PNG berhasil diunduh!');
      trackActivity({
        type: 'wish',
        label: 'Mengunduh Kartu Harapan PNG',
        detail: buildShareText(),
        wishText: wishText.trim(),
        replyText: replyText.trim(),
        replyMood,
      });
    } finally {
      setExportingCard(false);
    }
  };

  const handleSendWishDirect = async () => {
    if (sendingWish) return;
    setSendingWish(true);
    setWishSentOk(false);
    setShowWaFallback(false);
    setWishFeedback('Menyiapkan kartu harapan dan mengirim ke WhatsApp...');
    sfx.click();
    try {
      const caption = buildShareText();
      const cardBlob = await renderWishCardBlob();
      const form = new FormData();
      form.append('caption', caption);
      if (cardBlob) {
        form.append('media', cardBlob, 'kartu-harapan-deca.png');
      }

      const res = await fetch('/api/send-wish', {
        method: 'POST',
        body: form,
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;

      if (!res.ok || !data?.ok) {
        setShowWaFallback(true);
        setWishFeedback(
          data?.error ||
            `Pengiriman otomatis sedang terkendala. Kamu tetap bisa kirim langsung ke ${giftConfig.senderName} lewat tombol WhatsApp di bawah ya.`,
        );
        return;
      }

      sfx.chime();
      setWishSentOk(true);
      setShowWaFallback(false);
      setWishFeedback(
        `Kartu harapan dan balasanmu sudah langsung terkirim ke WhatsApp ${giftConfig.senderName}!`,
      );
      showToast(`Terkirim ke WhatsApp ${giftConfig.senderName}!`);
      trackActivity({
        type: 'wish',
        label: `Mengirim Kartu Harapan PNG + balasan ke ${giftConfig.senderName}`,
        detail: caption,
        wishText: wishText.trim(),
        replyText: replyText.trim(),
        replyMood,
      });
    } catch {
      setShowWaFallback(true);
      setWishFeedback(
        `Koneksi ke server sedang terkendala. Kamu tetap bisa kirim lewat tombol WhatsApp di bawah ya.`,
      );
    } finally {
      setSendingWish(false);
    }
  };

  const currentPhoto = photos[photoIdx];
  const currentIsVideo = isVideoMedia(currentPhoto);
  const currentTitle = currentPhoto?.title?.trim() || '';
  const currentCaption = currentPhoto?.caption?.trim() || '';
  const currentLabel = currentTitle || (currentIsVideo ? `Video #${photoIdx + 1}` : `Foto #${photoIdx + 1}`);
  const hasRealSrc = Boolean(currentPhoto?.src && !imgErrorIdx[photoIdx]);
  const resolvedSrc = useMemo(() => {
    if (!currentPhoto) return '';
    if (currentPhoto.src && !imgErrorIdx[photoIdx]) return currentPhoto.src;
    return placeholderPhoto(photoIdx, currentPhoto.title || `Media #${photoIdx + 1}`);
  }, [currentPhoto, photoIdx, imgErrorIdx]);

  useEffect(() => {
    setImgLoading(hasRealSrc && !currentIsVideo);
  }, [photoIdx, hasRealSrc, currentIsVideo]);

  // Catat media foto/video apa yang sedang dilihat Deca di Album
  useEffect(() => {
    if (activeTab !== 'album' || !currentPhoto) return;
    trackActivity({
      type: 'media',
      label: `Melihat ${currentIsVideo ? 'video' : 'foto'} di Album: ${currentLabel}`,
    });
  }, [activeTab, photoIdx, currentPhoto, currentIsVideo, currentLabel]);

  // Simpan draf harapan/balasan ke log admin otomatis setelah berhenti mengetik 2.2 detik
  const lastLoggedWishRef = useRef('');
  useEffect(() => {
    const w = wishText.trim();
    const r = replyText.trim();
    if (!w && !r) return;
    const sig = `${replyMood}|${w}|${r}`;
    if (sig === lastLoggedWishRef.current) return;
    const t = window.setTimeout(() => {
      lastLoggedWishRef.current = sig;
      trackActivity({
        type: 'wish',
        label: 'Menulis Harapan & Balasan di Laptop',
        detail: `Suasana hati: ${replyMood}\nHarapan: ${w || '-'}\nBalasan: ${r || '-'}`,
        wishText: w,
        replyText: r,
        replyMood,
      });
    }, 2200);
    return () => window.clearTimeout(t);
  }, [wishText, replyText, replyMood]);

  useEffect(() => {
    if (activeTab !== 'album' || !currentIsVideo || !hasRealSrc) {
      setVideoPaused(false);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    setVideoPaused(false);
    v.muted = false;
    void v.play().catch(() => {
      v.muted = true;
      void v.play().catch(() => {
        setVideoPaused(true);
      });
    });
  }, [activeTab, photoIdx, currentIsVideo, hasRealSrc]);

  const toggleVideoPlayback = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.muted = false;
      if (musicState.playing) music.pause();
      void v.play().catch(() => {
        v.muted = true;
        void v.play().catch(() => {});
      });
    } else {
      v.pause();
    }
  };

  useEffect(() => {
    if (activeTab !== 'album' || photos.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        sfx.click();
        setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        sfx.click();
        setPhotoIdx((i) => (i + 1) % photos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, photos.length]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
    sfx.click();
    setLaptopTab(TABS[nextIdx].id);
    document.getElementById(`${baseId}-tab-${TABS[nextIdx].id}`)?.focus();
  };

  const currentSong = music.songs[musicState.index] ?? music.songs[0];
  const currentLyrics = currentSong?.lyrics;
  const hasSyncedLyrics = Boolean(currentLyrics && currentLyrics.length > 0 && !musicState.synth);
  const activeLyricIdx = hasSyncedLyrics
    ? getActiveLyricIndex(currentLyrics, musicState.currentTime)
    : -1;
  const lyricsBoxRef = useRef<HTMLDivElement | null>(null);
  const lyricItemRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (activeTab !== 'music' || !hasSyncedLyrics || activeLyricIdx < 0) return;
    const box = lyricsBoxRef.current;
    const el = lyricItemRefs.current[activeLyricIdx];
    if (!box || !el) return;
    const targetTop = Math.max(0, el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2);
    box.scrollTo({ top: targetTop, behavior: 'smooth' });
  }, [activeTab, hasSyncedLyrics, activeLyricIdx]);

  return (
    <Modal width="xl" variant="bare" backdrop="dim" onClose={onClose} ariaLabel={giftConfig.laptop.greeting}>
      {/* Bingkai Desktop Padang Rumput Piksel (frame_04 / frame_05) */}
      <div className="meadow-wallpaper flex max-h-[calc(100dvh-1.5rem)] flex-col items-center gap-3 overflow-hidden rounded-[4px] border-[3px] border-ink p-2.5 sm:p-4 shadow-[6px_6px_0_#2b2118]">
        {/* Jendela Utama OS */}
        <div className="pixel-panel flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-parchment">
          <header className="flex items-center justify-between gap-2 border-b-[2.5px] border-ink bg-[#9d6738] px-3 py-2 sm:px-4 text-[#fffaf0]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border-2 border-ink bg-parchment">
                <LaptopIcon size={18} />
              </span>
              <h2 className="truncate font-pixel text-[11px] sm:text-xs leading-relaxed">
                {giftConfig.laptop.greeting}
              </h2>
            </div>

            <button
              type="button"
              data-autofocus
              onClick={onClose}
              aria-label="Tutup laptop"
              className="pixel-close-btn"
            >
              <span aria-hidden="true">✕</span>
            </button>
          </header>

          <div
            id={`${baseId}-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${activeTab}`}
            className="min-h-0 flex-1 overflow-y-auto scroll-pixel p-4 sm:p-6"
          >
            {/* TAB 1: SURAT */}
            {activeTab === 'letter' && (
              <div className="mx-auto max-w-2xl">
                {isVisitor && (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-2 border-ink/30 bg-gold/25 px-3 py-2 text-xs text-ink">
                    <span>Mode Tamu: Surat pribadi hanya terbuka jika masuk dengan sandi.</span>
                    {onRequestUnlock && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestUnlock();
                        }}
                        className="pixel-btn !min-h-[32px] !px-2.5 text-[10px]"
                      >
                        Masukkan Sandi
                      </button>
                    )}
                  </div>
                )}
                <h3 className="mb-4 font-pixel text-xs sm:text-sm text-ink">
                  {giftConfig.birthdayLetter.title}
                </h3>
                <LetterContent />
              </div>
            )}

            {/* TAB 2: ALBUM FOTO & VIDEO (Bingkai Gelap Teater seperti frame_04) */}
            {activeTab === 'album' && (
              <div className="mx-auto max-w-xl">
                {isVisitor && (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-2 border-ink/30 bg-gold/25 px-3 py-2 text-xs text-ink">
                    <span>Mode Tamu: Foto &amp; video kenangan asli terkunci (menampilkan contoh).</span>
                    {onRequestUnlock && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestUnlock();
                        }}
                        className="pixel-btn !min-h-[32px] !px-2.5 text-[10px]"
                      >
                        Buka Sandi
                      </button>
                    )}
                  </div>
                )}
                {photos.length === 0 ? (
                  <div className="rounded-[2px] border-2 border-dashed border-ink/40 bg-parchment-deep/60 p-8 text-center">
                    <p className="font-silk text-sm text-ink">Belum ada foto atau video di album.</p>
                    <p className="mt-2 text-xs text-ink-soft">
                      Tambahkan daftar media di file src/config/giftConfig.ts agar muncul di sini.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex min-h-[220px] items-center justify-center">
                      <div className="relative inline-flex max-w-full overflow-hidden rounded-[2px] border-[3px] border-ink bg-[#151211] shadow-[3px_3px_0_#2b2118]">
                        {imgLoading && !currentIsVideo && (
                          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#151211]/85 font-silk text-xs text-parchment">
                            Memuat media...
                          </div>
                        )}
                        {currentIsVideo && hasRealSrc ? (
                          <div
                            role="button"
                            tabIndex={0}
                            aria-label={
                              videoPaused
                                ? `Putar video ${currentLabel}`
                                : `Jeda video ${currentLabel}`
                            }
                            aria-pressed={videoPaused}
                            onClick={toggleVideoPlayback}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggleVideoPlayback();
                              }
                            }}
                            className="relative block cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                          >
                            <video
                              ref={videoRef}
                              key={resolvedSrc}
                              src={resolvedSrc}
                              poster={currentPhoto.poster}
                              autoPlay
                              loop
                              playsInline
                              preload="auto"
                              onPlay={() => {
                                setVideoPaused(false);
                                if (musicState.playing) music.pause();
                              }}
                              onPause={() => setVideoPaused(true)}
                              onLoadedData={() => setImgLoading(false)}
                              onError={() => {
                                setImgLoading(false);
                                setImgErrorIdx((prev) => ({ ...prev, [photoIdx]: true }));
                              }}
                              className="block h-auto max-h-[380px] w-auto max-w-full sm:max-h-[420px]"
                            />
                            {videoPaused && (
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/35"
                              >
                                <span className="flex h-12 w-12 items-center justify-center rounded-[2px] border-[3px] border-ink bg-gold font-pixel text-sm text-ink shadow-[3px_3px_0_#2b2118]">
                                  ▶
                                </span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <img
                            key={resolvedSrc}
                            src={resolvedSrc}
                            alt={currentLabel}
                            onLoad={() => setImgLoading(false)}
                            onError={() => {
                              setImgLoading(false);
                              if (currentPhoto.src) {
                                setImgErrorIdx((prev) => ({ ...prev, [photoIdx]: true }));
                              }
                            }}
                            className="block h-auto max-h-[380px] w-auto max-w-full sm:max-h-[420px]"
                          />
                        )}
                      </div>
                    </div>

                    {imgErrorIdx[photoIdx] && (
                      <p
                        role="status"
                        className="mt-2 rounded-[2px] border-2 border-terracotta-dark bg-terracotta/10 px-2.5 py-1.5 text-xs text-terracotta-dark"
                      >
                        Media asli tidak ditemukan atau gagal diputar. Cek kembali path di src/config/giftConfig.ts.
                      </p>
                    )}

                    {(currentTitle || currentCaption) && (
                      <div className="mt-3 text-center">
                        {currentTitle && (
                          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                            <p className="font-pixel text-xs sm:text-sm leading-snug text-ink">{currentTitle}</p>
                            {currentIsVideo && (
                              <span className="rounded-[2px] border-2 border-ink bg-gold px-1.5 py-0.5 font-silk text-[10px] font-bold text-ink">
                                VIDEO
                              </span>
                            )}
                          </div>
                        )}
                        {currentCaption && (
                          <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-ink-soft">
                            {currentCaption}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Strip Thumbnail + Navigasi */}
                    <div className="mt-4 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        aria-label="Media sebelumnya"
                        onClick={() => {
                          sfx.click();
                          setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
                        }}
                        className="pixel-btn !px-3"
                      >
                        ◀
                      </button>

                      <div className="flex gap-2 overflow-x-auto py-1">
                        {photos.map((p, idx) => {
                          const active = idx === photoIdx;
                          const isVid = isVideoMedia(p);
                          const itemLabel = p.title?.trim() || (isVid ? `Video #${idx + 1}` : `Foto #${idx + 1}`);
                          const thumbSrc = isVid
                            ? p.poster || placeholderPhoto(idx, itemLabel)
                            : p.src && !imgErrorIdx[idx]
                              ? p.src
                              : placeholderPhoto(idx, itemLabel);
                          return (
                            <button
                              key={`${itemLabel}-${idx}`}
                              type="button"
                              aria-label={isVid ? `Lihat video ${itemLabel}` : `Lihat foto ${itemLabel}`}
                              aria-current={active ? 'true' : undefined}
                              onClick={() => {
                                sfx.click();
                                setPhotoIdx(idx);
                              }}
                              className={`relative shrink-0 overflow-hidden rounded-[2px] border-[3px] p-0.5 transition-transform ${
                                active
                                  ? 'border-gold bg-gold -translate-y-0.5 shadow-[2px_2px_0_#2b2118]'
                                  : 'border-ink bg-parchment-deep opacity-80 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={thumbSrc}
                                alt=""
                                width={64}
                                height={48}
                                className="block h-12 w-16 object-cover"
                              />
                              {isVid && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute right-1 bottom-1 rounded-[1px] border border-ink bg-ink/90 px-1 py-0.5 font-pixel text-[7px] leading-none text-gold"
                                >
                                  ▶
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        aria-label="Media berikutnya"
                        onClick={() => {
                          sfx.click();
                          setPhotoIdx((i) => (i + 1) % photos.length);
                        }}
                        className="pixel-btn !px-3"
                      >
                        ▶
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 3: MUSIK KASET RETRO + EQUALIZER EMAS (frame_05) */}
            {activeTab === 'music' && (
              <div className="mx-auto max-w-lg text-center">
                {music.songs.length === 0 ? (
                  <div className="rounded-[2px] border-2 border-dashed border-ink/40 bg-parchment-deep/60 p-8 text-center">
                    <p className="font-silk text-sm text-ink">Belum ada lagu di daftar putar.</p>
                    <p className="mt-2 text-xs text-ink-soft">
                      Tambahkan lagu pada array songs di src/config/giftConfig.ts.
                    </p>
                  </div>
                ) : (
                  <>
                    <RetroCassetteArt playing={musicState.playing} />

                    <div className="mt-4">
                      <p className="font-pixel text-xs sm:text-sm leading-relaxed text-ink">
                        {currentSong.title}
                      </p>
                      <p className="mt-1 text-xs sm:text-sm text-ink-soft">
                        {currentSong.artist}
                        {musicState.synth ? ' • versi 8-bit' : ''}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        aria-label="Lagu sebelumnya"
                        onClick={() => {
                          initAudio();
                          sfx.click();
                          music.prev();
                        }}
                        className="pixel-btn !px-3"
                      >
                        ◀
                      </button>

                      <button
                        type="button"
                        aria-pressed={musicState.playing}
                        onClick={() => {
                          initAudio();
                          sfx.click();
                          music.toggle();
                        }}
                        className="pixel-btn gold min-w-[136px]"
                      >
                        {musicState.loading ? 'Memuat...' : musicState.playing ? 'Jeda' : 'Putar'}
                      </button>

                      <button
                        type="button"
                        aria-label="Lagu berikutnya"
                        onClick={() => {
                          initAudio();
                          sfx.click();
                          music.next();
                        }}
                        className="pixel-btn !px-3"
                      >
                        ▶
                      </button>
                    </div>

                    {currentSong.src && !musicState.synth && (
                      <div className="mx-auto mt-3 flex max-w-sm items-center gap-2.5">
                        <span className="w-10 shrink-0 text-right font-silk text-[11px] tabular-nums text-ink-soft">
                          {formatTime(musicState.currentTime)}
                        </span>
                        <input
                          type="range"
                          aria-label="Posisi waktu lagu"
                          min={0}
                          max={musicState.duration > 0 ? musicState.duration : 1}
                          step={0.5}
                          value={Math.min(musicState.currentTime, musicState.duration > 0 ? musicState.duration : 1)}
                          onChange={(e) => {
                            initAudio();
                            music.seek(parseFloat(e.target.value));
                          }}
                          className="h-3 flex-1 cursor-pointer accent-terracotta"
                        />
                        <span className="w-10 shrink-0 text-left font-silk text-[11px] tabular-nums text-ink-soft">
                          {musicState.duration > 0 ? formatTime(musicState.duration) : '--:--'}
                        </span>
                      </div>
                    )}

                    <div className="mx-auto mt-4 flex max-w-xs items-center gap-3">
                      <label htmlFor={volId} className="shrink-0 font-silk text-[11px] text-ink-soft">
                        Volume musik • {Math.round(musicState.volume * 100)}%
                      </label>
                      <input
                        id={volId}
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={musicState.volume}
                        onChange={(e) => music.setVolume(parseFloat(e.target.value))}
                        className="h-3 flex-1 accent-terracotta"
                      />
                    </div>

                    {musicState.notice && (
                      <p role="status" className="mt-2 text-xs text-terracotta-dark">
                        {musicState.notice}
                      </p>
                    )}

                    {hasSyncedLyrics && currentLyrics && (
                      <div className="mt-4 overflow-hidden rounded-[2px] border-[2.5px] border-ink bg-parchment-deep/80 text-left shadow-[2px_2px_0_#2b2118]">
                        <div className="flex items-center justify-between border-b-2 border-ink bg-ink/10 px-3 py-1.5">
                          <span className="font-pixel text-[9px] text-ink">LIRIK LAGU</span>
                          <span className="font-silk text-[10px] text-ink-soft">
                            {musicState.playing ? 'Sinkron otomatis' : 'Klik baris untuk putar'}
                          </span>
                        </div>
                        <div
                          ref={lyricsBoxRef}
                          className="relative max-h-[188px] overflow-y-auto scroll-pixel px-2 py-2.5 space-y-1"
                        >
                          {activeLyricIdx === -1 && musicState.playing && (
                            <p className="px-2.5 py-1 text-center font-silk text-[11px] text-ink-soft">
                              ♪ Intro... ♪
                            </p>
                          )}
                          {currentLyrics.map((line, idx) => {
                            if (!line.text.trim()) {
                              if (idx === activeLyricIdx && musicState.playing) {
                                return (
                                  <p
                                    key={`gap-${idx}`}
                                    className="px-2.5 py-1 text-center font-silk text-[11px] text-terracotta-dark"
                                  >
                                    ♪ Instrumental ♪
                                  </p>
                                );
                              }
                              return null;
                            }
                            const isActive = idx === activeLyricIdx;
                            const isPast = activeLyricIdx >= 0 && idx < activeLyricIdx;
                            return (
                              <button
                                key={`${line.time}-${idx}`}
                                ref={(el) => {
                                  lyricItemRefs.current[idx] = el;
                                }}
                                type="button"
                                onClick={() => {
                                  initAudio();
                                  sfx.click();
                                  music.seek(line.time);
                                }}
                                aria-current={isActive ? 'true' : undefined}
                                className={`block w-full rounded-[2px] px-2.5 py-1.5 text-left text-xs sm:text-sm leading-snug transition-colors ${
                                  isActive
                                    ? 'border-l-4 border-terracotta bg-gold/55 font-semibold text-ink shadow-[1px_1px_0_#2b2118]'
                                    : isPast
                                      ? 'text-ink-soft/65 hover:bg-parchment hover:text-ink'
                                      : 'text-ink-soft hover:bg-parchment hover:text-ink'
                                }`}
                              >
                                {line.text}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <ul className="mt-4 space-y-1.5 text-left" aria-label="Daftar lagu">
                      {music.songs.map((s, idx) => {
                        const active = idx === musicState.index;
                        return (
                          <li key={`${s.title}-${idx}`}>
                            <button
                              type="button"
                              onClick={() => {
                                initAudio();
                                sfx.click();
                                music.play(idx);
                              }}
                              aria-current={active ? 'true' : undefined}
                              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[2px] border-2 border-ink px-3 py-1.5 text-left transition-colors ${
                                active
                                  ? 'bg-gold/55 font-semibold text-ink'
                                  : 'bg-parchment-deep/65 text-ink hover:bg-parchment-deep'
                              }`}
                            >
                              <span className="truncate text-sm">
                                {idx + 1}. {s.title}
                              </span>
                              <span className="shrink-0 font-silk text-[11px] text-ink-soft">
                                {active && musicState.playing ? 'Diputar' : s.artist}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>
            )}

            {/* TAB 4: HARAPAN & BALASAN DECA */}
            {activeTab === 'wish' && (
              <div className="mx-auto max-w-2xl space-y-4">
                <div className="flex flex-col items-center gap-3 rounded-[2px] border-2 border-ink bg-parchment-deep/75 p-4 sm:flex-row sm:text-left text-center">
                  <img
                    src="/sprites/poses/default-heart.png"
                    alt={`Avatar ${giftConfig.recipientName}`}
                    width={64}
                    height={88}
                    className="h-20 w-[58px] shrink-0 object-contain"
                  />
                  <div>
                    <h3 className="font-pixel text-xs leading-relaxed text-terracotta-dark">
                      Tulis Harapan &amp; Balasanmu
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-ink-soft">
                      Catatanmu tersimpan otomatis di browser ini. Kamu bisa mengunduhnya sebagai kartu kenangan PNG atau mengirimkannya ke {giftConfig.senderName}.
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 font-silk text-xs font-bold text-ink">Suasana hati setelah keliling taman:</p>
                  <div className="flex flex-wrap gap-2">
                    {MOOD_OPTIONS.map((mood) => {
                      const active = replyMood === mood;
                      return (
                        <button
                          key={mood}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            sfx.click();
                            setWishDraft({ replyMood: mood });
                          }}
                          className={`pixel-btn !min-h-[44px] !px-3 !py-1.5 text-[10px] ${active ? 'gold' : ''}`}
                        >
                          {active ? `✓ ${mood}` : mood}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label htmlFor={wishFieldId} className="mb-1.5 block font-silk text-xs font-bold text-ink">
                      Harapan ulang tahun {giftConfig.recipientName} tahun ini:
                    </label>
                    <textarea
                      id={wishFieldId}
                      rows={3}
                      maxLength={320}
                      value={wishText}
                      onChange={(e) => setWishDraft({ wishText: e.target.value })}
                      placeholder="Contoh: Semoga tahun ini selalu sehat, tenang, dan makin banyak momen seru bareng..."
                      className="w-full rounded-[2px] border-2 border-ink bg-[#fffdf8] p-3 font-read text-sm leading-relaxed text-ink placeholder:text-ink-soft/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                    />
                  </div>

                  <div>
                    <label htmlFor={replyFieldId} className="mb-1.5 block font-silk text-xs font-bold text-ink">
                      Pesan balasan untuk {giftConfig.senderName}:
                    </label>
                    <textarea
                      id={replyFieldId}
                      rows={3}
                      maxLength={320}
                      value={replyText}
                      onChange={(e) => setWishDraft({ replyText: e.target.value })}
                      placeholder={`Tulis apa pun yang mau kamu bilang ke ${giftConfig.senderName}...`}
                      className="w-full rounded-[2px] border-2 border-ink bg-[#fffdf8] p-3 font-read text-sm leading-relaxed text-ink placeholder:text-ink-soft/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                    />
                  </div>
                </div>

                {wishFeedback && (
                  <p
                    role="status"
                    className={`rounded-[2px] border-2 px-3 py-2 text-xs font-medium text-ink ${
                      wishSentOk
                        ? 'border-sage-dark/50 bg-sage/25'
                        : 'border-ink/25 bg-gold/25'
                    }`}
                  >
                    {wishFeedback}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {!isVisitor ? (
                    <button
                      type="button"
                      disabled={sendingWish}
                      onClick={handleSendWishDirect}
                      className="pixel-btn gold"
                    >
                      {sendingWish
                        ? 'Mengirim...'
                        : wishSentOk
                          ? `✓ Kirim Lagi ke ${giftConfig.senderName}`
                          : `Kirim ke ${giftConfig.senderName}`}
                    </button>
                  ) : (
                    <span className="rounded-[2px] border-2 border-ink/25 bg-parchment-deep px-3 py-2 text-xs text-ink-soft">
                      Mode Tamu: Kirim ke WhatsApp hanya aktif jika masuk dengan sandi.
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={exportingCard || sendingWish}
                    onClick={handleDownloadWishCard}
                    className="pixel-btn primary"
                  >
                    {exportingCard ? 'Menyiapkan PNG...' : 'Unduh Kartu PNG'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyWish}
                    className="pixel-btn"
                  >
                    Salin Teks
                  </button>
                  {showWaFallback && (
                    <button
                      type="button"
                      onClick={handleWhatsAppShare}
                      className="pixel-btn"
                    >
                      Buka WhatsApp
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Dock Bawah Kotak Berbingkai di Atas Padang Rumput (frame_04 / frame_05) */}
        <div
          role="tablist"
          aria-label="Menu Laptop Kenangan"
          className="pixel-panel grid w-full max-w-xl grid-cols-4 gap-1.5 sm:gap-2 p-1.5 sm:p-2"
        >
          {TABS.map((t, idx) => {
            const selected = activeTab === t.id;
            return (
              <button
                key={t.id}
                id={`${baseId}-tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${t.id}`}
                tabIndex={selected ? 0 : -1}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                onClick={() => {
                  sfx.click();
                  setLaptopTab(t.id);
                }}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-[2px] border-2 border-ink px-0.5 py-1.5 font-silk text-[9px] sm:text-xs transition-transform ${
                  selected
                    ? 'bg-gold font-bold text-ink shadow-[2px_2px_0_#2b2118] -translate-y-0.5'
                    : 'bg-parchment-deep/80 text-ink hover:bg-[#fffaf0]'
                }`}
              >
                {t.icon()}
                <span className="truncate max-w-full">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
