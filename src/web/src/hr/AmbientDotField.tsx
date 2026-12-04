// Ultra-subtle interactive emerald dot-grid canvas behind the HR Cockpit hero header.
import { useEffect, useRef, type RefObject } from 'react';
import { usePrefersReducedMotion } from './hrMotion';

export interface AmbientDotFieldProps {
  /** Container element whose pointer events drive subtle dot proximity illumination. */
  containerRef?: RefObject<HTMLElement | null>;
  className?: string;
  /**
   * Page mode: a viewport-high sticky canvas behind the whole content area. It draws only the lit dots,
   * aligned to the static CSS dot grid of `.hr-cockpit`, so the resting dots are not drawn twice.
   */
  page?: boolean;
}

const GRID_SPACING = 20;
const BASE_RADIUS = 1.05;
const MAX_RADIUS_BOOST = 0.9;
const BASE_ALPHA = 0.08;
const MAX_ALPHA = 0.22;
const INFLUENCE_RADIUS = 110;
const INFLUENCE_RADIUS_SQ = INFLUENCE_RADIUS * INFLUENCE_RADIUS;
const MAX_NUDGE_PX = 1.8;

/**
 * Renders a crisp high-DPI emerald dot grid that gently responds to pointer proximity.
 * Draws once statically under prefers-reduced-motion and pauses its rAF loop when idle.
 */
export function AmbientDotField({ containerRef, className, page = false }: AmbientDotFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const host = containerRef?.current ?? canvas.parentElement;
    if (!host) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;

    // Smoothed pointer state (in CSS px relative to the canvas).
    let pointerActive = false;
    let targetX = -9999;
    let targetY = -9999;
    let currentX = -9999;
    let currentY = -9999;
    let strength = 0;

    const draw = () => {
      if (width <= 0 || height <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      let offsetX = GRID_SPACING / 2;
      let offsetY = GRID_SPACING / 2;
      if (page) {
        // Follow the CSS grid (background of .hr-cockpit, dots at 10 + 20n px from its corner).
        const grid = canvas.closest('.hr-cockpit')?.getBoundingClientRect();
        const own = canvas.getBoundingClientRect();
        const mod = (v: number) => ((v % GRID_SPACING) + GRID_SPACING) % GRID_SPACING;
        if (grid) {
          offsetX = mod(grid.left - own.left + GRID_SPACING / 2);
          offsetY = mod(grid.top - own.top + GRID_SPACING / 2);
        }
      }
      const hasInteractiveGlow = !reducedMotion && strength > 0.002;

      if (page && !hasInteractiveGlow) return;
      if (!hasInteractiveGlow) {
        ctx.fillStyle = `rgba(14, 58, 47, ${BASE_ALPHA})`;
        ctx.beginPath();
        for (let y = offsetY; y < height; y += GRID_SPACING) {
          for (let x = offsetX; x < width; x += GRID_SPACING) {
            ctx.moveTo(x + BASE_RADIUS, y);
            ctx.arc(x, y, BASE_RADIUS, 0, Math.PI * 2);
          }
        }
        ctx.fill();
        return;
      }

      // Draw resting dots in one batched path, and illuminated nearby dots individually.
      ctx.fillStyle = `rgba(14, 58, 47, ${BASE_ALPHA})`;
      ctx.beginPath();

      const activeDots: Array<{ x: number; y: number; r: number; alpha: number }> = [];

      for (let y = offsetY; y < height; y += GRID_SPACING) {
        const dy = currentY - y;
        const dySq = dy * dy;
        const rowInRange = dySq < INFLUENCE_RADIUS_SQ;

        for (let x = offsetX; x < width; x += GRID_SPACING) {
          if (rowInRange) {
            const dx = currentX - x;
            const distSq = dx * dx + dySq;
            if (distSq < INFLUENCE_RADIUS_SQ) {
              const dist = Math.sqrt(distSq);
              const t = 1 - dist / INFLUENCE_RADIUS;
              // Smoothstep falloff for an organic editorial sheen.
              const eased = t * t * (3 - 2 * t) * strength;
              const pull = dist > 0.5 ? (MAX_NUDGE_PX * eased) / dist : 0;
              activeDots.push({
                x: x + dx * pull,
                y: y + dy * pull,
                r: BASE_RADIUS + MAX_RADIUS_BOOST * eased,
                alpha: BASE_ALPHA + (MAX_ALPHA - BASE_ALPHA) * eased,
              });
              continue;
            }
          }
          if (page) continue;
          ctx.moveTo(x + BASE_RADIUS, y);
          ctx.arc(x, y, BASE_RADIUS, 0, Math.PI * 2);
        }
      }
      ctx.fill();

      for (let i = 0; i < activeDots.length; i += 1) {
        const dot = activeDots[i];
        ctx.fillStyle = `rgba(14, 58, 47, ${dot.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(0, Math.floor(rect.width));
      height = Math.max(0, Math.floor(page ? Math.min(rect.height, window.innerHeight) : rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      const pixelW = Math.max(1, Math.round(width * dpr));
      const pixelH = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      draw();
    };

    const tick = () => {
      rafId = null;
      const targetStrength = pointerActive ? 1 : 0;
      strength += (targetStrength - strength) * (pointerActive ? 0.16 : 0.12);

      if (pointerActive) {
        currentX += (targetX - currentX) * 0.2;
        currentY += (targetY - currentY) * 0.2;
      }

      const strengthSettled = Math.abs(targetStrength - strength) < 0.004;
      const posSettled = !pointerActive || (Math.abs(targetX - currentX) < 0.25 && Math.abs(targetY - currentY) < 0.25);

      if (strengthSettled && posSettled) {
        strength = targetStrength;
        if (pointerActive) {
          currentX = targetX;
          currentY = targetY;
        }
        draw();
        return;
      }

      draw();
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleFrame = () => {
      if (reducedMotion || rafId !== null) return;
      if (typeof window.requestAnimationFrame !== 'function') {
        draw();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    resize();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
    } else {
      window.addEventListener('resize', resize);
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = (page ? canvas : host).getBoundingClientRect();
      const nextX = event.clientX - rect.left;
      const nextY = event.clientY - rect.top;
      if (!pointerActive && strength < 0.01) {
        currentX = nextX;
        currentY = nextY;
      }
      targetX = nextX;
      targetY = nextY;
      pointerActive = true;
      scheduleFrame();
    };

    const onPointerLeave = () => {
      pointerActive = false;
      scheduleFrame();
    };

    // Page mode: the grid moves under the sticky canvas while scrolling, so redraw the glow.
    const onScroll = () => { if (strength > 0.002) draw(); };
    if (!reducedMotion) {
      host.addEventListener('pointermove', onPointerMove, { passive: true });
      host.addEventListener('pointerleave', onPointerLeave, { passive: true });
      if (page) window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    }

    return () => {
      if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', resize);
      }
      if (!reducedMotion) {
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerleave', onPointerLeave);
        if (page) window.removeEventListener('scroll', onScroll, { capture: true });
      }
    };
  }, [containerRef, reducedMotion, page]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={page ? {
        // Sticky and viewport-high: it stays in view while the content scrolls, behind the cards (z -1 in an isolated main).
        position: 'sticky',
        top: 0,
        width: '100%',
        height: '100vh',
        marginBottom: '-100vh',
        pointerEvents: 'none',
        zIndex: -1,
        display: 'block',
      } : {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        display: 'block',
      }}
    />
  );
}
