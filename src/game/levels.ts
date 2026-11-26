import {
  BossArchetype,
  BossOrbitalNode,
  BossState,
  BrickKind,
  BrickState,
  CustomLevel,
  WORLD_WIDTH,
} from './types';

export interface StageDefinition {
  stage: number;
  title: string;
  isBoss: boolean;
  bricks: BrickState[];
  boss: BossState | null;
  baseBallSpeed: number;
}

// 25 uniquely named stages across 5 five-stage Sectors:
// Each Sector follows classic arcade wave pacing:
//   Stage .1 -> Breather / Open Chain-Reaction Reward
//   Stage .2 -> Geometry / Funnel / Silhouette
//   Stage .3 -> Pockets / Vaults / Asymmetry
//   Stage .4 -> Fortress / Corridors / Endurance Test
//   Stage .5 -> Boss Encounter with tailored defense layout
const STAGE_NAMES = [
  // Sector 1: Fundamentals & Discovery
  'Neon Threshold',
  'Prism Chevron',
  'Twin Reactors',
  'Bastion Vault',
  'Aegis Sentinel', // Stage 5 Boss
  // Sector 2: Corridors, Funnels & Pockets
  'Chain Fuse',
  'Pinball Corridors',
  'Hourglass Funnel',
  'Core Matrix',
  'Prism Hydra', // Stage 10 Boss
  // Sector 3: Skill Shots, Silhouettes & Asymmetry
  'Pulse Cascade',
  'Starburst Emblem',
  'Split Horizon',
  'Quantum Bulwark',
  'Singularity Core', // Stage 15 Boss
  // Sector 4: Risk-Reward Vaults & Mazes
  'Helix Lattice',
  'Twin Cathedrals',
  'Vortex Spiral',
  'Obsidian Labyrinth',
  'Aegis Sentinel Mk.IV', // Stage 20 Boss
  // Sector 5: Master Arcade Architectures
  'Supernova Grid',
  'Crown of Light',
  'Railgun Chutes',
  'Apex Citadel',
  'Prism Hydra Mk.V', // Stage 25 Boss
];

