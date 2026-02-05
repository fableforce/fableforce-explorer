import { useRef, useEffect, useCallback } from 'react';
import SimpleHeat from './simpleheat';
import { useOverlayStore } from '../../stores/overlayStore';
import { useHeatmapStore, heatmapGradients } from '../../stores/heatmapStore';
import type { AnalyzedElement } from '../../stores/heatmapStore';

const LEFT_SIDEBAR_WIDTH = 280;
const RIGHT_SIDEBAR_WIDTH = 320;
const COLLAPSED_WIDTH = 40;
const TOPBAR_HEIGHT = 40;

export default function HeatmapCanvas() {
  const activeWorkspace = useOverlayStore((s) => s.activeWorkspace);
  const leftCollapsed = useOverlayStore((s) => s.leftSidebarCollapsed);
  const rightCollapsed = useOverlayStore((s) => s.rightSidebarCollapsed);

  const mode = useHeatmapStore((s) => s.mode);
  const radius = useHeatmapStore((s) => s.radius);
  const intensity = useHeatmapStore((s) => s.intensity);
  const opacity = useHeatmapStore((s) => s.opacity);
  const activeGradient = useHeatmapStore((s) => s.activeGradient);
  const setDataPoints = useHeatmapStore((s) => s.setDataPoints);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heatRef = useRef<SimpleHeat | null>(null);

  const isActive = activeWorkspace === 'heatmap';

  const leftW = leftCollapsed ? COLLAPSED_WIDTH : LEFT_SIDEBAR_WIDTH;
  const rightW = rightCollapsed ? COLLAPSED_WIDTH : RIGHT_SIDEBAR_WIDTH;

  // Init / resize canvas
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = window.innerWidth - leftW - rightW;
    canvas.height = window.innerHeight - TOPBAR_HEIGHT;
    canvas.style.left = `${leftW}px`;
    canvas.style.right = `${rightW}px`;
    canvas.style.opacity = String(opacity);

    const heat = new SimpleHeat(canvas);
    heat.radius(radius, radius * 0.5);
    heat.gradient(heatmapGradients[activeGradient]);
    heatRef.current = heat;
  }, [leftW, rightW, opacity, radius, activeGradient]);

  // Generate data and render
  const generateAndRender = useCallback(() => {
    const canvas = canvasRef.current;
    const heat = heatRef.current;
    if (!canvas || !heat) return;

    const canvasLeft = parseInt(canvas.style.left) || 0;
    const rect = { left: canvasLeft, top: 40 };
    let points: number[][] = [];
    let analyzed: AnalyzedElement[] = [];

    if (mode === 'click') {
      ({ points, analyzed } = generateClickData(canvas, rect));
    } else if (mode === 'scroll') {
      points = generateScrollData(canvas);
    } else if (mode === 'move') {
      points = generateMoveData(canvas, rect);
    }

    const maxVal = Math.max(...points.map((p) => p[2]), 1);
    heat
      .clear()
      .data(points as [number, number, number][])
      .max(maxVal * (1 / intensity))
      .draw(0.05);

    setDataPoints(points, analyzed);
  }, [mode, intensity, setDataPoints]);

  // Init when entering heatmap workspace
  useEffect(() => {
    if (!isActive) return;
    // Small timeout to let layout settle after workspace switch
    const id = setTimeout(() => {
      initCanvas();
      generateAndRender();
    }, 50);
    return () => clearTimeout(id);
  }, [isActive, initCanvas, generateAndRender]);

  // Re-init on sidebar toggle
  useEffect(() => {
    if (!isActive) return;
    initCanvas();
    generateAndRender();
  }, [isActive, leftCollapsed, rightCollapsed, initCanvas, generateAndRender]);

  // Re-render when radius changes (no data regen needed)
  useEffect(() => {
    if (!isActive || !heatRef.current) return;
    heatRef.current.radius(radius, radius * 0.5);
    renderHeatmap(heatRef.current, useHeatmapStore.getState());
  }, [isActive, radius]);

  // Re-render when intensity changes
  useEffect(() => {
    if (!isActive || !heatRef.current) return;
    renderHeatmap(heatRef.current, useHeatmapStore.getState());
  }, [isActive, intensity]);

  // Update opacity without re-rendering
  useEffect(() => {
    if (!isActive || !canvasRef.current) return;
    canvasRef.current.style.opacity = String(opacity);
  }, [isActive, opacity]);

  // Re-render when gradient changes
  useEffect(() => {
    if (!isActive || !heatRef.current) return;
    heatRef.current.gradient(heatmapGradients[activeGradient]);
    renderHeatmap(heatRef.current, useHeatmapStore.getState());
  }, [isActive, activeGradient]);

  if (!isActive) return null;

  return <canvas ref={canvasRef} className="heatmap-canvas" />;
}

// --- Data generators (ported from v1) ---

