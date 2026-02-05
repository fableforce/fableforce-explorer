import { CaretLineLeft } from '@phosphor-icons/react';
import { useHeatmapStore } from '../../stores/heatmapStore';

interface HeatmapLeftProps {
  onCollapse: () => void;
}

export default function HeatmapLeft({ onCollapse }: HeatmapLeftProps) {
  const dataPoints = useHeatmapStore((s) => s.dataPoints);
  const analyzed = useHeatmapStore((s) => s.analyzed);

  // Compute stats
  const pointCount = dataPoints.length;
  let hottestArea = '--';
  if (dataPoints.length) {
    const hottest = dataPoints.reduce((a, b) => (a[2] > b[2] ? a : b));
    // We need canvas dimensions — approximate from the data spread
    const maxX = Math.max(...dataPoints.map((p) => p[0]), 1);
    const maxY = Math.max(...dataPoints.map((p) => p[1]), 1);
    const xPct = Math.round((hottest[0] / maxX) * 100);
    const yPct = Math.round((hottest[1] / maxY) * 100);
    const region = yPct < 33 ? 'Top' : yPct < 66 ? 'Middle' : 'Bottom';
    const side = xPct < 33 ? 'Left' : xPct < 66 ? 'Center' : 'Right';
    hottestArea = `${region} ${side}`;
  }

  // Top elements sorted by weight
  const topElements = [...analyzed]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8);
  const maxWeight = topElements[0]?.weight || 1;

  return (
    <>
      <div className="sidebar-header">
        <span className="sidebar-title">Legend</span>
        <button
          className="collapse-btn"
          title="Collapse sidebar"
          onClick={onCollapse}
        >
          <CaretLineLeft weight="bold" size={14} />
        </button>
      </div>
      <div className="heatmap-left-content">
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
    </>
  );
}
