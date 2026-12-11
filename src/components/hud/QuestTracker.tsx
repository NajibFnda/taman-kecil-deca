import { useState } from 'react';
import { sfx } from '../../audio/sfx';
import { giftConfig } from '../../config/giftConfig';
import { QUEST_COUNT, useGame } from '../../state/gameStore';
import { GoldenKeyIcon } from '../modals/PixelIcons';

export function QuestTracker() {
  const step = useGame((s) => s.step);
  const hasKey = useGame((s) => s.hasKey);
  const doorUnlocked = useGame((s) => s.doorUnlocked);
  const partnerFollowing = useGame((s) => s.partnerFollowing);
  const started = useGame((s) => s.started);
  const [collapsed, setCollapsed] = useState(false);

  if (!started) return null;

  const current = giftConfig.quests[Math.min(step - 1, giftConfig.quests.length - 1)];
  const pct = Math.round((step / QUEST_COUNT) * 100);

  return (
    <aside
      aria-label="Pelacak Petualangan"
      className="pointer-events-auto max-w-[min(285px,calc(100vw-11.5rem))] sm:max-w-xs"
    >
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
            <span className="font-pixel text-[9px] sm:text-[10px] leading-relaxed text-terracotta-dark">
              PETUALANGAN • {step}/{QUEST_COUNT}
            </span>
            <span aria-hidden="true" className="font-pixel text-[9px] text-ink-soft">
              {collapsed ? '+' : '-'}
            </span>
          </div>
          {/* Bilah progres bab mungil */}
          <div className="h-2 w-full overflow-hidden rounded-[1px] border border-ink bg-parchment">
            <div style={{ width: `${pct}%` }} className="h-full bg-gold transition-[width] duration-300" />
          </div>
        </button>

        {!collapsed && (
          <div className="border-t-2 border-ink/20 px-3 py-2.5">
            <p className="font-silk text-xs sm:text-[13px] font-bold leading-snug text-ink">
              {current.title}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              {current.hint}
            </p>

            {hasKey && !doorUnlocked && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-[2px] border-2 border-ink bg-gold/45 px-2 py-1 font-silk text-[11px] text-ink">
                <GoldenKeyIcon size={16} />
                <span>Kunci di saku</span>
              </div>
            )}

            {partnerFollowing && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-[2px] border-2 border-ink bg-[#3f5e36] px-2.5 py-1 font-silk text-[11px] text-[#fffaf0]">
                <span aria-hidden="true">♥</span>
                <span>{giftConfig.senderName} ikut berjalan</span>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