// Legend (12 columns per row, 5-8 rows tall):
// '.' = empty space / channel
// '1'..'6' = standard brick with colorIndex 0..5
// 'A' = armored (2 HP)
// 'H' = heavy armored (3 HP)
// 'E' = explosive core (1 HP, 3x3 chain detonation)
// 'X' = indestructible prism bumper (never seals destructible bricks)
const HANDCRAFTED_PATTERNS: string[][] = [
  // 0 (Stage 1: Neon Threshold) — Welcoming arch with central explosive reward
  [
    '..11111111..',
    '.2222EE2222.',
    '3333A33A3333',
    '444444444444',
    '.5555..5555.',
  ],

  // 1 (Stage 2: Prism Chevron) — Classic V-funnel teaching angled side shots
  [
    '.....EE.....',
    '....1AA1....',
    '...221122...',
    '..33A22A33..',
    '.4443333444.',
    '555.4444.555',
  ],

  // 2 (Stage 3: Twin Reactors) — Dual armored vaults hiding explosive cores
  [
    '.AAAA..AAAA.',
    '.A11A..A22A.',
    '.A1EA..AE2A.',
    '.A33A..A44A.',
    '55555..55555',
    '.6666666666.',
  ],

  // 3 (Stage 4: Bastion Vault) — Outer bastion introducing prism bumpers (X)
  [
    '111111111111',
    '22E22AA22E22',
    '333A4444A333',
    'X.A55EE55A.X',
    '666666666666',
    '..AA....AA..',
  ],

  // 4 (Stage 6: Chain Fuse) — Post-boss breather with domino explosive ribbons
  [
    '.11E2222E11.',
    '22211EE11222',
    '33E33..33E33',
    '.444E44E444.',
    '..555..555..',
    '...66EE66...',
  ],

  // 5 (Stage 7: Pinball Corridors) — Vertical columns rewarding straight-up skill shots
  [
    '11.A2222A.11',
    '22.33EE33.22',
    '3A.444444.A3',
    '44.A5555A.44',
    '5E.66..66.E5',
    '66.X....X.66',
    'AA........AA',
  ],

  // 6 (Stage 8: Hourglass Funnel) — Converging V-chutes into an explosive throat
  [
    '111111111111',
    '.22A2222A22.',
    '..333EE333..',
    '...A4EE4A...',
    '..555..555..',
    '.66A6..6A66.',
    '1111....1111',
  ],

  // 7 (Stage 9: Core Matrix) — Nested heavy-armor shell with central X baffles
  [
    '..HHHHHHHH..',
    '.H111EE111H.',
    '22A222222A22',
    '333E3XX3E333',
    '44A444444A44',
    '.5555EE5555.',
    '..66666666..',
  ],

  // 8 (Stage 11: Pulse Cascade) — Sweeping diagonal ribbons (controlled asymmetry)
  [
    '111222......',
    '.22E33344...',
    '..33344E55..',
    '...44555666.',
    '.11.55E666A.',
    '222..66AAA11',
    '33E...111222',
  ],

  // 9 (Stage 12: Starburst Emblem) — Iconic 8-point prism star silhouette
  [
    '.....11.....',
    '...22AA22...',
    '.333A44A333.',
    '44A55EE55A44',
    '.333A44A333.',
    '...22AA22...',
    '.....66.....',
  ],

  // 10 (Stage 13: Split Horizon) — Offset asymmetrical terraces & upper pockets
  [
    'HHHHH.......',
    '11E11A..2222',
    '22222A..3E33',
    '......XX444A',
    '3333..AA5555',
    '4E44..556E66',
    '5555..HHHHHH',
  ],

  // 11 (Stage 14: Quantum Bulwark) — Side chimney bank-shot siege behind heavy armor
  [
    '.1111EE1111.',
    '.222A22A222.',
    '.33E3333E33.',
    '.4444AA4444.',
    '.XHHHHHHHHX.',
    '..555..555..',
    '.666....666.',
  ],

  // 12 (Stage 16: Helix Lattice) — Interlocking wave weave with open negative space
  [
    '11..2222..11',
    '.22E3..3E22.',
    '..33444433..',
    '.44A5..5A44.',
    '55..6EE6..55',
    '.66A1..1A66.',
    '..11222211..',
  ],

  // 13 (Stage 17: Twin Cathedrals) — High armored towers bridged by an explosive arch
  [
    '.HH..EE..HH.',
    '1A11222211A1',
    '22E2.AA.2E22',
    '3A33....33A3',
    '4444....4444',
    '55E5.XX.5E55',
    '66AA....AA66',
  ],

  // 14 (Stage 18: Vortex Spiral) — Rotational asymmetrical pinwheel channels
  [
    '11111111..22',
    'H......2..2A',
    'H.333E.2..33',
    '4.3..A.E..44',
    '4.3A.555..4H',
    '5..5......5H',
    '66..66666666',
  ],

  // 15 (Stage 19: Obsidian Labyrinth) — Open zig-zag prism baffles into inner vaults
  [
    '111H1111H111',
    '2E2..EE..2E2',
    '33X.AAAA.X33',
    '444.4EE4.444',
    '555A....A555',
    '66.X.66.X.66',
    'AA..1111..AA',
  ],

  // 16 (Stage 21: Supernova Grid) — Post-boss honeycomb chain-reaction playground
  [
    '1.E.2.2.E.1.',
    '.2.3.EE.3.2.',
    'E.3.4..4.3.E',
    '.4.5.EE.5.4.',
    '5.E.6..6.E.5',
    '.6.1.EE.1.6.',
    '1.A.2..2.A.1',
  ],

  // 17 (Stage 22: Crown of Light) — Three-peaked crown with armored jewel chambers
  [
    '1....EE....1',
    '12..2AA2..21',
    '233.3HH3.332',
    '34E444444E43',
    '455A5EE5A554',
    '56666AA66665',
    '.HH..66..HH.',
  ],

  // 18 (Stage 23: Railgun Chutes) — Four narrow acceleration shafts guarded by X bumpers
  [
    '11.22..22.11',
    '2E.33..33.E2',
    '33.4A..A4.33',
    '4A.55EE55.A4',
    '55.66..66.55',
    '6E.AA..AA.E6',
    'X..X.HH.X..X',
  ],

  // 19 (Stage 24: Apex Citadel) — Master fortress blending funnels, chimneys & vaults
  [
    '.H111EE111H.',
    '22A22HH22A22',
    '33.3E..E3.33',
    '4X.A4444A.X4',
    '55.55EE55.55',
    '66A.6666.A66',
    '.HHH....HHH.',
    '..11E22E11..',
  ],
];

