import {
  CaretLineLeft,
  CaretLineRight,
  Copy,
  Check,
} from '@phosphor-icons/react';
import { useState, useCallback } from 'react';
import { useOverlayStore } from '../../stores/overlayStore';
import { useColorStore } from '../../stores/colorStore';
import OverviewPanel from './OverviewPanel';
import InspectorPanel from './InspectorPanel';
import PropertiesPanel from './PropertiesPanel';
import StylesPanel from './StylesPanel';

type ActiveTab = 'overview' | 'inspector' | 'properties' | 'styles';

export default function RightSidebar() {
  const {
    activeWorkspace,
    rightSidebarCollapsed,
    toggleRightSidebar,
  } = useOverlayStore();

  if (rightSidebarCollapsed) {
    return (
      <div id="sidebar-right" className="sidebar collapsed">
        <div className="sidebar-collapsed-toggle">
          <button
            className="collapse-btn"
            title="Expand sidebar"
            onClick={toggleRightSidebar}
          >
            <CaretLineLeft weight="bold" size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="sidebar-right" className="sidebar">
      {activeWorkspace === 'inspect' && <InspectRight onCollapse={toggleRightSidebar} />}
      {activeWorkspace === 'color' && <ColorRight onCollapse={toggleRightSidebar} />}
    </div>
  );
}

function InspectRight({ onCollapse }: { onCollapse: () => void }) {
  const { activeTab, setActiveTab } = useOverlayStore();

  const tabs: { key: ActiveTab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'inspector', label: 'Inspector' },
    { key: 'properties', label: 'Properties' },
    { key: 'styles', label: 'Styles' },
  ];

  return (
    <>
      <div className="sidebar-header">
        <div className="tabs">
          {tabs.map((t) => (
            <button
              key={t.key}
              className={`tab ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          className="collapse-btn"
          title="Collapse sidebar"
          onClick={onCollapse}
        >
          <CaretLineRight weight="bold" size={14} />
        </button>
      </div>
      <div id="tab-content">
        {activeTab === 'overview' && <OverviewPanel />}
        {activeTab === 'inspector' && <InspectorPanel />}
        {activeTab === 'properties' && <PropertiesPanel />}
        {activeTab === 'styles' && <StylesPanel />}
      </div>
    </>
  );
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : { r: 0, g: 0, b: 0 };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function ColorRight({ onCollapse }: { onCollapse: () => void }) {
  const pickedColors = useColorStore((s) => s.pickedColors);
  const selectedIndex = useColorStore((s) => s.selectedIndex);
  const pickerFormat = useColorStore((s) => s.pickerFormat);
  const setPickerFormat = useColorStore((s) => s.setPickerFormat);
  const clearPickedColors = useColorStore((s) => s.clearPickedColors);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopy = useCallback((text: string, idx: number) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    });
  }, []);

  const formatValue = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    const h = rgbToHsl(r, g, b);
    switch (pickerFormat) {
      case 'rgb': return `rgb(${r}, ${g}, ${b})`;
      case 'hsl': return `hsl(${h.h}, ${h.s}%, ${h.l}%)`;
      default: return hex.toUpperCase();
    }
  };

  const selected = selectedIndex >= 0 && selectedIndex < pickedColors.length
    ? pickedColors[selectedIndex]
    : null;

  const rgb = selected ? hexToRgb(selected) : null;
  const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;

  return (
    <>
      <div className="sidebar-header">
        <div className="sidebar-header-left">
          <span className="sidebar-title">Picker</span>
          {pickedColors.length > 0 && (
            <span className="picked-count">{pickedColors.length}</span>
          )}
        </div>
        <div className="sidebar-header-right-actions">
          {pickedColors.length > 0 && (
            <button
              className="collapse-btn"
              title="Clear all"
              onClick={clearPickedColors}
            >
              &times;
            </button>
          )}
          <button
            className="collapse-btn"
            title="Collapse sidebar"
            onClick={onCollapse}
          >
            <CaretLineRight weight="bold" size={14} />
          </button>
        </div>
      </div>
      <div className="color-right-content">
        {pickedColors.length === 0 ? (
          <div className="empty-message">Use the eyedropper to pick colors from the page</div>
        ) : (
          <>
            {/* Selected color detail */}
            {selected && rgb && hsl && (
              <>
                <div
                  className="color-preview-large"
                  style={{ background: selected }}
                />
                <div className="color-detail-section">
                  <div className="color-format-tabs">
                    {(['hex', 'rgb', 'hsl'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        className={`color-format-tab ${pickerFormat === fmt ? 'active' : ''}`}
                        onClick={() => setPickerFormat(fmt)}
                      >
                        {fmt.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <div className="color-value-row">
                    <span className="color-value-text">{formatValue(selected)}</span>
                    <button
                      className="color-copy-btn"
                      title="Copy"
                      onClick={() => handleCopy(formatValue(selected), -1)}
                    >
                      {copiedIdx === -1 ? <Check weight="bold" size={14} /> : <Copy weight="bold" size={14} />}
                    </button>
                  </div>
                </div>
                <div className="color-detail-section">
                  <div className="color-detail-row">
                    <span className="color-detail-label">HEX</span>
                    <span className="color-detail-value">{selected.toUpperCase()}</span>
                  </div>
                  <div className="color-detail-row">
                    <span className="color-detail-label">RGB</span>
                    <span className="color-detail-value">{rgb.r}, {rgb.g}, {rgb.b}</span>
                  </div>
                  <div className="color-detail-row">
                    <span className="color-detail-label">HSL</span>
                    <span className="color-detail-value">{hsl.h}, {hsl.s}%, {hsl.l}%</span>
                  </div>
                </div>
              </>
            )}

            {/* Copy all button */}
            {pickedColors.length > 1 && (
              <button
                className="color-copy-all-btn"
                onClick={() => {
                  const text = pickedColors.map((c) => formatValue(c)).join('\n');
                  handleCopy(text, -2);
                }}
              >
                {copiedIdx === -2 ? <Check weight="bold" size={12} /> : <Copy weight="bold" size={12} />}
                <span>{copiedIdx === -2 ? 'Copied!' : 'Copy all colors'}</span>
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
