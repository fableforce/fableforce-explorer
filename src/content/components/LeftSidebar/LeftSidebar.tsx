import {
  CaretLineLeft,
  CaretLineRight,
  Code,
  TreeStructure,
  Browser,
} from '@phosphor-icons/react';
import { useOverlayStore } from '../../stores/overlayStore';
import { useInspectStore } from '../../stores/inspectStore';
import { useColorStore } from '../../stores/colorStore';
import DomTreeView from './DomTreeView';
import ContentTreeView from './ContentTreeView';
import HeadTreeView from './HeadTreeView';

export default function LeftSidebar() {
  const {
    activeWorkspace,
    leftSidebarCollapsed,
    toggleLeftSidebar,
  } = useOverlayStore();

  if (leftSidebarCollapsed) {
    return (
      <div id="sidebar-left" className="sidebar collapsed">
        <div className="sidebar-collapsed-toggle">
          <button
            className="collapse-btn"
            title="Expand sidebar"
            onClick={toggleLeftSidebar}
          >
            <CaretLineRight weight="bold" size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="sidebar-left" className="sidebar">
      {activeWorkspace === 'inspect' && <InspectLeft onCollapse={toggleLeftSidebar} />}
      {activeWorkspace === 'color' && <ColorLeft onCollapse={toggleLeftSidebar} />}
    </div>
  );
}

function InspectLeft({ onCollapse }: { onCollapse: () => void }) {
  const layersViewMode = useInspectStore((s) => s.layersViewMode);

  return (
    <>
      <div className="sidebar-header">
        <div className="sidebar-header-left">
          <span className="sidebar-title">Layers</span>
          <LayersViewToggle />
        </div>
        <button
          className="collapse-btn"
          title="Collapse sidebar"
          onClick={onCollapse}
        >
          <CaretLineLeft weight="bold" size={14} />
        </button>
      </div>
      <div id="layers-container">
        <div id="layers-tree">
          {layersViewMode === 'content' && <ContentTreeView />}
          {layersViewMode === 'head' && <HeadTreeView />}
          {layersViewMode === 'dom' && <DomTreeView />}
        </div>
      </div>
    </>
  );
}

function LayersViewToggle() {
  const layersViewMode = useInspectStore((s) => s.layersViewMode);
  const setLayersViewMode = useInspectStore((s) => s.setLayersViewMode);

  return (
    <div className="layers-view-toggle">
      <button
        className={`view-toggle-btn ${layersViewMode === 'content' ? 'active' : ''}`}
        title="Content"
        onClick={() => setLayersViewMode('content')}
      >
        <Browser weight="bold" size={12} />
      </button>
      <button
        className={`view-toggle-btn ${layersViewMode === 'head' ? 'active' : ''}`}
        title="Head"
        onClick={() => setLayersViewMode('head')}
      >
        <Code weight="bold" size={12} />
      </button>
      <button
        className={`view-toggle-btn ${layersViewMode === 'dom' ? 'active' : ''}`}
        title="DOM"
        onClick={() => setLayersViewMode('dom')}
      >
        <TreeStructure weight="bold" size={12} />
      </button>
    </div>
  );
}

function ColorLeft({ onCollapse }: { onCollapse: () => void }) {
  const pickedColors = useColorStore((s) => s.pickedColors);
  const selectedIndex = useColorStore((s) => s.selectedIndex);
  const setSelectedIndex = useColorStore((s) => s.setSelectedIndex);
  const removePickedColor = useColorStore((s) => s.removePickedColor);

  return (
    <>
      <div className="sidebar-header">
        <span className="sidebar-title">Colors</span>
        <button
          className="collapse-btn"
          title="Collapse sidebar"
          onClick={onCollapse}
        >
          <CaretLineLeft weight="bold" size={14} />
        </button>
      </div>
      <div className="color-left-content">
        {pickedColors.length === 0 ? (
          <div className="empty-message">Pick colors from the page using the eyedropper</div>
        ) : (
          <div className="picked-color-list">
            {pickedColors.map((hex, i) => (
              <div
                key={i}
                className={`picked-color-row ${selectedIndex === i ? 'selected' : ''}`}
                onClick={() => setSelectedIndex(i)}
              >
                <span className="picked-color-swatch" style={{ background: hex }} />
                <span className="picked-color-hex">{hex.toUpperCase()}</span>
                <span className="picked-color-index">#{i + 1}</span>
                <button
                  className="picked-color-remove"
                  title="Remove"
                  onClick={(e) => { e.stopPropagation(); removePickedColor(i); }}
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
