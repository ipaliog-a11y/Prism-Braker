import React, { useEffect, useRef } from 'react';
import type { PrismBreakerEngine } from '../game/engine';
import { WORLD_WIDTH } from '../game/types';

interface GameCanvasProps {
  engine: PrismBreakerEngine;
  isPlaying: boolean;
}

export const GameCanvas: React.FC<GameCanvasProps> = React.memo(({ engine, isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    engine.mount(canvas);

    const handleResize = () => engine.resizeCanvas();
    const handleBlur = () => engine.clearInputs();

    window.addEventListener('resize', handleResize);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('blur', handleBlur);
      engine.unmount();
    };
  }, [engine]);

  const mapClientXToWorld = (clientX: number): number => {
    const canvas = canvasRef.current;
    if (!canvas) return WORLD_WIDTH / 2;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return WORLD_WIDTH / 2;
    return ((clientX - rect.left) / rect.width) * WORLD_WIDTH;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPlaying) return;
    engine.setPointerPosition(mapClientXToWorld(e.clientX));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPlaying) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    engine.setPointerDown(mapClientXToWorld(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    engine.setPointerUp();
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`block h-full w-full rounded-lg border border-slate-300 dark:border-cyan-500/30 shadow-lg dark:shadow-cyan-950/40 ${
        isPlaying ? 'cursor-none' : 'cursor-default'
      }`}
      aria-label="Prism Breaker game arena"
    />
  );
});

GameCanvas.displayName = 'GameCanvas';
