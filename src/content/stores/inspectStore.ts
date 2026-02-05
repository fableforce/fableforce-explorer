import { create } from 'zustand';
import { generateNodeId } from '../utils/elementData';

type LayersViewMode = 'content' | 'dom' | 'head';

interface InspectSnapshot {
  selectedElement: HTMLElement | null;
  inspecting: boolean;
}

interface InspectState {
  inspecting: boolean;
  selectedElement: HTMLElement | null;
  hoveredElement: HTMLElement | null;
  layersExpanded: Set<string>;
  layersViewMode: LayersViewMode;
  layersScrollTop: number;
  inspectStateSnapshot: InspectSnapshot | null;

  startInspecting: () => void;
  stopInspecting: () => void;
  selectElement: (el: HTMLElement | null) => void;
  setHoveredElement: (el: HTMLElement | null) => void;
  setLayersViewMode: (mode: LayersViewMode) => void;
  toggleLayerExpanded: (key: string) => void;
  setLayersScrollTop: (top: number) => void;
  saveInspectSnapshot: () => void;
  restoreInspectSnapshot: () => void;
}

export const useInspectStore = create<InspectState>((set, get) => ({
  inspecting: false,
  selectedElement: null,
  hoveredElement: null,
  layersExpanded: new Set(['html', 'body']),
  layersViewMode: 'content',
  layersScrollTop: 0,
  inspectStateSnapshot: null,

  startInspecting: () => set({ inspecting: true }),
  stopInspecting: () => set({ inspecting: false }),
  selectElement: (el) => {
    if (!el) {
      set({ selectedElement: null, hoveredElement: null });
      return;
    }
    // Auto-expand all parent nodes in the layers tree
    const expanded = new Set(get().layersExpanded);
    let parent = el.parentElement;
    while (parent && parent !== document.documentElement) {
      expanded.add(generateNodeId(parent));
      parent = parent.parentElement;
    }
    set({ selectedElement: el, hoveredElement: null, layersExpanded: expanded });
  },
  setHoveredElement: (el) => set({ hoveredElement: el }),
  setLayersViewMode: (mode) => set({ layersViewMode: mode }),
  toggleLayerExpanded: (key) => set((s) => {
    const next = new Set(s.layersExpanded);
    if (next.has(key)) next.delete(key); else next.add(key);
    return { layersExpanded: next };
  }),
  setLayersScrollTop: (top) => set({ layersScrollTop: top }),
  saveInspectSnapshot: () => set((s) => ({
    inspectStateSnapshot: {
      selectedElement: s.selectedElement,
      inspecting: s.inspecting,
    },
  })),
  restoreInspectSnapshot: () => {
    const snap = get().inspectStateSnapshot;
    if (snap) {
      set({
        selectedElement: snap.selectedElement,
        inspecting: snap.inspecting,
        inspectStateSnapshot: null,
      });
    }
  },
}));
