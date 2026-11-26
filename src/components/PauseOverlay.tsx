import React from 'react';
import { motion } from 'motion/react';
import { Home, Palette, Play, RotateCcw, Settings, Trophy } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface PauseOverlayProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onSaveAndExit: () => void;
  onOpenPillCustomiser: () => void;
  onOpenSettings: () => void;
  onOpenLeaderboard: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  hud,
  onResume,
  onRestart,
  onSaveAndExit,
  onOpenPillCustomiser,
  onOpenSettings,
  onOpenLeaderboard,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/60"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-xs rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0D1322] p-5 shadow-2xl"
      >
        <div className="mb-5 text-center">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Paused
          </h2>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            {hud.customMode
              ? `${hud.customMode.groupName ?? 'Custom'} ${hud.customMode.currentIndex + 1}/${hud.customMode.totalLevels}`
              : `S${String(hud.stage).padStart(2, '0')} · ${hud.stageTitle}`}
            {' · '}
            {hud.score.toLocaleString()}
          </p>
        </div>

        {/* Primary Visual Resume CTA */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onResume}
          className="w-full h-13 px-4 mb-3 inline-flex items-center justify-center gap-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-sm font-bold shadow-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <span className="w-7 h-7 rounded-md bg-white/20 dark:bg-slate-950/20 flex items-center justify-center">
            <Play className="w-4 h-4 fill-current translate-x-0.5" />
          </span>
          <span>Resume</span>
        </motion.button>

        {/* Row 1: Pill Lab, Settings, Scores */}
        <div className="grid grid-cols-3 gap-2 mb-2">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onOpenPillCustomiser}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 hover:border-violet-500/60 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-violet-100/80 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Palette className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-semibold whitespace-nowrap">Pill Lab</span>
          </motion.button>

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onOpenSettings}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 hover:border-cyan-500/60 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-semibold whitespace-nowrap">Settings</span>
          </motion.button>

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onOpenLeaderboard}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 hover:border-amber-500/60 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-semibold whitespace-nowrap">Scores</span>
          </motion.button>
        </div>

        {/* Row 2: Restart, Title */}
        <div className="grid grid-cols-2 gap-2">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 hover:border-rose-500/60 transition-colors"
          >
            <RotateCcw className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span className="text-xs font-semibold whitespace-nowrap">Restart</span>
          </motion.button>

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onSaveAndExit}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 hover:border-cyan-500/60 transition-colors"
          >
            <Home className="w-4 h-4 text-cyan-700 dark:text-cyan-400" />
            <span className="text-xs font-semibold whitespace-nowrap">Title</span>
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
};
