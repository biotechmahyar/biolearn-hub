import { create } from "zustand";

export const useLabStore = create<{
  manager: {
    yaw: number;
    pitch: number;
    locked: boolean;
    position: { x: number; y: number; z: number };
  };
  hoveredId: string | null;
  panelId: string | null;
  setLocked: (locked: boolean) => void;
  setHoveredId: (id: string | null) => void;
  setPanelId: (id: string | null) => void;
}>((set) => ({
  manager: {
    yaw: 0,
    pitch: 0,
    locked: false,
    position: { x: 0, y: 1.7, z: 5.2 },
  },
  hoveredId: null,
  panelId: null,
  setLocked: (locked: boolean) =>
    set((s) => ({
      manager: { ...s.manager, locked },
    })),
  setHoveredId: (hoveredId: string | null) => set({ hoveredId }),
  setPanelId: (panelId: string | null) => set({ panelId }),
}));

export type LabManagerState = typeof useLabStore;