// Tailored defense clusters for each boss encounter (cycles across 5 distinct layouts)
const BOSS_SUPPORT_PATTERNS: string[][] = [
  // Boss 1 (Aegis Sentinel): Flanking explosive defense pods
  [
    '11A......A11',
    '2E2..AA..2E2',
  ],
  // Boss 2 (Prism Hydra): Twin armored shield pylons with explosive inner cores
  [
    '.AA..11..AA.',
    '.AE..22..EA.',
    '.33......33.',
  ],
  // Boss 3 (Singularity Core): Curved orbital bastion with relay mines
  [
    '11........11',
    '.2E.AAAA.E2.',
    '..33.EE.33..',
  ],
  // Boss 4 (Aegis Mk.IV): Inverted funnel bunkers with side bumpers
  [
    'X.A11..11A.X',
    '..2E2..2E2..',
    '....3AA3....',
  ],
  // Boss 5 (Hydra Mk.V): Four-corner explosive matrix
  [
    '2E2.A..A.2E2',
    '.A..3EE3..A.',
    '44........44',
  ],
];

function toRomanNumeral(num: number): string {
  const table: Array<[number, string]> = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let remaining = Math.max(1, Math.floor(num));
  let result = '';
  for (const [val, sym] of table) {
    while (remaining >= val) {
      result += sym;
      remaining -= val;
    }
  }
  return result;
}

export function isBossStage(stage: number): boolean {
  return stage > 0 && stage % 5 === 0;
}

export function getStageTitle(stage: number): string {
  if (stage <= STAGE_NAMES.length) {
    return STAGE_NAMES[stage - 1];
  }
  if (isBossStage(stage)) {
    const bossCycle = Math.floor((stage / 5 - 1) % 3);
    const tier = Math.floor(stage / 5);
    const names = ['Aegis Sentinel', 'Prism Hydra', 'Singularity Core'];
    return `${names[bossCycle]} Mk.${toRomanNumeral(tier)}`;
  }
  const cycleIndex = (stage - 1) % STAGE_NAMES.length;
  const loopNumber = Math.floor((stage - 1) / STAGE_NAMES.length) + 1;
  return `${STAGE_NAMES[cycleIndex]} ${toRomanNumeral(loopNumber)}`;
}

export function computeBallBaseSpeed(stage: number): number {
  // Smooth speed ramp capped to remain playable at 60 FPS
  return Math.min(640, 440 + (stage - 1) * 14);
}

