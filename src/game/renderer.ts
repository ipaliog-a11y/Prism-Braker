import type { ParticleSystem } from './particles';
import { drawCustomizedCapsule, drawCustomizedPaddle } from './pillStyle';
import {
  ActivePowerUpTimers,
  BallState,
  BossState,
  BrickState,
  FloatingText,
  LaserBolt,
  PaddleState,
  PillCustomization,
  POWERUP_META,
  PowerUpDrop,
  ThemeMode,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './types';

export interface RenderPalette {
  bgOuter: string;
  bgArena: string;
  gridLine: string;
  borderLine: string;
  borderGlow: string;
  brickColors: string[];
  brickStroke: string;
  armoredFill: string;
  armoredStroke: string;
  indestructibleFill: string;
  indestructibleStroke: string;
  explosiveFill: string;
  explosiveGlow: string;
  paddleBody: string;
  paddleCore: string;
  paddleLaserAccent: string;
  ballCore: string;
  ballGlow: string;
  ballPierceCore: string;
  ballPierceGlow: string;
  laserColor: string;
  shieldLine: string;
  bossBody: string;
  bossCore: string;
  bossPhase2Core: string;
  bossWarning: string;
  bossBeam: string;
  textShadow: string;
}

const DARK_PALETTE: RenderPalette = {
  bgOuter: '#05070D',
  bgArena: '#090D18',
  gridLine: 'rgba(148, 163, 184, 0.065)',
  borderLine: 'rgba(56, 189, 248, 0.34)',
  borderGlow: 'rgba(34, 211, 238, 0.16)',
  brickColors: [
    '#22D3EE', // Electric Cyan
    '#38BDF8', // Sky Prism
    '#A78BFA', // Ultraviolet
    '#F472B6', // Neon Rose
    '#FB923C', // Solar Amber
    '#34D399', // Mint Pulse
  ],
  brickStroke: 'rgba(255, 255, 255, 0.28)',
  armoredFill: '#334155',
  armoredStroke: '#94A3B8',
  indestructibleFill: '#1E293B',
  indestructibleStroke: '#64748B',
  explosiveFill: '#F43F5E',
  explosiveGlow: 'rgba(244, 63, 94, 0.55)',
  paddleBody: '#E2E8F0',
  paddleCore: '#22D3EE',
  paddleLaserAccent: '#F43F5E',
  ballCore: '#FFFFFF',
  ballGlow: 'rgba(34, 211, 238, 0.72)',
  ballPierceCore: '#FEF08A',
  ballPierceGlow: 'rgba(251, 191, 36, 0.85)',
  laserColor: '#FB7185',
  shieldLine: '#A78BFA',
  bossBody: '#1E1B4B',
  bossCore: '#22D3EE',
  bossPhase2Core: '#F43F5E',
  bossWarning: 'rgba(244, 63, 94, 0.42)',
  bossBeam: '#FB7185',
  textShadow: 'rgba(0, 0, 0, 0.8)',
};

const LIGHT_PALETTE: RenderPalette = {
  bgOuter: '#E2E8F0',
  bgArena: '#F8FAFC',
  gridLine: 'rgba(15, 23, 42, 0.055)',
  borderLine: 'rgba(15, 23, 42, 0.22)',
  borderGlow: 'rgba(14, 165, 233, 0.1)',
  brickColors: [
    '#0284C7', // Deep Cyan
    '#2563EB', // Cobalt
    '#7C3AED', // Vivid Violet
    '#DB2777', // Magenta Ink
    '#EA580C', // Signal Orange
    '#059669', // Emerald Ink
  ],
  brickStroke: 'rgba(15, 23, 42, 0.16)',
  armoredFill: '#475569',
  armoredStroke: '#0F172A',
  indestructibleFill: '#CBD5E1',
  indestructibleStroke: '#475569',
  explosiveFill: '#E11D48',
  explosiveGlow: 'rgba(225, 29, 72, 0.28)',
  paddleBody: '#0F172A',
  paddleCore: '#0284C7',
  paddleLaserAccent: '#E11D48',
  ballCore: '#0F172A',
  ballGlow: 'rgba(2, 132, 199, 0.42)',
  ballPierceCore: '#B45309',
  ballPierceGlow: 'rgba(245, 158, 11, 0.55)',
  laserColor: '#E11D48',
  shieldLine: '#7C3AED',
  bossBody: '#1E293B',
  bossCore: '#0284C7',
  bossPhase2Core: '#E11D48',
  bossWarning: 'rgba(225, 29, 72, 0.26)',
  bossBeam: '#E11D48',
  textShadow: 'rgba(255, 255, 255, 0.9)',
};

export interface RenderSceneInput {
  ctx: CanvasRenderingContext2D;
  theme: ThemeMode;
  time: number;
  shakeX: number;
  shakeY: number;
  shakeRot: number;
  paddle: PaddleState;
  balls: BallState[];
  bricks: BrickState[];
  boss: BossState | null;
  drops: PowerUpDrop[];
  lasers: LaserBolt[];
  particles: ParticleSystem;
  floatingTexts: FloatingText[];
  powerUps: ActivePowerUpTimers;
  pillStyle: PillCustomization;
  dimForTitle: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function getBrickAccent(theme: ThemeMode, colorIndex: number): string {
  const palette = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  return palette.brickColors[((colorIndex % palette.brickColors.length) + palette.brickColors.length) % palette.brickColors.length];
}

export function renderGameScene(input: RenderSceneInput): void {
  const {
    ctx,
    theme,
    time,
    shakeX,
    shakeY,
    shakeRot,
    paddle,
    balls,
    bricks,
    boss,
    drops,
    lasers,
    particles,
    floatingTexts,
    powerUps,
    pillStyle,
    dimForTitle,
  } = input;

  const p = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const isDark = theme === 'dark';

  ctx.save();

  // Outer arena background
  ctx.fillStyle = p.bgArena;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Subtle camera shake transform around center
  if (shakeX !== 0 || shakeY !== 0 || shakeRot !== 0) {
    ctx.translate(WORLD_WIDTH / 2 + shakeX, WORLD_HEIGHT / 2 + shakeY);
    if (shakeRot !== 0) ctx.rotate(shakeRot);
    ctx.translate(-WORLD_WIDTH / 2, -WORLD_HEIGHT / 2);
  }

  // Architectural perspective grid (crisp low-contrast lines)
  ctx.strokeStyle = p.gridLine;
  ctx.lineWidth = 1;
  const gridSize = 48;
  ctx.beginPath();
  for (let gx = gridSize; gx < WORLD_WIDTH; gx += gridSize) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, WORLD_HEIGHT);
  }
  for (let gy = gridSize; gy < WORLD_HEIGHT; gy += gridSize) {
    ctx.moveTo(0, gy);
    ctx.lineTo(WORLD_WIDTH, gy);
  }
  ctx.stroke();

  // Subtle radial core glow behind upper arena
  const bgGrad = ctx.createRadialGradient(
    WORLD_WIDTH / 2,
    220,
    24,
    WORLD_WIDTH / 2,
    220,
    460
  );
  if (isDark) {
    bgGrad.addColorStop(0, boss ? 'rgba(244, 63, 94, 0.09)' : 'rgba(34, 211, 238, 0.075)');
    bgGrad.addColorStop(1, 'rgba(9, 13, 24, 0)');
  } else {
    bgGrad.addColorStop(0, boss ? 'rgba(225, 29, 72, 0.055)' : 'rgba(2, 132, 199, 0.055)');
    bgGrad.addColorStop(1, 'rgba(248, 250, 252, 0)');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Arena inner rim frame
  ctx.strokeStyle = p.borderLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, WORLD_WIDTH - 4, WORLD_HEIGHT - 4);

  // Floor Energy Shield if active
  if (powerUps.shieldCharges > 0) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 6);
    const shieldY = WORLD_HEIGHT - 14;
    ctx.save();
    ctx.strokeStyle = p.shieldLine;
    ctx.globalAlpha = 0.35 + pulse * 0.45;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(16, shieldY);
    ctx.lineTo(WORLD_WIDTH - 16, shieldY);
    ctx.stroke();

    ctx.globalAlpha = 0.14;
    ctx.fillStyle = p.shieldLine;
    ctx.fillRect(16, shieldY - 5, WORLD_WIDTH - 32, 10);
    ctx.restore();
  }

  // Render Bricks
  for (let i = 0; i < bricks.length; i++) {
    const b = bricks[i];
    const popOffset = b.scalePop > 0 ? Math.sin(b.scalePop * Math.PI) * 2.5 : 0;
    const bx = b.x - popOffset;
    const by = b.y - popOffset * 0.6;
    const bw = b.width + popOffset * 2;
    const bh = b.height + popOffset * 1.2;

    let fillColor = p.brickColors[b.colorIndex % p.brickColors.length];
    let strokeColor = p.brickStroke;

    if (b.kind === 'armored') {
      fillColor = p.armoredFill;
      strokeColor = p.armoredStroke;
    } else if (b.kind === 'indestructible') {
      fillColor = p.indestructibleFill;
      strokeColor = p.indestructibleStroke;
    } else if (b.kind === 'explosive') {
      fillColor = p.explosiveFill;
    }

    drawRoundedRect(ctx, bx, by, bw, bh, 5);
    ctx.fillStyle = b.hitFlash > 0.15 ? (isDark ? '#FFFFFF' : '#FEF08A') : fillColor;
    ctx.fill();

    // Top crisp specular highlight strip
    if (b.hitFlash <= 0.15) {
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.34)';
      ctx.fillRect(bx + 3, by + 2, bw - 6, 3.5);
    }

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = b.kind === 'armored' || b.kind === 'indestructible' ? 1.75 : 1;
    ctx.stroke();

    // Explosive diamond core mark (non-hue-only visual cue)
    if (b.kind === 'explosive') {
      const cx = bx + bw / 2;
      const cy = by + bh / 2;
      const pulse = 1 + 0.16 * Math.sin(time * 8 + b.id);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (b.kind === 'armored') {
      // Armor pip indicators & crack lines when damaged
      const pipCount = b.hp;
      const pipW = 7;
      const pipGap = 4;
      const totalW = pipCount * pipW + (pipCount - 1) * pipGap;
      const startX = bx + (bw - totalW) / 2;
      ctx.fillStyle = isDark ? '#E2E8F0' : '#F8FAFC';
      for (let k = 0; k < pipCount; k++) {
        ctx.fillRect(startX + k * (pipW + pipGap), by + bh / 2 - 2, pipW, 4);
      }

      if (b.hp < b.maxHp) {
        ctx.strokeStyle = isDark ? 'rgba(248, 250, 252, 0.72)' : 'rgba(15, 23, 42, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.25, by + 2);
        ctx.lineTo(bx + bw * 0.36, by + bh * 0.55);
        ctx.lineTo(bx + bw * 0.28, by + bh - 2);
        ctx.moveTo(bx + bw * 0.72, by + bh - 2);
        ctx.lineTo(bx + bw * 0.64, by + bh * 0.45);
        ctx.stroke();
      }
    } else if (b.kind === 'indestructible') {
      // Diagonal industrial hatch marks
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(71, 85, 105, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx + 10, by + bh - 4);
      ctx.lineTo(bx + 20, by + 4);
      ctx.moveTo(bx + bw - 20, by + bh - 4);
      ctx.lineTo(bx + bw - 10, by + 4);
      ctx.stroke();
    }
  }

  // Render Boss & Boss Telegraphs / Beams / Orbitals / Projectiles
  if (boss) {
    renderBoss(ctx, boss, p, isDark, time);
  }

  // Render Falling Power-Up Capsules with user's custom pill design & texture
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    const meta = POWERUP_META[d.type];
    const accent = isDark ? meta.accentDark : meta.accentLight;
    const pulse = 1 + 0.06 * Math.sin(time * 9 + d.id);
    drawCustomizedCapsule(
      ctx,
      d.x,
      d.y,
      d.width,
      d.height,
      d.type,
      accent,
      pillStyle,
      isDark,
      pulse
    );
  }

  // Render Player Lasers with smooth flight-time fadeout
  for (let i = 0; i < lasers.length; i++) {
    const l = lasers[i];
    if (!l.active) continue;
    const fade = l.maxLife > 0 ? Math.min(1, Math.max(0.15, l.life / 0.14)) : 1;
    const scaledH = l.height * (0.65 + 0.35 * fade);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = p.laserColor;
    drawRoundedRect(ctx, l.x - l.width / 2, l.y - scaledH / 2, l.width, scaledH, 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(l.x - 1, l.y - scaledH / 2 + 2, 2, Math.max(3, scaledH - 4));
    ctx.restore();
  }

  // Render Paddle with user's custom pill design, colors, texture & dual laser pods
  drawCustomizedPaddle(
    ctx,
    paddle.x,
    paddle.y,
    paddle.width,
    paddle.height,
    paddle.squash,
    paddle.hitFlash,
    powerUps.laser > 0,
    p.paddleLaserAccent,
    pillStyle,
    isDark,
    time
  );

  // Render Balls and motion trails
  for (let i = 0; i < balls.length; i++) {
    const ball = balls[i];
    const glowColor = ball.pierce ? p.ballPierceGlow : p.ballGlow;
    const coreColor = ball.pierce ? p.ballPierceCore : p.ballCore;

    // Motion trail
    for (let t = 0; t < ball.trail.length; t++) {
      const pt = ball.trail[t];
      const ratio = (t + 1) / (ball.trail.length + 1);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, ball.radius * ratio * 0.82, 0, Math.PI * 2);
      ctx.fillStyle = glowColor;
      ctx.globalAlpha = ratio * (isDark ? 0.34 : 0.24);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Outer halo
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius + 3.5, 0, Math.PI * 2);
    ctx.fillStyle = glowColor;
    ctx.globalAlpha = isDark ? 0.35 : 0.25;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Crisp ball body
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = coreColor;
    ctx.fill();

    // Inner specular dot
    ctx.beginPath();
    ctx.arc(ball.x - 2.2, ball.y - 2.2, ball.radius * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.65)';
    ctx.fill();
  }

  // Render Pooled Particle System (brick explosions, power-up sparks, paddle collision trails)
  particles.render(ctx, theme);

  // Render Floating Score & Combo Popups
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < floatingTexts.length; i++) {
    const ft = floatingTexts[i];
    if (!ft.active) continue;
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(13 * ft.scale)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = p.textShadow;
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // Gentle scrim when in Title Screen attract mode so the SVG Title Lockup has calm contrast
  if (dimForTitle) {
    ctx.fillStyle = isDark ? 'rgba(7, 9, 15, 0.52)' : 'rgba(241, 245, 249, 0.62)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }
}

function renderBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  p: RenderPalette,
  isDark: boolean,
  time: number
): void {
  const coreColor = boss.phase === 2 ? p.bossPhase2Core : p.bossCore;

  // 1. Boss Beams (Telegraph warning strips & Active firing columns)
  for (let i = 0; i < boss.beams.length; i++) {
    const beam = boss.beams[i];
    if (!beam.active) continue;
    const beamTop = boss.y + boss.height / 2;
    const beamHeight = WORLD_HEIGHT - beamTop;

    if (beam.phase === 'telegraph') {
      const flash = 0.4 + 0.6 * Math.abs(Math.sin(time * 22));
      ctx.save();
      ctx.fillStyle = p.bossWarning;
      ctx.globalAlpha = 0.28 + flash * 0.26;
      ctx.fillRect(beam.x - beam.width / 2, beamTop, beam.width, beamHeight);

      // Dashed crisp warning rails
      ctx.strokeStyle = p.bossBeam;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(beam.x - beam.width / 2, beamTop);
      ctx.lineTo(beam.x - beam.width / 2, WORLD_HEIGHT);
      ctx.moveTo(beam.x + beam.width / 2, beamTop);
      ctx.lineTo(beam.x + beam.width / 2, WORLD_HEIGHT);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = p.bossBeam;
      ctx.globalAlpha = 0.86;
      ctx.fillRect(beam.x - beam.width / 2, beamTop, beam.width, beamHeight);
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.92;
      ctx.fillRect(beam.x - beam.width * 0.22, beamTop, beam.width * 0.44, beamHeight);
      ctx.restore();
    }
  }

  // 2. Boss Hull (geometric armored prism chassis)
  const bx = boss.x - boss.width / 2;
  const by = boss.y - boss.height / 2;
  ctx.save();

  // Outer hull polygon
  ctx.beginPath();
  ctx.moveTo(bx + 18, by);
  ctx.lineTo(bx + boss.width - 18, by);
  ctx.lineTo(bx + boss.width, by + boss.height * 0.45);
  ctx.lineTo(bx + boss.width - 14, by + boss.height);
  ctx.lineTo(bx + 14, by + boss.height);
  ctx.lineTo(bx, by + boss.height * 0.45);
  ctx.closePath();

  ctx.fillStyle = boss.hitFlash > 0.15 ? '#FFFFFF' : p.bossBody;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = coreColor;
  ctx.stroke();

  // Inner reactor core
  const pulse = 1 + 0.1 * Math.sin(time * (boss.phase === 2 ? 12 : 6));
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(24, 0);
  ctx.lineTo(0, 16);
  ctx.lineTo(-24, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Turret wings
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.22)';
  ctx.fillRect(bx + 22, by + 10, 26, 6);
  ctx.fillRect(bx + boss.width - 48, by + 10, 26, 6);

  // Subtle HP bar right above boss hull inside canvas for direct visual focus
  const barW = boss.width * 0.78;
  const barH = 5;
  const barX = boss.x - barW / 2;
  const barY = by - 12;
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(15, 23, 42, 0.2)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = coreColor;
  ctx.fillRect(barX, barY, barW * Math.max(0, boss.hp / boss.maxHp), barH);

  ctx.restore();

  // 3. Orbital Shield Nodes
  for (let i = 0; i < boss.orbitals.length; i++) {
    const orb = boss.orbitals[i];
    if (orb.hp <= 0) continue;
    const ox = boss.x + Math.cos(orb.angle) * orb.orbitRadiusX;
    const oy = boss.y + Math.sin(orb.angle) * orb.orbitRadiusY;

    ctx.save();
    ctx.beginPath();
    ctx.arc(ox, oy, orb.radius, 0, Math.PI * 2);
    ctx.fillStyle = orb.hitFlash > 0.15 ? '#FFFFFF' : isDark ? '#0F172A' : '#334155';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = coreColor;
    ctx.stroke();

    // Inner HP dot
    ctx.beginPath();
    ctx.arc(ox, oy, orb.radius * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = coreColor;
    ctx.fill();
    ctx.restore();
  }

  // 4. Boss Plasma Projectiles
  for (let i = 0; i < boss.projectiles.length; i++) {
    const proj = boss.projectiles[i];
    if (!proj.active) continue;
    ctx.save();
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = p.bossWarning;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.bossBeam;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
  }
}


