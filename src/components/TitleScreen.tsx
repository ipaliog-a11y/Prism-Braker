import React from 'react';
import { motion } from 'motion/react';
import { LayoutGrid, Palette, Play, RotateCcw, Settings, Trophy } from 'lucide-react';
import type { SavedRunState } from '../game/types';

interface TitleScreenProps {
  savedRun: SavedRunState | null;
  highScore: number;
  onStartNew: () => void;
  onResumeSaved: () => void;
  onOpenCreator: () => void;
  onOpenPillCustomiser: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedRun,
  highScore,
  onStartNew,
  onResumeSaved,
  onOpenCreator,
  onOpenPillCustomiser,
  onOpenLeaderboard,
  onOpenSettings,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0 z-20 flex flex-col items-center justify-between px-6 py-7 sm:py-10 pointer-events-auto"
    >
      {/* Top minimal visual score readout */}
      <div className="w-full max-w-[920px] flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
        {highScore > 0 ? (
          <div
            className="inline-flex items-center gap-2 font-mono tabular-nums font-bold text-sm"
            title="High Score"
            aria-label={`High Score ${highScore.toLocaleString()}`}
          >
            <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
            <span>{highScore.toLocaleString()}</span>
          </div>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onOpenLeaderboard}
            className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/95 dark:bg-[#0D1322]/95 text-amber-500 dark:text-amber-400 hover:border-amber-500/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
            aria-label="Leaderboard"
            title="Leaderboard"
          >
            <Trophy className="w-4.5 h-4.5" />
          </motion.button>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onOpenSettings}
            className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/95 dark:bg-[#0D1322]/95 text-slate-700 dark:text-slate-200 hover:border-cyan-500/60 hover:text-cyan-600 dark:hover:text-cyan-300 shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
            aria-label="Settings"
            title="Settings"
          >
            <Settings className="w-4.5 h-4.5" />
          </motion.button>
        </div>
      </div>

      {/* Center Emblem & Tactile Visual Arcade Controls */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center max-w-lg w-full"
      >
        {/* Bespoke inline SVG Prism Emblem & Title Lockup */}
        <svg
          viewBox="0 0 460 124"
          className="w-full max-w-[420px] h-auto mb-7"
          role="img"
          aria-label="Prism Breaker"
        >
          <defs>
            <linearGradient id="prismTitleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="52%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#F43F5E" />
            </linearGradient>
          </defs>

          <g transform="translate(230, 26)">
            <polygon
              points="0,-20 22,0 0,20 -22,0"
              fill="none"
              stroke="url(#prismTitleGrad)"
              strokeWidth="2.5"
            />
            <polygon points="0,-11 12,0 0,11 -12,0" fill="url(#prismTitleGrad)" />
            <line x1="-58" y1="0" x2="-30" y2="0" stroke="#22D3EE" strokeWidth="1.5" strokeOpacity="0.65" />
            <line x1="30" y1="0" x2="58" y2="0" stroke="#F43F5E" strokeWidth="1.5" strokeOpacity="0.65" />
          </g>

          <text
            x="230"
            y="88"
            textAnchor="middle"
            className="fill-slate-900 dark:fill-white"
            style={{
              fontFamily: '"Outfit", sans-serif',
              fontSize: '46px',
              fontWeight: 800,
              letterSpacing: '0.1em',
            }}
          >
            PRISM BREAKER
          </text>

          <rect x="134" y="102" width="192" height="3" rx="1.5" fill="url(#prismTitleGrad)" />
        </svg>

        {/* Tactile Visual Action Dock */}
        <div className="flex flex-col items-center gap-4 w-full max-w-sm">
          {savedRun ? (
            <div className="w-full flex items-center gap-2.5">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onResumeSaved}
                className="flex-1 h-16 px-4 flex items-center justify-between gap-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 shadow-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-lg bg-white/20 dark:bg-slate-950/20 flex items-center justify-center shrink-0">
                    <Play className="w-5 h-5 fill-current translate-x-0.5" />
                  </span>
                  <div className="text-left min-w-0">
                    <div className="font-display text-base font-bold leading-tight whitespace-nowrap">
                      Resume
                    </div>
                    <div className="font-mono tabular-nums text-xs opacity-90 flex items-center gap-1.5">
                      <span>S{String(savedRun.stage).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{savedRun.score.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0" aria-label={`${savedRun.lives} lives`}>
                  {Array.from({ length: savedRun.lives }).map((_, i) => (
                    <svg key={i} viewBox="0 0 16 16" className="w-3 h-3" aria-hidden="true">
                      <polygon points="8,1 15,6 12,15 4,15 1,6" fill="currentColor" />
                    </svg>
                  ))}
                </div>
              </motion.button>

              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onStartNew}
                className="h-16 w-16 flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/95 dark:bg-[#0D1322]/95 text-slate-800 dark:text-slate-100 hover:border-cyan-500/60 shadow-sm transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-500"
                title="Start New Run"
                aria-label="Start New Run"
              >
                <RotateCcw className="w-4.5 h-4.5 text-cyan-600 dark:text-cyan-400" />
                <span className="text-[10px] font-semibold">New</span>
              </motion.button>
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onStartNew}
              className="w-full max-w-[260px] h-16 px-6 inline-flex items-center justify-center gap-3.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 shadow-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <span className="w-9 h-9 rounded-lg bg-white/20 dark:bg-slate-950/20 flex items-center justify-center shrink-0">
                <Play className="w-5 h-5 fill-current translate-x-0.5" />
              </span>
              <span className="font-display text-lg font-bold tracking-wide whitespace-nowrap">
                Play
              </span>
            </motion.button>
          )}

          {/* Balanced 4-Tile Visual Studio & Utility Dock */}
          <div className="grid grid-cols-4 gap-2.5 w-full">
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenCreator}
              className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/95 dark:bg-[#0D1322]/95 text-slate-800 dark:text-slate-100 hover:border-emerald-500/60 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
            >
              <span className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <LayoutGrid className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-semibold whitespace-nowrap">Creator</span>
            </motion.button>

            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenPillCustomiser}
              className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/95 dark:bg-[#0D1322]/95 text-slate-800 dark:text-slate-100 hover:border-violet-500/60 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
            >
              <span className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <Palette className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-semibold whitespace-nowrap">Pill Lab</span>
            </motion.button>

            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenLeaderboard}
              className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/95 dark:bg-[#0D1322]/95 text-slate-800 dark:text-slate-100 hover:border-amber-500/60 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
            >
              <span className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-semibold whitespace-nowrap">Scores</span>
            </motion.button>

            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenSettings}
              className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/95 dark:bg-[#0D1322]/95 text-slate-800 dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
            >
              <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
                <Settings className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-semibold whitespace-nowrap">Settings</span>
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Compact Visual Keycap Strip */}
      <div
        className="flex items-center gap-4 text-[11px] font-mono text-slate-600 dark:text-slate-400"
        aria-label="Controls: Mouse or A and D to move, Space or Click to launch and fire, Escape to pause, M to mute"
      >
        <span className="inline-flex items-center gap-1">
          <svg viewBox="0 0 14 16" className="w-3.5 h-4" fill="none" aria-hidden="true">
            <rect x="2" y="1.5" width="10" height="13" rx="5" stroke="currentColor" strokeWidth="1.4" />
            <line x1="7" y1="1.5" x2="7" y2="6.5" stroke="currentColor" strokeWidth="1.3" />
          </svg>
          <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-[10px]">
            A
          </kbd>
          <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-[10px]">
            D
          </kbd>
        </span>

        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
          ·
        </span>

        <span className="inline-flex items-center gap-1">
          <kbd className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-[10px]">
            SPACE
          </kbd>
        </span>

        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
          ·
        </span>

        <span className="inline-flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-[10px]">
            ESC
          </kbd>
          <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-[10px]">
            M
          </kbd>
        </span>
      </div>
    </motion.div>
  );
};
