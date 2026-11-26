import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Dices, Palette, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_PILL_STYLE,
  drawCustomizedCapsule,
  drawCustomizedPaddle,
  PILL_COLOR_PRESETS,
} from '../game/pillStyle';
import {
  CapsuleDesign,
  GlowIntensity,
  PaddleDesign,
  PillCustomization,
  PillTexture,
  POWERUP_META,
  PowerUpType,
} from '../game/types';
import { PowerUpIcon } from './PowerUpIcon';

interface PillCustomiserModalProps {
  pillStyle: PillCustomization;
  isDark: boolean;
  onChange: (next: PillCustomization) => void;
  onClose: () => void;
}

const PREVIEW_POWERUPS: PowerUpType[] = ['MULTI', 'LASER', 'WIDE', 'PIERCE', 'SHIELD'];

const PADDLE_DESIGNS: Array<{ id: PaddleDesign; label: string }> = [
  { id: 'capsule', label: 'Capsule' },
  { id: 'bevel', label: 'Bevel' },
  { id: 'wing', label: 'Wing' },
  { id: 'prism', label: 'Prism' },
];

const CAPSULE_DESIGNS: Array<{ id: CapsuleDesign; label: string }> = [
  { id: 'pill', label: 'Pill' },
  { id: 'hex', label: 'Hex' },
  { id: 'diamond', label: 'Gem' },
  { id: 'bevel', label: 'Cart' },
];

const TEXTURES: Array<{ id: PillTexture; label: string }> = [
  { id: 'smooth', label: 'Gloss' },
  { id: 'carbon', label: 'Carbon' },
  { id: 'stripes', label: 'Hazard' },
  { id: 'circuit', label: 'Circuit' },
  { id: 'facets', label: 'Facet' },
];

const GLOWS: Array<{ id: GlowIntensity; label: string }> = [
  { id: 'subtle', label: 'Low' },
  { id: 'normal', label: 'Mid' },
  { id: 'intense', label: 'Max' },
];

const PaddleShapeGlyph: React.FC<{ design: PaddleDesign }> = ({ design }) => {
  switch (design) {
    case 'bevel':
      return (
        <svg viewBox="0 0 48 14" className="w-11 h-3.5" aria-hidden="true">
          <polygon points="5,1 43,1 47,5 47,9 43,13 5,13 1,9 1,5" fill="currentColor" />
        </svg>
      );
    case 'wing':
      return (
        <svg viewBox="0 0 48 14" className="w-11 h-3.5" aria-hidden="true">
          <polygon points="4,1 11,1 14,4 34,4 37,1 44,1 47,7 43,13 5,13 1,7" fill="currentColor" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 48 14" className="w-11 h-3.5" aria-hidden="true">
          <polygon points="8,1 40,1 47,7 40,13 8,13 1,7" fill="currentColor" />
        </svg>
      );
    case 'capsule':
    default:
      return (
        <svg viewBox="0 0 48 14" className="w-11 h-3.5" aria-hidden="true">
          <rect x="1" y="1" width="46" height="12" rx="6" fill="currentColor" />
        </svg>
      );
  }
};

