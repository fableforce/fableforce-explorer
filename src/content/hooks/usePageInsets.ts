import { useEffect } from 'react';
import { useOverlayStore } from '../stores/overlayStore';

const TOPBAR_HEIGHT = 40;
const LEFT_SIDEBAR_WIDTH = 280;
const RIGHT_SIDEBAR_WIDTH = 320;
const COLLAPSED_WIDTH = 40;

/**
 * Pushes the host page inward so overlay panels don't cover content.
 * Modifies document.documentElement margins/padding when workspace is active.
 * Restores original values on cleanup.
 */
export function usePageInsets() {
  const { overlayVisible, launcherVisible, leftSidebarCollapsed, rightSidebarCollapsed } =
    useOverlayStore();

  const workspaceActive = overlayVisible && !launcherVisible;

  useEffect(() => {
    const html = document.documentElement;

    if (!workspaceActive) {
      html.classList.remove('ff-workspace-active');
      return;
    }

    const leftWidth = leftSidebarCollapsed ? COLLAPSED_WIDTH : LEFT_SIDEBAR_WIDTH;
    const rightWidth = rightSidebarCollapsed ? COLLAPSED_WIDTH : RIGHT_SIDEBAR_WIDTH;

    html.style.setProperty('--ff-top', `${TOPBAR_HEIGHT}px`);
    html.style.setProperty('--ff-left', `${leftWidth}px`);
    html.style.setProperty('--ff-right', `${rightWidth}px`);
    html.classList.add('ff-workspace-active');

    return () => {
      html.classList.remove('ff-workspace-active');
      html.style.removeProperty('--ff-top');
      html.style.removeProperty('--ff-left');
      html.style.removeProperty('--ff-right');
    };
  }, [workspaceActive, leftSidebarCollapsed, rightSidebarCollapsed]);
}
