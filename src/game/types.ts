export type GameScreen =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'GAME_OVER';

export type ThemeMode = 'dark' | 'light';

export type ShakeSetting = 'full' | 'reduced' | 'off';

export type PowerUpType = 'MULTI' | 'LASER' | 'WIDE' | 'PIERCE' | 'SHIELD';

export type BrickKind = 'standard' | 'armored' | 'explosive' | 'indestructible';

export type BossArchetype = 'AEGIS_SENTINEL' | 'PRISM_HYDRA' | 'SINGULARITY_CORE';

export type PaddleDesign = 'capsule' | 'bevel' | 'wing' | 'prism';
export type CapsuleDesign = 'pill' | 'hex' | 'diamond' | 'bevel';
export type PillTexture = 'smooth' | 'carbon' | 'stripes' | 'circuit' | 'facets';
export type PillColorPreset =
  | 'cyan'
  | 'magenta'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'crimson'
  | 'cobalt'
  | 'titanium';
export type GlowIntensity = 'subtle' | 'normal' | 'intense';

export interface PillCustomization {
  paddleDesign: PaddleDesign;
  capsuleDesign: CapsuleDesign;
  colorPreset: PillColorPreset;
  texture: PillTexture;
  glowIntensity: GlowIntensity;
}

export interface CustomLevel {
  id: string;
  name: string;
  rows: string[]; // 8 rows x 12 cols using standard brick legend
  seed?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomLevelGroup {
  id: string;
  name: string;
  levelIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomModeInfo {
  active: boolean;
  groupName: string | null;
  currentIndex: number;
  totalLevels: number;
  nextLevelName: string | null;
}

export interface GameSettings {
  theme: ThemeMode;
  soundEnabled: boolean;
  volume: number; // 0 to 1
  musicEnabled: boolean;
  musicVolume: number; // 0 to 1
  screenShake: ShakeSetting;
  paddleSpeed: number; // 0.7 to 1.4 multiplier for keyboard sensitivity
  pillStyle: PillCustomization;
}

export interface LeaderboardEntry {
  id: string;
  callsign: string;
  score: number;
  stage: number;
  maxCombo: number;
  bossesDefeated: number;
  dateIso: string;
}

export interface PaddleState {
  x: number; // center x in logical world coords
  y: number; // center y
  width: number;
  baseWidth: number;
  height: number;
  vx: number;
  squash: number; // 0 neutral, >0 compressed vertically / stretched horizontally
  hitFlash: number; // 0..1
  laserCooldown: number;
}

export interface BallTrailPoint {
  x: number;
  y: number;
}

export interface BallState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  stuckToPaddle: boolean;
  stuckOffset: number;
  pierce: boolean;
  hitTargetThisVolley?: boolean;
  trail: BallTrailPoint[];
}

export interface BrickState {
  id: number;
  x: number; // top-left
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  kind: BrickKind;
  colorIndex: number; // 0..5 semantic neon lane
  hitFlash: number; // 0..1
  scalePop: number; // 0..1 spawn/hit animation
}

export interface PowerUpDrop {
  id: number;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  type: PowerUpType;
  pulse: number;
}

export interface LaserBolt {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  life: number;
  maxLife: number;
}

export interface BossProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  colorIndex: number;
}

export interface BossBeam {
  active: boolean;
  x: number; // center x
  width: number;
  phase: 'telegraph' | 'firing';
  timer: number;
  duration: number;
}

export interface BossOrbitalNode {
  angle: number;
  orbitRadiusX: number;
  orbitRadiusY: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  radius: number;
}

