import type { RoomId } from "@/lib/virtual-lab-3d/lab-store";

export interface LabRoomMeta {
  id: RoomId;
  short: string;
  label: string;
  subtitle: string;
  emoji: string;
  floor: string;
  floorLine: string;
  wall: string;
  wallSide: string;
  ceiling: string;
  benchTop: string;
  cabinet: string;
  trim: string;
  shelf: string;
  accent: string;
  accentSoft: string;
  light: string;
  fog: string;
  posters: [string, string, string, string];
}

/** Three independent labs with their own palette, furniture finish, appliances
 *  and sample collection. Each room uses the same bench layout for movement. */
export const LAB_ROOMS: LabRoomMeta[] = [
  {
    id: "chemistry",
    short: "شیمی و محلول‌ها",
    label: "اتاق شیمی و محلول‌سازی",
    subtitle: "pH، سالین، پیپت، برادفورد و سنجش پروتئین BCA",
    emoji: "⚗️",
    floor: "#e9eee8",
    floorLine: "#cfd8ce",
    wall: "#f5f1e7",
    wallSide: "#efe9db",
    ceiling: "#fbf8f0",
    benchTop: "#f3ecdd",
    cabinet: "#d5dfd7",
    trim: "#0d9488",
    shelf: "#cfd9d2",
    accent: "#0d9488",
    accentSoft: "#ccfbf1",
    light: "#fff8e8",
    fog: "#e7e2d5",
    posters: ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444"],
  },
  {
    id: "molecular",
    short: "زیست مولکولی",
    label: "اتاق زیست‌شناسی مولکولی",
    subtitle: "PCR، سانتریفیوژ، ژل آگارز، SDS-PAGE و وسترن بلات",
    emoji: "🧬",
    floor: "#dfe8f2",
    floorLine: "#c4d2e2",
    wall: "#e8eff8",
    wallSide: "#dde7f3",
    ceiling: "#f3f8fe",
    benchTop: "#e9eff7",
    cabinet: "#c8d6e6",
    trim: "#0284c7",
    shelf: "#c6d4e4",
    accent: "#0284c7",
    accentSoft: "#dbeafe",
    light: "#eef6ff",
    fog: "#d7e3f0",
    posters: ["#0ea5e9", "#6366f1", "#8b5cf6", "#06b6d4"],
  },
  {
    id: "microbiology",
    short: "میکروبیولوژی",
    label: "اتاق میکروبیولوژی و کشت",
    subtitle: "میکروسکوپ، شمارش سلول، شمارش کلنی و فرمانتاسیون",
    emoji: "🦠",
    floor: "#e2ece3",
    floorLine: "#c6d7c8",
    wall: "#eff5ea",
    wallSide: "#e4efe4",
    ceiling: "#f5fbf3",
    benchTop: "#eaf3e8",
    cabinet: "#cddfd0",
    trim: "#16a34a",
    shelf: "#cbdec9",
    accent: "#16a34a",
    accentSoft: "#dcfce7",
    light: "#f0fff2",
    fog: "#d9e8da",
    posters: ["#16a34a", "#f59e0b", "#0ea5e9", "#db2777"],
  },
];

export const ROOM_BY_ID = Object.fromEntries(LAB_ROOMS.map((r) => [r.id, r])) as Record<RoomId, LabRoomMeta>;
