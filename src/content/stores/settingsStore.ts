import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type ToggleableKey = 'compactMode' | 'gridOverlay' | 'autoExpand' | 'showHidden' | 'captureOverlay';

interface SettingsState {
  compactMode: boolean;
  gridOverlay: boolean;
  autoExpand: boolean;
  showHidden: boolean;
  captureOverlay: boolean;

  toggleSetting: (key: ToggleableKey) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      compactMode: false,
      gridOverlay: false,
      autoExpand: true,
      showHidden: false,
      captureOverlay: false,

      toggleSetting: (key) => set((s) => ({ [key]: !s[key] })),
    }),
    { name: 'fableforce-settings' }
  )
);
