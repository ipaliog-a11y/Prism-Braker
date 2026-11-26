import type {
  CapsuleDesign,
  GlowIntensity,
  PaddleDesign,
  PillColorPreset,
  PillCustomization,
  PillTexture,
  PowerUpType,
} from './types';

export interface PillColorTheme {
  id: PillColorPreset;
  label: string;
  bodyDark: string;
  bodyLight: string;
  coreDark: string;
  coreLight: string;
  glowDark: string;
  glowLight: string;
  trimDark: string;
  trimLight: string;
}

export const PILL_COLOR_PRESETS: PillColorTheme[] = [
  {
    id: 'cyan',
    label: 'Cyan',
    bodyDark: '#E2E8F0',
    bodyLight: '#0F172A',
    coreDark: '#22D3EE',
    coreLight: '#0284C7',
    glowDark: 'rgba(34, 211, 238, 0.34)',
    glowLight: 'rgba(2, 132, 199, 0.24)',
    trimDark: '#06B6D4',
    trimLight: '#38BDF8',
  },
  {
    id: 'magenta',
    label: 'Neon Pink',
    bodyDark: '#FCE7F3',
    bodyLight: '#3B0764',
    coreDark: '#F43F5E',
    coreLight: '#E11D48',
    glowDark: 'rgba(244, 63, 94, 0.36)',
    glowLight: 'rgba(225, 29, 72, 0.24)',
    trimDark: '#EC4899',
    trimLight: '#FB7185',
  },
  {
    id: 'emerald',
    label: 'Volt Mint',
    bodyDark: '#D1FAE5',
    bodyLight: '#064E3B',
    coreDark: '#34D399',
    coreLight: '#059669',
    glowDark: 'rgba(52, 211, 153, 0.34)',
    glowLight: 'rgba(5, 150, 105, 0.24)',
    trimDark: '#10B981',
    trimLight: '#34D399',
  },
  {
    id: 'amber',
    label: 'Solar Gold',
    bodyDark: '#FEF3C7',
    bodyLight: '#451A03',
    coreDark: '#FBBF24',
    coreLight: '#D97706',
    glowDark: 'rgba(251, 191, 36, 0.36)',
    glowLight: 'rgba(217, 119, 6, 0.24)',
    trimDark: '#F59E0B',
    trimLight: '#FBBF24',
  },
  {
    id: 'violet',
    label: 'Ultraviolet',
    bodyDark: '#EDE9FE',
    bodyLight: '#2E1065',
    coreDark: '#A78BFA',
    coreLight: '#7C3AED',
    glowDark: 'rgba(167, 139, 250, 0.36)',
    glowLight: 'rgba(124, 58, 237, 0.24)',
    trimDark: '#8B5CF6',
    trimLight: '#A78BFA',
  },
  {
    id: 'crimson',
    label: 'Crimson',
    bodyDark: '#1E293B',
    bodyLight: '#450A0A',
    coreDark: '#EF4444',
    coreLight: '#DC2626',
    glowDark: 'rgba(239, 68, 68, 0.38)',
    glowLight: 'rgba(220, 38, 38, 0.25)',
    trimDark: '#F87171',
    trimLight: '#EF4444',
  },
  {
    id: 'cobalt',
    label: 'Hyper Blue',
    bodyDark: '#DBEAFE',
    bodyLight: '#172554',
    coreDark: '#38BDF8',
    coreLight: '#2563EB',
    glowDark: 'rgba(56, 189, 248, 0.36)',
    glowLight: 'rgba(37, 99, 235, 0.25)',
    trimDark: '#60A5FA',
    trimLight: '#3B82F6',
  },
  {
    id: 'titanium',
    label: 'Titanium',
    bodyDark: '#F8FAFC',
    bodyLight: '#1E293B',
    coreDark: '#94A3B8',
    coreLight: '#64748B',
    glowDark: 'rgba(226, 232, 240, 0.28)',
    glowLight: 'rgba(71, 85, 105, 0.22)',
    trimDark: '#CBD5E1',
    trimLight: '#94A3B8',
  },
];

export const DEFAULT_PILL_STYLE: PillCustomization = {
  paddleDesign: 'capsule',
  capsuleDesign: 'pill',
  colorPreset: 'cyan',
  texture: 'smooth',
  glowIntensity: 'normal',
};

const VALID_PADDLE_DESIGNS: PaddleDesign[] = ['capsule', 'bevel', 'wing', 'prism'];
const VALID_CAPSULE_DESIGNS: CapsuleDesign[] = ['pill', 'hex', 'diamond', 'bevel'];
const VALID_TEXTURES: PillTexture[] = ['smooth', 'carbon', 'stripes', 'circuit', 'facets'];
const VALID_GLOWS: GlowIntensity[] = ['subtle', 'normal', 'intense'];

