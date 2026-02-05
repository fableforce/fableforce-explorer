import { create } from 'zustand';

export interface HSL {
  h: number;
  s: number;
  l: number;
}

type PickerFormat = 'hex' | 'rgb' | 'hsl';

interface ColorState {
  currentColor: HSL;
  pickerFormat: PickerFormat;
  pickedColors: string[];
  selectedIndex: number;
  elementColors: string[];
  eyedropperActive: boolean;

  setCurrentColor: (color: HSL) => void;
  setPickerFormat: (format: PickerFormat) => void;
  addPickedColor: (hex: string) => void;
  removePickedColor: (index: number) => void;
  clearPickedColors: () => void;
  setSelectedIndex: (index: number) => void;
  setElementColors: (colors: string[]) => void;
  setEyedropperActive: (active: boolean) => void;
}

export const useColorStore = create<ColorState>((set) => ({
  currentColor: { h: 263, s: 83, l: 58 },
  pickerFormat: 'hex',
  pickedColors: [],
  selectedIndex: -1,
  elementColors: [],
  eyedropperActive: false,

  setCurrentColor: (color) => set({ currentColor: color }),
  setPickerFormat: (format) => set({ pickerFormat: format }),
  addPickedColor: (hex) => set((s) => {
    const normalized = hex.toLowerCase();
    const next = [...s.pickedColors, normalized];
    return { pickedColors: next, selectedIndex: next.length - 1 };
  }),
  removePickedColor: (index) => set((s) => {
    const next = s.pickedColors.filter((_, i) => i !== index);
    const newIndex = s.selectedIndex >= next.length
      ? next.length - 1
      : s.selectedIndex === index
        ? -1
        : s.selectedIndex > index
          ? s.selectedIndex - 1
          : s.selectedIndex;
    return { pickedColors: next, selectedIndex: newIndex };
  }),
  clearPickedColors: () => set({ pickedColors: [], selectedIndex: -1 }),
  setSelectedIndex: (index) => set({ selectedIndex: index }),
  setElementColors: (colors) => set({ elementColors: colors }),
  setEyedropperActive: (active) => set({ eyedropperActive: active }),
}));
