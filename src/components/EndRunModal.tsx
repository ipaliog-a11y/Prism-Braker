import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, BarChart3, Check, Flame, Home, RotateCcw, Skull, Timer, Trophy, Zap } from 'lucide-react';
import { getStageTitle, isBossStage } from '../game/levels';
import type { HudSnapshot, TimeBonusRank } from '../game/types';
import { GameStatisticsView } from './GameStatisticsView';

function formatStageClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getRankStyle(rank: TimeBonusRank): string {
  if (rank === 'S') {
    return 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/50';
  }
  if (rank === 'A') {
    return 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-500/50';
  }
  if (rank === 'B') {
    return 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50';
  }
  return 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700';
}

interface EndRunModalProps {
  mode: 'STAGE_CLEAR' | 'GAME_OVER';
  hud: HudSnapshot;
  isDark: boolean;
  scoreSaved: boolean;
  onNextStage: () => void;
  onSaveScore: (callsign: string) => void;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
  onOpenLeaderboard: () => void;
}

export const EndRunModal: React.FC<EndRunModalProps> = ({
  mode,
  hud,
  isDark,
  scoreSaved,
  onNextStage,
  onSaveScore,
  onPlayAgain,
  onReturnTitle,
  onOpenLeaderboard,
}) => {
  const [callsign, setCallsign] = useState('ACE');
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    setShowStats(false);
  }, [mode, hud.stage]);

  const custom = hud.customMode;
  const isCustomFinal = Boolean(custom && !custom.nextLevelName);
  const clearedBoss = !custom && isBossStage(hud.stage);
  const nextIsBoss = !custom && isBossStage(hud.stage + 1);
  const nextTitle = custom ? (custom.nextLevelName ?? '') : getStageTitle(hud.stage + 1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoreSaved) {
      onSaveScore(callsign);
    }
  };

  const nextLives = Math.min(hud.maxLives, hud.lives + (clearedBoss ? 1 : 0));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/65"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full ${
          showStats ? 'max-w-lg' : 'max-w-md'
        } max-h-[88vh] overflow-y-auto rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0D1322] p-6 shadow-2xl transition-[max-width] duration-200`}
      >
        <AnimatePresence mode="wait">
          {showStats ? (
            <GameStatisticsView
              key="statistics"
              hud={hud}
              isDark={isDark}
              onBack={() => setShowStats(false)}
            />
          ) : (
            <motion.div
              key="summary"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {mode === 'STAGE_CLEAR' ? (
                <>
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono tabular-nums text-xs font-bold text-cyan-700 dark:text-cyan-400">
                        {custom
                          ? isCustomFinal
                            ? custom.groupName
                              ? `${custom.groupName} Complete`
                              : 'Custom Clear'
                            : `${custom.groupName ?? 'Pack'} ${custom.currentIndex + 1}/${custom.totalLevels}`
                          : clearedBoss
                            ? `BOSS ${String(hud.stage).padStart(2, '0')}`
                            : `STAGE ${String(hud.stage).padStart(2, '0')}`}
                      </div>
                      <h2 className="mt-0.5 font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                        {hud.stageTitle}
                      </h2>
                    </div>

                    {clearedBoss && (
                      <div
                        className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0"
                        title="Boss Clear Bonus: +1 Life"
                      >
                        <span>+1</span>
                        <svg viewBox="0 0 16 16" className="w-4 h-4" aria-hidden="true">
                          <polygon points="8,1 15,6 12,15 4,15 1,6" fill="currentColor" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Icon-Led Telemetry Strip */}
                  <div className="grid grid-cols-3 gap-3 py-4 border-y border-slate-200 dark:border-slate-800 mb-4">
                    <div className="flex flex-col items-center text-center" title="Score">
                      <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400 mb-1" aria-hidden="true" />
                      <div className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                        {hud.score.toLocaleString()}
                      </div>
                    </div>
                    <div className="flex flex-col items-center text-center" title="Max Combo">
                      <Flame className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mb-1" aria-hidden="true" />
                      <div className="font-mono tabular-nums text-base font-bold text-cyan-700 dark:text-cyan-400">
                        {hud.maxCombo}×
                      </div>
                    </div>
                    <div className="flex flex-col items-center text-center" title="Lives">
                      <svg
                        viewBox="0 0 16 16"
                        className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mb-1"
                        aria-hidden="true"
                      >
                        <polygon points="8,1 15,6 12,15 4,15 1,6" fill="currentColor" />
                      </svg>
                      <div className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                        {nextLives}
                      </div>
                    </div>
                  </div>

                  {/* Stage Clear Time & Time Completion Bonus Breakdown */}
                  {hud.lastStageClear && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.06, duration: 0.18 }}
                      className="mb-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-3 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                          <Timer className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" aria-hidden="true" />
                          <span className="font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white">
                            {formatStageClock(hud.lastStageClear.clearTimeSeconds)}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                            / {formatStageClock(hud.lastStageClear.parTimeSeconds)} par
                          </span>
                        </div>

                        {hud.lastStageClear.rank && (
                          <span
                            className={`h-6 px-2 inline-flex items-center gap-1 rounded-md border font-mono text-xs font-bold ${getRankStyle(hud.lastStageClear.rank)}`}
                            title={`Speed Rank ${hud.lastStageClear.rank}`}
                          >
                            <Zap className="w-3 h-3" aria-hidden="true" />
                            <span>{hud.lastStageClear.rank}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          Stage Bonus
                        </span>
                        <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                          +{hud.lastStageClear.stageBonus.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 font-medium inline-flex items-center gap-1.5">
                          <span>Time Bonus</span>
                          {hud.lastStageClear.timeSavedSeconds > 0 && (
                            <span className="font-mono tabular-nums text-[11px] text-cyan-700 dark:text-cyan-400">
                              (-{Math.ceil(hud.lastStageClear.timeSavedSeconds)}s)
                            </span>
                          )}
                        </span>
                        <span
                          className={`font-mono tabular-nums font-bold ${
                            hud.lastStageClear.timeBonus > 0
                              ? hud.lastStageClear.rank === 'S'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-cyan-700 dark:text-cyan-300'
                              : 'text-slate-400 dark:text-slate-600'
                          }`}
                        >
                          {hud.lastStageClear.timeBonus > 0
                            ? `+${hud.lastStageClear.timeBonus.toLocaleString()}`
                            : '+0'}
                        </span>
                      </div>
                    </motion.div>
                  )}

                  {/* Next Stage Compact Preview */}
                  {!isCustomFinal && (
                    <div className="mb-5 flex items-center justify-center gap-2 text-xs font-semibold">
                      {nextIsBoss ? (
                        <Skull className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      )}
                      <span
                        className={
                          nextIsBoss
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-800 dark:text-slate-200'
                        }
                      >
                        {custom
                          ? `${custom.currentIndex + 2}/${custom.totalLevels} · ${nextTitle}`
                          : `S${String(hud.stage + 1).padStart(2, '0')} · ${nextTitle}`}
                      </span>
                    </div>
                  )}

                  {isCustomFinal ? (
                    <div className="flex items-center gap-2.5">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={onPlayAgain}
                        className="flex-1 h-12 px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-sm font-bold shadow-md transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Replay</span>
                      </motion.button>

                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => setShowStats(true)}
                        className="h-12 w-12 inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 hover:border-cyan-500/60 transition-colors shrink-0"
                        title="Game Statistics"
                        aria-label="Game Statistics"
                      >
                        <BarChart3 className="w-5 h-5" />
                      </motion.button>

                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={onReturnTitle}
                        className="h-12 w-12 inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500 transition-colors shrink-0"
                        title="Title Screen"
                        aria-label="Return to Title Screen"
                      >
                        <Home className="w-5 h-5" />
                      </motion.button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={onNextStage}
                        className="flex-1 h-12 px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-sm font-bold shadow-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
                      >
                        <span>{custom ? 'Next' : `Stage ${hud.stage + 1}`}</span>
                        <ArrowRight className="w-4 h-4" />
                      </motion.button>

                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => setShowStats(true)}
                        className="h-12 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-cyan-500/60 text-xs font-semibold transition-colors whitespace-nowrap"
                        title="Game Statistics"
                        aria-label="Game Statistics"
                      >
                        <BarChart3 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                        <span>Stats</span>
                      </motion.button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="mb-5 text-center">
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                      Game Over
                    </h2>
                    <p className="mt-1 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                      {custom
                        ? `${custom.groupName ?? 'Custom'} · ${hud.stageTitle}`
                        : `S${String(hud.stage).padStart(2, '0')} · ${hud.stageTitle}`}
                    </p>
                  </div>

                  {/* Icon-Led Telemetry Strip */}
                  <div className="grid grid-cols-3 gap-3 py-4 border-y border-slate-200 dark:border-slate-800 mb-5">
                    <div className="flex flex-col items-center text-center" title="Final Score">
                      <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400 mb-1" aria-hidden="true" />
                      <div className="font-mono tabular-nums text-base font-bold text-cyan-700 dark:text-cyan-400">
                        {hud.score.toLocaleString()}
                      </div>
                    </div>
                    <div className="flex flex-col items-center text-center" title="Max Combo">
                      <Flame className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mb-1" aria-hidden="true" />
                      <div className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                        {hud.maxCombo}×
                      </div>
                    </div>
                    <div className="flex flex-col items-center text-center" title="Bosses Defeated">
                      <Skull className="w-4 h-4 text-rose-600 dark:text-rose-400 mb-1" aria-hidden="true" />
                      <div className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                        {hud.bossesDefeated}
                      </div>
                    </div>
                  </div>

                  {/* Compact Callsign Save Bar (campaign runs only) */}
                  {!custom && hud.score > 0 && (
                    <form onSubmit={handleSubmit} className="mb-5">
                      {scoreSaved ? (
                        <div className="flex items-center justify-between h-10 px-3 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="w-4 h-4" />
                            Saved
                          </span>
                          <button
                            type="button"
                            onClick={onOpenLeaderboard}
                            className="inline-flex items-center gap-1 underline hover:no-underline"
                          >
                            <Trophy className="w-3.5 h-3.5" />
                            Scores
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            id="callsign-input"
                            aria-label="Player Callsign"
                            type="text"
                            maxLength={8}
                            value={callsign}
                            onChange={(e) => setCallsign(e.target.value.toUpperCase())}
                            placeholder="ACE"
                            className="flex-1 h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-sm font-bold tracking-wider text-slate-900 dark:text-white uppercase focus:outline-none focus:border-cyan-500"
                          />
                          <button
                            type="submit"
                            className="h-10 px-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap"
                          >
                            <Trophy className="w-3.5 h-3.5" />
                            Save
                          </button>
                        </div>
                      )}
                    </form>
                  )}

                  {/* Tactile Visual Action Row */}
                  <div className="flex items-center gap-2.5">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={onPlayAgain}
                      className="flex-1 h-12 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-sm font-bold shadow-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Replay</span>
                    </motion.button>

                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => setShowStats(true)}
                      className="h-12 w-12 inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 hover:border-cyan-500/60 transition-colors shrink-0"
                      title="Game Statistics"
                      aria-label="Game Statistics"
                    >
                      <BarChart3 className="w-5 h-5" />
                    </motion.button>

                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={onReturnTitle}
                      className="h-12 w-12 inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500 transition-colors shrink-0"
                      title="Title Screen"
                      aria-label="Return to Title Screen"
                    >
                      <Home className="w-5 h-5" />
                    </motion.button>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};