function generateClickData(
  canvas: HTMLCanvasElement,
  rect: { left: number; top: number },
) {
  const points: number[][] = [];
  const analyzed: AnalyzedElement[] = [];

  const selectors =
    'a, button, input, select, textarea, [onclick], [role="button"], [tabindex]';
  const elements = document.querySelectorAll(selectors);

  elements.forEach((el) => {
    const elRect = el.getBoundingClientRect();
    if (elRect.width === 0 || elRect.height === 0) return;
    if (elRect.bottom < 0 || elRect.top > window.innerHeight) return;

    const cx = elRect.left + elRect.width / 2 - rect.left;
    const cy = elRect.top + elRect.height / 2 - rect.top;
    if (cx < 0 || cx > canvas.width || cy < 0 || cy > canvas.height) return;

    const area = elRect.width * elRect.height;
    const isAboveFold = elRect.top < window.innerHeight * 0.6;
    const isCTA = el.tagName === 'BUTTON' || el.tagName === 'A';
    const isNav = !!el.closest("nav, header, [role='navigation']");
    const isHero = elRect.top < 400 && area > 2000;

    let weight = 1;
    if (isCTA) weight += 2;
    if (isAboveFold) weight += 1;
    if (isNav) weight += 1.5;
    if (isHero) weight += 2;

    const spread = Math.min(elRect.width, elRect.height) * 0.3;
    const numPoints = Math.ceil(weight * 3);
    for (let i = 0; i < numPoints; i++) {
      const offsetX = (Math.random() - 0.5) * spread;
      const offsetY = (Math.random() - 0.5) * spread;
      points.push([cx + offsetX, cy + offsetY, weight + Math.random()]);
    }

    analyzed.push({ el, tag: el.tagName.toLowerCase(), weight });
  });

  return { points, analyzed };
}

function generateScrollData(canvas: HTMLCanvasElement) {
  const points: number[][] = [];
  const cw = canvas.width;
  const ch = canvas.height;
  const rows = 40;
  const cols = Math.ceil(cw / 30);

  for (let row = 0; row < rows; row++) {
    const y = (row / rows) * ch;
    const depthFactor = Math.exp(-2.5 * (row / rows));
    for (let col = 0; col < cols; col++) {
      const x = (col / cols) * cw + Math.random() * 20;
      const centerFactor = 1 - 0.3 * Math.abs(col / cols - 0.5);
      const weight = depthFactor * centerFactor * 8 + Math.random() * 0.5;
      points.push([x, y, weight]);
    }
  }

  return points;
}

function generateMoveData(
  canvas: HTMLCanvasElement,
  rect: { left: number; top: number },
) {
  const points: number[][] = [];
  const landmarks: { x: number; y: number; weight: number }[] = [];

  const importantEls = document.querySelectorAll(
    'h1, h2, h3, nav a, button, img, [role="banner"], [role="main"], header, .hero',
  );

  importantEls.forEach((el) => {
    const elRect = el.getBoundingClientRect();
    if (elRect.width === 0 || elRect.height === 0) return;
    if (elRect.bottom < 0 || elRect.top > window.innerHeight) return;
    const cx = elRect.left + elRect.width / 2 - rect.left;
    const cy = elRect.top + elRect.height / 2 - rect.top;
    if (cx > 0 && cx < canvas.width && cy > 0 && cy < canvas.height) {
      landmarks.push({ x: cx, y: cy, weight: el.tagName === 'H1' ? 5 : 2 });
    }
  });

  for (let i = 0; i < landmarks.length; i++) {
    const from = landmarks[i];
    const to = landmarks[(i + 1) % landmarks.length];
    const steps = 15 + Math.floor(Math.random() * 10);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = from.x + (to.x - from.x) * t + (Math.random() - 0.5) * 40;
      const y = from.y + (to.y - from.y) * t + (Math.random() - 0.5) * 20;
      const endpointBoost = t < 0.15 || t > 0.85 ? 2 : 0;
      points.push([x, y, 1 + endpointBoost + Math.random()]);
    }
    for (let j = 0; j < 5; j++) {
      points.push([
        from.x + (Math.random() - 0.5) * 20,
        from.y + (Math.random() - 0.5) * 20,
        from.weight + Math.random(),
      ]);
    }
  }

  // F-pattern noise
  const fPatternRows = [0.1, 0.15, 0.25, 0.3, 0.45];
  fPatternRows.forEach((rowPct) => {
    const y = canvas.height * rowPct;
    const maxX = rowPct > 0.3 ? canvas.width * 0.4 : canvas.width * 0.8;
    for (let x = 20; x < maxX; x += 25 + Math.random() * 15) {
      points.push([
        x + Math.random() * 10,
        y + (Math.random() - 0.5) * 15,
        1 + Math.random(),
      ]);
    }
  });

  return points;
}

function renderHeatmap(
  heat: SimpleHeat,
  state: { dataPoints: number[][]; intensity: number },
) {
  if (!state.dataPoints.length) return;
  const maxVal = Math.max(...state.dataPoints.map((p) => p[2]), 1);
  heat
    .data(state.dataPoints as [number, number, number][])
    .max(maxVal * (1 / state.intensity))
    .draw(0.05);
}
