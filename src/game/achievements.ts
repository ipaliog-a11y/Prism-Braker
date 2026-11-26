export type AchievementId =
  | 'FIRST_BREAK'
  | 'PERFECT_STAGE'
  | 'COMBO_MASTER'
  | 'BOSS_SLAYER'
  | 'MULTIBALL_CHAOS'
  | 'LASER_ACE'
  | 'CHAIN_REACTION'
  | 'HIGH_SCORER'
  | 'VETERAN_BREAKER';

export type AchievementIconKey =
  | 'prism'
  | 'shield'
  | 'flame'
  | 'crown'
  | 'orbit'
  | 'zap'
  | 'spark'
  | 'trophy'
  | 'compass';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  category: 'Progression' | 'Mastery' | 'Combat';
  icon: AchievementIconKey;
  accentDark: string;
  accentLight: string;
}

export interface AchievementUnlockRecord {
  unlockedAt: string;
}

export type AchievementsState = Partial<Record<AchievementId, AchievementUnlockRecord>>;

export type AchievementEvent =
  | { type: 'STAGE_CLEARED'; stage: number; perfect: boolean; isBoss: boolean }
  | { type: 'COMBO_REACHED'; combo: number }
  | { type: 'BOSS_DEFEATED'; stage: number; totalBossesInRun: number }
  | { type: 'ACTIVE_BALLS'; count: number }
  | { type: 'LASER_KILLS'; runCount: number }
  | { type: 'EXPLOSION_CHAIN'; destroyedCount: number }
  | { type: 'SCORE_REACHED'; score: number }
  | { type: 'STAGE_REACHED'; stage: number };

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'FIRST_BREAK',
    title: 'First Prism',
    description: 'Clear Stage 1 and break through the Neon Threshold.',
    category: 'Progression',
    icon: 'prism',
    accentDark: '#22D3EE',
    accentLight: '#0284C7',
  },
  {
    id: 'PERFECT_STAGE',
    title: 'Perfect Stage',
    description: 'Clear any stage without losing a single life.',
    category: 'Mastery',
    icon: 'shield',
    accentDark: '#34D399',
    accentLight: '#059669',
  },
  {
    id: 'COMBO_MASTER',
    title: 'Combo Master',
    description: 'Chain 12 consecutive brick hits without touching the paddle.',
    category: 'Mastery',
    icon: 'flame',
    accentDark: '#FB923C',
    accentLight: '#EA580C',
  },
  {
    id: 'BOSS_SLAYER',
    title: 'Boss Slayer',
    description: 'Defeat a stage boss encounter on Stage 5 or beyond.',
    category: 'Combat',
    icon: 'crown',
    accentDark: '#F43F5E',
    accentLight: '#E11D48',
  },
  {
    id: 'MULTIBALL_CHAOS',
    title: 'Prism Swarm',
    description: 'Keep 5 or more balls active in the arena simultaneously.',
    category: 'Combat',
    icon: 'orbit',
    accentDark: '#38BDF8',
    accentLight: '#2563EB',
  },
  {
    id: 'LASER_ACE',
    title: 'Laser Ace',
    description: 'Destroy 15 bricks with Twin Plasma Lasers in a single run.',
    category: 'Combat',
    icon: 'zap',
    accentDark: '#F472B6',
    accentLight: '#DB2777',
  },
  {
    id: 'CHAIN_REACTION',
    title: 'Chain Reaction',
    description: 'Detonate an explosive core that shatters 4 or more bricks at once.',
    category: 'Combat',
    icon: 'spark',
    accentDark: '#FBBF24',
    accentLight: '#D97706',
  },
  {
    id: 'HIGH_SCORER',
    title: 'Score Legend',
    description: 'Reach 25,000 points during a single arcade run.',
    category: 'Mastery',
    icon: 'trophy',
    accentDark: '#A78BFA',
    accentLight: '#7C3AED',
  },
  {
    id: 'VETERAN_BREAKER',
    title: 'Deep Run',
    description: 'Reach Stage 10 and confront the Prism Hydra.',
    category: 'Progression',
    icon: 'compass',
    accentDark: '#2DD4BF',
    accentLight: '#0D9488',
  },
];

export function evaluateAchievementEvent(
  event: AchievementEvent,
  current: AchievementsState
): AchievementId[] {
  const newlyUnlocked: AchievementId[] = [];
  const check = (id: AchievementId, condition: boolean) => {
    if (condition && !current[id] && !newlyUnlocked.includes(id)) {
      newlyUnlocked.push(id);
    }
  };

  switch (event.type) {
    case 'STAGE_CLEARED':
      check('FIRST_BREAK', event.stage >= 1);
      check('PERFECT_STAGE', event.perfect);
      break;
    case 'COMBO_REACHED':
      check('COMBO_MASTER', event.combo >= 12);
      break;
    case 'BOSS_DEFEATED':
      check('BOSS_SLAYER', true);
      break;
    case 'ACTIVE_BALLS':
      check('MULTIBALL_CHAOS', event.count >= 5);
      break;
    case 'LASER_KILLS':
      check('LASER_ACE', event.runCount >= 15);
      break;
    case 'EXPLOSION_CHAIN':
      check('CHAIN_REACTION', event.destroyedCount >= 4);
      break;
    case 'SCORE_REACHED':
      check('HIGH_SCORER', event.score >= 25000);
      break;
    case 'STAGE_REACHED':
      check('VETERAN_BREAKER', event.stage >= 10);
      break;
  }

  return newlyUnlocked;
}

export function getAchievementById(id: AchievementId): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}
