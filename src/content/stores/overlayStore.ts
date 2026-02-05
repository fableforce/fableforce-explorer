import { create } from 'zustand';

type ActiveTab = 'overview' | 'inspector' | 'properties' | 'styles';
type Workspace = 'inspect' | 'color' | 'heatmap' | 'seo';

interface OverlayState {
  overlayVisible: boolean;
  launcherVisible: boolean;
  activeWorkspace: Workspace;
  leftSidebarCollapsed: boolean;
  rightSidebarCollapsed: boolean;
  activeTab: ActiveTab;
  captureInProgress: boolean;
  modalOpen: boolean;
  modalTitle: string;
  modalContent: string;
  modalSubtitle: string;

  toggleOverlay: () => void;
  showOverlay: () => void;
  hideOverlay: () => void;
  setLauncherVisible: (visible: boolean) => void;
  setActiveWorkspace: (ws: Workspace) => void;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  setCaptureInProgress: (capturing: boolean) => void;
  openModal: (title: string, content: string, subtitle?: string) => void;
  closeModal: () => void;
}

export const useOverlayStore = create<OverlayState>((set) => ({
  overlayVisible: false,
  launcherVisible: true,
  activeWorkspace: 'inspect',
  leftSidebarCollapsed: false,
  rightSidebarCollapsed: false,
  activeTab: 'overview',
  captureInProgress: false,
  modalOpen: false,
  modalTitle: '',
  modalContent: '',
  modalSubtitle: '',

  toggleOverlay: () => set((s) => ({
    overlayVisible: !s.overlayVisible,
    launcherVisible: !s.overlayVisible ? true : s.launcherVisible,
  })),
  showOverlay: () => set({ overlayVisible: true, launcherVisible: true }),
  hideOverlay: () => set({ overlayVisible: false }),
  setLauncherVisible: (visible) => set({ launcherVisible: visible }),
  setActiveWorkspace: (ws) => set({ activeWorkspace: ws }),
  toggleLeftSidebar: () => set((s) => ({ leftSidebarCollapsed: !s.leftSidebarCollapsed })),
  toggleRightSidebar: () => set((s) => ({ rightSidebarCollapsed: !s.rightSidebarCollapsed })),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setCaptureInProgress: (capturing) => set({ captureInProgress: capturing }),
  openModal: (title, content, subtitle = '') => set({
    modalOpen: true,
    modalTitle: title,
    modalContent: content,
    modalSubtitle: subtitle,
  }),
  closeModal: () => set({
    modalOpen: false,
    modalTitle: '',
    modalContent: '',
    modalSubtitle: '',
  }),
}));
