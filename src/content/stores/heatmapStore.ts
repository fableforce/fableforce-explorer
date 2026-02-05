import { create } from 'zustand';

type HeatmapMode = 'click' | 'scroll' | 'move';
type GradientName = 'warm' | 'cool' | 'mono';

export interface AnalyzedElement {
  el: Element;
  tag: string;
  weight: number;
}

interface HeatmapState {
  mode: HeatmapMode;
  radius: number;
  intensity: number;
  opacity: number;
  dataPoints: number[][];
  analyzed: AnalyzedElement[];
  activeGradient: GradientName;
  snapshotDataUrl: string;
  modalOpen: boolean;

  setMode: (mode: HeatmapMode) => void;
  setRadius: (r: number) => void;
  setIntensity: (i: number) => void;
  setOpacity: (o: number) => void;
  setDataPoints: (points: number[][], analyzed: AnalyzedElement[]) => void;
  setActiveGradient: (name: GradientName) => void;
  openModal: (snapshotDataUrl: string) => void;
  closeModal: () => void;
}

export const useHeatmapStore = create<HeatmapState>((set) => ({
  mode: 'click',
  radius: 30,
  intensity: 0.6,
  opacity: 0.7,
  dataPoints: [],
  analyzed: [],
  activeGradient: 'warm',
  snapshotDataUrl: '',
  modalOpen: false,

  setMode: (mode) => set({ mode }),
  setRadius: (r) => set({ radius: r }),
  setIntensity: (i) => set({ intensity: i }),
  setOpacity: (o) => set({ opacity: o }),
  setDataPoints: (points, analyzed) => set({ dataPoints: points, analyzed }),
  setActiveGradient: (name) => set({ activeGradient: name }),
  openModal: (snapshotDataUrl) => set({ modalOpen: true, snapshotDataUrl }),
  closeModal: () => set({ modalOpen: false, snapshotDataUrl: '', dataPoints: [], analyzed: [] }),
}));

export const heatmapGradients: Record<GradientName, Record<number, string>> = {
  warm: { 0.4: 'blue', 0.6: 'cyan', 0.7: 'lime', 0.8: 'yellow', 1.0: 'red' },
  cool: { 0.2: '#1a1a2e', 0.4: '#16213e', 0.6: '#0f3460', 0.8: '#533483', 1.0: '#e94560' },
  mono: { 0.0: 'rgba(255,255,255,0)', 0.5: 'rgba(255,255,255,0.5)', 1.0: '#ffffff' },
};
