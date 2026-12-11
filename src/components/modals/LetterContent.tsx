import { giftConfig } from '../../config/giftConfig';

/**
 * Isi surat ulang tahun (tanpa judul dan tanpa tombol).
 * Tinggi baris 32px mengikuti garis kertas `paper-lines`.
 */
export function LetterContent() {
  const { opening, paragraphs, closing, signature } = giftConfig.birthdayLetter;

  return (
    <div className="paper-lines relative rounded-[2px] border-2 border-ink/20 px-5 py-8 sm:px-9 font-read text-[15px] sm:text-base leading-8 text-ink">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-3 w-px bg-terracotta/30 sm:left-6"
      />
      <p className="font-semibold italic">{opening}</p>
      {paragraphs.map((p, i) => (
        <p key={i} className="mt-8 indent-6 text-ink/90">
          {p}
        </p>
      ))}
      <div className="mt-8 text-right">
        <p className="italic text-ink-soft">{closing}</p>
        <p className="font-semibold italic text-terracotta">{signature}</p>
      </div>
    </div>
  );
}
