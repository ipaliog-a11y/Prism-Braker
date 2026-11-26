import type { ThemeMode } from './types';

export type ParticleKind = 'streak' | 'shard' | 'ring' | 'star' | 'trail';

export interface PoolParticle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number; // velocity damping factor per second (0..1)
  gravity: number;
  size: number;
  endSize: number;
  life: number;
  maxLife: number;
  color: string;
  secondaryColor: string;
  rotation: number;
  vRot: number;
  additive: boolean;
}

export interface BrickExplosionOptions {
  explosive?: boolean;
  armored?: boolean;
  combo?: number;
}

const DEFAULT_POOL_SIZE = 640;

export class ParticleSystem {
  private readonly pool: PoolParticle[];
  private cursor = 0;
  private reducedMotion = false;

  constructor(poolSize = DEFAULT_POOL_SIZE) {
    this.pool = Array.from({ length: poolSize }, () => ({
      active: false,
      kind: 'streak',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      drag: 0.96,
      gravity: 0,
      size: 3,
      endSize: 0.5,
      life: 0,
      maxLife: 0.4,
      color: '#22D3EE',
      secondaryColor: '#FFFFFF',
      rotation: 0,
      vRot: 0,
      additive: true,
    }));
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public clear(): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
    this.cursor = 0;
  }

  private acquire(): PoolParticle {
    const len = this.pool.length;
    for (let offset = 0; offset < len; offset++) {
      const idx = (this.cursor + offset) % len;
      if (!this.pool[idx].active) {
        this.cursor = (idx + 1) % len;
        return this.pool[idx];
      }
    }
    // Ring-buffer fallback: recycle oldest slot smoothly under extreme load
    const slot = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % len;
    return slot;
  }

  private spawn(params: Omit<PoolParticle, 'active' | 'life'>): void {
    const p = this.acquire();
    p.active = true;
    p.kind = params.kind;
    p.x = params.x;
    p.y = params.y;
    p.vx = params.vx;
    p.vy = params.vy;
    p.drag = params.drag;
    p.gravity = params.gravity;
    p.size = params.size;
    p.endSize = params.endSize;
    p.maxLife = params.maxLife;
    p.life = params.maxLife;
    p.color = params.color;
    p.secondaryColor = params.secondaryColor;
    p.rotation = params.rotation;
    p.vRot = params.vRot;
    p.additive = params.additive;
  }

  private scaleCount(count: number): number {
    return this.reducedMotion ? Math.max(1, Math.round(count * 0.35)) : count;
  }

  // --- Dedicated Visual Feedback Emitters ---

