import React, { useEffect, useRef } from 'react';
import { cn } from '../../lib/utils';

interface FlickeringGridProps {
  squareSize?: number;
  gridGap?: number;
  flickerChance?: number;
  color?: string;
  maxOpacity?: number;
  className?: string;
}

export function FlickeringGrid({
  squareSize = 4,
  gridGap = 6,
  flickerChance = 0.3,
  color = 'rgb(16, 185, 129)',
  maxOpacity = 0.22,
  className,
}: FlickeringGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const colorPrefix = color.startsWith('rgb(') ? `rgba(${color.slice(4, -1)}, ` : color;
    const isRgbPrefix = color.startsWith('rgb(');

    let animId = 0;
    let cols = 0;
    let rows = 0;
    let squares = new Float32Array(0);
    let isVisible = true;
    let lastTick = 0;
    const step = squareSize + gridGap;
    const frameIntervalMs = 50; // ~20fps is plenty for subtle grid flicker

    const renderFrame = (mutate: boolean) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < cols; i++) {
        const x = i * step;
        for (let j = 0; j < rows; j++) {
          const idx = i * rows + j;
          if (mutate && Math.random() < flickerChance * 0.16) {
            squares[idx] = Math.random() * maxOpacity;
          }
          ctx.fillStyle = isRgbPrefix ? `${colorPrefix}${squares[idx]})` : color;
          ctx.fillRect(x, j * step, squareSize, squareSize);
        }
      }
    };

    const setup = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      cols = Math.floor(canvas.width / step);
      rows = Math.floor(canvas.height / step);
      squares = new Float32Array(cols * rows);
      for (let i = 0; i < squares.length; i++) {
        squares[i] = Math.random() * maxOpacity;
      }
      renderFrame(false);
    };

    setup();
    window.addEventListener('resize', setup, { passive: true });

    if (prefersReducedMotion) {
      return () => {
        window.removeEventListener('resize', setup);
      };
    }

    const draw = (now: number) => {
      if (!isVisible || document.hidden) {
        animId = 0;
        return;
      }
      if (now - lastTick >= frameIntervalMs) {
        lastTick = now;
        renderFrame(true);
      }
      animId = requestAnimationFrame(draw);
    };

    const startLoop = () => {
      if (!animId && isVisible && !document.hidden) {
        animId = requestAnimationFrame(draw);
      }
    };

    const stopLoop = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    startLoop();
    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', setup);
    };
  }, [squareSize, gridGap, flickerChance, color, maxOpacity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}
