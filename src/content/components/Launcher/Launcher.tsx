import { useState } from 'react';
import { Crosshair, Eyedropper, Camera, Fire, MagnifyingGlass } from '@phosphor-icons/react';
import html2canvas from 'html2canvas';
import { useOverlayStore } from '../../stores/overlayStore';
import { useInspectStore } from '../../stores/inspectStore';
import { useHeatmapStore } from '../../stores/heatmapStore';
import { useSeoStore } from '../../stores/seoStore';

export default function Launcher() {
  const { setLauncherVisible, setActiveWorkspace, overlayVisible, setCaptureInProgress } = useOverlayStore();
  const { startInspecting } = useInspectStore();
  const openHeatmapModal = useHeatmapStore((s) => s.openModal);
  const openSeoModal = useSeoStore((s) => s.openModal);
  const [capturing, setCapturing] = useState(false);

  const launchInspect = () => {
    setLauncherVisible(false);
    setActiveWorkspace('inspect');
    startInspecting();
  };

  const launchColor = () => {
    setLauncherVisible(false);
    setActiveWorkspace('color');
  };

  const launchCapture = () => {
    setLauncherVisible(false);
    setActiveWorkspace('inspect');
  };

  const launchSeo = () => {
    setLauncherVisible(false);
    setActiveWorkspace('seo');
    openSeoModal();
  };

  const launchHeatmap = async () => {
    if (capturing) return;
    setCapturing(true);
    try {
      // Hide the overlay via React state so the snapshot is clean
      setCaptureInProgress(true);

      // Small delay to let React render the hidden state
      await new Promise((r) => setTimeout(r, 50));

      const canvas = await html2canvas(document.body, {
        useCORS: true,
        allowTaint: true,
        width: window.innerWidth,
        height: window.innerHeight,
        windowWidth: window.innerWidth,
        windowHeight: window.innerHeight,
        x: window.scrollX,
        y: window.scrollY,
      });
      const dataUrl = canvas.toDataURL('image/png');

      // Restore overlay
      setCaptureInProgress(false);

      setLauncherVisible(false);
      setActiveWorkspace('inspect');
      openHeatmapModal(dataUrl);
    } catch (err) {
      console.error('[Fableforce] Snapshot failed:', err);
      setCaptureInProgress(false);
    } finally {
      setCapturing(false);
    }
  };

  return (
    <div className="launcher">
      <div className="launcher-inner">
        <img
          src={chrome.runtime.getURL('icons/icon-48.png')}
          className="launcher-logo"
          alt=""
        />
        <div className="launcher-title">What would you like to do?</div>
        <div className="launcher-options">
          <button className="launcher-option" onClick={launchInspect}>
            <Crosshair weight="fill" size={24} className="launcher-option-icon" />
            <div className="launcher-option-text">
              <span className="launcher-option-label">Inspect Elements</span>
              <span className="launcher-option-desc">Explore DOM, styles, and properties</span>
            </div>
            <kbd className="launcher-option-key">I</kbd>
          </button>
          <button className="launcher-option" onClick={launchColor}>
            <Eyedropper weight="fill" size={24} className="launcher-option-icon" />
            <div className="launcher-option-text">
              <span className="launcher-option-label">Color Picker</span>
              <span className="launcher-option-desc">Pick and explore colors on the page</span>
            </div>
            <kbd className="launcher-option-key">P</kbd>
          </button>
          <button className="launcher-option" onClick={launchCapture}>
            <Camera weight="fill" size={24} className="launcher-option-icon" />
            <div className="launcher-option-text">
              <span className="launcher-option-label">Capture</span>
              <span className="launcher-option-desc">Screenshot viewport, page, or element</span>
            </div>
            <kbd className="launcher-option-key">C</kbd>
          </button>
          <button className="launcher-option" onClick={launchHeatmap} disabled={capturing}>
            <Fire weight="fill" size={24} className="launcher-option-icon" />
            <div className="launcher-option-text">
              <span className="launcher-option-label">
                {capturing ? 'Capturing...' : 'Heatmap'}
              </span>
              <span className="launcher-option-desc">
                {capturing ? 'Taking page snapshot' : 'Snapshot & analyze click, scroll, and movement'}
              </span>
            </div>
            <kbd className="launcher-option-key">H</kbd>
          </button>
          <button className="launcher-option" onClick={launchSeo}>
            <MagnifyingGlass weight="fill" size={24} className="launcher-option-icon" />
            <div className="launcher-option-text">
              <span className="launcher-option-label">SEO</span>
              <span className="launcher-option-desc">Analyze meta tags, links, and structure</span>
            </div>
            <kbd className="launcher-option-key">S</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
