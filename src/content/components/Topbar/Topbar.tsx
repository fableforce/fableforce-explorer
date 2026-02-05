import {
  Crosshair,
  Cursor,
  Eyedropper,
  EyedropperSample,
  CaretLeft,
  Warning,
  GearSix,
  X,
} from '@phosphor-icons/react';
import { useOverlayStore } from '../../stores/overlayStore';
import { useInspectStore } from '../../stores/inspectStore';
import { useColorStore } from '../../stores/colorStore';
import CaptureDropdown from './CaptureDropdown';
import ModeBadge from './ModeBadge';
import ToolSwitcher from './ToolSwitcher';

export default function Topbar() {
  const {
    activeWorkspace,
    setActiveWorkspace,
    hideOverlay,
  } = useOverlayStore();
  const { inspecting, startInspecting, stopInspecting } = useInspectStore();
  const { setEyedropperActive } = useColorStore();

  const handleInspect = () => {
    startInspecting();
  };

  const handleSelect = () => {
    stopInspecting();
  };

  const handleColorWorkspace = () => {
    setActiveWorkspace('color');
  };

  const handleBackToInspect = () => {
    setActiveWorkspace('inspect');
  };

  const handleEyedropper = () => {
    setEyedropperActive(true);
  };

  const handleSettings = () => {
    // Will be wired in Phase 9
    console.log('[Fableforce] Settings - not yet implemented');
  };

  // Capture stubs (will be wired in Phase 8)
  const noop = () => console.log('[Fableforce] Capture - not yet implemented');

  return (
    <div id="topbar">
      <div className="topbar-left">
        <div className="brand">
          <img src={chrome.runtime.getURL('icons/icon-48.png')} alt="" />
          <span>Fableforce</span>
        </div>
      </div>

      <div className="topbar-center">
        {activeWorkspace === 'inspect' && (
          <div className="workspace-inspect-topbar">
            <button
              className={`tool-btn ${!inspecting ? 'active' : ''}`}
              title="Pointer (V)"
              onClick={handleSelect}
            >
              <Cursor weight="fill" size={16} />
            </button>
            <button
              className={`tool-btn ${inspecting ? 'active' : ''}`}
              title="Inspect (I)"
              onClick={handleInspect}
            >
              <Crosshair weight="fill" size={16} />
            </button>
            <div className="tool-divider" />
            <CaptureDropdown
              onCaptureViewport={noop}
              onCaptureFullPage={noop}
              onCaptureElement={noop}
              onCaptureArea={noop}
            />
            <button
              className="tool-btn"
              title="Color Picker (P)"
              onClick={handleColorWorkspace}
            >
              <Eyedropper weight="fill" size={16} />
            </button>
          </div>
        )}
        {activeWorkspace === 'color' && (
          <div className="workspace-color-topbar">
            <button
              className="tool-btn"
              title="Back to Inspect (Esc)"
              onClick={handleBackToInspect}
            >
              <CaretLeft weight="bold" size={16} />
            </button>
            <div className="tool-divider" />
            <button
              className="tool-btn"
              title="Pick from page"
              onClick={handleEyedropper}
            >
              <EyedropperSample weight="fill" size={16} />
            </button>
          </div>
        )}
        {activeWorkspace === 'seo' && (
          <div className="workspace-seo-topbar">
            <span className="seo-topbar-label">SEO Analysis</span>
          </div>
        )}
      </div>

      <div className="topbar-right">
        <ModeBadge />
        <ToolSwitcher />
        <button
          className="tool-btn error-log-btn"
          title="Error Log"
        >
          <Warning weight="bold" size={16} />
        </button>
        <button
          className="settings-btn"
          title="Settings"
          onClick={handleSettings}
        >
          <GearSix weight="fill" size={16} />
        </button>
        <button className="close-btn" title="Close (Esc)" onClick={hideOverlay}>
          <X weight="fill" size={16} />
        </button>
      </div>
    </div>
  );
}
