import React from 'react';
import { Flame, Grid2x2, Pause, Skull, Timer, Trophy, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot, POWERUP_META, PowerUpType } from '../game/types';
import { PowerUpIcon } from './PowerUpIcon';

interface GameHUDProps {
  hud: HudSnapshot;
  soundEnabled: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

interface ActivePowerUpVisual {
  type: PowerUpType;
  label: string;
  value: string;
  ratio: number;
  accentText: string;
  accentBar: string;
}

function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  soundEnabled,
  onPause,
  onToggleMute,
}) => {
  const activeTimers: ActivePowerUpVisual[] = [];

  if (hud.powerUps.laser > 0) {
    activeTimers.push({
      type: 'LASER',
      label: POWERUP_META.LASER.label,
      value: `${hud.powerUps.laser.toFixed(1)}s`,
      ratio: Math.min(1, hud.powerUps.laser / 12),
      accentText: 'text-rose-600 dark:text-rose-400',
      accentBar: 'bg-rose-500 dark:bg-rose-400',
    });
  }
  if (hud.powerUps.wide > 0) {
    activeTimers.push({
      type: 'WIDE',
      label: POWERUP_META.WIDE.label,
      value: `${hud.powerUps.wide.toFixed(1)}s`,
      ratio: Math.min(1, hud.powerUps.wide / 20),
      accentText: 'text-emerald-600 dark:text-emerald-400',
      accentBar: 'bg-emerald-500 dark:bg-emerald-400',
    });
  }
  if (hud.powerUps.pierce > 0) {
    activeTimers.push({
      type: 'PIERCE',
      label: POWERUP_META.PIERCE.label,
      value: `${hud.powerUps.pierce.toFixed(1)}s`,
      ratio: Math.min(1, hud.powerUps.pierce / 14),
      accentText: 'text-amber-600 dark:text-amber-400',
      accentBar: 'bg-amber-500 dark:bg-amber-400',
    });
  }
  if (hud.powerUps.shieldCharges > 0) {
    activeTimers.push({
      type: 'SHIELD',
      label: POWERUP_META.SHIELD.label,
      value: `×${hud.powerUps.shieldCharges}`,
      ratio: Math.min(1, hud.powerUps.shieldCharges / 3),
      accentText: 'text-violet-600 dark:text-violet-400',
      accentBar: 'bg-violet-500 dark:bg-violet-400',
    });
  }

  const parSeconds = Math.max(1, hud.stageParSeconds);
  const parRemaining = Math.max(0, parSeconds - hud.stageTimeSeconds);
  const parRatio = Math.max(0, Math.min(1, parRemaining / parSeconds));
  const isOverPar = parRemaining <= 0;
  const isNearPar = !isOverPar && parRemaining <= 10;

  const timerTextClass = isOverPar
    ? 'text-slate-500 dark:text-slate-500'
    : isNearPar
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-cyan-700 dark:text-cyan-300';

  const timerBarClass = isOverPar
    ? 'bg-slate-400 dark:bg-slate-700'
    : isNearPar
      ? 'bg-amber-500 dark:bg-amber-400'
      : 'bg-cyan-600 dark:bg-cyan-400';

  return (
    <div className="w-full max-w-[1120px] mx-auto px-3 sm:px-5 pt-2.5 pb-2 flex flex-col gap-1.5 shrink-0">
      {/* Primary single-row visual perimeter bar */}
      <div className="flex items-center justify-between gap-3 sm:gap-4">
        {/* Left: Score, High Score Trophy, Combo Flame */}
        <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
          <span
            className="font-mono tabular-nums text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-none"
            aria-label={`Score ${hud.score.toLocaleString()}`}
          >
            {hud.score.toLocaleString()}
          </span>

          <div
            className="hidden sm:inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400"
            title="High Score"
            aria-label={`Best score ${hud.highScore.toLocaleString()}`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span className="font-mono tabular-nums text-xs font-semibold">
              {hud.highScore.toLocaleString()}
            </span>
          </div>

          {hud.combo >= 2 && (
            <div
              className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-300"
              title="Combo Multiplier"
              aria-label={`Combo ${hud.combo}x`}
            >
              <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums text-sm font-bold leading-none">
                {hud.combo}×
              </span>
            </div>
          )}
        </div>

        {/* Center: Stage Number + Visual Power-Up Icon Meters (no verbose text) */}
        <div className="flex flex-col items-center text-center min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
              {String(hud.stage).padStart(2, '0')}
            </span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
              /
            </span>
            <span className="truncate max-w-[120px] sm:max-w-[200px] font-medium text-slate-700 dark:text-slate-300">
              {hud.stageTitle}
            </span>
          </div>

          {activeTimers.length > 0 ? (
            <div className="flex items-center gap-3.5 mt-1">
              {activeTimers.map((item) => (
                <div
                  key={item.type}
                  className="flex items-center gap-1.5"
                  title={`${item.label} (${item.value})`}
                  aria-label={`${item.label} ${item.value}`}
                >
                  <span className={`shrink-0 ${item.accentText}`}>
                    <PowerUpIcon type={item.type} className="w-4 h-4" />
                  </span>
                  <div className="flex flex-col gap-0.5 w-11">
                    <span className={`font-mono tabular-nums text-[10px] font-bold leading-none text-left ${item.accentText}`}>
                      {item.value}
                    </span>
                    <div className="h-1 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full origin-left transition-transform duration-100 ${item.accentBar}`}
                        style={{ transform: `scaleX(${Math.max(0.06, item.ratio)})` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
              {hud.ballWaitingToLaunch ? (
                <span
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-400"
                  aria-label="Press Space or Click to launch ball"
                >
                  <kbd className="px-1.5 py-0.5 rounded border border-cyan-500/40 bg-cyan-50/70 dark:bg-cyan-950/40 leading-none">
                    SPACE
                  </kbd>
                  <span aria-hidden="true">/</span>
                  <svg viewBox="0 0 14 16" className="w-3 h-3.5" fill="none" aria-hidden="true">
                    <rect x="2" y="1.5" width="10" height="13" rx="5" stroke="currentColor" strokeWidth="1.5" />
                    <line x1="7" y1="1.5" x2="7" y2="6.5" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M2.6 6.5H7V1.8C4.4 2.1 2.6 4 2.6 6.5Z" fill="currentColor" opacity="0.7" />
                  </svg>
                </span>
              ) : hud.isBossStage ? (
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-mono font-semibold">
                  <Skull className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>P{hud.bossPhase}</span>
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1 font-mono tabular-nums"
                  title="Bricks remaining"
                  aria-label={`${hud.bricksRemaining} bricks remaining`}
                >
                  <Grid2x2 className="w-3 h-3 opacity-75" aria-hidden="true" />
                  <span>{hud.bricksRemaining}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: Stage Timer + Par Bar, Visual Prism Lives & Icon Controls */}
        <div className="flex items-center gap-3 sm:gap-3.5 shrink-0">
          {/* Live Stage Timer & Par Bonus Window */}
          <div
            className="flex flex-col items-end gap-0.5 min-w-[54px]"
            title={
              isOverPar
                ? `Stage Time ${formatTimer(hud.stageTimeSeconds)} (Par ${formatTimer(parSeconds)})`
                : `Stage Time ${formatTimer(hud.stageTimeSeconds)} · Bonus Par ${formatTimer(parSeconds)}`
            }
            aria-label={`Stage time ${formatTimer(hud.stageTimeSeconds)} of ${formatTimer(parSeconds)} par`}
          >
            <div className={`inline-flex items-center gap-1 font-mono tabular-nums text-xs font-bold leading-none ${timerTextClass}`}>
              <Timer className={`w-3.5 h-3.5 shrink-0 ${isNearPar ? 'animate-pulse' : ''}`} aria-hidden="true" />
              <span>{formatTimer(hud.stageTimeSeconds)}</span>
            </div>
            <div className="h-1 w-12 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full origin-left transition-transform duration-200 ${timerBarClass}`}
                style={{ transform: `scaleX(${isOverPar ? 0 : Math.max(0.05, parRatio)})` }}
              />
            </div>
          </div>

          <div
            className="flex items-center gap-1"
            aria-label={`Lives remaining: ${hud.lives}`}
            title={`Lives: ${hud.lives}`}
          >
            {Array.from({ length: Math.max(hud.lives, 3) }).map((_, i) => {
              const active = i < hud.lives;
              return (
                <svg
                  key={i}
                  viewBox="0 0 16 16"
                  className={`w-4 h-4 transition-opacity duration-150 ${
                    active
                      ? 'text-cyan-600 dark:text-cyan-400 opacity-100'
                      : 'text-slate-300 dark:text-slate-700 opacity-45'
                  }`}
                  aria-hidden="true"
                >
                  <polygon points="8,1 15,6 12,15 4,15 1,6" fill="currentColor" />
                </svg>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
              aria-label={soundEnabled ? 'Mute audio' : 'Unmute audio'}
              title={soundEnabled ? 'Mute (M)' : 'Unmute (M)'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
              aria-label="Pause game"
              title="Pause (Esc)"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Boss Encounter Health Bar (visual skull + progress + phase pips) */}
      {hud.isBossStage && hud.bossName && (
        <div className="flex items-center gap-3 pt-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap shrink-0">
            <Skull className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{hud.bossName}</span>
          </div>
          <div className="flex-1 h-2 rounded-sm bg-slate-300 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-transform duration-150 origin-left ${
                hud.bossPhase === 2
                  ? 'bg-rose-600 dark:bg-rose-500'
                  : 'bg-cyan-600 dark:bg-cyan-400'
              }`}
              style={{
                transform: `scaleX(${Math.max(0, Math.min(1, hud.bossHp / Math.max(1, hud.bossMaxHp)))})`,
              }}
            />
          </div>
          <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0">
            {hud.bossHp}/{hud.bossMaxHp}
          </span>
        </div>
      )}
    </div>
  );
};
