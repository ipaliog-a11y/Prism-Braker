import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { AchievementToast } from './components/AchievementToast';
import { EndRunModal } from './components/EndRunModal';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LevelCreatorModal } from './components/LevelCreatorModal';
import { PauseOverlay } from './components/PauseOverlay';
import { PillCustomiserModal } from './components/PillCustomiserModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import {
  type AchievementEvent,
  type AchievementId,
  type AchievementsState,
  evaluateAchievementEvent,
  getAchievementById,
} from './game/achievements';
import { PrismBreakerEngine } from './game/engine';
import {
  addLeaderboardEntry,
  clearAchievements,
  clearLeaderboard,
  clearSavedRun,
  loadAchievements,
  loadCustomGroups,
  loadCustomLevels,
  loadLeaderboard,
  loadSavedRun,
  loadSettings,
  saveAchievements,
  saveCustomGroups,
  saveCustomLevels,
  saveSettings,
  writeSavedRun,
} from './game/storage';
import {
  createEmptyRunStatistics,
  CustomLevel,
  CustomLevelGroup,
  GameScreen,
  GameSettings,
  HudSnapshot,
  INITIAL_LIVES,
  LeaderboardEntry,
  MAX_LIVES,
  PillCustomization,
  SavedRunState,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  highScore: 0,
  stage: 1,
  stageTitle: 'Neon Threshold',
  stageTimeSeconds: 0,
  stageParSeconds: 60,
  stageTimerStarted: false,
  lastStageClear: null,
  lives: INITIAL_LIVES,
  maxLives: MAX_LIVES,
  combo: 0,
  maxCombo: 0,
  bricksRemaining: 0,
  bossesDefeated: 0,
  isBossStage: false,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  bossPhase: 1,
  ballWaitingToLaunch: true,
  powerUps: {
    laser: 0,
    wide: 0,
    pierce: 0,
    shieldCharges: 0,
  },
  stats: createEmptyRunStatistics(),
  customMode: null,
};

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [savedRun, setSavedRun] = useState<SavedRunState | null>(() => loadSavedRun());
  const [achievements, setAchievements] = useState<AchievementsState>(() => loadAchievements());
  const [customLevels, setCustomLevels] = useState<CustomLevel[]>(() => loadCustomLevels());
  const [customGroups, setCustomGroups] = useState<CustomLevelGroup[]>(() => loadCustomGroups());
  const [toastQueue, setToastQueue] = useState<AchievementId[]>([]);
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    highScore: loadLeaderboard()[0]?.score ?? 0,
  }));

  const [showSettings, setShowSettings] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const [showPillCustomiser, setShowPillCustomiser] = useState(false);
  const [scoreSavedForRun, setScoreSavedForRun] = useState(false);

  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  const modalsOpenRef = useRef(false);
  modalsOpenRef.current = showSettings || showLeaderboard || showCreator || showPillCustomiser;

  const achievementsRef = useRef<AchievementsState>(achievements);
  achievementsRef.current = achievements;

  const engineRef = useRef<PrismBreakerEngine | null>(null);

  // Apply Dark / Light mode class cleanly to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Process queued achievement unlock toasts sequentially
  useEffect(() => {
    if (toastQueue.length === 0) return;
    const timer = window.setTimeout(() => {
      setToastQueue((prev) => prev.slice(1));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toastQueue]);

  // Instantiate standalone 60 FPS engine once
  const engine = useMemo(() => {
    const topScore = loadLeaderboard()[0]?.score ?? 0;
    const instance = new PrismBreakerEngine(loadSettings(), topScore, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onScreenChange: (nextScreen) => {
        setScreen(nextScreen);
        if (nextScreen === 'PLAYING') {
          setScoreSavedForRun(false);
        }
      },
      onAutoSave: (state) => {
        writeSavedRun(state);
        setSavedRun(state);
      },
      onClearSave: () => {
        clearSavedRun();
        setSavedRun(null);
      },
      onAchievementEvent: (event: AchievementEvent) => {
        const unlockedIds = evaluateAchievementEvent(event, achievementsRef.current);
        if (unlockedIds.length === 0) return;
        const nowIso = new Date().toISOString();
        const nextState: AchievementsState = { ...achievementsRef.current };
        for (const id of unlockedIds) {
          nextState[id] = { unlockedAt: nowIso };
        }
        achievementsRef.current = nextState;
        saveAchievements(nextState);
        setAchievements(nextState);
        setToastQueue((prev) => [...prev, ...unlockedIds]);
        engineRef.current?.playAchievementChime();
      },
      onRunEnded: () => {
        setScoreSavedForRun(false);
      },
    });
    engineRef.current = instance;
    return instance;
  }, []);

  // Keep engine synced with settings & leaderboard high score
  useEffect(() => {
    engine.updateSettings(settings);
  }, [engine, settings]);

  useEffect(() => {
    engine.updateHighScore(leaderboard[0]?.score ?? 0);
  }, [engine, leaderboard]);

  // Save state automatically when tab hides or page unloads
  useEffect(() => {
    const persistIfActive = () => {
      if (screenRef.current === 'PLAYING' || screenRef.current === 'PAUSED') {
        const snap = engine.exportSaveState();
        if (snap) {
          writeSavedRun(snap);
          setSavedRun(snap);
        }
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        persistIfActive();
        if (screenRef.current === 'PLAYING') {
          engine.pauseGame();
        }
      }
    };

    window.addEventListener('beforeunload', persistIfActive);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', persistIfActive);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [engine]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdatePillStyle = useCallback((pillStyle: PillCustomization) => {
    setSettings((prev) => ({ ...prev, pillStyle }));
  }, []);

  const handleStartNew = useCallback(() => {
    setShowSettings(false);
    setShowLeaderboard(false);
    setShowCreator(false);
    setShowPillCustomiser(false);
    setScoreSavedForRun(false);
    engine.startNewGame();
  }, [engine]);

  const handleRestartCurrent = useCallback(() => {
    setShowSettings(false);
    setShowLeaderboard(false);
    setShowCreator(false);
    setShowPillCustomiser(false);
    setScoreSavedForRun(false);
    engine.restartCurrentMode();
  }, [engine]);

  const handlePlayCustomLevels = useCallback(
    (levelsToPlay: CustomLevel[], groupName?: string | null) => {
      if (levelsToPlay.length === 0) return;
      setShowCreator(false);
      setShowSettings(false);
      setShowLeaderboard(false);
      setShowPillCustomiser(false);
      setScoreSavedForRun(false);
      engine.startCustomLevels(levelsToPlay, groupName ?? null);
    },
    [engine]
  );

  const handleSaveCustomLevel = useCallback((level: CustomLevel) => {
    setCustomLevels((prev) => {
      const idx = prev.findIndex((l) => l.id === level.id);
      const next = idx >= 0 ? prev.map((l) => (l.id === level.id ? level : l)) : [level, ...prev];
      saveCustomLevels(next);
      return next;
    });
  }, []);

  const handleDeleteCustomLevel = useCallback((id: string) => {
    setCustomLevels((prev) => {
      const next = prev.filter((l) => l.id !== id);
      saveCustomLevels(next);
      return next;
    });
    setCustomGroups((prev) => {
      const next = prev.map((g) => ({
        ...g,
        levelIds: g.levelIds.filter((lid) => lid !== id),
      }));
      saveCustomGroups(next);
      return next;
    });
  }, []);

  const handleSaveCustomGroup = useCallback((group: CustomLevelGroup) => {
    setCustomGroups((prev) => {
      const idx = prev.findIndex((g) => g.id === group.id);
      const next = idx >= 0 ? prev.map((g) => (g.id === group.id ? group : g)) : [group, ...prev];
      saveCustomGroups(next);
      return next;
    });
  }, []);

  const handleDeleteCustomGroup = useCallback((id: string) => {
    setCustomGroups((prev) => {
      const next = prev.filter((g) => g.id !== id);
      saveCustomGroups(next);
      return next;
    });
  }, []);

  const handleResumeSaved = useCallback(() => {
    if (!savedRun) return;
    setShowSettings(false);
    setShowLeaderboard(false);
    setShowCreator(false);
    setShowPillCustomiser(false);
    setScoreSavedForRun(false);
    engine.resumeSavedRun(savedRun);
  }, [engine, savedRun]);

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleSaveScore = useCallback(
    (callsign: string) => {
      const updated = addLeaderboardEntry({
        callsign,
        score: hud.score,
        stage: hud.stage,
        maxCombo: hud.maxCombo,
        bossesDefeated: hud.bossesDefeated,
      });
      setLeaderboard(updated);
      setScoreSavedForRun(true);
    },
    [hud.bossesDefeated, hud.maxCombo, hud.score, hud.stage]
  );

  const handleClearSavedRun = useCallback(() => {
    clearSavedRun();
    setSavedRun(null);
  }, []);

  const handleClearLeaderboard = useCallback(() => {
    clearLeaderboard();
    setLeaderboard([]);
  }, []);

  const handleClearAchievements = useCallback(() => {
    clearAchievements();
    achievementsRef.current = {};
    setAchievements({});
    setToastQueue([]);
  }, []);

  // Global keyboard bindings
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.code === 'Escape') {
        if (showCreator) {
          setShowCreator(false);
          return;
        }
        if (showPillCustomiser) {
          setShowPillCustomiser(false);
          return;
        }
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (showLeaderboard) {
          setShowLeaderboard(false);
          return;
        }
        if (screenRef.current === 'PLAYING') {
          engine.pauseGame();
        } else if (screenRef.current === 'PAUSED') {
          engine.resumeGame();
        }
        return;
      }

      if (modalsOpenRef.current) return;

      if (e.code === 'KeyM') {
        handleToggleMute();
        return;
      }

      if (e.code === 'KeyP') {
        if (screenRef.current === 'PLAYING') engine.pauseGame();
        else if (screenRef.current === 'PAUSED') engine.resumeGame();
        return;
      }

      if (screenRef.current === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        if (savedRun) {
          handleResumeSaved();
        } else {
          handleStartNew();
        }
        return;
      }

      if (screenRef.current === 'STAGE_CLEAR' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        engine.advanceNextStage();
        return;
      }

      if (
        screenRef.current === 'PLAYING' &&
        (e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight' ||
          e.code === 'ArrowUp' ||
          e.code === 'Space')
      ) {
        e.preventDefault();
      }

      engine.setKeyDown(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engine.setKeyUp(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    engine,
    handleResumeSaved,
    handleStartNew,
    handleToggleMute,
    savedRun,
    showCreator,
    showLeaderboard,
    showPillCustomiser,
    showSettings,
  ]);

  const highScore = Math.max(leaderboard[0]?.score ?? 0, hud.highScore);

  return (
    <main className="relative h-dvh w-screen overflow-hidden flex flex-col bg-slate-100 dark:bg-[#07090F] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Perimeter HUD mounted cleanly above playfield during active/paused/end states */}
      {screen !== 'TITLE' && (
        <GameHUD
          hud={hud}
          soundEnabled={settings.soundEnabled}
          onPause={() => engine.pauseGame()}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Isolated Full-Viewport Arena Stage */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center p-2 sm:p-4">
        <div
          className="relative max-h-full max-w-full aspect-[4/3] flex items-center justify-center"
          style={{
            width:
              screen === 'TITLE'
                ? 'min(100%, calc((100dvh - 32px) * 4 / 3))'
                : hud.isBossStage
                  ? 'min(100%, calc((100dvh - 120px) * 4 / 3))'
                  : 'min(100%, calc((100dvh - 92px) * 4 / 3))',
          }}
        >
          <GameCanvas engine={engine} isPlaying={screen === 'PLAYING'} />

          {/* Modal / Overlay State Machine */}
          <AnimatePresence mode="wait">
            {screen === 'TITLE' && (
              <TitleScreen
                key="title"
                savedRun={savedRun}
                highScore={highScore}
                onStartNew={handleStartNew}
                onResumeSaved={handleResumeSaved}
                onOpenCreator={() => setShowCreator(true)}
                onOpenPillCustomiser={() => setShowPillCustomiser(true)}
                onOpenLeaderboard={() => setShowLeaderboard(true)}
                onOpenSettings={() => setShowSettings(true)}
              />
            )}

            {screen === 'PAUSED' && (
              <PauseOverlay
                key="paused"
                hud={hud}
                onResume={() => engine.resumeGame()}
                onRestart={handleRestartCurrent}
                onSaveAndExit={() => engine.returnToTitle(true)}
                onOpenPillCustomiser={() => setShowPillCustomiser(true)}
                onOpenSettings={() => setShowSettings(true)}
                onOpenLeaderboard={() => setShowLeaderboard(true)}
              />
            )}

            {(screen === 'STAGE_CLEAR' || screen === 'GAME_OVER') && (
              <EndRunModal
                key={screen}
                mode={screen}
                hud={hud}
                isDark={settings.theme === 'dark'}
                scoreSaved={scoreSavedForRun}
                onNextStage={() => engine.advanceNextStage()}
                onSaveScore={handleSaveScore}
                onPlayAgain={handleRestartCurrent}
                onReturnTitle={() => engine.returnToTitle(false)}
                onOpenLeaderboard={() => setShowLeaderboard(true)}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Modals (Level Creator, Pill Customiser, Settings, Leaderboard) */}
      <AnimatePresence>
        {showCreator && (
          <LevelCreatorModal
            key="creator-modal"
            isDark={settings.theme === 'dark'}
            levels={customLevels}
            groups={customGroups}
            onSaveLevel={handleSaveCustomLevel}
            onDeleteLevel={handleDeleteCustomLevel}
            onSaveGroup={handleSaveCustomGroup}
            onDeleteGroup={handleDeleteCustomGroup}
            onPlayLevels={handlePlayCustomLevels}
            onClose={() => setShowCreator(false)}
          />
        )}

        {showPillCustomiser && (
          <PillCustomiserModal
            key="pill-customiser-modal"
            pillStyle={settings.pillStyle}
            isDark={settings.theme === 'dark'}
            onChange={handleUpdatePillStyle}
            onClose={() => setShowPillCustomiser(false)}
          />
        )}

        {showSettings && (
          <SettingsModal
            key="settings-modal"
            settings={settings}
            achievements={achievements}
            hasSavedRun={Boolean(savedRun)}
            hasLeaderboardEntries={leaderboard.length > 0}
            onUpdateSettings={handleUpdateSettings}
            onClearSavedRun={handleClearSavedRun}
            onClearLeaderboard={handleClearLeaderboard}
            onClearAchievements={handleClearAchievements}
            onClose={() => setShowSettings(false)}
          />
        )}

        {showLeaderboard && (
          <LeaderboardModal
            key="leaderboard-modal"
            entries={leaderboard}
            onClose={() => setShowLeaderboard(false)}
          />
        )}
      </AnimatePresence>

      {/* Non-intrusive Achievement Unlock Toast */}
      <AnimatePresence>
        {toastQueue.length > 0 && (() => {
          const activeDef = getAchievementById(toastQueue[0]);
          if (!activeDef) return null;
          return (
            <AchievementToast
              key={activeDef.id}
              achievement={activeDef}
              isDark={settings.theme === 'dark'}
            />
          );
        })()}
      </AnimatePresence>
    </main>
  );
}