export interface BossState {
  archetype: BossArchetype;
  name: string;
  tier: number; // 1 for stage 5, 2 for stage 10, etc.
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  hitFlash: number;
  attackTimer: number;
  attackIndex: number;
  shieldActive: boolean;
  orbitals: BossOrbitalNode[];
  beams: BossBeam[];
  projectiles: BossProjectile[];
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'spark' | 'shard' | 'ring';
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface ActivePowerUpTimers {
  laser: number;
  wide: number;
  pierce: number;
  shieldCharges: number;
}

export type TimeBonusRank = 'S' | 'A' | 'B' | null;

export interface StageClearBonusSummary {
  stageBonus: number;
  timeBonus: number;
  clearTimeSeconds: number;
  parTimeSeconds: number;
  timeSavedSeconds: number;
  rank: TimeBonusRank;
}

export interface RunStatistics {
  timePlayedSeconds: number;
  totalTimeBonusEarned: number;
  bricksDestroyed: number;
  paddleBounces: number;
  ballsLost: number;
  ballVolleys: number;
  ballProductiveVolleys: number;
  laserShotsFired: number;
  laserHits: number;
  powerUpsSpawned: number;
  powerUpsCollected: number;
  powerUpBreakdown: Record<PowerUpType, number>;
  ballSpeedTimeSum: number;
  ballFlightTime: number;
  peakBallSpeed: number;
}

export function createEmptyRunStatistics(): RunStatistics {
  return {
    timePlayedSeconds: 0,
    totalTimeBonusEarned: 0,
    bricksDestroyed: 0,
    paddleBounces: 0,
    ballsLost: 0,
    ballVolleys: 0,
    ballProductiveVolleys: 0,
    laserShotsFired: 0,
    laserHits: 0,
    powerUpsSpawned: 0,
    powerUpsCollected: 0,
    powerUpBreakdown: {
      MULTI: 0,
      LASER: 0,
      WIDE: 0,
      PIERCE: 0,
      SHIELD: 0,
    },
    ballSpeedTimeSum: 0,
    ballFlightTime: 0,
    peakBallSpeed: 0,
  };
}

export interface HudSnapshot {
  score: number;
  highScore: number;
  stage: number;
  stageTitle: string;
  stageTimeSeconds: number;
  stageParSeconds: number;
  stageTimerStarted: boolean;
  lastStageClear: StageClearBonusSummary | null;
  lives: number;
  maxLives: number;
  combo: number;
  maxCombo: number;
  bricksRemaining: number;
  bossesDefeated: number;
  isBossStage: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2;
  ballWaitingToLaunch: boolean;
  powerUps: ActivePowerUpTimers;
  stats: RunStatistics;
  customMode: CustomModeInfo | null;
}

export interface SavedRunState {
  version: number;
  savedAt: string;
  stage: number;
  score: number;
  lives: number;
  combo: number;
  maxCombo: number;
  bossesDefeated: number;
  lostLifeThisStage?: boolean;
  laserKills?: number;
  stageTimeSeconds?: number;
  stageParSeconds?: number;
  stageTimerStarted?: boolean;
  runStats?: RunStatistics;
  paddleX: number;
  powerUps: ActivePowerUpTimers;
  bricks: Array<{
    id: number;
    x: number;
    y: number;
    width: number;
    height: number;
    hp: number;
    maxHp: number;
    kind: BrickKind;
    colorIndex: number;
  }>;
  boss: {
    archetype: BossArchetype;
    name: string;
    tier: number;
    x: number;
    y: number;
    width: number;
    height: number;
    vx: number;
    hp: number;
    maxHp: number;
    phase: 1 | 2;
    orbitals: BossOrbitalNode[];
  } | null;
}

// Logical playfield dimensions (aspect 4:3 arcade cabinet well-balanced for 1440px desktop & responsive viewports)
export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 720;
export const PADDLE_Y = 664;
export const PADDLE_BASE_WIDTH = 132;
export const PADDLE_WIDE_WIDTH = 192;
export const PADDLE_HEIGHT = 16;
export const BALL_RADIUS = 8;
export const MAX_BALLS = 9;
export const MAX_LIVES = 5;
export const INITIAL_LIVES = 3;

export const POWERUP_META: Record<
  PowerUpType,
  { code: string; label: string; accentDark: string; accentLight: string }
> = {
  MULTI: {
    code: 'x3',
    label: 'Multi-Ball',
    accentDark: '#22D3EE',
    accentLight: '#0284C7',
  },
  LASER: {
    code: 'LZ',
    label: 'Twin Laser',
    accentDark: '#F43F5E',
    accentLight: '#E11D48',
  },
  WIDE: {
    code: 'WD',
    label: 'Wide Paddle',
    accentDark: '#34D399',
    accentLight: '#059669',
  },
  PIERCE: {
    code: 'PR',
    label: 'Plasma Pierce',
    accentDark: '#FBBF24',
    accentLight: '#D97706',
  },
  SHIELD: {
    code: 'SH',
    label: 'Floor Shield',
    accentDark: '#A78BFA',
    accentLight: '#7C3AED',
  },
};
