import { useOverlayStore } from './stores/overlayStore';
import { useSettingsStore } from './stores/settingsStore';
import { useColorStore } from './stores/colorStore';
import { usePageInsets } from './hooks/usePageInsets';
import { useInspection } from './hooks/useInspection';
import Launcher from './components/Launcher/Launcher';
import Topbar from './components/Topbar/Topbar';
import LeftSidebar from './components/LeftSidebar/LeftSidebar';
import RightSidebar from './components/RightSidebar/RightSidebar';
import Highlight from './components/Highlight/Highlight';
import HeatmapModal from './components/Heatmap/HeatmapModal';
import SeoModal from './components/Seo/SeoModal';
import ColorPickerOverlay from './components/ColorPicker/ColorPickerOverlay';

export default function App() {
  const { overlayVisible, launcherVisible, captureInProgress } = useOverlayStore();
  const { compactMode, gridOverlay } = useSettingsStore();
  const { eyedropperActive, setEyedropperActive } = useColorStore();

  usePageInsets();
  useInspection();

  if (!overlayVisible) return null;

  const containerClasses = [
    'fableforce-container',
    compactMode && 'compact-mode',
    gridOverlay && 'show-grid',
    captureInProgress && 'hidden',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div id="fableforce-container" className={containerClasses}>
      <Topbar />
      {launcherVisible ? (
        <Launcher />
      ) : (
        <>
          <LeftSidebar />
          <RightSidebar />
          <Highlight />
        </>
      )}
      <HeatmapModal />
      <SeoModal />
      {eyedropperActive && (
        <ColorPickerOverlay onClose={() => setEyedropperActive(false)} />
      )}
    </div>
  );
}
