import type { AchievementEvent } from './achievements';
import { ArcadeAudio } from './audio';
import {
  buildCustomStage,
  buildStage,
  computeBallBaseSpeed,
  getStageTitle,
  isBossStage,
} from './levels';
import { ParticleSystem } from './particles';
import { getBrickAccent, renderGameScene } from './renderer';
import {
  ActivePowerUpTimers,
  BALL_RADIUS,
  BallState,
  BossState,
  BrickState,
  createEmptyRunStatistics,
  CustomLevel,
  FloatingText,
  GameScreen,
  GameSettings,
  HudSnapshot,
  INITIAL_LIVES,
  LaserBolt,
  MAX_BALLS,
  MAX_LIVES,
  PADDLE_BASE_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_WIDE_WIDTH,
  PADDLE_Y,
  PaddleState,
  POWERUP_META,
  PowerUpDrop,
  PowerUpType,
  RunStatistics,
  SavedRunState,
  StageClearBonusSummary,
  TimeBonusRank,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onScreenChange: (screen: GameScreen) => void;
  onAutoSave: (state: SavedRunState) => void;
  onClearSave: () => void;
  onAchievementEvent: (event: AchievementEvent) => void;
  onRunEnded: (summary: {
    score: number;
    stage: number;
    maxCombo: number;
    bossesDefeated: number;
  }) => void;
}

const LASER_POOL_SIZE = 40;
const LASER_FIRE_COOLDOWN = 0.48;
const LASER_BOLT_SPEED = -720;
const LASER_FLIGHT_TIME = 0.54;
const FLOAT_TEXT_POOL_SIZE = 28;

