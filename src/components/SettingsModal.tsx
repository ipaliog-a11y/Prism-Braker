import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Award, CheckCircle2, Lock, Moon, Music, SlidersHorizontal, Sun, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { ACHIEVEMENTS, type AchievementsState } from '../game/achievements';
import type { GameSettings, ShakeSetting } from '../game/types';
import { AchievementBadgeIcon } from './AchievementToast';

type SettingsTab = 'general' | 'achievements';
type AchievementFilter = 'all' | 'unlocked' | 'locked';

interface SettingsModalProps {
  settings: GameSettings;
  achievements: AchievementsState;
  hasSavedRun: boolean;
  hasLeaderboardEntries: boolean;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onClearSavedRun: () => void;
  onClearLeaderboard: () => void;
  onClearAchievements: () => void;
  onClose: () => void;
}

function formatUnlockDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  achievements,
  hasSavedRun,
  hasLeaderboardEntries,
  onUpdateSettings,
  onClearSavedRun,
  onClearLeaderboard,
  onClearAchievements,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [badgeFilter, setBadgeFilter] = useState<AchievementFilter>('all');
  const [confirmResetTarget, setConfirmResetTarget] = useState<'save' | 'scores' | 'achievements' | null>(null);

  const isDark = settings.theme === 'dark';
  const unlockedCount = ACHIEVEMENTS.reduce((acc, item) => acc + (achievements[item.id] ? 1 : 0), 0);
  const completionPct = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  const visibleAchievements = ACHIEVEMENTS.filter((item) => {
    const isUnlocked = Boolean(achievements[item.id]);
    if (badgeFilter === 'unlocked') return isUnlocked;
    if (badgeFilter === 'locked') return !isUnlocked;
    return true;
  });

  const shakeOptions: Array<{ value: ShakeSetting; label: string }> = [
    { value: 'full', label: 'Full' },
    { value: 'reduced', label: 'Reduced' },
    { value: 'off', label: 'Off' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${
          activeTab === 'achievements' ? 'max-w-2xl' : 'max-w-md'
        } max-h-[86vh] flex flex-col rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0D1322] p-6 shadow-2xl transition-[max-width] duration-200`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        {/* Header + Segmented Tabs */}
        <div className="flex flex-col gap-3.5 pb-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center justify-between gap-4">
            <h2 id="settings-title" className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Settings
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close settings"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            role="tablist"
            aria-label="Settings sections"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'general'}
              onClick={() => setActiveTab('general')}
              className={`h-9 px-3 inline-flex items-center justify-center gap-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'general'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              General
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'achievements'}
              onClick={() => setActiveTab('achievements')}
              className={`h-9 px-3 inline-flex items-center justify-center gap-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'achievements'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Achievements</span>
              <span className="font-mono tabular-nums text-[11px] opacity-80">
                {unlockedCount}/{ACHIEVEMENTS.length}
              </span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        {activeTab === 'general' ? (
          <div className="py-5 space-y-5 overflow-y-auto">
            {/* Dark Mode / Light Mode Toggle */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Appearance
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Switch arena &amp; interface theme
                </div>
              </div>

              <div
                className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                role="group"
                aria-label="Theme mode"
              >
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'light' })}
                  className={`h-8 px-3 inline-flex items-center gap-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.theme === 'light'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: 'dark' })}
                  className={`h-8 px-3 inline-flex items-center gap-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.theme === 'dark'
                      ? 'bg-slate-800 text-cyan-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
              </div>
            </div>

            {/* Audio Toggle & Volume */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Sound Effects
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Synthesized arcade impacts &amp; audio cues
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                  className={`h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.soundEnabled
                      ? 'border-cyan-600/40 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                  aria-pressed={settings.soundEnabled}
                >
                  {settings.soundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      On
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      Muted
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <label
                  htmlFor="settings-volume"
                  className="text-xs font-medium text-slate-600 dark:text-slate-400 w-24 shrink-0"
                >
                  SFX Volume
                </label>
                <input
                  id="settings-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  disabled={!settings.soundEnabled}
                  value={Math.round(settings.volume * 100)}
                  onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) / 100 })}
                  className="flex-1 accent-cyan-600 dark:accent-cyan-400 disabled:opacity-40 cursor-pointer"
                />
                <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300 w-10 text-right">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
            </div>

            {/* Adaptive Background Music Toggle & Volume */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Adaptive Music
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Tempo accelerates with combos &amp; boss fights
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!settings.soundEnabled) {
                      onUpdateSettings({ soundEnabled: true, musicEnabled: true });
                    } else {
                      onUpdateSettings({ musicEnabled: !settings.musicEnabled });
                    }
                  }}
                  className={`h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.soundEnabled && settings.musicEnabled
                      ? 'border-cyan-600/40 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                  aria-pressed={settings.soundEnabled && settings.musicEnabled}
                >
                  <Music className="w-3.5 h-3.5" />
                  {settings.soundEnabled && settings.musicEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <label
                  htmlFor="settings-music-volume"
                  className="text-xs font-medium text-slate-600 dark:text-slate-400 w-24 shrink-0"
                >
                  Music Vol
                </label>
                <input
                  id="settings-music-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  disabled={!settings.soundEnabled || !settings.musicEnabled}
                  value={Math.round(settings.musicVolume * 100)}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                  className="flex-1 accent-cyan-600 dark:accent-cyan-400 disabled:opacity-40 cursor-pointer"
                />
                <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300 w-10 text-right">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
            </div>

            {/* Screen Shake Intensity */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Screen Shake
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Hit feedback &amp; explosion recoil
                </div>
              </div>

              <div
                className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                role="group"
                aria-label="Screen shake intensity"
              >
                {shakeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdateSettings({ screenShake: opt.value })}
                    className={`h-8 px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      settings.screenShake === opt.value
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Keyboard Paddle Sensitivity */}
            <div className="flex items-center gap-3">
              <label
                htmlFor="settings-paddle-speed"
                className="text-xs font-medium text-slate-600 dark:text-slate-400 w-24 shrink-0"
              >
                Key Speed
              </label>
              <input
                id="settings-paddle-speed"
                type="range"
                min={70}
                max={140}
                step={10}
                value={Math.round(settings.paddleSpeed * 100)}
                onChange={(e) => onUpdateSettings({ paddleSpeed: Number(e.target.value) / 100 })}
                className="flex-1 accent-cyan-600 dark:accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300 w-10 text-right">
                {settings.paddleSpeed.toFixed(1)}x
              </span>
            </div>

            {/* Saved Data Management */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Local Storage
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {confirmResetTarget === 'save' ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-700 dark:text-slate-300">Delete saved run?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearSavedRun();
                        setConfirmResetTarget(null);
                      }}
                      className="h-8 px-3 rounded-md bg-rose-600 text-white font-semibold hover:bg-rose-500 transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetTarget(null)}
                      className="h-8 px-2.5 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!hasSavedRun}
                    onClick={() => setConfirmResetTarget('save')}
                    className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-rose-500/60 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Saved Run
                  </button>
                )}

                {confirmResetTarget === 'scores' ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-700 dark:text-slate-300">Reset all scores?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearLeaderboard();
                        setConfirmResetTarget(null);
                      }}
                      className="h-8 px-3 rounded-md bg-rose-600 text-white font-semibold hover:bg-rose-500 transition-colors"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetTarget(null)}
                      className="h-8 px-2.5 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!hasLeaderboardEntries}
                    onClick={() => setConfirmResetTarget('scores')}
                    className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-rose-500/60 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Reset Leaderboard
                  </button>
                )}

                {confirmResetTarget === 'achievements' ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-700 dark:text-slate-300">Reset badges?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAchievements();
                        setConfirmResetTarget(null);
                      }}
                      className="h-8 px-3 rounded-md bg-rose-600 text-white font-semibold hover:bg-rose-500 transition-colors"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetTarget(null)}
                      className="h-8 px-2.5 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={unlockedCount === 0}
                    onClick={() => setConfirmResetTarget('achievements')}
                    className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-rose-500/60 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Reset Badges
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-4 flex-1 min-h-0 flex flex-col gap-4">
            {/* Completion Summary & Filter Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 text-xs">
                  <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                    {unlockedCount} of {ACHIEVEMENTS.length} Unlocked
                  </span>
                  <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-cyan-700 dark:text-cyan-400 font-semibold">
                    {completionPct}% Complete
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full max-w-xs rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-600 dark:bg-cyan-400 transition-transform duration-200 origin-left"
                    style={{ transform: `scaleX(${unlockedCount / ACHIEVEMENTS.length})` }}
                  />
                </div>
              </div>

              <div
                className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start sm:self-auto"
                role="group"
                aria-label="Filter achievements"
              >
                {(['all', 'unlocked', 'locked'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setBadgeFilter(f)}
                    className={`h-7 px-2.5 rounded-md text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                      badgeFilter === f
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Badge Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
              {visibleAchievements.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {badgeFilter === 'unlocked'
                      ? 'No badges unlocked yet.'
                      : 'All badges unlocked.'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {badgeFilter === 'unlocked'
                      ? 'Clear stages, build combos, and defeat bosses to earn badges.'
                      : 'Every Prism Breaker milestone has been mastered.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {visibleAchievements.map((badge) => {
                    const record = achievements[badge.id];
                    const unlocked = Boolean(record);
                    const accent = isDark ? badge.accentDark : badge.accentLight;

                    return (
                      <div
                        key={badge.id}
                        className={`rounded-lg border p-3.5 flex items-start gap-3 transition-colors ${
                          unlocked
                            ? 'border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/80'
                            : 'border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950/40 opacity-75'
                        }`}
                      >
                        <div
                          className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center border"
                          style={
                            unlocked
                              ? {
                                  color: accent,
                                  borderColor: `${accent}55`,
                                  backgroundColor: `${accent}18`,
                                }
                              : undefined
                          }
                        >
                          {unlocked ? (
                            <AchievementBadgeIcon icon={badge.icon} className="w-5 h-5" />
                          ) : (
                            <Lock className="w-4 h-4 text-slate-400 dark:text-slate-600" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {badge.title}
                            </h3>
                            {unlocked && (
                              <CheckCircle2
                                className="w-4 h-4 shrink-0"
                                style={{ color: accent }}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-snug">
                            {badge.description}
                          </p>
                          <div className="mt-2 flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            <span>{badge.category}</span>
                            <span aria-hidden="true">·</span>
                            {unlocked && record ? (
                              <span style={{ color: accent }} className="font-semibold">
                                Unlocked {formatUnlockDate(record.unlockedAt)}
                              </span>
                            ) : (
                              <span>Locked</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-5 rounded-lg bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors"
          >
            Done
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