export function sanitizePillStyle(raw?: Partial<PillCustomization> | null): PillCustomization {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PILL_STYLE };
  const colorValid = PILL_COLOR_PRESETS.some((p) => p.id === raw.colorPreset);
  return {
    paddleDesign: VALID_PADDLE_DESIGNS.includes(raw.paddleDesign as PaddleDesign)
      ? (raw.paddleDesign as PaddleDesign)
      : DEFAULT_PILL_STYLE.paddleDesign,
    capsuleDesign: VALID_CAPSULE_DESIGNS.includes(raw.capsuleDesign as CapsuleDesign)
      ? (raw.capsuleDesign as CapsuleDesign)
      : DEFAULT_PILL_STYLE.capsuleDesign,
    colorPreset: colorValid ? (raw.colorPreset as PillColorPreset) : DEFAULT_PILL_STYLE.colorPreset,
    texture: VALID_TEXTURES.includes(raw.texture as PillTexture)
      ? (raw.texture as PillTexture)
      : DEFAULT_PILL_STYLE.texture,
    glowIntensity: VALID_GLOWS.includes(raw.glowIntensity as GlowIntensity)
      ? (raw.glowIntensity as GlowIntensity)
      : DEFAULT_PILL_STYLE.glowIntensity,
  };
}

export function getPillColorTheme(preset: PillColorPreset): PillColorTheme {
  return PILL_COLOR_PRESETS.find((p) => p.id === preset) ?? PILL_COLOR_PRESETS[0];
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function tracePaddleShape(
  ctx: CanvasRenderingContext2D,
  design: PaddleDesign,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  switch (design) {
    case 'bevel': {
      const cut = Math.min(h * 0.45, 9);
      ctx.beginPath();
      ctx.moveTo(x + cut, y);
      ctx.lineTo(x + w - cut, y);
      ctx.lineTo(x + w, y + cut);
      ctx.lineTo(x + w, y + h - cut);
      ctx.lineTo(x + w - cut, y + h);
      ctx.lineTo(x + cut, y + h);
      ctx.lineTo(x, y + h - cut);
      ctx.lineTo(x, y + cut);
      ctx.closePath();
      break;
    }

    case 'wing': {
      const notch = Math.min(w * 0.14, 18);
      const lift = Math.min(h * 0.22, 3.5);
      ctx.beginPath();
      ctx.moveTo(x + 6, y);
      ctx.lineTo(x + notch, y);
      ctx.lineTo(x + notch + 6, y + lift);
      ctx.lineTo(x + w - notch - 6, y + lift);
      ctx.lineTo(x + w - notch, y);
      ctx.lineTo(x + w - 6, y);
      ctx.lineTo(x + w, y + h * 0.5);
      ctx.lineTo(x + w - 8, y + h);
      ctx.lineTo(x + 8, y + h);
      ctx.lineTo(x, y + h * 0.5);
      ctx.closePath();
      break;
    }

    case 'prism': {
      const tip = Math.min(h * 0.72, 13);
      ctx.beginPath();
      ctx.moveTo(x + tip, y);
      ctx.lineTo(x + w - tip, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w - tip, y + h);
      ctx.lineTo(x + tip, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      break;
    }

    case 'capsule':
    default:
      traceRoundedRect(ctx, x, y, w, h, h / 2);
      break;
  }
}

export function traceCapsuleShape(
  ctx: CanvasRenderingContext2D,
  design: CapsuleDesign,
  w: number,
  h: number
): void {
  const hw = w / 2;
  const hh = h / 2;
  switch (design) {
    case 'hex': {
      const tip = Math.min(hh * 0.85, 8);
      ctx.beginPath();
      ctx.moveTo(-hw + tip, -hh);
      ctx.lineTo(hw - tip, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(hw - tip, hh);
      ctx.lineTo(-hw + tip, hh);
      ctx.lineTo(-hw, 0);
      ctx.closePath();
      break;
    }
    case 'diamond': {
      const inset = Math.min(hw * 0.34, 13);
      ctx.beginPath();
      ctx.moveTo(-hw + inset, -hh);
      ctx.lineTo(hw - inset, -hh);
      ctx.lineTo(hw + 2, 0);
      ctx.lineTo(hw - inset, hh);
      ctx.lineTo(-hw + inset, hh);
      ctx.lineTo(-hw - 2, 0);
      ctx.closePath();
      break;
    }
    case 'bevel': {
      const cut = 5;
      ctx.beginPath();
      ctx.moveTo(-hw + cut, -hh);
      ctx.lineTo(hw - cut, -hh);
      ctx.lineTo(hw, -hh + cut);
      ctx.lineTo(hw, hh - cut);
      ctx.lineTo(hw - cut, hh);
      ctx.lineTo(-hw + cut, hh);
      ctx.lineTo(-hw, hh - cut);
      ctx.lineTo(-hw, -hh + cut);
      ctx.closePath();
      break;
    }
    case 'pill':
    default:
      traceRoundedRect(ctx, -hw, -hh, w, h, hh);
      break;
  }
}

export function drawPillTextureOverlay(
  ctx: CanvasRenderingContext2D,
  texture: PillTexture,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  isDark: boolean
): void {
  if (texture === 'smooth') {
    // Crisp top specular highlight
    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.32)';
    ctx.fillRect(x + 4, y + 1.5, Math.max(0, w - 8), Math.max(2, h * 0.26));
    return;
  }

  ctx.save();
  if (texture === 'carbon') {
    ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.32)' : 'rgba(255, 255, 255, 0.18)';
    const step = 6;
    for (let px = x; px < x + w; px += step) {
      for (let py = y; py < y + h; py += step) {
        if ((Math.floor((px - x) / step) + Math.floor((py - y) / step)) % 2 === 0) {
          ctx.fillRect(px, py, step * 0.55, step * 0.55);
        }
      }
    }
  } else if (texture === 'stripes') {
    ctx.strokeStyle = isDark ? 'rgba(15, 23, 42, 0.34)' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let px = x - h; px < x + w + h; px += 11) {
      ctx.moveTo(px, y + h + 2);
      ctx.lineTo(px + h, y - 2);
    }
    ctx.stroke();
  } else if (texture === 'circuit') {
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.4;
    const midY = y + h / 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, midY);
    ctx.lineTo(x + w * 0.25, midY);
    ctx.lineTo(x + w * 0.31, y + h * 0.28);
    ctx.lineTo(x + w * 0.69, y + h * 0.28);
    ctx.lineTo(x + w * 0.75, midY);
    ctx.lineTo(x + w - 8, midY);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x + w * 0.25, midY, 2, 0, Math.PI * 2);
    ctx.arc(x + w * 0.75, midY, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (texture === 'facets') {
    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.35, y);
    ctx.lineTo(x + w * 0.22, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.65, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w * 0.78, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawCustomizedPaddle(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  squash: number,
  hitFlash: number,
  laserActive: boolean,
  laserAccent: string,
  pillStyle: PillCustomization,
  isDark: boolean,
  time: number
): void {
  const theme = getPillColorTheme(pillStyle.colorPreset);
  const stretchX = 1 + squash * 0.14;
  const squashY = 1 - squash * 0.24;
  const w = width * stretchX;
  const h = height * squashY;
  const x = centerX - w / 2;
  const y = centerY - h / 2 + squash * 3;

  const bodyFill = hitFlash > 0.2 ? '#F43F5E' : isDark ? theme.bodyDark : theme.bodyLight;
  const coreFill = laserActive ? laserAccent : isDark ? theme.coreDark : theme.coreLight;
  const trimFill = laserActive ? laserAccent : isDark ? theme.trimDark : theme.trimLight;
  const glowColor = laserActive
    ? isDark
      ? 'rgba(244, 63, 94, 0.34)'
      : 'rgba(225, 29, 72, 0.22)'
    : isDark
      ? theme.glowDark
      : theme.glowLight;

  const glowAlpha =
    pillStyle.glowIntensity === 'subtle'
      ? 0.45
      : pillStyle.glowIntensity === 'intense'
        ? 1.0
        : 0.75;
  const glowSpread =
    pillStyle.glowIntensity === 'subtle'
      ? 3
      : pillStyle.glowIntensity === 'intense'
        ? 8
        : 5;

  ctx.save();

  // 1. Under-glow aura matching shape
  ctx.save();
  ctx.globalAlpha = glowAlpha;
  ctx.fillStyle = glowColor;
  tracePaddleShape(ctx, pillStyle.paddleDesign, x - glowSpread, y + 2, w + glowSpread * 2, h + glowSpread * 0.9);
  ctx.fill();
  ctx.restore();

  // 2. Main paddle silhouette + clipped surface texture
  ctx.save();
  tracePaddleShape(ctx, pillStyle.paddleDesign, x, y, w, h);
  ctx.fillStyle = bodyFill;
  ctx.fill();
  ctx.clip();

  drawPillTextureOverlay(ctx, pillStyle.texture, x, y, w, h, trimFill, isDark);

  // Center luminous energy core
  const coreW = Math.max(28, w * 0.42);
  traceRoundedRect(ctx, centerX - coreW / 2, y + 3, coreW, Math.max(4, h - 6), 4);
  ctx.fillStyle = coreFill;
  ctx.fill();
  ctx.restore();

  // Crisp outer rim stroke
  tracePaddleShape(ctx, pillStyle.paddleDesign, x, y, w, h);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = trimFill;
  ctx.stroke();

  // 3. End-cap accents / Laser rail emitters
  if (laserActive) {
    const pulse = 0.7 + 0.3 * Math.sin(time * 16);
    ctx.fillStyle = laserAccent;
    ctx.fillRect(x + 7, y - 7, 8, 9);
    ctx.fillRect(x + w - 15, y - 7, 8, 9);

    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 9.5, y - 8, 3, 4);
    ctx.fillRect(x + w - 12.5, y - 8, 3, 4);
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(x + 13, y + 3, 2.5, Math.max(3, h - 6));
    ctx.fillRect(x + w - 15.5, y + 3, 2.5, Math.max(3, h - 6));
  }

  ctx.restore();
}

export function drawPowerUpCapsuleIcon(
  ctx: CanvasRenderingContext2D,
  type: PowerUpType,
  fg: string,
  accent: string
): void {
  ctx.save();
  ctx.translate(2.5, 0);
  ctx.strokeStyle = fg;
  ctx.fillStyle = fg;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (type) {
    case 'LASER':
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.lineTo(-4, -4.5);
      ctx.moveTo(4, 4);
      ctx.lineTo(4, -4.5);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillRect(-6.5, 4.5, 13, 2);
      break;

    case 'MULTI':
      ctx.beginPath();
      ctx.arc(0, -3.5, 2.3, 0, Math.PI * 2);
      ctx.arc(-4.5, 3, 2.2, 0, Math.PI * 2);
      ctx.arc(4.5, 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'WIDE':
      ctx.fillStyle = accent;
      traceRoundedRect(ctx, -3.5, -1.6, 7, 3.2, 1.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5.5, -3.5);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-5.5, 3.5);
      ctx.moveTo(5.5, -3.5);
      ctx.lineTo(9, 0);
      ctx.lineTo(5.5, 3.5);
      ctx.stroke();
      break;

    case 'PIERCE':
      ctx.beginPath();
      ctx.moveTo(6.5, -4.5);
      ctx.lineTo(1.5, 5.5);
      ctx.lineTo(-0.5, 1);
      ctx.lineTo(-5.5, -0.5);
      ctx.closePath();
      ctx.fill();
      break;

    case 'SHIELD':
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(5.5, -3);
      ctx.lineTo(5.5, 1.2);
      ctx.quadraticCurveTo(5.5, 4.5, 0, 6.2);
      ctx.quadraticCurveTo(-5.5, 4.5, -5.5, 1.2);
      ctx.lineTo(-5.5, -3);
      ctx.closePath();
      ctx.stroke();
      break;
  }

  ctx.restore();
}

export function drawCustomizedCapsule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  type: PowerUpType,
  accent: string,
  pillStyle: PillCustomization,
  isDark: boolean,
  pulse = 1
): void {
  const glowBoost =
    pillStyle.glowIntensity === 'subtle'
      ? 0.14
      : pillStyle.glowIntensity === 'intense'
        ? 0.36
        : 0.24;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);

  // Subtle outer aura
  ctx.save();
  ctx.globalAlpha = glowBoost;
  ctx.fillStyle = accent;
  traceCapsuleShape(ctx, pillStyle.capsuleDesign, width + 6, height + 6);
  ctx.fill();
  ctx.restore();

  // Capsule shell + clipped texture
  ctx.save();
  traceCapsuleShape(ctx, pillStyle.capsuleDesign, width, height);
  ctx.fillStyle = isDark ? '#0F172A' : '#FFFFFF';
  ctx.fill();
  ctx.clip();

  drawPillTextureOverlay(
    ctx,
    pillStyle.texture,
    -width / 2,
    -height / 2,
    width,
    height,
    accent,
    isDark
  );

  // Left color stripe inside capsule
  ctx.fillStyle = accent;
  ctx.fillRect(-width / 2 + 2, -height / 2 + 2, 5.5, height - 4);
  ctx.restore();

  // Crisp stroke outline
  traceCapsuleShape(ctx, pillStyle.capsuleDesign, width, height);
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Crisp vector icon inside capsule
  drawPowerUpCapsuleIcon(ctx, type, isDark ? '#F8FAFC' : '#0F172A', accent);
  ctx.restore();
}