function buildBoss(stage: number): BossState {
  const tier = Math.max(1, Math.floor(stage / 5));
  const cycle = (tier - 1) % 3;
  const archetypes: BossArchetype[] = [
    'AEGIS_SENTINEL',
    'PRISM_HYDRA',
    'SINGULARITY_CORE',
  ];
  const names = ['Aegis Sentinel', 'Prism Hydra', 'Singularity Core'];
  const archetype = archetypes[cycle];
  const name = tier <= 3 ? names[cycle] : `${names[cycle]} Mk.${toRomanNumeral(tier)}`;

  const maxHp = 22 + tier * 12;
  const orbitalCount = archetype === 'AEGIS_SENTINEL' ? 3 : archetype === 'PRISM_HYDRA' ? 4 : 5;
  const orbitals: BossOrbitalNode[] = [];
  for (let i = 0; i < orbitalCount; i++) {
    orbitals.push({
      angle: (Math.PI * 2 * i) / orbitalCount,
      orbitRadiusX: archetype === 'PRISM_HYDRA' ? 148 : 126,
      orbitRadiusY: 56,
      hp: 3 + tier,
      maxHp: 3 + tier,
      hitFlash: 0,
      radius: 16,
    });
  }

  return {
    archetype,
    name,
    tier,
    x: WORLD_WIDTH / 2,
    y: 158,
    width: archetype === 'PRISM_HYDRA' ? 196 : 168,
    height: 54,
    vx: 115 + tier * 16,
    hp: maxHp,
    maxHp,
    phase: 1,
    hitFlash: 0,
    attackTimer: 2.4,
    attackIndex: 0,
    shieldActive: false,
    orbitals,
    beams: [],
    projectiles: [],
  };
}

function buildBossSupportBricks(stage: number, startId: number): BrickState[] {
  const bricks: BrickState[] = [];
  let id = startId;
  const cols = 12;
  const marginX = 56;
  const gap = 8;
  const brickW = (WORLD_WIDTH - marginX * 2 - gap * (cols - 1)) / cols;
  const brickH = 22;
  const baseY = 266;
  const tier = Math.max(1, Math.floor(stage / 5));
  const layout = BOSS_SUPPORT_PATTERNS[(tier - 1) % BOSS_SUPPORT_PATTERNS.length];

  layout.forEach((rowStr, r) => {
    for (let c = 0; c < Math.min(cols, rowStr.length); c++) {
      const ch = rowStr[c];
      if (ch === '.' || ch === ' ') continue;
      let kind: BrickKind = 'standard';
      let hp = 1;
      let colorIndex = (c + r + tier) % 6;
      if (ch === 'A') {
        kind = 'armored';
        hp = 2 + (tier >= 4 ? 1 : 0);
        colorIndex = 2;
      } else if (ch === 'E') {
        kind = 'explosive';
        hp = 1;
        colorIndex = 4;
      } else if (ch === 'X') {
        kind = 'indestructible';
        hp = 999;
        colorIndex = 3;
      } else if (ch >= '1' && ch <= '6') {
        kind = 'standard';
        hp = 1;
        colorIndex = (parseInt(ch, 10) - 1 + tier) % 6;
      }
      bricks.push({
        id: id++,
        x: marginX + c * (brickW + gap),
        y: baseY + r * (brickH + gap),
        width: brickW,
        height: brickH,
        hp,
        maxHp: hp,
        kind,
        colorIndex,
        hitFlash: 0,
        scalePop: 1,
      });
    }
  });

  return bricks;
}