  /**
   * Multi-layered brick explosion: beveled shards, velocity-aligned plasma streaks,
   * and shockwave rings scaled by brick type and combo energy.
   */
  public emitBrickExplosion(
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
    options: BrickExplosionOptions = {}
  ): void {
    const { explosive = false, armored = false, combo = 1 } = options;
    const comboBoost = Math.min(6, Math.floor(combo / 3));

    // 1. Tumbling beveled brick shards spawned across brick geometry
    const shardCount = this.scaleCount((explosive ? 22 : armored ? 14 : 10) + comboBoost);
    for (let i = 0; i < shardCount; i++) {
      const rx = (Math.random() - 0.5) * width * 0.85;
      const ry = (Math.random() - 0.5) * height * 0.75;
      const angle = Math.atan2(ry, rx) + (Math.random() - 0.5) * 0.9;
      const speed = (explosive ? 150 : 95) + Math.random() * (explosive ? 320 : 210);
      this.spawn({
        kind: 'shard',
        x: x + rx,
        y: y + ry,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 55,
        drag: 0.965,
        gravity: 420,
        size: (explosive ? 7.5 : 5.5) + Math.random() * 4.5,
        endSize: 1.5,
        maxLife: (explosive ? 0.48 : 0.36) + Math.random() * 0.24,
        color,
        secondaryColor: '#FFFFFF',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 16,
        additive: false,
      });
    }

    // 2. High-velocity directional plasma needle streaks
    const streakCount = this.scaleCount((explosive ? 24 : armored ? 12 : 8) + comboBoost);
    for (let i = 0; i < streakCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (explosive ? 240 : 160) + Math.random() * (explosive ? 380 : 240);
      this.spawn({
        kind: 'streak',
        x: x + (Math.random() - 0.5) * width * 0.4,
        y: y + (Math.random() - 0.5) * height * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.92,
        gravity: 90,
        size: (explosive ? 3.2 : 2.2) + Math.random() * 1.4,
        endSize: 0.6,
        maxLife: 0.2 + Math.random() * 0.2,
        color: explosive && i % 3 === 0 ? '#FBBF24' : color,
        secondaryColor: '#FFFFFF',
        rotation: angle,
        vRot: 0,
        additive: true,
      });
    }

    // 3. Shockwave ring(s) & star flashes
    this.spawn({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      drag: 1,
      gravity: 0,
      size: explosive ? 14 : 8,
      endSize: explosive ? 92 : armored ? 44 : 30,
      maxLife: explosive ? 0.34 : 0.22,
      color,
      secondaryColor: '#FFFFFF',
      rotation: 0,
      vRot: 0,
      additive: true,
    });

    if (explosive) {
      // Secondary golden core blast ring + bright star glints
      this.spawn({
        kind: 'ring',
        x,
        y,
        vx: 0,
        vy: 0,
        drag: 1,
        gravity: 0,
        size: 10,
        endSize: 64,
        maxLife: 0.24,
        color: '#FBBF24',
        secondaryColor: '#FFFFFF',
        rotation: 0,
        vRot: 0,
        additive: true,
      });

      const starCount = this.scaleCount(7);
      for (let i = 0; i < starCount; i++) {
        const angle = (Math.PI * 2 * i) / starCount + Math.random() * 0.4;
        const dist = 12 + Math.random() * 26;
        this.spawn({
          kind: 'star',
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          vx: Math.cos(angle) * 90,
          vy: Math.sin(angle) * 90,
          drag: 0.9,
          gravity: 0,
          size: 7 + Math.random() * 5,
          endSize: 1,
          maxLife: 0.28 + Math.random() * 0.14,
          color: '#FEF08A',
          secondaryColor: '#FFFFFF',
          rotation: Math.random() * Math.PI,
          vRot: 4,
          additive: true,
        });
      }
    }
  }

