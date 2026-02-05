import { useState, useEffect, useCallback, useRef } from 'react';
import { useColorStore } from '../../stores/colorStore';
import { useScreenCapture } from './useScreenCapture';
import MagnifierLoupe from './MagnifierLoupe';

interface ColorPickerOverlayProps {
  onClose: () => void;
}

export default function ColorPickerOverlay({ onClose }: ColorPickerOverlayProps) {
  const { capture, getPixelColor, getCachedData } = useScreenCapture();
  const addPickedColor = useColorStore((s) => s.addPickedColor);

  const [ready, setReady] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [currentHex, setCurrentHex] = useState('#000000');
  const overlayRef = useRef<HTMLDivElement>(null);

  // Capture screenshot on mount
  useEffect(() => {
    let cancelled = false;

    // Hide our overlay container before capturing so it's not in the screenshot
    const host = document.getElementById('fableforce-host');
    if (host) host.style.display = 'none';

    // Small delay to let the overlay fully hide
    const timer = setTimeout(async () => {
      try {
        await capture();
        if (!cancelled) setReady(true);
      } catch (err) {
        console.error('[Fableforce] Screen capture failed:', err);
        if (!cancelled) onClose();
      } finally {
        // Restore overlay
        if (host) host.style.display = '';
      }
    }, 50);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (host) host.style.display = '';
    };
  }, [capture, onClose]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    setCursorPos({ x: e.clientX, y: e.clientY });
    const hex = getPixelColor(e.clientX, e.clientY);
    if (hex) setCurrentHex(hex);
  }, [getPixelColor]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const hex = getPixelColor(e.clientX, e.clientY);
    if (hex) {
      addPickedColor(hex);
    }
  }, [getPixelColor, addPickedColor]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  const cached = getCachedData();

  if (!ready) {
    return (
      <div className="color-picker-overlay color-picker-loading">
        <div className="color-picker-loading-text">Capturing page...</div>
      </div>
    );
  }

  return (
    <div
      ref={overlayRef}
      className="color-picker-overlay"
      onMouseMove={handleMouseMove}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus
    >
      <MagnifierLoupe
        x={cursorPos.x}
        y={cursorPos.y}
        imageData={cached?.imageData ?? null}
        dpr={cached?.dpr ?? 1}
        hex={currentHex}
      />
    </div>
  );
}
