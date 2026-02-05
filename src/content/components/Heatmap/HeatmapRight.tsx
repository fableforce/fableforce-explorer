import { CaretLineRight } from '@phosphor-icons/react';
import { useHeatmapStore } from '../../stores/heatmapStore';

type GradientName = 'warm' | 'cool' | 'mono';

interface HeatmapRightProps {
  onCollapse: () => void;
}

const gradientOptions: { name: GradientName; title: string }[] = [
  { name: 'warm', title: 'Warm (default)' },
  { name: 'cool', title: 'Cool' },
  { name: 'mono', title: 'Monochrome' },
];

export default function HeatmapRight({ onCollapse }: HeatmapRightProps) {
  const radius = useHeatmapStore((s) => s.radius);
  const intensity = useHeatmapStore((s) => s.intensity);
  const opacity = useHeatmapStore((s) => s.opacity);
  const activeGradient = useHeatmapStore((s) => s.activeGradient);
  const setRadius = useHeatmapStore((s) => s.setRadius);
  const setIntensity = useHeatmapStore((s) => s.setIntensity);
  const setOpacity = useHeatmapStore((s) => s.setOpacity);
  const setActiveGradient = useHeatmapStore((s) => s.setActiveGradient);

  return (
    <>
      <div className="sidebar-header">
        <span className="sidebar-title">Settings</span>
        <button
          className="collapse-btn"
          title="Collapse sidebar"
          onClick={onCollapse}
        >
          <CaretLineRight weight="bold" size={14} />
        </button>
      </div>
      <div className="heatmap-right-content">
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
    </>
  );
}