export function buildStage(stage: number): StageDefinition {
  const title = getStageTitle(stage);
  const baseBallSpeed = computeBallBaseSpeed(stage);

  if (isBossStage(stage)) {
    return {
      stage,
      title,
      isBoss: true,
      bricks: buildBossSupportBricks(stage, 1),
      boss: buildBoss(stage),
      baseBallSpeed,
    };
  }

  // Non-boss ordinal (0..19 for Stages 1..24, then loops with structural remixing)
  const nonBossOrdinal = stage - Math.floor((stage - 1) / 5) - 1;
  const rawPattern = HANDCRAFTED_PATTERNS[nonBossOrdinal % HANDCRAFTED_PATTERNS.length];
  const loopTier = Math.floor(nonBossOrdinal / HANDCRAFTED_PATTERNS.length);

  // Mirror layouts horizontally on odd mastery loops so asymmetrical & diagonal stages stay fresh
  const mirrorHorizontal = loopTier % 2 === 1;
  const pattern = mirrorHorizontal
    ? rawPattern.map((row) => row.split('').reverse().join(''))
    : rawPattern;

  const cols = 12;
  const marginX = 56;
  const topY = 88;
  const gap = 8;
  const brickW = (WORLD_WIDTH - marginX * 2 - gap * (cols - 1)) / cols;
  const brickH = 26;

  const bricks: BrickState[] = [];
  let nextId = 1;

  pattern.forEach((rowStr, r) => {
    for (let c = 0; c < Math.min(cols, rowStr.length); c++) {
      const ch = rowStr[c];
      if (ch === '.' || ch === ' ') continue;

      let kind: BrickKind = 'standard';
      let hp = 1;
      let colorIndex = (r + loopTier) % 6;

      if (ch >= '1' && ch <= '6') {
        kind = 'standard';
        hp = 1 + (loopTier >= 2 && r === 0 ? 1 : 0);
        if (hp > 1) kind = 'armored';
        colorIndex = (parseInt(ch, 10) - 1 + loopTier) % 6;
      } else if (ch === 'A') {
        kind = 'armored';
        hp = 2 + Math.min(2, loopTier);
        colorIndex = 0;
      } else if (ch === 'H') {
        kind = 'armored';
        hp = 3 + Math.min(2, loopTier);
        colorIndex = 5;
      } else if (ch === 'E') {
        kind = 'explosive';
        hp = 1;
        colorIndex = 4;
      } else if (ch === 'X') {
        kind = 'indestructible';
        hp = 999;
        colorIndex = 3;
      }

      bricks.push({
        id: nextId++,
        x: marginX + c * (brickW + gap),
        y: topY + r * (brickH + gap),
        width: brickW,
        height: brickH,
        hp,
        maxHp: hp,
        kind,
        colorIndex,
        hitFlash: 0,
        scalePop: 1,
      });
    }
  });

  return {
    stage,
    title,
    isBoss: false,
    bricks,
    boss: null,
    baseBallSpeed,
  };
}

export function buildCustomStage(level: CustomLevel, ordinal = 1): StageDefinition {
  const cols = 12;
  const marginX = 56;
  const topY = 88;
  const gap = 8;
  const brickW = (WORLD_WIDTH - marginX * 2 - gap * (cols - 1)) / cols;
  const brickH = 26;

  const bricks: BrickState[] = [];
  let nextId = 1;

  level.rows.forEach((rowStr, r) => {
    for (let c = 0; c < Math.min(cols, rowStr.length); c++) {
      const ch = rowStr[c];
      if (ch === '.' || ch === ' ') continue;

      let kind: BrickKind = 'standard';
      let hp = 1;
      let colorIndex = r % 6;

      if (ch >= '1' && ch <= '6') {
        kind = 'standard';
        hp = 1;
        colorIndex = parseInt(ch, 10) - 1;
      } else if (ch === 'A') {
        kind = 'armored';
        hp = 2;
        colorIndex = 0;
      } else if (ch === 'H') {
        kind = 'armored';
        hp = 3;
        colorIndex = 5;
      } else if (ch === 'E') {
        kind = 'explosive';
        hp = 1;
        colorIndex = 4;
      } else if (ch === 'X') {
        kind = 'indestructible';
        hp = 999;
        colorIndex = 3;
      }

      bricks.push({
        id: nextId++,
        x: marginX + c * (brickW + gap),
        y: topY + r * (brickH + gap),
        width: brickW,
        height: brickH,
        hp,
        maxHp: hp,
        kind,
        colorIndex,
        hitFlash: 0,
        scalePop: 1,
      });
    }
  });

  // Safety fallback if someone launches an empty or X-only custom grid
  if (!bricks.some((b) => b.kind !== 'indestructible')) {
    bricks.push({
      id: nextId++,
      x: marginX + 5 * (brickW + gap),
      y: topY + 2 * (brickH + gap),
      width: brickW,
      height: brickH,
      hp: 1,
      maxHp: 1,
      kind: 'standard',
      colorIndex: 0,
      hitFlash: 0,
      scalePop: 1,
    });
  }

  return {
    stage: ordinal,
    title: level.name || 'Custom Stage',
    isBoss: false,
    bricks,
    boss: null,
    baseBallSpeed: computeBallBaseSpeed(Math.min(10, ordinal + 1)),
  };
}

