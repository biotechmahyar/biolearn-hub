import { create } from "zustand";

export type RoomId = "chemistry" | "molecular" | "microbiology";

export type StationId =
  | "ph"
  | "saline"
  | "pcr"
  | "centrifuge"
  | "cellcount"
  | "bradford"
  | "microscope"
  | "pipette"
  | "gel"
  | "protein-assay"
  | "sds-page"
  | "western-blot"
  | "colony-count"
  | "fermentation";

export interface StationProgress {
  done: boolean;
  score: number;
  at: number;
}

const STORAGE_KEY = "lab3d-progress-v1";
const ROOM_KEY = "lab3d-room-v1";

function loadProgress(): Record<string, StationProgress> {
  try {
    if (typeof window === "undefined") return {};
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, StationProgress>) : {};
  } catch {
    return {};
  }
}

function saveProgress(progress: Record<string, StationProgress>) {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    }
  } catch {
    /* storage is optional */
  }
}

function loadRoom(): RoomId {
  try {
    if (typeof window === "undefined") return "chemistry";
    const raw = window.localStorage.getItem(ROOM_KEY);
    if (raw === "chemistry" || raw === "molecular" || raw === "microbiology") return raw;
  } catch {
    /* storage is optional */
  }
  return "chemistry";
}

function saveRoom(room: RoomId) {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem(ROOM_KEY, room);
  } catch {
    /* storage is optional */
  }
}

interface LabStore {
  manager: {
    yaw: number;
    pitch: number;
    locked: boolean;
    position: { x: number; y: number; z: number };
  };
  room: RoomId;
  hoveredId: StationId | null;
  hoveredSampleId: string | null;
  panelId: StationId | null;
  sampleId: string | null;
  samplesOpen: boolean;
  vrMode: boolean;
  /** Live values of the station sliders, rendered on the 3D models in real time. */
  liveParams: Record<string, Record<string, number>>;
  /** Interactive equipment state: door open/closed, power on/off, etc. */
  toggles: Record<string, boolean>;
  progress: Record<string, StationProgress>;
  setRoom: (room: RoomId) => void;
  setLocked: (locked: boolean) => void;
  setHoveredId: (id: StationId | null) => void;
  setHoveredSampleId: (id: string | null) => void;
  setPanelId: (id: StationId | null) => void;
  setSampleId: (id: string | null) => void;
  setSamplesOpen: (open: boolean) => void;
  setVrMode: (on: boolean) => void;
  setLiveParam: (id: StationId, key: string, value: number) => void;
  resetLiveParams: (id: StationId) => void;
  toggle: (key: string) => void;
  completeStation: (id: StationId, score: number) => void;
  resetProgress: () => void;
}

export const useLabStore = create<LabStore>((set) => ({
  manager: {
    yaw: 0,
    pitch: 0,
    locked: false,
    position: { x: 0, y: 1.65, z: 4.1 },
  },
  room: loadRoom(),
  hoveredId: null,
  hoveredSampleId: null,
  panelId: null,
  sampleId: null,
  samplesOpen: false,
  vrMode: false,
  liveParams: {},
  toggles: {},
  progress: loadProgress(),
  setRoom: (room) => {
    saveRoom(room);
    set({ room, hoveredId: null, hoveredSampleId: null, panelId: null, sampleId: null, samplesOpen: false });
  },
  setLocked: (locked) =>
    set((s) => ({
      manager: { ...s.manager, locked },
    })),
  setHoveredId: (hoveredId) => set({ hoveredId }),
  setHoveredSampleId: (hoveredSampleId) => set({ hoveredSampleId }),
  setPanelId: (panelId) => set({ panelId, sampleId: null }),
  setSampleId: (sampleId) => set({ sampleId, panelId: null }),
  setSamplesOpen: (samplesOpen) => set({ samplesOpen }),
  setVrMode: (vrMode) => set({ vrMode }),
  setLiveParam: (id, key, value) =>
    set((s) => ({
      liveParams: { ...s.liveParams, [id]: { ...(s.liveParams[id] ?? {}), [key]: value } },
    })),
  resetLiveParams: (id) =>
    set((s) => {
      const next = { ...s.liveParams };
      delete next[id];
      return { liveParams: next };
    }),
  toggle: (key) =>
    set((s) => ({
      toggles: { ...s.toggles, [key]: !s.toggles[key] },
    })),
  completeStation: (id, score) =>
    set((s) => {
      const prev = s.progress[id];
      const next: Record<string, StationProgress> = {
        ...s.progress,
        [id]: {
          done: true,
          score: Math.max(prev?.score ?? 0, Math.round(score)),
          at: Date.now(),
        },
      };
      saveProgress(next);
      return { progress: next };
    }),
  resetProgress: () => {
    saveProgress({});
    set({ progress: {} });
  },
}));

export type LabManagerState = typeof useLabStore;
