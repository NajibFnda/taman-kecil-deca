import { useEffect, useId, useRef, type ReactNode } from 'react';

interface ModalProps {
  title?: ReactNode;
  /** Dipanggil saat Escape / tombol tutup / klik latar. Kosongkan bila modal tak boleh ditutup. */
  onClose?: () => void;
  children: ReactNode;
  /** Lebar maksimum panel. */
  width?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  /** 'parchment' = panel kertas krem, 'bare' = tanpa panel (konten mengatur sendiri). */
  variant?: 'parchment' | 'bare';
  /** Latar belakang overlay. */
  backdrop?: 'dim' | 'night' | 'none';
  className?: string;
  /** Teks aria-label bila tidak ada judul terlihat. */
  ariaLabel?: string;
}

const WIDTHS = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-6xl',
};

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Kerangka dialog: Escape menutup, fokus terkunci di dalam, fokus dikembalikan saat ditutup. */
export function Modal({
  title,
  onClose,
  children,
  width = 'md',
  variant = 'parchment',
  backdrop = 'dim',
  className = '',
  ariaLabel,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeRef.current) {
        e.preventDefault();
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key === 'Tab' && panel) {
        const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const firstEl = items[0];
        const lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, []);

  const bg =
    backdrop === 'night'
      ? 'bg-[#141226]/95'
      : backdrop === 'dim'
        ? 'bg-[#2b2118]/55'
        : 'bg-transparent';

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 ${bg}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : ariaLabel}
        tabIndex={-1}
        className={`anim-pop relative w-full ${WIDTHS[width]} max-h-[calc(100dvh-1.5rem)] overflow-y-auto scroll-pixel outline-none ${
          variant === 'parchment' ? 'pixel-panel p-5 sm:p-7' : ''
        } ${className}`}
      >
        {onClose && variant === 'parchment' && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="pixel-close-btn absolute right-3 top-3"
          >
            <span aria-hidden="true">✕</span>
          </button>
        )}
        {title && (
          <h2 id={titleId} className="font-pixel text-sm sm:text-base leading-relaxed text-ink pr-12 mb-4">
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>
  );
}
