import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Clock, Crosshair, Flame, Gauge, Grid2x2, Sparkles } from 'lucide-react';
import { POWERUP_META, PowerUpType, type HudSnapshot } from '../game/types';
import { PowerUpIcon } from './PowerUpIcon';

interface GameStatisticsViewProps {
  hud: HudSnapshot;
  isDark: boolean;
  onBack: () => void;
}

function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const POWERUP_ORDER: PowerUpType[] = ['MULTI', 'LASER', 'WIDE', 'PIERCE', 'SHIELD'];

export const GameStatisticsView: React.FC<GameStatisticsViewProps> = ({
  hud,
  isDark,
  onBack,
}) => {
  const { stats } = hud;

  const totalAttempts = stats.ballVolleys + stats.laserShotsFired;
  const totalHits = stats.ballProductiveVolleys + stats.laserHits;
  const accuracyPct = totalAttempts > 0 ? Math.min(100, Math.round((totalHits / totalAttempts) * 100)) : 0;

  const avgBallSpeed =
    stats.ballFlightTime > 0.05
      ? Math.round(stats.ballSpeedTimeSum / stats.ballFlightTime)
      : 0;
  const peakBallSpeed = Math.round(stats.peakBallSpeed);

  const catchRatePct =
    stats.powerUpsSpawned > 0
      ? Math.min(100, Math.round((stats.powerUpsCollected / stats.powerUpsSpawned) * 100))
      : 0;

  const laserAccuracyPct =
    stats.laserShotsFired > 0
      ? Math.min(100, Math.round((stats.laserHits / stats.laserShotsFired) * 100))
      : null;

  const maxPowerUpCount = Math.max(
    1,
    ...POWERUP_ORDER.map((type) => stats.powerUpBreakdown[type] ?? 0)
  );

  return (
    <motion.div
      key="stats-view"
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col"
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Statistics
          </h2>
          <span className="font-mono tabular-nums text-xs font-semibold text-cyan-700 dark:text-cyan-400">
            S{String(hud.stage).padStart(2, '0')}
          </span>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          aria-label="Back to summary"
          title="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Primary 4-Metric Visual Grid */}
      <div className="grid grid-cols-2 gap-2.5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium">Accuracy</span>
            <Crosshair className="w-4 h-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {totalAttempts > 0 ? `${accuracyPct}%` : '—'}
          </div>
          <div className="mt-0.5 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
            {totalHits}/{totalAttempts}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium">Power-Ups</span>
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {stats.powerUpsCollected}
          </div>
          <div className="mt-0.5 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
            {stats.powerUpsSpawned > 0 ? `${catchRatePct}% (${stats.powerUpsSpawned})` : '0'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium">Time</span>
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {formatDuration(stats.timePlayedSeconds)}
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1" title="Bricks Destroyed">
              <Grid2x2 className="w-3 h-3" aria-hidden="true" />
              <span>{stats.bricksDestroyed}</span>
            </span>
            {stats.totalTimeBonusEarned > 0 && (
              <span
                className="text-cyan-700 dark:text-cyan-400 font-semibold"
                title="Total Time Completion Bonus"
              >
                +{stats.totalTimeBonusEarned.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium">Ball Speed</span>
            <Gauge className="w-4 h-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {avgBallSpeed > 0 ? `${avgBallSpeed}` : '—'}
            {avgBallSpeed > 0 && (
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">px/s</span>
            )}
          </div>
          <div className="mt-0.5 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
            {peakBallSpeed > 0 ? `Max ${peakBallSpeed}` : '—'}
          </div>
        </div>
      </div>

      {/* Compact Secondary Telemetry Strip */}
      <div className="py-3 border-b border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-center">
        <div title="Paddle Returns">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Returns</div>
          <div className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-slate-100">
            {stats.paddleBounces}
          </div>
        </div>
        <div title="Laser Accuracy">
          <div className="text-[10px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
            <PowerUpIcon type="LASER" className="w-3 h-3 text-rose-500 dark:text-rose-400" />
            <span>Hit %</span>
          </div>
          <div className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-slate-100">
            {laserAccuracyPct !== null ? `${laserAccuracyPct}%` : '—'}
          </div>
        </div>
        <div title="Max Combo">
          <div className="text-[10px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
            <Flame className="w-3 h-3 text-cyan-500 dark:text-cyan-400" />
            <span>Combo</span>
          </div>
          <div className="font-mono tabular-nums text-xs font-bold text-cyan-700 dark:text-cyan-400">
            {hud.maxCombo}×
          </div>
        </div>
      </div>

      {/* Icon-Driven Power-Up Breakdown Bars (no verbose power-up names) */}
      <div className="pt-3.5 pb-4 space-y-2.5">
        {POWERUP_ORDER.map((type) => {
          const meta = POWERUP_META[type];
          const count = stats.powerUpBreakdown[type] ?? 0;
          const accent = isDark ? meta.accentDark : meta.accentLight;
          const ratio = count / maxPowerUpCount;

          return (
            <div
              key={type}
              className="flex items-center gap-3 text-xs"
              title={`${meta.label}: ${count}`}
              aria-label={`${meta.label}: ${count}`}
            >
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
                style={{
                  color: accent,
                  borderColor: `${accent}44`,
                  backgroundColor: `${accent}14`,
                }}
              >
                <PowerUpIcon type={type} className="w-4 h-4" />
              </span>
              <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-transform duration-200 origin-left"
                  style={{
                    backgroundColor: accent,
                    transform: `scaleX(${count > 0 ? Math.max(0.06, ratio) : 0})`,
                  }}
                />
              </div>
              <span className="w-6 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                {count}
              </span>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onBack}
        className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back</span>
      </button>
    </motion.div>
  );
};
