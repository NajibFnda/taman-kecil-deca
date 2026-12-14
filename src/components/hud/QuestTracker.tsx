import { useEffect, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { giftConfig } from '../../config/giftConfig';
import { useViewportMode } from '../../hooks/useViewportMode';
import { QUEST_COUNT, useGame } from '../../state/gameStore';
import { GoldenKeyIcon } from '../modals/PixelIcons';

export function QuestTracker() {
  const step = useGame((s) => s.step);
  const hasKey = useGame((s) => s.hasKey);
  const doorUnlocked = useGame((s) => s.doorUnlocked);
  const partnerFollowing = useGame((s) => s.partnerFollowing);
  const childFollowing = useGame((s) => s.childFollowing);
  const started = useGame((s) => s.started);

  const { isCompactHud, isShortLandscape } = useViewportMode();
  // Di HP (terutama landscape) mulai dalam mode lipat ringkas agar tidak menabrak joystick!
  const [collapsed, setCollapsed] = useState(() => isCompactHud);

  useEffect(() => {
    if (isShortLandscape) {
      setCollapsed(true);
    }
  }, [isShortLandscape]);

  if (!started) return null;

  const current = giftConfig.quests[Math.min(step - 1, giftConfig.quests.length - 1)];
  const pct = Math.round((step / QUEST_COUNT) * 100);

  if (isCompactHud) {
    return (
      <aside
        aria-label="Pelacak Petualangan"
        className="pointer-events-auto max-w-[min(220px,calc(100vw-11rem))]"
      >
        <div className="pixel-panel overflow-hidden !border-2 !shadow-[inset_0_0_0_2px_#ece2cc,2px_2px_0_#2b2118]">
          <button
            type="button"
            aria-expanded={!collapsed}
            onClick={() => {
              sfx.click();
              setCollapsed((v) => !v);
            }}
            className="hud-btn flex min-h-[32px] w-full flex-col justify-center gap-1 bg-parchment-deep/90 px-2 py-1 text-left hover:bg-[#f4ebd6]"
          >
            <div className="flex w-full items-center justify-between gap-1.5">
              <span className="truncate font-pixel text-[8px] leading-tight text-terracotta-dark">
                {collapsed ? `BAB ${step}/${QUEST_COUNT} • ${current.title}` : `PETUALANGAN ${step}/${QUEST_COUNT}`}
              </span>
              <span aria-hidden="true" className="shrink-0 font-pixel text-[8px] text-ink-soft">
                {collapsed ? '+' : '-'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-[1px] border border-ink bg-parchment">
              <div style={{ width: `${pct}%` }} className="h-full bg-gold transition-[width] duration-300" />
            </div>
          </button>

          {!collapsed && (
            <div className="max-h-[42dvh] overflow-y-auto border-t border-ink/25 px-2.5 py-1.5">
              <p className="font-silk text-[11px] font-bold leading-snug text-ink">{current.title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-soft">{current.hint}</p>

              {hasKey && !doorUnlocked && (
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-[2px] border border-ink bg-gold/45 px-1.5 py-0.5 font-silk text-[10px] text-ink">
                  <GoldenKeyIcon size={13} />
                  <span>Kunci di saku</span>
                </div>
              )}

              {(partnerFollowing || childFollowing) && (
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-[2px] border border-ink bg-[#3f5e36] px-2 py-0.5 font-silk text-[10px] text-[#fffaf0]">
                  <span aria-hidden="true">♥</span>
                  <span>
                    {partnerFollowing && childFollowing
                      ? `${giftConfig.senderName} & ${giftConfig.child.name} ikut`
                      : partnerFollowing
                        ? `${giftConfig.senderName} ikut berjalan`
                        : `${giftConfig.child.name} ikut berjalan`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    );
  }

  return (
    <aside aria-label="Pelacak Petualangan" className="pointer-events-auto max-w-xs">
      <div className="pixel-panel overflow-hidden">
        <button
          type="button"
          aria-expanded={!collapsed}
          onClick={() => {
            sfx.click();
            setCollapsed((v) => !v);
          }}
          className="flex min-h-[44px] w-full flex-col justify-center gap-1.5 bg-parchment-deep/90 px-3 py-2 text-left hover:bg-[#f4ebd6]"
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="font-pixel text-[10px] leading-relaxed text-terracotta-dark">
              PETUALANGAN • {step}/{QUEST_COUNT}
            </span>
            <span aria-hidden="true" className="font-pixel text-[9px] text-ink-soft">
              {collapsed ? '+' : '-'}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-[1px] border border-ink bg-parchment">
            <div style={{ width: `${pct}%` }} className="h-full bg-gold transition-[width] duration-300" />
          </div>
        </button>

        {!collapsed && (
          <div className="border-t-2 border-ink/20 px-3 py-2.5">
            <p className="font-silk text-[13px] font-bold leading-snug text-ink">{current.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">{current.hint}</p>

            {hasKey && !doorUnlocked && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-[2px] border-2 border-ink bg-gold/45 px-2 py-1 font-silk text-[11px] text-ink">
                <GoldenKeyIcon size={16} />
                <span>Kunci di saku</span>
              </div>
            )}

            {(partnerFollowing || childFollowing) && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-[2px] border-2 border-ink bg-[#3f5e36] px-2.5 py-1 font-silk text-[11px] text-[#fffaf0]">
                <span aria-hidden="true">♥</span>
                <span>
                  {partnerFollowing && childFollowing
                    ? `${giftConfig.senderName} & ${giftConfig.child.name} ikut berjalan`
                    : partnerFollowing
                      ? `${giftConfig.senderName} ikut berjalan`
                      : `${giftConfig.child.name} ikut berjalan`}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