const CapsuleShapeGlyph: React.FC<{ design: CapsuleDesign }> = ({ design }) => {
  switch (design) {
    case 'hex':
      return (
        <svg viewBox="0 0 38 16" className="w-9 h-4" aria-hidden="true">
          <polygon points="7,1.5 31,1.5 36.5,8 31,14.5 7,14.5 1.5,8" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 38 16" className="w-9 h-4" aria-hidden="true">
          <polygon points="11,1.5 27,1.5 36.5,8 27,14.5 11,14.5 1.5,8" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'bevel':
      return (
        <svg viewBox="0 0 38 16" className="w-9 h-4" aria-hidden="true">
          <polygon points="5,1.5 33,1.5 36.5,5 36.5,11 33,14.5 5,14.5 1.5,11 1.5,5" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'pill':
    default:
      return (
        <svg viewBox="0 0 38 16" className="w-9 h-4" aria-hidden="true">
          <rect x="1.5" y="1.5" width="35" height="13" rx="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
  }
};

const TextureSwatchGlyph: React.FC<{ texture: PillTexture }> = ({ texture }) => {
  switch (texture) {
    case 'carbon':
      return (
        <svg viewBox="0 0 28 14" className="w-7 h-3.5" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="3" fill="currentColor" opacity="0.2" />
          <rect x="3" y="3" width="4" height="4" fill="currentColor" opacity="0.7" />
          <rect x="11" y="3" width="4" height="4" fill="currentColor" opacity="0.7" />
          <rect x="19" y="3" width="4" height="4" fill="currentColor" opacity="0.7" />
          <rect x="7" y="7" width="4" height="4" fill="currentColor" opacity="0.7" />
          <rect x="15" y="7" width="4" height="4" fill="currentColor" opacity="0.7" />
        </svg>
      );
    case 'stripes':
      return (
        <svg viewBox="0 0 28 14" className="w-7 h-3.5" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="3" fill="currentColor" opacity="0.2" />
          <path d="M5 13L11 1M12 13L18 1M19 13L25 1" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      );
    case 'circuit':
      return (
        <svg viewBox="0 0 28 14" className="w-7 h-3.5" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="3" fill="currentColor" opacity="0.16" />
          <path d="M3 8H9L11 5H17L19 8H25" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="9" cy="8" r="1.4" fill="currentColor" />
          <circle cx="19" cy="8" r="1.4" fill="currentColor" />
        </svg>
      );
    case 'facets':
      return (
        <svg viewBox="0 0 28 14" className="w-7 h-3.5" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="3" fill="currentColor" opacity="0.18" />
          <polygon points="1,1 11,1 7,13 1,13" fill="currentColor" opacity="0.65" />
          <polygon points="20,1 27,1 27,13 23,13" fill="currentColor" opacity="0.45" />
        </svg>
      );
    case 'smooth':
    default:
      return (
        <svg viewBox="0 0 28 14" className="w-7 h-3.5" aria-hidden="true">
          <rect x="1" y="1" width="26" height="12" rx="3" fill="currentColor" opacity="0.22" />
          <rect x="4" y="3" width="20" height="3" rx="1.5" fill="currentColor" opacity="0.8" />
        </svg>
      );
  }
};

export const PillCustomiserModal: React.FC<PillCustomiserModalProps> = ({
  pillStyle,
  isDark,
  onChange,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewLaser, setPreviewLaser] = useState(false);
  const [previewWide, setPreviewWide] = useState(false);

  // Live 60 FPS animated showcase of customized paddle + customized power-up pills
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = 540;
      const cssH = 148;
      if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
        canvas.width = cssW * dpr;
        canvas.height = cssH * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Arena backdrop
      ctx.fillStyle = isDark ? '#070B14' : '#F1F5F9';
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle architectural grid
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.06)' : 'rgba(15, 23, 42, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = 36; gx < cssW; gx += 36) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, cssH);
        ctx.stroke();
      }
      for (let gy = 36; gy < cssH; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(cssW, gy);
        ctx.stroke();
      }

      // Draw all 5 power-up pills gently floating across upper row
      const spacing = 84;
      const startX = cssW / 2 - ((PREVIEW_POWERUPS.length - 1) * spacing) / 2;
      for (let i = 0; i < PREVIEW_POWERUPS.length; i++) {
        const type = PREVIEW_POWERUPS[i];
        const meta = POWERUP_META[type];
        const accent = isDark ? meta.accentDark : meta.accentLight;
        const bobY = 42 + Math.sin(t * 2.8 + i * 0.9) * 4;
        const pulse = 1 + 0.04 * Math.sin(t * 6 + i);
        drawCustomizedCapsule(
          ctx,
          startX + i * spacing,
          bobY,
          46,
          20,
          type,
          accent,
          pillStyle,
          isDark,
          pulse
        );
      }

      // Draw customized paddle gliding gently across lower lane
      const glideX = cssW / 2 + Math.sin(t * 1.35) * 62;
      const paddleW = previewWide ? 210 : 154;
      drawCustomizedPaddle(
        ctx,
        glideX,
        112,
        paddleW,
        18,
        0,
        0,
        previewLaser,
        isDark ? '#F43F5E' : '#E11D48',
        pillStyle,
        isDark,
        t
      );

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isDark, pillStyle, previewLaser, previewWide]);

  const handleRandomise = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    onChange({
      paddleDesign: pick(PADDLE_DESIGNS).id,
      capsuleDesign: pick(CAPSULE_DESIGNS).id,
      colorPreset: pick(PILL_COLOR_PRESETS).id,
      texture: pick(TEXTURES).id,
      glowIntensity: pick(GLOWS).id,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0D1322] p-5 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pill-lab-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Palette className="w-4 h-4" />
            </span>
            <h2 id="pill-lab-title" className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Pill Customiser
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRandomise}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-500/60 transition-colors whitespace-nowrap"
              title="Randomise style"
            >
              <Dices className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Mix</span>
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_PILL_STYLE })}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              title="Reset defaults"
              aria-label="Reset pill style to default"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close pill customiser"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Animated Preview Canvas */}
        <div className="py-4 flex-1 min-h-0 overflow-y-auto space-y-4">
          <div className="relative rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700/80">
            <canvas
              ref={canvasRef}
              className="block w-full h-[140px] sm:h-[148px]"
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewWide((v) => !v)}
                className={`h-7 px-2 inline-flex items-center gap-1 rounded-md border text-[11px] font-semibold transition-colors ${
                  previewWide
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-300/80 dark:border-slate-700 bg-white/85 dark:bg-slate-900/85 text-slate-600 dark:text-slate-300'
                }`}
                title="Preview wide paddle"
              >
                <PowerUpIcon type="WIDE" className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewLaser((v) => !v)}
                className={`h-7 px-2 inline-flex items-center gap-1 rounded-md border text-[11px] font-semibold transition-colors ${
                  previewLaser
                    ? 'border-rose-500 bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    : 'border-slate-300/80 dark:border-slate-700 bg-white/85 dark:bg-slate-900/85 text-slate-600 dark:text-slate-300'
                }`}
                title="Preview laser emitters"
              >
                <PowerUpIcon type="LASER" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Paddle Shape Selector */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Paddle Design
            </div>
            <div className="grid grid-cols-4 gap-2">
              {PADDLE_DESIGNS.map((d) => {
                const active = pillStyle.paddleDesign === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChange({ ...pillStyle, paddleDesign: d.id })}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center gap-1.5 transition-colors ${
                      active
                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <PaddleShapeGlyph design={d.id} />
                    <span className="text-[11px] font-semibold whitespace-nowrap">{d.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Power-Up Pill Capsule Shape Selector */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Power-Up Pill Shape
            </div>
            <div className="grid grid-cols-4 gap-2">
              {CAPSULE_DESIGNS.map((d) => {
                const active = pillStyle.capsuleDesign === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChange({ ...pillStyle, capsuleDesign: d.id })}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center gap-1.5 transition-colors ${
                      active
                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <CapsuleShapeGlyph design={d.id} />
                    <span className="text-[11px] font-semibold whitespace-nowrap">{d.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Colour Palette Swatches */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Colour
            </div>
            <div className="grid grid-cols-8 gap-2">
              {PILL_COLOR_PRESETS.map((preset) => {
                const active = pillStyle.colorPreset === preset.id;
                const core = isDark ? preset.coreDark : preset.coreLight;
                const body = isDark ? preset.bodyDark : preset.bodyLight;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChange({ ...pillStyle, colorPreset: preset.id })}
                    title={preset.label}
                    aria-label={preset.label}
                    aria-pressed={active}
                    className={`h-10 rounded-xl border flex items-center justify-center transition-transform active:scale-95 ${
                      active
                        ? 'border-cyan-500 ring-2 ring-cyan-500/40 scale-105'
                        : 'border-slate-200 dark:border-slate-800 hover:scale-105'
                    }`}
                    style={{ backgroundColor: body }}
                  >
                    <span
                      className="w-5 h-2.5 rounded-full block shadow-xs"
                      style={{ backgroundColor: core }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Surface Texture Selector */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Texture
            </div>
            <div className="grid grid-cols-5 gap-2">
              {TEXTURES.map((tex) => {
                const active = pillStyle.texture === tex.id;
                return (
                  <button
                    key={tex.id}
                    type="button"
                    onClick={() => onChange({ ...pillStyle, texture: tex.id })}
                    className={`py-2 px-1.5 rounded-xl border flex flex-col items-center gap-1.5 transition-colors ${
                      active
                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <TextureSwatchGlyph texture={tex.id} />
                    <span className="text-[11px] font-semibold whitespace-nowrap">{tex.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Glow Aura Selector */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Aura Glow</span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {GLOWS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onChange({ ...pillStyle, glowIntensity: g.id })}
                  className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    pillStyle.glowIntensity === g.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-6 rounded-xl bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors"
          >
            Done
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
