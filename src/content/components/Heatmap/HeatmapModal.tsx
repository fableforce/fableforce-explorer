import { useRef, useEffect, useCallback, useState } from 'react';
import {
  X,
  CursorClick,
  ArrowLineDown,
  Path,
  ArrowsClockwise,
} from '@phosphor-icons/react';
import SimpleHeat from './simpleheat';
import { useHeatmapStore, heatmapGradients } from '../../stores/heatmapStore';
import type { AnalyzedElement } from '../../stores/heatmapStore';

type GradientName = 'warm' | 'cool' | 'mono';

const gradientOptions: { name: GradientName; title: string }[] = [
  { name: 'warm', title: 'Warm (default)' },
  { name: 'cool', title: 'Cool' },
  { name: 'mono', title: 'Monochrome' },
];

export default function HeatmapModal() {
  const modalOpen = useHeatmapStore((s) => s.modalOpen);
  const snapshotDataUrl = useHeatmapStore((s) => s.snapshotDataUrl);
  const closeModal = useHeatmapStore((s) => s.closeModal);
  const mode = useHeatmapStore((s) => s.mode);
  const setMode = useHeatmapStore((s) => s.setMode);
  const radius = useHeatmapStore((s) => s.radius);
  const intensity = useHeatmapStore((s) => s.intensity);
  const opacity = useHeatmapStore((s) => s.opacity);
  const activeGradient = useHeatmapStore((s) => s.activeGradient);
  const setRadius = useHeatmapStore((s) => s.setRadius);
  const setIntensity = useHeatmapStore((s) => s.setIntensity);
  const setOpacity = useHeatmapStore((s) => s.setOpacity);
  const setActiveGradient = useHeatmapStore((s) => s.setActiveGradient);
  const dataPoints = useHeatmapStore((s) => s.dataPoints);
  const analyzed = useHeatmapStore((s) => s.analyzed);
  const setDataPoints = useHeatmapStore((s) => s.setDataPoints);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heatRef = useRef<SimpleHeat | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [regenerateKey, setRegenerateKey] = useState(0);

  const handleSnapshotLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImgSize({ width: img.naturalWidth, height: img.naturalHeight });
  }, []);

  // Init canvas + generate heatmap when image is sized or settings change
  const initAndRender = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || imgSize.width === 0) return;

    // Match canvas to the displayed image size
    const imgEl = container.querySelector('.heatmap-modal-snapshot') as HTMLImageElement;
    if (!imgEl) return;
    const displayW = imgEl.clientWidth;
    const displayH = imgEl.clientHeight;
    canvas.width = displayW;
    canvas.height = displayH;

    const heat = new SimpleHeat(canvas);
    heat.radius(radius, radius * 0.5);
    heat.gradient(heatmapGradients[activeGradient]);
    heatRef.current = heat;

    // Generate data
    let points: number[][] = [];
    let analyzedEls: AnalyzedElement[] = [];

    if (mode === 'click') {
      ({ points, analyzed: analyzedEls } = generateClickData(canvas));
    } else if (mode === 'scroll') {
      points = generateScrollData(canvas);
    } else if (mode === 'move') {
      points = generateMoveData(canvas);
    }

    const maxVal = Math.max(...points.map((p) => p[2]), 1);
    heat
      .clear()
      .data(points as [number, number, number][])
      .max(maxVal * (1 / intensity))
      .draw(0.05);

    setDataPoints(points, analyzedEls);
  }, [imgSize, mode, radius, intensity, activeGradient, setDataPoints, regenerateKey]);

  useEffect(() => {
    if (!modalOpen) return;
    // Small delay to let image render in DOM
    const id = setTimeout(initAndRender, 100);
    return () => clearTimeout(id);
  }, [modalOpen, initAndRender]);

  // Update opacity without full re-render
  useEffect(() => {
    if (!modalOpen || !canvasRef.current) return;
    canvasRef.current.style.opacity = String(opacity);
  }, [modalOpen, opacity]);

  // Close on Escape
  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === '1') setMode('click');
      if (e.key === '2') setMode('scroll');
      if (e.key === '3') setMode('move');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, closeModal, setMode]);

  if (!modalOpen || !snapshotDataUrl) return null;

  // Stats
  const pointCount = dataPoints.length;
  let hottestArea = '--';
  if (dataPoints.length) {
    const hottest = dataPoints.reduce((a, b) => (a[2] > b[2] ? a : b));
    const maxX = Math.max(...dataPoints.map((p) => p[0]), 1);
    const maxY = Math.max(...dataPoints.map((p) => p[1]), 1);
    const xPct = Math.round((hottest[0] / maxX) * 100);
    const yPct = Math.round((hottest[1] / maxY) * 100);
    const region = yPct < 33 ? 'Top' : yPct < 66 ? 'Middle' : 'Bottom';
    const side = xPct < 33 ? 'Left' : xPct < 66 ? 'Center' : 'Right';
    hottestArea = `${region} ${side}`;
  }

  const topElements = [...analyzed]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8);
  const maxWeight = topElements[0]?.weight || 1;

  return (
    <div className="heatmap-modal-overlay">
      <div className="heatmap-modal">
        {/* Header */}
        <div className="heatmap-modal-header">
          <div className="heatmap-modal-header-left">
            <span className="heatmap-modal-title">Heatmap Analysis</span>
          </div>
          <div className="heatmap-modal-header-center">
            <button
              className={`tool-btn heatmap-mode-btn ${mode === 'click' ? 'active' : ''}`}
              title="Click Heatmap (1)"
              onClick={() => setMode('click')}
            >
              <CursorClick weight="fill" size={16} />
            </button>
            <button
              className={`tool-btn heatmap-mode-btn ${mode === 'scroll' ? 'active' : ''}`}
              title="Scroll Heatmap (2)"
              onClick={() => setMode('scroll')}
            >
              <ArrowLineDown weight="fill" size={16} />
            </button>
            <button
              className={`tool-btn heatmap-mode-btn ${mode === 'move' ? 'active' : ''}`}
              title="Movement Heatmap (3)"
              onClick={() => setMode('move')}
            >
              <Path weight="fill" size={16} />
            </button>
            <div className="tool-divider" />
            <button
              className="tool-btn"
              title="Regenerate Data"
              onClick={() => setRegenerateKey((k) => k + 1)}
            >
              <ArrowsClockwise weight="fill" size={16} />
            </button>
          </div>
          <div className="heatmap-modal-header-right">
            <button className="tool-btn" title="Close (Esc)" onClick={closeModal}>
              <X weight="fill" size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="heatmap-modal-body">
          {/* Left panel - Legend & Stats */}
          <div className="heatmap-modal-panel heatmap-modal-panel-left">
            <div className="heatmap-legend">
              <div className="heatmap-legend-bar" />
              <div className="heatmap-legend-labels">
                <span>Low</span>
                <span>High</span>
              </div>
            </div>

            <div className="heatmap-section">
              <div className="heatmap-section-header">Statistics</div>
              <div className="heatmap-stats">
                <div className="heatmap-stat-row">
                  <span className="heatmap-stat-label">Data Points</span>
                  <span className="heatmap-stat-value">{pointCount}</span>
                </div>
                <div className="heatmap-stat-row">
                  <span className="heatmap-stat-label">Hottest Area</span>
                  <span className="heatmap-stat-value">{hottestArea}</span>
                </div>
                <div className="heatmap-stat-row">
                  <span className="heatmap-stat-label">Elements Analyzed</span>
                  <span className="heatmap-stat-value">{analyzed.length}</span>
                </div>
              </div>
            </div>

            <div className="heatmap-section">
              <div className="heatmap-section-header">Top Elements</div>
              <div className="heatmap-top-elements">
                {topElements.length > 0 ? (
                  topElements.map((item, i) => {
                    const pct = Math.round((item.weight / maxWeight) * 100);
                    const label =
                      item.el.textContent?.trim().slice(0, 20) || item.tag;
                    return (
                      <div className="heatmap-top-el" key={i}>
                        <span className="heatmap-top-el-tag">{item.tag}</span>
                        <div className="heatmap-top-el-bar">
                          <div
                            className="heatmap-top-el-bar-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span>{label}</span>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty-state">
                    <p>No elements analyzed</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Center - Snapshot + Heatmap overlay */}
          <div className="heatmap-modal-center" ref={containerRef}>
            <img
              ref={imgRef}
              src={snapshotDataUrl}
              className="heatmap-modal-snapshot"
              alt="Page snapshot"
              onLoad={handleSnapshotLoad}
            />
            <canvas
              ref={canvasRef}
              className="heatmap-modal-canvas"
              style={{ opacity }}
            />
          </div>

          {/* Right panel - Settings */}
          <div className="heatmap-modal-panel heatmap-modal-panel-right">
            <div className="heatmap-section">
              <div className="heatmap-section-header">Radius</div>
              <div className="heatmap-slider-row">
                <input
                  type="range"
                  className="heatmap-slider"
                  min={10}
                  max={80}
                  value={radius}
                  onChange={(e) => setRadius(parseInt(e.target.value))}
                />
                <span className="heatmap-slider-value">{radius}</span>
              </div>
            </div>

            <div className="heatmap-section">
              <div className="heatmap-section-header">Intensity</div>
              <div className="heatmap-slider-row">
                <input
                  type="range"
                  className="heatmap-slider"
                  min={1}
                  max={100}
                  value={Math.round(intensity * 100)}
                  onChange={(e) => setIntensity(parseInt(e.target.value) / 100)}
                />
                <span className="heatmap-slider-value">
                  {Math.round(intensity * 100)}%
                </span>
              </div>
            </div>

            <div className="heatmap-section">
              <div className="heatmap-section-header">Opacity</div>
              <div className="heatmap-slider-row">
                <input
                  type="range"
                  className="heatmap-slider"
                  min={10}
                  max={100}
                  value={Math.round(opacity * 100)}
                  onChange={(e) => setOpacity(parseInt(e.target.value) / 100)}
                />
                <span className="heatmap-slider-value">
                  {Math.round(opacity * 100)}%
                </span>
              </div>
            </div>

            <div className="heatmap-section">
              <div className="heatmap-section-header">Gradient</div>
              <div className="heatmap-gradient-options">
                {gradientOptions.map(({ name, title }) => (
                  <button
                    key={name}
                    className={`heatmap-gradient-btn ${activeGradient === name ? 'active' : ''}`}
                    title={title}
                    onClick={() => setActiveGradient(name)}
                  >
                    <div
                      className={`heatmap-gradient-preview heatmap-gradient-${name}`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Data generators (adapted for modal canvas) ---

function generateClickData(canvas: HTMLCanvasElement) {
  const points: number[][] = [];
  const analyzed: AnalyzedElement[] = [];

  // Scale factor: canvas size vs viewport
  const scaleX = canvas.width / window.innerWidth;
  const scaleY = canvas.height / window.innerHeight;

  const selectors =
    'a, button, input, select, textarea, [onclick], [role="button"], [tabindex]';
  const elements = document.querySelectorAll(selectors);

  elements.forEach((el) => {
    const elRect = el.getBoundingClientRect();
    if (elRect.width === 0 || elRect.height === 0) return;
    if (elRect.bottom < 0 || elRect.top > window.innerHeight) return;

    const cx = (elRect.left + elRect.width / 2) * scaleX;
    const cy = (elRect.top + elRect.height / 2) * scaleY;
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

    const spread = Math.min(elRect.width, elRect.height) * 0.3 * Math.min(scaleX, scaleY);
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

function generateMoveData(canvas: HTMLCanvasElement) {
  const points: number[][] = [];
  const landmarks: { x: number; y: number; weight: number }[] = [];

  const scaleX = canvas.width / window.innerWidth;
  const scaleY = canvas.height / window.innerHeight;

  const importantEls = document.querySelectorAll(
    'h1, h2, h3, nav a, button, img, [role="banner"], [role="main"], header, .hero',
  );

  importantEls.forEach((el) => {
    const elRect = el.getBoundingClientRect();
    if (elRect.width === 0 || elRect.height === 0) return;
    if (elRect.bottom < 0 || elRect.top > window.innerHeight) return;
    const cx = (elRect.left + elRect.width / 2) * scaleX;
    const cy = (elRect.top + elRect.height / 2) * scaleY;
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
      const x = from.x + (to.x - from.x) * t + (Math.random() - 0.5) * 40 * scaleX;
      const y = from.y + (to.y - from.y) * t + (Math.random() - 0.5) * 20 * scaleY;
      const endpointBoost = t < 0.15 || t > 0.85 ? 2 : 0;
      points.push([x, y, 1 + endpointBoost + Math.random()]);
    }
    for (let j = 0; j < 5; j++) {
      points.push([
        from.x + (Math.random() - 0.5) * 20 * scaleX,
        from.y + (Math.random() - 0.5) * 20 * scaleY,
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