export class PrismBreakerEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;

  private audio = new ArcadeAudio();
  private callbacks: EngineCallbacks;
  private settings: GameSettings;
  private highScore = 0;

  // Screen & mode state
  private screen: GameScreen = 'TITLE';
  private attractMode = true;

  // Run state
  private stage = 1;
  private stageTitle = getStageTitle(1);
  private score = 0;
  private lives = INITIAL_LIVES;
  private combo = 0;
  private maxCombo = 0;
  private bossesDefeated = 0;
  private lostLifeThisStage = false;
  private laserKillsThisRun = 0;
  private scoreMilestoneNotified = false;
  private runStats: RunStatistics = createEmptyRunStatistics();
  private baseBallSpeed = computeBallBaseSpeed(1);
  private stageTimeSeconds = 0;
  private stageParSeconds = 60;
  private stageTimerStarted = false;
  private lastStageClear: StageClearBonusSummary | null = null;

  // Custom level / group playlist mode
  private customQueue: CustomLevel[] | null = null;
  private customQueueIndex = 0;
  private customGroupName: string | null = null;

  // Entities
  private paddle: PaddleState;
  private balls: BallState[] = [];
  private bricks: BrickState[] = [];
  private boss: BossState | null = null;
  private drops: PowerUpDrop[] = [];
  private lasers: LaserBolt[] = [];
  private particles = new ParticleSystem(640);
  private floatingTexts: FloatingText[] = [];

  private powerUps: ActivePowerUpTimers = {
    laser: 0,
    wide: 0,
    pierce: 0,
    shieldCharges: 0,
  };

  // Juice / physics timers
  private hitstopTimer = 0;
  private shakeMagnitude = 0;
  private paddleInvulnTimer = 0;
  private paddleTrailTimer = 0;
  private dropTrailTimer = 0;
  private autoSaveTimer = 0;
  private hudEmitTimer = 0;
  private nextEntityId = 1;

  // Input state (continuous held vs edge-triggered)
  private heldKeys = new Set<string>();
  private pointerTargetX: number | null = null;
  private pointerActive = false;
  private pointerFireHeld = false;
  private prefersReducedMotion = false;

  constructor(settings: GameSettings, highScore: number, callbacks: EngineCallbacks) {
    this.settings = { ...settings };
    this.highScore = highScore;
    this.callbacks = callbacks;
    this.audio.configure(
      settings.soundEnabled,
      settings.volume,
      settings.musicEnabled,
      settings.musicVolume
    );

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.particles.setReducedMotion(this.prefersReducedMotion);
    }

    this.paddle = this.createInitialPaddle();
    this.initPools();
    this.setupAttractDemo();
  }

  private createInitialPaddle(x = WORLD_WIDTH / 2): PaddleState {
    return {
      x,
      y: PADDLE_Y,
      width: PADDLE_BASE_WIDTH,
      baseWidth: PADDLE_BASE_WIDTH,
      height: PADDLE_HEIGHT,
      vx: 0,
      squash: 0,
      hitFlash: 0,
      laserCooldown: 0,
    };
  }

  private initPools(): void {
    this.particles.clear();

    this.lasers = Array.from({ length: LASER_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: LASER_BOLT_SPEED,
      width: 5,
      height: 18,
      life: 0,
      maxLife: LASER_FLIGHT_TIME,
    }));

    this.floatingTexts = Array.from({ length: FLOAT_TEXT_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -54,
      text: '',
      color: '#FFFFFF',
      life: 0,
      maxLife: 0.8,
      scale: 1,
    }));
  }

  public mount(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.resizeCanvas();

    if (this.rafId === null) {
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    this.emitHud();
  }

  public unmount(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.stopMusic();
    this.canvas = null;
    this.ctx = null;
  }

  public resizeCanvas(): void {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(WORLD_WIDTH * dpr);
    const targetH = Math.round(WORLD_HEIGHT * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.audio.configure(
      next.soundEnabled,
      next.volume,
      next.musicEnabled,
      next.musicVolume
    );
    this.syncMusicState();
  }

  public updateHighScore(highScore: number): void {
    this.highScore = Math.max(this.highScore, highScore);
  }

  public playAchievementChime(): void {
    this.audio.playAchievementUnlock();
  }

  // --- Input Handling ---

  public setKeyDown(code: string): void {
    this.audio.unlock();
    this.heldKeys.add(code);
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
      this.pointerActive = false;
    }
    if (code === 'Space' || code === 'Enter') {
      if (this.screen === 'PLAYING') {
        this.launchOrFire();
      }
    }
  }

  public setKeyUp(code: string): void {
    this.heldKeys.delete(code);
  }

  public clearInputs(): void {
    this.heldKeys.clear();
    this.pointerFireHeld = false;
  }

  public setPointerPosition(worldX: number): void {
    this.pointerTargetX = Math.max(0, Math.min(WORLD_WIDTH, worldX));
    this.pointerActive = true;
  }

  public setPointerDown(worldX: number): void {
    this.audio.unlock();
    this.setPointerPosition(worldX);
    this.pointerFireHeld = true;
    if (this.screen === 'PLAYING') {
      this.launchOrFire();
    }
  }

  public setPointerUp(): void {
    this.pointerFireHeld = false;
  }

  // --- Game Flow Control ---

  public startNewGame(): void {
    this.audio.unlock();
    this.attractMode = false;
    this.customQueue = null;
    this.customQueueIndex = 0;
    this.customGroupName = null;
    this.stage = 1;
    this.score = 0;
    this.lives = INITIAL_LIVES;
    this.combo = 0;
    this.maxCombo = 0;
    this.bossesDefeated = 0;
    this.lostLifeThisStage = false;
    this.laserKillsThisRun = 0;
    this.scoreMilestoneNotified = false;
    this.runStats = createEmptyRunStatistics();
    this.lastStageClear = null;
    this.powerUps = { laser: 0, wide: 0, pierce: 0, shieldCharges: 0 };
    this.paddle = this.createInitialPaddle();
    this.clearTransientPools();
    this.loadStage(1, true);
    this.setScreen('PLAYING');
    this.triggerAutoSave();
  }

  public startCustomLevels(levels: CustomLevel[], groupName: string | null = null): void {
    if (levels.length === 0) return;
    this.audio.unlock();
    this.attractMode = false;
    this.customQueue = levels.map((lvl) => ({ ...lvl, rows: [...lvl.rows] }));
    this.customQueueIndex = 0;
    this.customGroupName = groupName;
    this.stage = 1;
    this.score = 0;
    this.lives = INITIAL_LIVES;
    this.combo = 0;
    this.maxCombo = 0;
    this.bossesDefeated = 0;
    this.lostLifeThisStage = false;
    this.laserKillsThisRun = 0;
    this.scoreMilestoneNotified = false;
    this.runStats = createEmptyRunStatistics();
    this.lastStageClear = null;
    this.powerUps = { laser: 0, wide: 0, pierce: 0, shieldCharges: 0 };
    this.paddle = this.createInitialPaddle();
    this.clearTransientPools();
    this.loadCustomStageAt(0, true);
    this.setScreen('PLAYING');
  }

  public restartCurrentMode(): void {
    if (this.customQueue && this.customQueue.length > 0) {
      this.startCustomLevels(this.customQueue, this.customGroupName);
    } else {
      this.startNewGame();
    }
  }

  public resumeSavedRun(saved: SavedRunState): void {
    this.audio.unlock();
    this.attractMode = false;
    this.customQueue = null;
    this.customQueueIndex = 0;
    this.customGroupName = null;
    this.stage = saved.stage;
    this.stageTitle = getStageTitle(saved.stage);
    this.score = saved.score;
    this.lives = Math.max(1, Math.min(MAX_LIVES, saved.lives));
    this.combo = saved.combo;
    this.maxCombo = saved.maxCombo;
    this.bossesDefeated = saved.bossesDefeated;
    this.lostLifeThisStage = Boolean(saved.lostLifeThisStage);
    this.laserKillsThisRun = saved.laserKills ?? 0;
    this.scoreMilestoneNotified = saved.score >= 25000;
    this.runStats = saved.runStats
      ? {
          ...createEmptyRunStatistics(),
          ...saved.runStats,
          powerUpBreakdown: {
            ...createEmptyRunStatistics().powerUpBreakdown,
            ...(saved.runStats.powerUpBreakdown ?? {}),
          },
        }
      : createEmptyRunStatistics();
    this.baseBallSpeed = computeBallBaseSpeed(saved.stage);
    this.powerUps = { ...saved.powerUps };

    this.paddle = this.createInitialPaddle(saved.paddleX);
    this.paddle.width = this.powerUps.wide > 0 ? PADDLE_WIDE_WIDTH : PADDLE_BASE_WIDTH;

    this.bricks = saved.bricks.map((b) => ({
      ...b,
      hitFlash: 0,
      scalePop: 0,
    }));

    if (saved.boss) {
      this.boss = {
        ...saved.boss,
        hitFlash: 0,
        attackTimer: 1.8,
        attackIndex: 0,
        shieldActive: false,
        beams: [],
        projectiles: [],
      };
    } else {
      this.boss = null;
    }

    this.drops = [];
    this.lastStageClear = null;
    this.stageParSeconds =
      typeof saved.stageParSeconds === 'number' && saved.stageParSeconds > 0
        ? saved.stageParSeconds
        : this.computeStagePar(this.bricks, this.boss);
    this.stageTimeSeconds =
      typeof saved.stageTimeSeconds === 'number' && saved.stageTimeSeconds >= 0
        ? saved.stageTimeSeconds
        : 0;
    this.stageTimerStarted = Boolean(saved.stageTimerStarted);
    this.clearTransientPools();
    // Dock a fresh ball on the paddle on resume so the player isn't ambushed mid-flight
    this.balls = [this.createDockedBall(0)];
    this.setScreen('PLAYING');
    this.emitHud();
  }

  public advanceNextStage(): void {
    this.audio.unlock();
    if (this.customQueue) {
      if (this.customQueueIndex + 1 < this.customQueue.length) {
        this.customQueueIndex += 1;
        this.stage = this.customQueueIndex + 1;
        this.clearTransientPools();
        this.loadCustomStageAt(this.customQueueIndex, true);
        this.setScreen('PLAYING');
      } else {
        this.restartCurrentMode();
      }
      return;
    }

    this.stage += 1;
    // Reward +1 life (up to MAX_LIVES) after clearing a boss stage
    if (isBossStage(this.stage - 1) && this.lives < MAX_LIVES) {
      this.lives += 1;
    }
    this.clearTransientPools();
    this.loadStage(this.stage, true);
    this.callbacks.onAchievementEvent({ type: 'STAGE_REACHED', stage: this.stage });
    this.setScreen('PLAYING');
    this.triggerAutoSave();
  }

  public pauseGame(): void {
    if (this.screen === 'PLAYING') {
      this.clearInputs();
      this.triggerAutoSave();
      this.setScreen('PAUSED');
    }
  }

  public resumeGame(): void {
    if (this.screen === 'PAUSED') {
      this.audio.unlock();
      this.lastTimestamp = performance.now();
      this.setScreen('PLAYING');
    }
  }

  public returnToTitle(saveFirst = true): void {
    if (saveFirst && !this.customQueue && (this.screen === 'PLAYING' || this.screen === 'PAUSED')) {
      this.triggerAutoSave();
    }
    this.customQueue = null;
    this.customQueueIndex = 0;
    this.customGroupName = null;
    this.clearInputs();
    this.setupAttractDemo();
    this.setScreen('TITLE');
  }

  public exportSaveState(): SavedRunState | null {
    if (this.attractMode || this.customQueue || this.lives <= 0) return null;
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      stage: this.stage,
      score: this.score,
      lives: this.lives,
      combo: this.combo,
      maxCombo: this.maxCombo,
      bossesDefeated: this.bossesDefeated,
      lostLifeThisStage: this.lostLifeThisStage,
      laserKills: this.laserKillsThisRun,
      stageTimeSeconds: this.stageTimeSeconds,
      stageParSeconds: this.stageParSeconds,
      stageTimerStarted: this.stageTimerStarted,
      runStats: {
        ...this.runStats,
        powerUpBreakdown: { ...this.runStats.powerUpBreakdown },
      },
      paddleX: this.paddle.x,
      powerUps: { ...this.powerUps },
      bricks: this.bricks.map((b) => ({
        id: b.id,
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        hp: b.hp,
        maxHp: b.maxHp,
        kind: b.kind,
        colorIndex: b.colorIndex,
      })),
      boss: this.boss
        ? {
            archetype: this.boss.archetype,
            name: this.boss.name,
            tier: this.boss.tier,
            x: this.boss.x,
            y: this.boss.y,
            width: this.boss.width,
            height: this.boss.height,
            vx: this.boss.vx,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            phase: this.boss.phase,
            orbitals: this.boss.orbitals.map((o) => ({ ...o, hitFlash: 0 })),
          }
        : null,
    };
  }

  private triggerAutoSave(): void {
    const snap = this.exportSaveState();
    if (snap) {
      this.callbacks.onAutoSave(snap);
    }
  }

  private setupAttractDemo(): void {
    this.attractMode = true;
    const def = buildStage(2);
    this.stage = def.stage;
    this.stageTitle = def.title;
    this.bricks = def.bricks;
    this.boss = null;
    this.drops = [];
    this.powerUps = { laser: 0, wide: 0, pierce: 0, shieldCharges: 1 };
    this.paddle = this.createInitialPaddle();
    this.clearTransientPools();
    const ball = this.createDockedBall(0);
    ball.stuckToPaddle = false;
    ball.vx = 255;
    ball.vy = -370;
    this.balls = [ball];
  }

  private computeStagePar(bricks: BrickState[], boss: BossState | null): number {
    if (boss) {
      return Math.round(70 + boss.maxHp * 1.15);
    }
    const destructibleHp = bricks.reduce(
      (sum, b) => sum + (b.kind !== 'indestructible' ? Math.max(1, b.hp) : 0),
      0
    );
    return Math.max(25, Math.min(120, Math.round(18 + destructibleHp * 0.95)));
  }

  private awardTimeCompletionBonus(stageBonus: number, isBoss: boolean): StageClearBonusSummary {
    const clearTimeSeconds = this.stageTimeSeconds;
    const parTimeSeconds = Math.max(1, this.stageParSeconds);
    const timeSavedSeconds = Math.max(0, parTimeSeconds - clearTimeSeconds);

    let rank: TimeBonusRank = null;
    let rankMult = 1;
    if (timeSavedSeconds > 0) {
      if (clearTimeSeconds <= parTimeSeconds * 0.55) {
        rank = 'S';
        rankMult = 2.0;
      } else if (clearTimeSeconds <= parTimeSeconds * 0.8) {
        rank = 'A';
        rankMult = 1.5;
      } else {
        rank = 'B';
        rankMult = 1.0;
      }
    }

    const ratePerSec = isBoss ? 45 : 30;
    const timeBonus =
      timeSavedSeconds > 0
        ? Math.max(50, Math.round((timeSavedSeconds * ratePerSec * rankMult) / 10) * 10)
        : 0;

    if (timeBonus > 0) {
      this.addScore(timeBonus);
      this.runStats.totalTimeBonusEarned += timeBonus;
      this.spawnFloatingText(
        WORLD_WIDTH / 2,
        WORLD_HEIGHT * 0.44,
        `+${timeBonus.toLocaleString()} TIME`,
        rank === 'S' ? '#FBBF24' : '#22D3EE',
        1.25
      );
    }

    const summary: StageClearBonusSummary = {
      stageBonus,
      timeBonus,
      clearTimeSeconds,
      parTimeSeconds,
      timeSavedSeconds,
      rank,
    };
    this.lastStageClear = summary;
    return summary;
  }

  private loadStage(stageNum: number, dockBall: boolean): void {
    const def = buildStage(stageNum);
    this.stage = def.stage;
    this.stageTitle = def.title;
    this.baseBallSpeed = def.baseBallSpeed;
    this.bricks = def.bricks;
    this.boss = def.boss;
    this.drops = [];
    this.combo = 0;
    this.lostLifeThisStage = false;
    this.stageTimeSeconds = 0;
    this.stageParSeconds = this.computeStagePar(def.bricks, def.boss);
    this.stageTimerStarted = false;
    this.lastStageClear = null;
    this.paddle.x = WORLD_WIDTH / 2;
    this.paddle.vx = 0;
    this.paddle.width = this.powerUps.wide > 0 ? PADDLE_WIDE_WIDTH : PADDLE_BASE_WIDTH;
    this.balls = dockBall ? [this.createDockedBall(0)] : [];
    this.emitHud();
  }

  private loadCustomStageAt(index: number, dockBall: boolean): void {
    if (!this.customQueue || !this.customQueue[index]) return;
    const def = buildCustomStage(this.customQueue[index], index + 1);
    this.stage = def.stage;
    this.stageTitle = def.title;
    this.baseBallSpeed = def.baseBallSpeed;
    this.bricks = def.bricks;
    this.boss = null;
    this.drops = [];
    this.combo = 0;
    this.lostLifeThisStage = false;
    this.stageTimeSeconds = 0;
    this.stageParSeconds = this.computeStagePar(def.bricks, null);
    this.stageTimerStarted = false;
    this.lastStageClear = null;
    this.paddle.x = WORLD_WIDTH / 2;
    this.paddle.vx = 0;
    this.paddle.width = this.powerUps.wide > 0 ? PADDLE_WIDE_WIDTH : PADDLE_BASE_WIDTH;
    this.balls = dockBall ? [this.createDockedBall(0)] : [];
    this.emitHud();
  }

  private createDockedBall(offset: number): BallState {
    return {
      id: this.nextEntityId++,
      x: this.paddle.x + offset,
      y: this.paddle.y - this.paddle.height / 2 - BALL_RADIUS - 1,
      vx: 0,
      vy: 0,
      radius: BALL_RADIUS,
      speed: this.baseBallSpeed,
      stuckToPaddle: true,
      stuckOffset: offset,
      pierce: this.powerUps.pierce > 0,
      hitTargetThisVolley: false,
      trail: [],
    };
  }

  private clearTransientPools(): void {
    this.particles.clear();
    for (let i = 0; i < this.lasers.length; i++) this.lasers[i].active = false;
    for (let i = 0; i < this.floatingTexts.length; i++) this.floatingTexts[i].active = false;
    this.shakeMagnitude = 0;
    this.hitstopTimer = 0;
  }

  private setScreen(next: GameScreen): void {
    this.screen = next;
    this.callbacks.onScreenChange(next);
    this.emitHud();
  }

  private launchOrFire(): void {
    let launchedAny = false;
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      if (b.stuckToPaddle) {
        b.stuckToPaddle = false;
        b.hitTargetThisVolley = false;
        const steer = Math.max(-0.55, Math.min(0.55, this.paddle.vx / 620));
        const angle = -Math.PI / 2 + steer + (Math.random() - 0.5) * 0.14;
        b.vx = Math.cos(angle) * b.speed;
        b.vy = Math.sin(angle) * b.speed;
        if (!this.attractMode) {
          this.runStats.ballVolleys += 1;
          this.stageTimerStarted = true;
        }
        launchedAny = true;
      }
    }
    if (launchedAny) {
      this.audio.playPaddleBounce(1.1);
      this.emitHud();
      return;
    }

    if (this.powerUps.laser > 0 && this.paddle.laserCooldown <= 0) {
      this.fireTwinLasers();
    }
  }

  private fireTwinLasers(): void {
    const leftX = this.paddle.x - this.paddle.width / 2 + 10;
    const rightX = this.paddle.x + this.paddle.width / 2 - 10;
    const y = this.paddle.y - this.paddle.height / 2 - 10;
    if (this.spawnLaser(leftX, y) && !this.attractMode) {
      this.runStats.laserShotsFired += 1;
      this.particles.emitLaserMuzzle(leftX, y, this.settings.theme === 'dark' ? '#FB7185' : '#E11D48');
    }
    if (this.spawnLaser(rightX, y) && !this.attractMode) {
      this.runStats.laserShotsFired += 1;
      this.particles.emitLaserMuzzle(rightX, y, this.settings.theme === 'dark' ? '#FB7185' : '#E11D48');
    }
    this.paddle.laserCooldown = LASER_FIRE_COOLDOWN;
    this.paddle.squash = Math.min(1, this.paddle.squash + 0.35);
    this.audio.playLaser();
  }

  private spawnLaser(x: number, y: number): boolean {
    for (let i = 0; i < this.lasers.length; i++) {
      const l = this.lasers[i];
      if (!l.active) {
        l.active = true;
        l.x = x;
        l.y = y;
        l.vy = LASER_BOLT_SPEED;
        l.life = LASER_FLIGHT_TIME;
        l.maxLife = LASER_FLIGHT_TIME;
        return true;
      }
    }
    return false;
  }

  // --- Main RAF Loop ---

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (this.screen === 'PLAYING' || this.screen === 'TITLE') {
      this.elapsedTime += dt;
      this.stepSimulation(dt);
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private stepSimulation(dt: number): void {
    // Always decay shake & visual flashes cleanly even during brief hitstop
    if (this.shakeMagnitude > 0) {
      this.shakeMagnitude = Math.max(0, this.shakeMagnitude - dt * 38);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.particles.update(dt * 0.35);
      return;
    }

    // Update paddle timers & squash recovery
    this.paddle.squash = Math.max(0, this.paddle.squash - dt * 6.5);
    this.paddle.hitFlash = Math.max(0, this.paddle.hitFlash - dt * 4.5);
    this.paddle.laserCooldown = Math.max(0, this.paddle.laserCooldown - dt);
    this.paddleInvulnTimer = Math.max(0, this.paddleInvulnTimer - dt);

    // Update timed power-ups, stage timer & active play time
    if (!this.attractMode) {
      if (this.screen === 'PLAYING') {
        this.runStats.timePlayedSeconds += dt;
        if (this.stageTimerStarted) {
          this.stageTimeSeconds += dt;
        }
      }
      if (this.powerUps.laser > 0) {
        this.powerUps.laser = Math.max(0, this.powerUps.laser - dt);
      }
      if (this.powerUps.wide > 0) {
        this.powerUps.wide = Math.max(0, this.powerUps.wide - dt);
        if (this.powerUps.wide === 0) {
          this.paddle.width = PADDLE_BASE_WIDTH;
        }
      }
      if (this.powerUps.pierce > 0) {
        this.powerUps.pierce = Math.max(0, this.powerUps.pierce - dt);
        if (this.powerUps.pierce === 0) {
          for (let i = 0; i < this.balls.length; i++) {
            this.balls[i].pierce = false;
          }
        }
      }
    }

    // Paddle movement
    this.updatePaddle(dt);

    // Auto-fire lasers if held or actively armed
    if (
      !this.attractMode &&
      this.powerUps.laser > 0 &&
      this.paddle.laserCooldown <= 0 &&
      (this.pointerFireHeld || this.heldKeys.has('Space') || this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp'))
    ) {
      const anyActive = this.balls.some((b) => !b.stuckToPaddle);
      if (anyActive) {
        this.fireTwinLasers();
      }
    }

    // Update bricks visual flash/pop
    for (let i = 0; i < this.bricks.length; i++) {
      const b = this.bricks[i];
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 7);
      if (b.scalePop > 0) b.scalePop = Math.max(0, b.scalePop - dt * 5);
    }

    // Update balls with sub-stepping to guarantee zero tunneling at high speed
    this.updateBalls(dt);

    // Update lasers
    this.updateLasers(dt);

    // Update falling power-ups
    this.updateDrops(dt);

    // Update Boss AI & Attacks
    if (this.boss && !this.attractMode) {
      this.updateBoss(dt);
    }

    // Update particles & floating texts
    this.particles.update(dt);
    this.updateFloatingTexts(dt);

    // Check stage clear / attract loop refresh
    if (this.attractMode) {
      const destructibleLeft = this.bricks.some((b) => b.kind !== 'indestructible');
      if (!destructibleLeft || this.balls.length === 0) {
        this.setupAttractDemo();
      }
    } else {
      this.checkStageClear();

      // Periodic auto-save every 4 seconds during active play
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 4) {
        this.autoSaveTimer = 0;
        this.triggerAutoSave();
      }

      // Throttled HUD refresh for countdown timers (10Hz) & live stage timer (4Hz)
      this.hudEmitTimer += dt;
      const hasActivePowerUpTimer =
        this.powerUps.laser > 0 || this.powerUps.wide > 0 || this.powerUps.pierce > 0;
      const hudRefreshInterval = hasActivePowerUpTimer ? 0.1 : 0.25;
      if (
        this.hudEmitTimer >= hudRefreshInterval &&
        (hasActivePowerUpTimer || (this.screen === 'PLAYING' && this.stageTimerStarted))
      ) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
    }
  }

  private updatePaddle(dt: number): void {
    const prevX = this.paddle.x;
    const halfW = this.paddle.width / 2;
    const minX = halfW + 10;
    const maxX = WORLD_WIDTH - halfW - 10;

    if (this.attractMode) {
      // Smooth autonomous paddle tracking lowest descending ball
      let targetX = WORLD_WIDTH / 2;
      let highestY = -1;
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        if (b.y > highestY) {
          highestY = b.y;
          targetX = b.x + Math.sin(this.elapsedTime * 1.7) * 26;
        }
      }
      const diff = targetX - this.paddle.x;
      this.paddle.x += Math.max(-620 * dt, Math.min(620 * dt, diff * 10 * dt));
    } else if (this.pointerActive && this.pointerTargetX !== null) {
      // Crisp exponential smoothing for pointer tracking (responsive with zero jitter)
      const smoothing = 1 - Math.exp(-32 * dt);
      this.paddle.x += (this.pointerTargetX - this.paddle.x) * smoothing;
    } else {
      let dir = 0;
      if (this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA')) dir -= 1;
      if (this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD')) dir += 1;
      const moveSpeed = 760 * this.settings.paddleSpeed;
      this.paddle.x += dir * moveSpeed * dt;
    }

    this.paddle.x = Math.max(minX, Math.min(maxX, this.paddle.x));
    this.paddle.vx = dt > 0 ? (this.paddle.x - prevX) / dt : 0;

    // Emit crisp slipstream trail embers when sliding the paddle rapidly
    this.paddleTrailTimer -= dt;
    if (Math.abs(this.paddle.vx) > 320 && this.paddleTrailTimer <= 0) {
      this.paddleTrailTimer = 0.028;
      const trailColor =
        this.powerUps.laser > 0
          ? this.settings.theme === 'dark'
            ? '#FB7185'
            : '#E11D48'
          : this.settings.theme === 'dark'
            ? '#22D3EE'
            : '#0284C7';
      this.particles.emitPaddleSlideTrail(
        this.paddle.x,
        this.paddle.y,
        this.paddle.width,
        this.paddle.vx,
        trailColor
      );
    }
  }

  private updateBalls(dt: number): void {
    const SUB_STEPS = 3;
    const subDt = dt / SUB_STEPS;

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i];

      if (ball.stuckToPaddle) {
        ball.x = this.paddle.x + ball.stuckOffset;
        ball.y = this.paddle.y - this.paddle.height / 2 - ball.radius - 1;
        ball.trail.length = 0;
        continue;
      }

      // Record motion trail & flight speed analytics once per frame
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 9) ball.trail.shift();

      if (!this.attractMode && this.screen === 'PLAYING') {
        this.runStats.ballSpeedTimeSum += ball.speed * dt;
        this.runStats.ballFlightTime += dt;
        if (ball.speed > this.runStats.peakBallSpeed) {
          this.runStats.peakBallSpeed = ball.speed;
        }
      }

      let ballLost = false;

      for (let step = 0; step < SUB_STEPS; step++) {
        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        // Wall collisions
        if (ball.x - ball.radius < 4) {
          ball.x = 4 + ball.radius;
          ball.vx = Math.abs(ball.vx);
          if (!this.attractMode) this.audio.playWallBounce();
          this.particles.emitWallImpact(ball.x, ball.y, 1, 0, '#38BDF8');
        } else if (ball.x + ball.radius > WORLD_WIDTH - 4) {
          ball.x = WORLD_WIDTH - 4 - ball.radius;
          ball.vx = -Math.abs(ball.vx);
          if (!this.attractMode) this.audio.playWallBounce();
          this.particles.emitWallImpact(ball.x, ball.y, -1, 0, '#38BDF8');
        }

        if (ball.y - ball.radius < 4) {
          ball.y = 4 + ball.radius;
          ball.vy = Math.abs(ball.vy);
          if (!this.attractMode) this.audio.playWallBounce();
          this.particles.emitWallImpact(ball.x, ball.y, 0, 1, '#38BDF8');
        }

        // Floor shield bounce
        if (this.powerUps.shieldCharges > 0 && ball.y + ball.radius >= WORLD_HEIGHT - 16 && ball.vy > 0) {
          ball.y = WORLD_HEIGHT - 16 - ball.radius;
          ball.vy = -Math.abs(ball.vy);
          if (!this.attractMode) {
            this.powerUps.shieldCharges = Math.max(0, this.powerUps.shieldCharges - 1);
            this.audio.playShieldSave();
            this.addShake(6);
            this.spawnFloatingText(ball.x, WORLD_HEIGHT - 34, 'SHIELD SAVE', '#A78BFA', 1.05);
            this.emitHud();
          }
          this.particles.emitShockwave(ball.x, WORLD_HEIGHT - 14, '#A78BFA', 42);
          this.particles.emitWallImpact(ball.x, WORLD_HEIGHT - 14, 0, -1, '#A78BFA');
        }

        // Bottom pit
        if (ball.y - ball.radius > WORLD_HEIGHT + 18) {
          ballLost = true;
          break;
        }

        // Paddle collision
        if (ball.vy > 0) {
          const pLeft = this.paddle.x - this.paddle.width / 2;
          const pRight = this.paddle.x + this.paddle.width / 2;
          const pTop = this.paddle.y - this.paddle.height / 2;
          const pBottom = this.paddle.y + this.paddle.height / 2;

          const closestX = Math.max(pLeft, Math.min(ball.x, pRight));
          const closestY = Math.max(pTop, Math.min(ball.y, pBottom));
          const dx = ball.x - closestX;
          const dy = ball.y - closestY;

          if (dx * dx + dy * dy <= ball.radius * ball.radius) {
            // Compute responsive angle based on hit offset + subtle paddle velocity spin
            const relHit = (ball.x - this.paddle.x) / (this.paddle.width / 2);
            const clampedHit = Math.max(-1, Math.min(1, relHit));
            const spinBias = Math.max(-0.22, Math.min(0.22, this.paddle.vx / 1400));
            const maxBounceAngle = (68 * Math.PI) / 180;
            const bounceAngle = Math.max(
              -maxBounceAngle,
              Math.min(maxBounceAngle, clampedHit * maxBounceAngle + spinBias)
            );

            // Tiny speed boost on clean rallies up to a crisp cap
            ball.speed = Math.min(this.baseBallSpeed + 130, ball.speed + 4);
            ball.vx = Math.sin(bounceAngle) * ball.speed;
            ball.vy = -Math.cos(bounceAngle) * ball.speed;
            ball.y = pTop - ball.radius - 0.5;
            ball.hitTargetThisVolley = false;

            this.paddle.squash = 0.85;
            this.combo = 0;

            if (!this.attractMode) {
              this.runStats.paddleBounces += 1;
              this.runStats.ballVolleys += 1;
              this.audio.playPaddleBounce(ball.speed / 440);
              this.emitHud();
            }

            const impactColor = ball.pierce
              ? this.settings.theme === 'dark'
                ? '#FBBF24'
                : '#D97706'
              : this.powerUps.laser > 0
                ? this.settings.theme === 'dark'
                  ? '#FB7185'
                  : '#E11D48'
                : this.settings.theme === 'dark'
                  ? '#22D3EE'
                  : '#0284C7';
            this.particles.emitPaddleCollisionTrail(
              ball.x,
              pTop,
              ball.vx,
              ball.vy,
              this.paddle.vx,
              impactColor
            );
          }
        }

        // Brick collisions
        this.collideBallWithBricks(ball);

        // Boss & Orbital collisions
        if (this.boss && !this.attractMode) {
          this.collideBallWithBoss(ball);
        }

        // Enforce minimum vertical speed so balls never get stuck bouncing horizontally
        const minVy = ball.speed * 0.24;
        if (Math.abs(ball.vy) < minVy) {
          const signY = ball.vy >= 0 ? 1 : -1;
          ball.vy = signY * minVy;
          const remVx = Math.sqrt(Math.max(1, ball.speed * ball.speed - ball.vy * ball.vy));
          ball.vx = (ball.vx >= 0 ? 1 : -1) * remVx;
        }
      }

      if (ballLost) {
        if (!this.attractMode) {
          this.runStats.ballsLost += 1;
        }
        this.balls.splice(i, 1);
      }
    }

    // Handle losing the last ball
    if (!this.attractMode && this.balls.length === 0 && this.screen === 'PLAYING') {
      this.handleLifeLost();
    }
  }

  private markBallVolleyHit(ball: BallState): void {
    if (!this.attractMode && !ball.hitTargetThisVolley) {
      ball.hitTargetThisVolley = true;
      this.runStats.ballProductiveVolleys += 1;
    }
  }

  private collideBallWithBricks(ball: BallState): void {
    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const b = this.bricks[i];
      const closestX = Math.max(b.x, Math.min(ball.x, b.x + b.width));
      const closestY = Math.max(b.y, Math.min(ball.y, b.y + b.height));
      const dx = ball.x - closestX;
      const dy = ball.y - closestY;

      if (dx * dx + dy * dy <= ball.radius * ball.radius) {
        const shouldBounce = !ball.pierce || b.kind === 'indestructible' || b.kind === 'armored';

        if (shouldBounce) {
          const overlapLeft = ball.x + ball.radius - b.x;
          const overlapRight = b.x + b.width - (ball.x - ball.radius);
          const overlapTop = ball.y + ball.radius - b.y;
          const overlapBottom = b.y + b.height - (ball.y - ball.radius);
          const minOverlapX = Math.min(overlapLeft, overlapRight);
          const minOverlapY = Math.min(overlapTop, overlapBottom);

          if (minOverlapX < minOverlapY) {
            ball.vx = -ball.vx;
            ball.x += overlapLeft < overlapRight ? -minOverlapX : minOverlapX;
          } else {
            ball.vy = -ball.vy;
            ball.y += overlapTop < overlapBottom ? -minOverlapY : minOverlapY;
          }
        }

        if (b.kind !== 'indestructible') {
          this.markBallVolleyHit(ball);
        }
        this.damageBrick(i, 1, ball.x, ball.y);
        if (shouldBounce) break;
      }
    }
  }

  private damageBrick(
    index: number,
    dmg: number,
    hitX: number,
    hitY: number,
    source: 'ball' | 'laser' | 'explosion' = 'ball'
  ): boolean {
    const b = this.bricks[index];
    if (!b) return false;

    if (b.kind === 'indestructible') {
      b.hitFlash = 0.7;
      b.scalePop = 0.6;
      if (!this.attractMode) this.audio.playBrickArmorClang();
      this.particles.emitImpactSparks(hitX, hitY, '#94A3B8', 7);
      return false;
    }

    b.hp -= dmg;
    b.hitFlash = 1;
    b.scalePop = 0.85;

    const accent = b.kind === 'explosive' ? '#F43F5E' : getBrickAccent(this.settings.theme, b.colorIndex);

    if (b.hp > 0) {
      if (!this.attractMode) {
        this.audio.playBrickArmorClang();
        this.addShake(2.2);
      }
      this.particles.emitImpactSparks(hitX, hitY, '#E2E8F0', 8);
      return false;
    }

    // Brick shattered
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const bw = b.width;
    const bh = b.height;
    const wasExplosive = b.kind === 'explosive';
    const wasArmored = b.kind === 'armored';

    this.bricks.splice(index, 1);
    this.particles.emitBrickExplosion(cx, cy, bw, bh, accent, {
      explosive: wasExplosive,
      armored: wasArmored,
      combo: this.combo + 1,
    });

    if (!this.attractMode) {
      this.runStats.bricksDestroyed += 1;
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      if (this.combo === 12) {
        this.callbacks.onAchievementEvent({ type: 'COMBO_REACHED', combo: this.combo });
      }

      if (source === 'laser') {
        this.laserKillsThisRun += 1;
        if (this.laserKillsThisRun === 15) {
          this.callbacks.onAchievementEvent({ type: 'LASER_KILLS', runCount: this.laserKillsThisRun });
        }
      }

      const basePts = wasExplosive ? 150 : wasArmored ? 120 : 60;
      const mult = Math.min(6, 1 + Math.floor((this.combo - 1) / 3));
      const gained = basePts * mult;
      this.addScore(gained);

      if (this.combo >= 3) {
        this.spawnFloatingText(cx, cy - 8, `+${gained} x${mult}`, accent, 1.08);
      } else {
        this.spawnFloatingText(cx, cy - 6, `+${gained}`, accent, 0.92);
      }

      if (wasExplosive) {
        this.audio.playExplosion();
        this.addShake(11);
        this.triggerHitstop(0.045);
        const chainKills = 1 + this.detonateNeighbors(cx, cy, 118);
        if (chainKills >= 4) {
          this.callbacks.onAchievementEvent({ type: 'EXPLOSION_CHAIN', destroyedCount: chainKills });
        }
      } else {
        this.audio.playBrickBreak(this.combo);
        this.addShake(wasArmored ? 4.8 : 2.6);
      }

      this.maybeSpawnPowerUp(cx, cy, wasArmored || wasExplosive ? 0.34 : 0.17);
      this.emitHud();
    }

    return true;
  }

  private detonateNeighbors(cx: number, cy: number, radius: number): number {
    const r2 = radius * radius;
    let destroyed = 0;
    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const nb = this.bricks[i];
      if (!nb || nb.kind === 'indestructible') continue;
      const ncx = nb.x + nb.width / 2;
      const ncy = nb.y + nb.height / 2;
      const dx = ncx - cx;
      const dy = ncy - cy;
      if (dx * dx + dy * dy <= r2) {
        if (this.damageBrick(i, 2, ncx, ncy, 'explosion')) {
          destroyed += 1;
        }
      }
    }

    // Also splash-damage boss if within blast radius
    if (this.boss) {
      const dx = this.boss.x - cx;
      const dy = this.boss.y - cy;
      if (dx * dx + dy * dy <= (radius + 90) * (radius + 90)) {
        this.damageBoss(3, this.boss.x, this.boss.y);
      }
    }

    return destroyed;
  }

  private maybeSpawnPowerUp(x: number, y: number, chance: number): void {
    if (this.drops.length >= 4) return;
    if (Math.random() > chance) return;

    const roll = Math.random();
    let type: PowerUpType = 'MULTI';
    if (roll < 0.28) type = 'MULTI';
    else if (roll < 0.56) type = 'LASER';
    else if (roll < 0.74) type = 'WIDE';
    else if (roll < 0.88) type = 'PIERCE';
    else type = 'SHIELD';

    this.runStats.powerUpsSpawned += 1;
    this.drops.push({
      id: this.nextEntityId++,
      x,
      y,
      vy: 175,
      width: 44,
      height: 22,
      type,
      pulse: 0,
    });
  }

  private updateDrops(dt: number): void {
    const pLeft = this.paddle.x - this.paddle.width / 2 - 4;
    const pRight = this.paddle.x + this.paddle.width / 2 + 4;
    const pTop = this.paddle.y - this.paddle.height / 2;
    const pBottom = this.paddle.y + this.paddle.height / 2;

    this.dropTrailTimer -= dt;
    const emitTrailNow = this.dropTrailTimer <= 0;
    if (emitTrailNow) this.dropTrailTimer = 0.055;

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.y += d.vy * dt;

      if (emitTrailNow) {
        const meta = POWERUP_META[d.type];
        const accent = this.settings.theme === 'dark' ? meta.accentDark : meta.accentLight;
        this.particles.emitPowerUpDropTrail(d.x, d.y, accent);
      }

      if (d.y - d.height / 2 > WORLD_HEIGHT + 16) {
        this.drops.splice(i, 1);
        continue;
      }

      if (
        d.x + d.width / 2 >= pLeft &&
        d.x - d.width / 2 <= pRight &&
        d.y + d.height / 2 >= pTop &&
        d.y - d.height / 2 <= pBottom
      ) {
        this.collectPowerUp(d);
        this.drops.splice(i, 1);
      }
    }
  }

  private collectPowerUp(drop: PowerUpDrop): void {
    const meta = POWERUP_META[drop.type];
    const color = this.settings.theme === 'dark' ? meta.accentDark : meta.accentLight;
    this.audio.playPowerUp();
    this.paddle.squash = 0.65;
    this.runStats.powerUpsCollected += 1;
    this.runStats.powerUpBreakdown[drop.type] = (this.runStats.powerUpBreakdown[drop.type] ?? 0) + 1;
    this.addScore(100);
    this.particles.emitPowerUpSparks(this.paddle.x, this.paddle.y - 6, this.paddle.width, color);

    const pickupCallout: Record<PowerUpType, string> = {
      MULTI: '×3',
      LASER: '+7s',
      WIDE: '+12s',
      PIERCE: '+8s',
      SHIELD: '+1',
    };
    this.spawnFloatingText(drop.x, this.paddle.y - 24, pickupCallout[drop.type], color, 1.05);

    switch (drop.type) {
      case 'MULTI':
        this.activateMultiBall();
        break;
      case 'LASER':
        this.powerUps.laser = Math.min(12, this.powerUps.laser + 7);
        break;
      case 'WIDE':
        this.powerUps.wide = Math.min(20, this.powerUps.wide + 12);
        this.paddle.width = PADDLE_WIDE_WIDTH;
        break;
      case 'PIERCE':
        this.powerUps.pierce = Math.min(14, this.powerUps.pierce + 8);
        for (let i = 0; i < this.balls.length; i++) {
          this.balls[i].pierce = true;
        }
        break;
      case 'SHIELD':
        this.powerUps.shieldCharges = Math.min(3, this.powerUps.shieldCharges + 1);
        break;
    }

    this.emitHud();
  }

  private activateMultiBall(): void {
    const activeBalls = this.balls.filter((b) => !b.stuckToPaddle);
    const source = activeBalls[0] ?? this.balls[0];
    if (!source) return;

    if (source.stuckToPaddle) {
      source.stuckToPaddle = false;
      source.vx = 0;
      source.vy = -source.speed;
      if (!this.attractMode) {
        this.runStats.ballVolleys += 1;
        this.stageTimerStarted = true;
      }
    }

    const baseAngle = Math.atan2(source.vy, source.vx);
    const offsets = [-0.32, 0.32];

    for (const delta of offsets) {
      if (this.balls.length >= MAX_BALLS) break;
      const a = baseAngle + delta;
      this.balls.push({
        id: this.nextEntityId++,
        x: source.x,
        y: source.y,
        vx: Math.cos(a) * source.speed,
        vy: Math.sin(a) * source.speed,
        radius: BALL_RADIUS,
        speed: source.speed,
        stuckToPaddle: false,
        stuckOffset: 0,
        pierce: this.powerUps.pierce > 0,
        hitTargetThisVolley: false,
        trail: [],
      });
      if (!this.attractMode) {
        this.runStats.ballVolleys += 1;
      }
    }
    if (this.balls.length >= 5) {
      this.callbacks.onAchievementEvent({ type: 'ACTIVE_BALLS', count: this.balls.length });
    }
  }

  private updateLasers(dt: number): void {
    for (let i = 0; i < this.lasers.length; i++) {
      const l = this.lasers[i];
      if (!l.active) continue;

      l.life -= dt;
      l.y += l.vy * dt;
      if (l.life <= 0 || l.y + l.height < 0) {
        if (l.life <= 0 && l.y > 0) {
          this.particles.emitImpactSparks(
            l.x,
            l.y,
            this.settings.theme === 'dark' ? '#FB7185' : '#E11D48',
            3
          );
        }
        l.active = false;
        continue;
      }

      // Check laser vs bricks
      let consumed = false;
      for (let bi = this.bricks.length - 1; bi >= 0; bi--) {
        const b = this.bricks[bi];
        if (
          l.x + l.width / 2 >= b.x &&
          l.x - l.width / 2 <= b.x + b.width &&
          l.y - l.height / 2 <= b.y + b.height &&
          l.y + l.height / 2 >= b.y
        ) {
          if (b.kind !== 'indestructible' && !this.attractMode) {
            this.runStats.laserHits += 1;
          }
          this.damageBrick(bi, 1, l.x, l.y, 'laser');
          l.active = false;
          consumed = true;
          break;
        }
      }
      if (consumed) continue;

      // Check laser vs Boss orbitals & Boss body
      if (this.boss) {
        for (let oi = 0; oi < this.boss.orbitals.length; oi++) {
          const orb = this.boss.orbitals[oi];
          if (orb.hp <= 0) continue;
          const ox = this.boss.x + Math.cos(orb.angle) * orb.orbitRadiusX;
          const oy = this.boss.y + Math.sin(orb.angle) * orb.orbitRadiusY;
          const dx = l.x - ox;
          const dy = l.y - oy;
          if (dx * dx + dy * dy <= (orb.radius + 4) * (orb.radius + 4)) {
            if (!this.attractMode) this.runStats.laserHits += 1;
            this.damageOrbital(oi, 1, ox, oy);
            l.active = false;
            consumed = true;
            break;
          }
        }
        if (consumed) continue;

        const bx = this.boss.x - this.boss.width / 2;
        const by = this.boss.y - this.boss.height / 2;
        if (
          l.x >= bx &&
          l.x <= bx + this.boss.width &&
          l.y - l.height / 2 <= by + this.boss.height &&
          l.y + l.height / 2 >= by
        ) {
          if (!this.attractMode) this.runStats.laserHits += 1;
          this.damageBoss(1, l.x, l.y);
          l.active = false;
        }
      }
    }
  }

  // --- Boss AI & Encounter Patterns ---

  private updateBoss(dt: number): void {
    const boss = this.boss;
    if (!boss) return;

    boss.hitFlash = Math.max(0, boss.hitFlash - dt * 7);

    // Sweeping horizontal movement (faster in Phase 2)
    const speedMult = boss.phase === 2 ? 1.42 : 1.0;
    boss.x += boss.vx * speedMult * dt;
    const minX = boss.width / 2 + 54;
    const maxX = WORLD_WIDTH - boss.width / 2 - 54;
    if (boss.x < minX) {
      boss.x = minX;
      boss.vx = Math.abs(boss.vx);
    } else if (boss.x > maxX) {
      boss.x = maxX;
      boss.vx = -Math.abs(boss.vx);
    }

    // Rotate orbital shield nodes
    const orbitSpeed = (boss.phase === 2 ? 1.85 : 1.15) * (boss.archetype === 'SINGULARITY_CORE' ? -1.2 : 1);
    for (let i = 0; i < boss.orbitals.length; i++) {
      const orb = boss.orbitals[i];
      orb.angle += orbitSpeed * dt;
      orb.hitFlash = Math.max(0, orb.hitFlash - dt * 7);
    }

    // Attack cadence timer
    boss.attackTimer -= dt;
    if (boss.attackTimer <= 0) {
      this.triggerBossAttack(boss);
      boss.attackIndex += 1;
      const baseCooldown = boss.phase === 2 ? 2.4 : 3.2;
      boss.attackTimer = Math.max(1.6, baseCooldown - boss.tier * 0.14);
    }

    // Update active Boss Beams
    for (let i = boss.beams.length - 1; i >= 0; i--) {
      const beam = boss.beams[i];
      if (!beam.active) {
        boss.beams.splice(i, 1);
        continue;
      }
      beam.timer -= dt;
      // Track boss slightly during telegraph so player reads it clearly, lock position when firing
      if (beam.phase === 'telegraph') {
        if (beam.timer <= 0) {
          beam.phase = 'firing';
          beam.timer = 0.55;
          this.audio.playBossBeamFire();
          this.addShake(6);
        }
      } else {
        // Firing collision vs paddle
        const pLeft = this.paddle.x - this.paddle.width / 2;
        const pRight = this.paddle.x + this.paddle.width / 2;
        if (
          this.paddleInvulnTimer <= 0 &&
          beam.x + beam.width / 2 > pLeft + 6 &&
          beam.x - beam.width / 2 < pRight - 6
        ) {
          this.handlePaddleHazardHit(this.paddle.x, this.paddle.y);
        }

        if (beam.timer <= 0) {
          beam.active = false;
          boss.beams.splice(i, 1);
        }
      }
    }

    // Update Boss Projectiles
    const pLeft = this.paddle.x - this.paddle.width / 2;
    const pRight = this.paddle.x + this.paddle.width / 2;
    const pTop = this.paddle.y - this.paddle.height / 2;
    const pBottom = this.paddle.y + this.paddle.height / 2;

    for (let i = boss.projectiles.length - 1; i >= 0; i--) {
      const pr = boss.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.y > WORLD_HEIGHT + 24 || pr.x < -24 || pr.x > WORLD_WIDTH + 24) {
        boss.projectiles.splice(i, 1);
        continue;
      }

      if (
        this.paddleInvulnTimer <= 0 &&
        pr.x + pr.radius >= pLeft &&
        pr.x - pr.radius <= pRight &&
        pr.y + pr.radius >= pTop &&
        pr.y - pr.radius <= pBottom
      ) {
        boss.projectiles.splice(i, 1);
        this.handlePaddleHazardHit(pr.x, pr.y);
      }
    }
  }

  private triggerBossAttack(boss: BossState): void {
    const patternStep = boss.attackIndex % 3;

    if (boss.archetype === 'AEGIS_SENTINEL') {
      if (patternStep === 0 || patternStep === 2) {
        // Telegraphed vertical pulse beam(s)
        this.audio.playBossTelegraph();
        boss.beams.push({
          active: true,
          x: boss.x,
          width: 44,
          phase: 'telegraph',
          timer: 1.05,
          duration: 0.55,
        });
        if (boss.phase === 2) {
          boss.beams.push({
            active: true,
            x: Math.max(80, Math.min(WORLD_WIDTH - 80, this.paddle.x)),
            width: 38,
            phase: 'telegraph',
            timer: 1.15,
            duration: 0.5,
          });
        }
      } else {
        // Twin plasma spread
        this.spawnBossSpread(boss, boss.phase === 2 ? 5 : 3, 290);
      }
    } else if (boss.archetype === 'PRISM_HYDRA') {
      if (patternStep === 0) {
        // Flanking aimed plasma bursts
        this.spawnBossSpread(boss, boss.phase === 2 ? 5 : 3, 320);
      } else if (patternStep === 1) {
        // Dual flanking beams
        this.audio.playBossTelegraph();
        const offset = 110;
        boss.beams.push(
          {
            active: true,
            x: Math.max(70, boss.x - offset),
            width: 36,
            phase: 'telegraph',
            timer: 1.0,
            duration: 0.5,
          },
          {
            active: true,
            x: Math.min(WORLD_WIDTH - 70, boss.x + offset),
            width: 36,
            phase: 'telegraph',
            timer: 1.0,
            duration: 0.5,
          }
        );
      } else {
        // Summon fresh explosive/armored support bricks if low
        if (this.bricks.length < 4) {
          this.summonBossBricks(boss);
        } else {
          this.spawnBossSpread(boss, 4, 310);
        }
      }
    } else {
      // SINGULARITY_CORE — mixes beams, wide plasma waves, and brick summons
      if (patternStep === 0) {
        this.audio.playBossTelegraph();
        boss.beams.push({
          active: true,
          x: this.paddle.x,
          width: 46,
          phase: 'telegraph',
          timer: 0.95,
          duration: 0.55,
        });
        this.spawnBossSpread(boss, 3, 310);
      } else if (patternStep === 1) {
        this.spawnBossSpread(boss, boss.phase === 2 ? 7 : 5, 330);
      } else {
        if (this.bricks.length < 5) {
          this.summonBossBricks(boss);
        } else {
          this.audio.playBossTelegraph();
          boss.beams.push(
            { active: true, x: WORLD_WIDTH * 0.28, width: 38, phase: 'telegraph', timer: 1.0, duration: 0.55 },
            { active: true, x: WORLD_WIDTH * 0.72, width: 38, phase: 'telegraph', timer: 1.0, duration: 0.55 }
          );
        }
      }
    }
  }

  private spawnBossSpread(boss: BossState, count: number, speed: number): void {
    const aimAngle = Math.atan2(this.paddle.y - boss.y, this.paddle.x - boss.x);
    const spreadStep = 0.22;
    const startOffset = -((count - 1) / 2) * spreadStep;

    for (let i = 0; i < count; i++) {
      const a = aimAngle + startOffset + i * spreadStep;
      boss.projectiles.push({
        active: true,
        x: boss.x,
        y: boss.y + boss.height / 2,
        vx: Math.cos(a) * speed,
        vy: Math.max(180, Math.sin(a) * speed),
        radius: 7,
        colorIndex: 4,
      });
    }
    this.audio.playLaser();
  }

  private summonBossBricks(boss: BossState): void {
    const y = 276;
    const xs = [180, 360, 520, 700];
    xs.forEach((x, idx) => {
      this.bricks.push({
        id: this.nextEntityId++,
        x,
        y,
        width: 72,
        height: 22,
        hp: idx === 1 || idx === 2 ? 1 : 2,
        maxHp: idx === 1 || idx === 2 ? 1 : 2,
        kind: idx === 1 || idx === 2 ? 'explosive' : 'armored',
        colorIndex: (idx + boss.tier) % 6,
        hitFlash: 0.8,
        scalePop: 1,
      });
    });
    this.spawnFloatingText(boss.x, boss.y + 44, 'REINFORCEMENTS', '#F43F5E', 1.05);
  }

  private collideBallWithBoss(ball: BallState): void {
    const boss = this.boss;
    if (!boss) return;

    // 1. Check Orbital Shield Nodes first
    for (let i = 0; i < boss.orbitals.length; i++) {
      const orb = boss.orbitals[i];
      if (orb.hp <= 0) continue;
      const ox = boss.x + Math.cos(orb.angle) * orb.orbitRadiusX;
      const oy = boss.y + Math.sin(orb.angle) * orb.orbitRadiusY;
      const dx = ball.x - ox;
      const dy = ball.y - oy;
      const minDist = ball.radius + orb.radius;

      if (dx * dx + dy * dy <= minDist * minDist) {
        const dist = Math.max(0.001, Math.hypot(dx, dy));
        const nx = dx / dist;
        const ny = dy / dist;
        ball.x = ox + nx * (minDist + 1);
        ball.y = oy + ny * (minDist + 1);

        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx -= 2 * dot * nx;
        ball.vy -= 2 * dot * ny;

        // Normalize ball speed
        const mag = Math.max(1, Math.hypot(ball.vx, ball.vy));
        ball.vx = (ball.vx / mag) * ball.speed;
        ball.vy = (ball.vy / mag) * ball.speed;

        this.markBallVolleyHit(ball);
        this.damageOrbital(i, 1, ox, oy);
        return;
      }
    }

    // 2. Check Main Boss Hull
    const bx = boss.x - boss.width / 2;
    const by = boss.y - boss.height / 2;
    const closestX = Math.max(bx, Math.min(ball.x, bx + boss.width));
    const closestY = Math.max(by, Math.min(ball.y, by + boss.height));
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;

    if (dx * dx + dy * dy <= ball.radius * ball.radius) {
      const overlapLeft = ball.x + ball.radius - bx;
      const overlapRight = bx + boss.width - (ball.x - ball.radius);
      const overlapTop = ball.y + ball.radius - by;
      const overlapBottom = by + boss.height - (ball.y - ball.radius);
      const minX = Math.min(overlapLeft, overlapRight);
      const minY = Math.min(overlapTop, overlapBottom);

      if (minX < minY) {
        ball.vx = -ball.vx;
        ball.x += overlapLeft < overlapRight ? -minX : minX;
      } else {
        ball.vy = -ball.vy;
        ball.y += overlapTop < overlapBottom ? -minY : minY;
      }

      this.markBallVolleyHit(ball);
      const dmg = ball.pierce ? 2 : 1;
      this.damageBoss(dmg, ball.x, ball.y);
    }
  }

  private damageOrbital(index: number, dmg: number, ox: number, oy: number): void {
    const boss = this.boss;
    if (!boss) return;
    const orb = boss.orbitals[index];
    if (!orb || orb.hp <= 0) return;

    orb.hp -= dmg;
    orb.hitFlash = 1;
    this.particles.emitImpactSparks(ox, oy, '#22D3EE', 10);

    if (orb.hp <= 0) {
      this.audio.playExplosion();
      this.addShake(7);
      this.triggerHitstop(0.035);
      this.particles.emitBrickExplosion(ox, oy, orb.radius * 2, orb.radius * 2, '#22D3EE', {
        explosive: true,
      });
      this.addScore(250);
      this.spawnFloatingText(ox, oy, '+250 NODE', '#22D3EE', 1.05);
      this.maybeSpawnPowerUp(ox, oy, 0.85);
    } else {
      this.audio.playBrickArmorClang();
      this.addShake(3);
    }
    this.emitHud();
  }

  private damageBoss(dmg: number, hitX: number, hitY: number): void {
    const boss = this.boss;
    if (!boss || boss.hp <= 0) return;

    boss.hp = Math.max(0, boss.hp - dmg);
    boss.hitFlash = 1;
    this.addScore(90 * dmg);
    this.particles.emitImpactSparks(hitX, hitY, boss.phase === 2 ? '#F43F5E' : '#22D3EE', 12);

    // Phase 2 transition at 50% HP
    if (boss.phase === 1 && boss.hp > 0 && boss.hp <= boss.maxHp / 2) {
      boss.phase = 2;
      boss.attackTimer = 1.0;
      this.audio.playBossHit(true);
      this.addShake(14);
      this.triggerHitstop(0.065);
      this.particles.emitBossDetonation(boss.x, boss.y, '#F43F5E', '#22D3EE', false);
      this.spawnFloatingText(boss.x, boss.y - 36, 'PHASE 2 OVERDRIVE', '#F43F5E', 1.25);
      // Drop a helpful power-up on phase break
      this.maybeSpawnPowerUp(boss.x, boss.y + 30, 1.0);
    } else if (boss.hp <= 0) {
      // Boss Defeated!
      this.bossesDefeated += 1;
      const bonus = 1500 * boss.tier;
      this.addScore(bonus);
      this.awardTimeCompletionBonus(bonus, true);
      this.audio.playExplosion();
      this.audio.playStageClear(true);
      this.addShake(18);
      this.triggerHitstop(0.075);
      this.particles.emitBossDetonation(boss.x, boss.y, '#F43F5E', '#22D3EE', true);
      this.spawnFloatingText(boss.x, boss.y, `+${bonus} BOSS DEFEATED`, '#FBBF24', 1.3);
      this.boss = null;
      this.bricks = []; // Clear any leftover boss reinforcements
      this.drops = [];
      this.callbacks.onAchievementEvent({
        type: 'BOSS_DEFEATED',
        stage: this.stage,
        totalBossesInRun: this.bossesDefeated,
      });
      this.callbacks.onAchievementEvent({
        type: 'STAGE_CLEARED',
        stage: this.stage,
        perfect: !this.lostLifeThisStage,
        isBoss: true,
      });
      this.setScreen('STAGE_CLEAR');
    } else {
      this.audio.playBossHit(false);
      this.addShake(4.5);
    }

    this.emitHud();
  }

  private handlePaddleHazardHit(x: number, y: number): void {
    this.paddleInvulnTimer = 1.15;
    this.paddle.hitFlash = 1;
    this.paddle.squash = 1;
    this.particles.emitShockwave(x, y, '#F43F5E', 46);
    this.particles.emitImpactSparks(x, y, '#F43F5E', 14);

    if (this.powerUps.shieldCharges > 0) {
      this.powerUps.shieldCharges -= 1;
      this.audio.playShieldSave();
      this.addShake(7);
      this.spawnFloatingText(x, y - 22, 'SHIELD ABSORBED', '#A78BFA', 1.05);
      this.emitHud();
      return;
    }

    // Disrupt paddle: trim active wide/laser timers or deduct life
    this.audio.playLifeLost();
    this.addShake(12);
    this.triggerHitstop(0.05);
    this.lives -= 1;
    this.lostLifeThisStage = true;
    this.combo = 0;
    this.spawnFloatingText(x, y - 24, 'HULL HIT -1 LIFE', '#F43F5E', 1.15);

    if (this.lives <= 0) {
      this.triggerGameOver();
    } else {
      this.emitHud();
    }
  }

  private handleLifeLost(): void {
    this.lives -= 1;
    this.lostLifeThisStage = true;
    this.combo = 0;
    this.powerUps.laser = 0;
    this.powerUps.pierce = 0;
    this.powerUps.wide = 0;
    this.paddle.width = PADDLE_BASE_WIDTH;
    this.audio.playLifeLost();
    this.addShake(12);
    this.triggerHitstop(0.05);

    if (this.lives <= 0) {
      this.triggerGameOver();
      return;
    }

    this.balls = [this.createDockedBall(0)];
    this.triggerAutoSave();
    this.emitHud();
  }

  private triggerGameOver(): void {
    this.lives = 0;
    this.clearInputs();
    if (!this.customQueue) {
      this.callbacks.onClearSave();
    }
    this.setScreen('GAME_OVER');
    this.callbacks.onRunEnded({
      score: this.score,
      stage: this.stage,
      maxCombo: this.maxCombo,
      bossesDefeated: this.bossesDefeated,
    });
  }

  private checkStageClear(): void {
    if (this.screen !== 'PLAYING') return;
    if (this.boss) return; // Boss stages clear when boss.hp hits 0

    const hasRemaining = this.bricks.some((b) => b.kind !== 'indestructible');
    if (!hasRemaining) {
      const stageBonus = 500 + this.stage * 150;
      this.addScore(stageBonus);
      this.awardTimeCompletionBonus(stageBonus, false);
      this.audio.playStageClear(false);
      this.drops = [];
      this.callbacks.onAchievementEvent({
        type: 'STAGE_CLEARED',
        stage: this.stage,
        perfect: !this.lostLifeThisStage,
        isBoss: false,
      });
      this.setScreen('STAGE_CLEAR');
    }
  }

  // --- Scoring, Juice & Particle Pools ---

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
    if (!this.scoreMilestoneNotified && this.score >= 25000) {
      this.scoreMilestoneNotified = true;
      this.callbacks.onAchievementEvent({ type: 'SCORE_REACHED', score: this.score });
    }
  }

  private addShake(amount: number): void {
    if (this.settings.screenShake === 'off' || this.prefersReducedMotion) return;
    const mult = this.settings.screenShake === 'reduced' ? 0.45 : 1.0;
    this.shakeMagnitude = Math.min(18, Math.max(this.shakeMagnitude, amount * mult));
  }

  private triggerHitstop(duration: number): void {
    if (this.prefersReducedMotion) return;
    this.hitstopTimer = Math.max(this.hitstopTimer, duration);
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) {
        ft.active = true;
        ft.x = Math.max(70, Math.min(WORLD_WIDTH - 70, x));
        ft.y = y;
        ft.vy = -52;
        ft.text = text;
        ft.color = color;
        ft.maxLife = 0.78;
        ft.life = 0.78;
        ft.scale = scale;
        return;
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private syncMusicState(): void {
    this.audio.setMusicIntensity({
      playing: this.screen === 'PLAYING' && !this.attractMode,
      stage: this.stage,
      combo: this.combo,
      isBossStage: Boolean(this.boss),
      bossPhase: this.boss ? this.boss.phase : 1,
    });
  }

  private emitHud(): void {
    this.syncMusicState();

    const destructibleCount = this.bricks.reduce(
      (acc, b) => acc + (b.kind !== 'indestructible' ? 1 : 0),
      0
    );

    this.callbacks.onHudUpdate({
      score: this.score,
      highScore: Math.max(this.highScore, this.score),
      stage: this.stage,
      stageTitle: this.stageTitle,
      stageTimeSeconds: this.stageTimeSeconds,
      stageParSeconds: this.stageParSeconds,
      stageTimerStarted: this.stageTimerStarted,
      lastStageClear: this.lastStageClear ? { ...this.lastStageClear } : null,
      lives: this.lives,
      maxLives: MAX_LIVES,
      combo: this.combo,
      maxCombo: this.maxCombo,
      bricksRemaining: destructibleCount,
      bossesDefeated: this.bossesDefeated,
      isBossStage: Boolean(this.boss),
      bossName: this.boss ? this.boss.name : null,
      bossHp: this.boss ? this.boss.hp : 0,
      bossMaxHp: this.boss ? this.boss.maxHp : 0,
      bossPhase: this.boss ? this.boss.phase : 1,
      ballWaitingToLaunch: this.balls.some((b) => b.stuckToPaddle),
      powerUps: { ...this.powerUps },
      stats: {
        ...this.runStats,
        powerUpBreakdown: { ...this.runStats.powerUpBreakdown },
      },
      customMode: this.customQueue
        ? {
            active: true,
            groupName: this.customGroupName,
            currentIndex: this.customQueueIndex,
            totalLevels: this.customQueue.length,
            nextLevelName:
              this.customQueueIndex + 1 < this.customQueue.length
                ? this.customQueue[this.customQueueIndex + 1].name
                : null,
          }
        : null,
    });
  }

  private render(): void {
    if (!this.ctx) return;
    const shakeX = this.shakeMagnitude > 0.1 ? (Math.random() * 2 - 1) * this.shakeMagnitude : 0;
    const shakeY = this.shakeMagnitude > 0.1 ? (Math.random() * 2 - 1) * this.shakeMagnitude : 0;
    const shakeRot = this.shakeMagnitude > 2 ? (Math.random() * 2 - 1) * this.shakeMagnitude * 0.0012 : 0;

    renderGameScene({
      ctx: this.ctx,
      theme: this.settings.theme,
      time: this.elapsedTime,
      shakeX,
      shakeY,
      shakeRot,
      paddle: this.paddle,
      balls: this.balls,
      bricks: this.bricks,
      boss: this.boss,
      drops: this.drops,
      lasers: this.lasers,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      powerUps: this.powerUps,
      pillStyle: this.settings.pillStyle,
      dimForTitle: this.screen === 'TITLE',
    });
  }
}
