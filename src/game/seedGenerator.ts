// Deterministic PRNG seed-based brick layout generator for the Level Creator

export const EDITOR_ROWS = 8;
export const EDITOR_COLS = 12;

export type SeedPatternStyle = 'auto' | 'mirror' | 'funnel' | 'vault' | 'corridors';
export type SeedDensity = 'light' | 'balanced' | 'dense';

const SEED_WORDS = [
  'PRISM',
  'NOVA',
  'PULSE',
  'HYPER',
  'VORTEX',
  'SOLAR',
  'APEX',
  'QUARK',
  'NEON',
  'LASER',
  'COMET',
  'ORBIT',
];

/**
 * Generates a readable arcade seed token like "PRISM-4821".
 */
export function generateRandomSeed(): string {
  const word = SEED_WORDS[Math.floor(Math.random() * SEED_WORDS.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${word}-${num}`;
}

/**
 * FNV-1a 32-bit string hash -> unsigned 32-bit seed integer.
 */
function hashSeedString(seed: string): number {
  const normalized = seed.trim().toUpperCase() || 'PRISM-0001';
  let h = 2166136261 >>> 0;
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Mulberry32 fast deterministic PRNG returning floats in [0, 1).
 */
function createMulberry32(seedInt: number): () => number {
  let a = seedInt >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createEmptyGrid(): string[] {
  return Array.from({ length: EDITOR_ROWS }, () => '.'.repeat(EDITOR_COLS));
}

function pickBrickChar(rng: () => number, row: number, col: number, colorOffset: number): string {
  const roll = rng();
  if (roll < 0.085) return 'E'; // Explosive chain-reaction node
  if (roll < 0.21) return 'A'; // 2 HP armored brick
  if (roll < 0.28 && row <= 3) return 'H'; // 3 HP heavy brick near top
  const colorDigit = ((row + Math.floor(col / 2) + colorOffset) % 6) + 1;
  return String(colorDigit);
}

/**
 * Deterministically builds a playable 12x8 brick layout from any seed string.
 * Enforces anti-softlock rules (never walls off a full row with 'X' bumpers
 * and guarantees at least 14 destructible bricks).
 */
export function generateSeededLevelRows(
  seed: string,
  style: SeedPatternStyle = 'auto',
  density: SeedDensity = 'balanced'
): string[] {
  const seedInt = hashSeedString(seed);
  const rng = createMulberry32(seedInt);

  const concreteStyles: Array<Exclude<SeedPatternStyle, 'auto'>> = [
    'mirror',
    'funnel',
    'vault',
    'corridors',
  ];
  const resolvedStyle: Exclude<SeedPatternStyle, 'auto'> =
    style === 'auto' ? concreteStyles[Math.floor(rng() * concreteStyles.length)] : style;

  const fillThreshold =
    density === 'light' ? 0.52 : density === 'dense' ? 0.8 : 0.66;
  const colorOffset = Math.floor(rng() * 6);

  const grid: string[][] = Array.from({ length: EDITOR_ROWS }, () =>
    Array.from({ length: EDITOR_COLS }, () => '.')
  );

  const setSym = (r: number, c: number, ch: string) => {
    if (r < 0 || r >= EDITOR_ROWS || c < 0 || c >= EDITOR_COLS) return;
    grid[r][c] = ch;
    grid[r][EDITOR_COLS - 1 - c] = ch;
  };

  if (resolvedStyle === 'mirror') {
    for (let r = 0; r < EDITOR_ROWS - 1; r++) {
      for (let c = 0; c < EDITOR_COLS / 2; c++) {
        const edgeBias = c === 0 && r === 0 ? -0.15 : 0;
        if (rng() < fillThreshold + edgeBias) {
          setSym(r, c, pickBrickChar(rng, r, c, colorOffset));
        }
      }
    }
    // Optional symmetrical prism bumpers on lower-mid flank
    if (rng() < 0.55) {
      const bumperRow = 4 + Math.floor(rng() * 2);
      const bumperCol = 1 + Math.floor(rng() * 2);
      setSym(bumperRow, bumperCol, 'X');
    }
  } else if (resolvedStyle === 'funnel') {
    // Classic V / Hourglass converging funnel
    const inverted = rng() < 0.45;
    for (let r = 0; r < EDITOR_ROWS; r++) {
      const span = inverted ? Math.min(5, r + 1) : Math.max(1, 6 - r);
      for (let c = 0; c < EDITOR_COLS / 2; c++) {
        const inWing = c >= 6 - span;
        if (inWing && rng() < fillThreshold + 0.14) {
          const isThroat = Math.abs(c - 5) <= 1 && r === (inverted ? 1 : 4);
          setSym(r, c, isThroat ? 'E' : pickBrickChar(rng, r, c, colorOffset));
        }
      }
    }
  } else if (resolvedStyle === 'vault') {
    // Armored outer shell protecting a high-value explosive core
    const top = 1;
    const bottom = 5;
    const left = 2;
    for (let r = top; r <= bottom; r++) {
      for (let c = left; c < EDITOR_COLS / 2; c++) {
        const isWall = r === top || r === bottom || c === left;
        if (isWall) {
          if (r === bottom && c === 5) {
            setSym(r, c, '.'); // Clean breach doorway
          } else {
            setSym(r, c, r === top ? 'H' : 'A');
          }
        } else {
          setSym(r, c, rng() < 0.35 ? 'E' : String(((r + c + colorOffset) % 6) + 1));
        }
      }
    }
    // Outer wing accents
    for (let r = 0; r < EDITOR_ROWS - 1; r++) {
      if (rng() < fillThreshold) {
        setSym(r, 0, String(((r + colorOffset) % 6) + 1));
      }
      if (rng() < fillThreshold * 0.7) {
        setSym(r, 1, pickBrickChar(rng, r, 1, colorOffset));
      }
    }
  } else if (resolvedStyle === 'corridors') {
    // Vertical pinball shafts with open channels
    const openCol = rng() < 0.5 ? 2 : 3;
    for (let r = 0; r < EDITOR_ROWS - 1; r++) {
      for (let c = 0; c < EDITOR_COLS / 2; c++) {
        if (c === openCol) continue;
        if (rng() < fillThreshold + 0.12) {
          setSym(r, c, pickBrickChar(rng, r, c, colorOffset));
        }
      }
    }
    // Bottom bumper pegs flanking the shafts (never blocking entry)
    if (rng() < 0.65) {
      setSym(EDITOR_ROWS - 2, openCol === 2 ? 1 : 2, 'X');
    }
  }

  // Playability safeguard: ensure at least 14 destructible bricks & no locked rows of 'X'
  let destructibleCount = 0;
  for (let r = 0; r < EDITOR_ROWS; r++) {
    let xCount = 0;
    for (let c = 0; c < EDITOR_COLS; c++) {
      if (grid[r][c] === 'X') xCount++;
      else if (grid[r][c] !== '.') destructibleCount++;
    }
    if (xCount > 4) {
      for (let c = 0; c < EDITOR_COLS; c++) {
        if (grid[r][c] === 'X') grid[r][c] = 'A';
      }
    }
  }

  if (destructibleCount < 14) {
    for (let c = 2; c < EDITOR_COLS / 2; c++) {
      setSym(2, c, String(((c + colorOffset) % 6) + 1));
      setSym(3, c, c === 5 ? 'E' : String(((c + 2 + colorOffset) % 6) + 1));
    }
  }

  return grid.map((row) => row.join(''));
}