  /**
   * Radiant power-up activation sparks sweeping across the paddle with rising stars & aura bursts.
   */
  public emitPowerUpSparks(x: number, y: number, paddleWidth: number, color: string): void {
    // Expanding activation halo
    this.spawn({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      drag: 1,
      gravity: 0,
      size: 10,
      endSize: 58,
      maxLife: 0.32,
      color,
      secondaryColor: '#FFFFFF',
      rotation: 0,
      vRot: 0,
      additive: true,
    });

    // Scintillating 4-point star glints rising along the paddle length
    const starCount = this.scaleCount(12);
    for (let i = 0; i < starCount; i++) {
      const span = (Math.random() - 0.5) * paddleWidth * 1.05;
      this.spawn({
        kind: 'star',
        x: x + span,
        y: y + (Math.random() - 0.5) * 10,
        vx: span * 1.15 + (Math.random() - 0.5) * 55,
        vy: -85 - Math.random() * 145,
        drag: 0.94,
        gravity: -25,
        size: 5 + Math.random() * 5.5,
        endSize: 0.5,
        maxLife: 0.36 + Math.random() * 0.24,
        color,
        secondaryColor: '#FFFFFF',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 7,
        additive: true,
      });
    }

    // Crisp upward spark fountain streaks
    const sparkCount = this.scaleCount(16);
    for (let i = 0; i < sparkCount; i++) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const speed = 130 + Math.random() * 230;
      this.spawn({
        kind: 'streak',
        x: x + (Math.random() - 0.5) * paddleWidth * 0.7,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.93,
        gravity: 120,
        size: 2.4 + Math.random() * 1.4,
        endSize: 0.5,
        maxLife: 0.26 + Math.random() * 0.2,
        color,
        secondaryColor: '#FFFFFF',
        rotation: angle,
        vRot: 0,
        additive: true,
      });
    }
  }

  /**
   * Subtle ambient glint shed behind falling power-up capsules.
   */
  public emitPowerUpDropTrail(x: number, y: number, color: string): void {
    if (this.reducedMotion) return;
    this.spawn({
      kind: 'trail',
      x: x + (Math.random() - 0.5) * 20,
      y: y - 6,
      vx: (Math.random() - 0.5) * 18,
      vy: -24 - Math.random() * 24,
      drag: 0.96,
      gravity: 0,
      size: 2.5 + Math.random() * 1.5,
      endSize: 0.2,
      maxLife: 0.26,
      color,
      secondaryColor: '#FFFFFF',
      rotation: 0,
      vRot: 0,
      additive: true,
    });
  }

  /**
   * High-impact paddle collision trail: directional ricochet streaks, contact flash ring,
   * and luminous slipstream orbs following the paddle spin & ball exit vector.
   */
  public emitPaddleCollisionTrail(
    x: number,
    y: number,
    ballVx: number,
    ballVy: number,
    paddleVx: number,
    color: string
  ): void {
    const exitAngle = Math.atan2(ballVy, ballVx);

    // Compact contact pulse ring
    this.spawn({
      kind: 'ring',
      x,
      y,
      vx: paddleVx * 0.12,
      vy: 0,
      drag: 0.94,
      gravity: 0,
      size: 5,
      endSize: 28,
      maxLife: 0.18,
      color,
      secondaryColor: '#FFFFFF',
      rotation: 0,
      vRot: 0,
      additive: true,
    });

    // Directional rebound streaks aligned near ball launch & lateral paddle sweep
    const streakCount = this.scaleCount(12);
    for (let i = 0; i < streakCount; i++) {
      const spread = (Math.random() - 0.5) * 1.15;
      const angle = exitAngle + spread;
      const speed = 135 + Math.random() * 220;
      this.spawn({
        kind: 'streak',
        x: x + (Math.random() - 0.5) * 16,
        y,
        vx: Math.cos(angle) * speed + paddleVx * 0.22,
        vy: Math.sin(angle) * speed,
        drag: 0.91,
        gravity: 65,
        size: 2.2 + Math.random() * 1.3,
        endSize: 0.5,
        maxLife: 0.18 + Math.random() * 0.15,
        color,
        secondaryColor: '#FFFFFF',
        rotation: angle,
        vRot: 0,
        additive: true,
      });
    }

    // Lingering luminous collision trail orbs swept along the paddle surface
    const trailCount = this.scaleCount(8);
    for (let i = 0; i < trailCount; i++) {
      const t = i / Math.max(1, trailCount - 1);
      const offsetX = (t - 0.5) * 34;
      this.spawn({
        kind: 'trail',
        x: x + offsetX,
        y: y + (Math.random() - 0.5) * 4,
        vx: paddleVx * 0.32 + offsetX * 2.1,
        vy: -20 - Math.random() * 55,
        drag: 0.92,
        gravity: 0,
        size: 3.4 + (1 - Math.abs(t - 0.5) * 2) * 2.4,
        endSize: 0.4,
        maxLife: 0.24 + Math.random() * 0.14,
        color,
        secondaryColor: '#FFFFFF',
        rotation: 0,
        vRot: 0,
        additive: true,
      });
    }
  }

  /**
   * Thruster slipstream trail emitted behind the paddle during rapid lateral slides.
   */
  public emitPaddleSlideTrail(
    paddleX: number,
    paddleY: number,
    paddleWidth: number,
    paddleVx: number,
    color: string
  ): void {
    if (this.reducedMotion) return;
    const dir = paddleVx >= 0 ? 1 : -1;
    const trailingEdgeX = paddleX - dir * (paddleWidth * 0.48);

    this.spawn({
      kind: 'trail',
      x: trailingEdgeX,
      y: paddleY + (Math.random() - 0.5) * 8,
      vx: -dir * (35 + Math.random() * 55),
      vy: (Math.random() - 0.5) * 18,
      drag: 0.9,
      gravity: 0,
      size: 3.2 + Math.random() * 1.8,
      endSize: 0.3,
      maxLife: 0.22,
      color,
      secondaryColor: '#FFFFFF',
      rotation: 0,
      vRot: 0,
      additive: true,
    });
  }

  public emitLaserMuzzle(x: number, y: number, color: string): void {
    const count = this.scaleCount(4);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.85;
      const speed = 110 + Math.random() * 140;
      this.spawn({
        kind: 'streak',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.88,
        gravity: 0,
        size: 2,
        endSize: 0.4,
        maxLife: 0.12 + Math.random() * 0.08,
        color,
        secondaryColor: '#FFFFFF',
        rotation: angle,
        vRot: 0,
        additive: true,
      });
    }
  }

  public emitWallImpact(
    x: number,
    y: number,
    normalX: number,
    normalY: number,
    color: string
  ): void {
    const baseAngle = Math.atan2(normalY, normalX);
    const count = this.scaleCount(6);
    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * 1.5;
      const speed = 85 + Math.random() * 150;
      this.spawn({
        kind: 'streak',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.91,
        gravity: 40,
        size: 2 + Math.random(),
        endSize: 0.4,
        maxLife: 0.16 + Math.random() * 0.1,
        color,
        secondaryColor: '#FFFFFF',
        rotation: angle,
        vRot: 0,
        additive: true,
      });
    }
  }

  public emitImpactSparks(x: number, y: number, color: string, count = 8): void {
    const scaled = this.scaleCount(count);
    for (let i = 0; i < scaled; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 210;
      this.spawn({
        kind: 'streak',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.92,
        gravity: 110,
        size: 2.2 + Math.random() * 1.2,
        endSize: 0.5,
        maxLife: 0.18 + Math.random() * 0.16,
        color,
        secondaryColor: '#FFFFFF',
        rotation: angle,
        vRot: 0,
        additive: true,
      });
    }
  }

  public emitShockwave(x: number, y: number, color: string, maxRadius: number): void {
    this.spawn({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      drag: 1,
      gravity: 0,
      size: Math.max(6, maxRadius * 0.16),
      endSize: maxRadius,
      maxLife: 0.28,
      color,
      secondaryColor: '#FFFFFF',
      rotation: 0,
      vRot: 0,
      additive: true,
    });
  }

  public emitBossDetonation(
    x: number,
    y: number,
    primaryColor: string,
    secondaryColor: string,
    defeated: boolean
  ): void {
    this.emitShockwave(x, y, primaryColor, defeated ? 150 : 104);
    this.emitShockwave(x, y, secondaryColor, defeated ? 105 : 72);

    const shardCount = this.scaleCount(defeated ? 44 : 20);
    for (let i = 0; i < shardCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 130 + Math.random() * (defeated ? 360 : 250);
      this.spawn({
        kind: 'shard',
        x: x + (Math.random() - 0.5) * 60,
        y: y + (Math.random() - 0.5) * 28,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        drag: 0.96,
        gravity: 360,
        size: 6 + Math.random() * 6,
        endSize: 1.5,
        maxLife: 0.48 + Math.random() * 0.34,
        color: i % 2 === 0 ? primaryColor : secondaryColor,
        secondaryColor: '#FFFFFF',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 18,
        additive: false,
      });
    }

    const starCount = this.scaleCount(defeated ? 16 : 8);
    for (let i = 0; i < starCount; i++) {
      const angle = (Math.PI * 2 * i) / starCount + Math.random() * 0.3;
      const speed = 80 + Math.random() * 190;
      this.spawn({
        kind: 'star',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.93,
        gravity: 0,
        size: 7 + Math.random() * 6,
        endSize: 1,
        maxLife: 0.36 + Math.random() * 0.24,
        color: '#FEF08A',
        secondaryColor: '#FFFFFF',
        rotation: Math.random() * Math.PI,
        vRot: 5,
        additive: true,
      });
    }
  }

  // --- Simulation & Batched Rendering ---

  public update(dt: number): void {
    const frameFactor = dt * 60;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      if (p.kind !== 'ring') {
        const damp = Math.pow(p.drag, frameFactor);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, theme: ThemeMode): void {
    const isDark = theme === 'dark';

    // Pass 1: Solid / crisp opaque-layered shards
    ctx.save();
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active || p.additive) continue;

      const t = 1 - p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t * t);
      const sz = p.size + (p.endSize - p.size) * t;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-sz / 2, -sz * 0.34, sz, sz * 0.68);
      // Specular crisp bevel edge
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.55)';
      ctx.fillRect(-sz / 2, -sz * 0.34, sz, Math.max(1, sz * 0.18));
      ctx.restore();
    }
    ctx.restore();

    // Pass 2: Luminous streaks, shockwave rings, star glints, and collision trails
    ctx.save();
    if (isDark) {
      ctx.globalCompositeOperation = 'lighter';
    }

    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active || !p.additive) continue;

      const t = 1 - p.life / p.maxLife;
      const easeOut = 1 - Math.pow(1 - t, 3);
      const alpha = Math.max(0, 1 - t);

      if (p.kind === 'ring') {
        const radius = p.size + (p.endSize - p.size) * easeOut;
        ctx.globalAlpha = alpha * (isDark ? 0.82 : 0.68);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, (1 - t) * 3.5);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'streak') {
        const speed = Math.hypot(p.vx, p.vy);
        const angle = speed > 1 ? Math.atan2(p.vy, p.vx) : p.rotation;
        const len = Math.max(5, Math.min(26, speed * 0.048)) * (1 - t * 0.35);
        const width = Math.max(1, p.size + (p.endSize - p.size) * t);

        const tailX = p.x - Math.cos(angle) * len;
        const tailY = p.y - Math.sin(angle) * len;

        ctx.globalAlpha = alpha * (isDark ? 0.92 : 0.85);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Hot white-core tip in dark mode
        if (isDark && alpha > 0.35) {
          ctx.globalAlpha = alpha * 0.7;
          ctx.strokeStyle = p.secondaryColor;
          ctx.lineWidth = Math.max(0.8, width * 0.42);
          ctx.beginPath();
          ctx.moveTo(p.x - Math.cos(angle) * len * 0.45, p.y - Math.sin(angle) * len * 0.45);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      } else if (p.kind === 'star') {
        const sz = Math.max(1, p.size + (p.endSize - p.size) * t);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        // Crisp 4-point scintillation star
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(sz * 0.18, -sz * 0.18, sz, 0);
        ctx.quadraticCurveTo(sz * 0.18, sz * 0.18, 0, sz);
        ctx.quadraticCurveTo(-sz * 0.18, sz * 0.18, -sz, 0);
        ctx.quadraticCurveTo(-sz * 0.18, -sz * 0.18, 0, -sz);
        ctx.closePath();
        ctx.fill();

        if (isDark) {
          ctx.fillStyle = p.secondaryColor;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.8, sz * 0.24), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (p.kind === 'trail') {
        const radius = Math.max(0.6, p.size + (p.endSize - p.size) * t);
        ctx.globalAlpha = alpha * (isDark ? 0.65 : 0.45);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
