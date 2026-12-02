import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface TopNavProps {
  inRoom: boolean;
  roomCode?: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onRequestLeave?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  inRoom,
  roomCode,
  soundEnabled,
  onToggleSound,
  onOpenRules,
  onRequestLeave,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#08241B]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-6 px-3 py-2.5 sm:px-6 sm:py-3">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={inRoom ? onRequestLeave : () => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="font-display text-base sm:text-xl tracking-tight text-amber-300 whitespace-nowrap shrink-0 cursor-pointer hover:text-amber-200 transition-colors rounded"
        >
          おバカ人狼
        </button>

        {/* Zone 2: Clean single-line links available at all times */}
        <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium text-emerald-100/90 min-w-0">
          <button
            type="button"
            onClick={onOpenRules}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ルール・役職確認
          </button>
          {inRoom && (
            <>
              <span className="hidden sm:inline font-mono-num text-xs text-emerald-200/80 whitespace-nowrap">
                部屋 {roomCode}
              </span>
              <button
                type="button"
                onClick={onToggleSound}
                className="hidden sm:inline-flex items-center gap-1 text-xs text-emerald-200 hover:text-white cursor-pointer whitespace-nowrap"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span>{soundEnabled ? '音ON' : '音OFF'}</span>
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {inRoom ? (
            <button
              type="button"
              onClick={onRequestLeave}
              className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-bold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] sm:min-h-[40px]"
            >
              部屋を出る
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex items-center gap-1 sm:gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] sm:min-h-[40px]"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
              <span>{soundEnabled ? '効果音ON' : '効果音OFF'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
