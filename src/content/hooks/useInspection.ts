import { useEffect, useCallback } from 'react';
import { useInspectStore } from '../stores/inspectStore';
import { useOverlayStore } from '../stores/overlayStore';
import { isOverlayElement } from '../utils/domHelpers';

/**
 * Attaches mouse event listeners to the host page document for
 * element inspection (hover highlight + click to select).
 */
export function useInspection() {
  const inspecting = useInspectStore((s) => s.inspecting);
  const setHoveredElement = useInspectStore((s) => s.setHoveredElement);
  const selectElement = useInspectStore((s) => s.selectElement);
  const stopInspecting = useInspectStore((s) => s.stopInspecting);
  const launcherVisible = useOverlayStore((s) => s.launcherVisible);
  const overlayVisible = useOverlayStore((s) => s.overlayVisible);

  const handleMouseOver = useCallback(
    (e: MouseEvent) => {
      if (isOverlayElement(e.target)) return;
      setHoveredElement(e.target as HTMLElement);
    },
    [setHoveredElement],
  );

  const handleClick = useCallback(
    (e: MouseEvent) => {
      if (isOverlayElement(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      selectElement(e.target as HTMLElement);
      stopInspecting();
    },
    [selectElement, stopInspecting],
  );

  useEffect(() => {
    if (!overlayVisible || launcherVisible || !inspecting) return;

    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('click', handleClick, true);

    return () => {
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('click', handleClick, true);
      setHoveredElement(null);
    };
  }, [overlayVisible, launcherVisible, inspecting, handleMouseOver, handleClick, setHoveredElement]);
}
