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
  accent: string;
  light: string;
  fog: string;
}

/** Three connected labs. Each room reuses the same bench layout so movement
 *  stays simple, but swaps the wall/floor palette, samples, decor and stations. */
export const LAB_ROOMS: LabRoomMeta[] = [
  {
    id: "chemistry",
    short: "شیمی و محلول‌ها",
    label: "اتاق شیمی و محلول‌سازی",
    subtitle: "pH، سالین، پیپت، برادفورد و سنجش پروتئین BCA",
    emoji: "⚗️",
    floor: "#e8efed",
    floorLine: "#cfdadd",
    wall: "#f2f6f4",
    wallSide: "#eef3f1",
    accent: "#10b981",
    light: "#f4fbf7",
    fog: "#dfe9e8",
  },
  {
    id: "molecular",
    short: "زیست مولکولی",
    label: "اتاق زیست‌شناسی مولکولی",
    subtitle: "PCR، سانتریفیوژ، ژل آگارز، SDS-PAGE و وسترن بلات",
    emoji: "🧬",
    floor: "#e5ebf1",
    floorLine: "#cbd6e1",
    wall: "#eef2f7",
    wallSide: "#e9eef5",
    accent: "#0ea5e9",
    light: "#f1f7fd",
    fog: "#dbe6f0",
  },
  {
    id: "microbiology",
    short: "میکروبیولوژی",
    label: "اتاق میکروبیولوژی و کشت",
    subtitle: "میکروسکوپ، شمارش سلول، شمارش کلنی و فرمانتاسیون",
    emoji: "🦠",
    floor: "#e7efe9",
    floorLine: "#cddacf",
    wall: "#f0f6f1",
    wallSide: "#ebf3ed",
    accent: "#14b8a6",
    light: "#f2fbf6",
    fog: "#dbe9e0",
  },
];

export const ROOM_BY_ID = Object.fromEntries(LAB_ROOMS.map((r) => [r.id, r])) as Record<RoomId, LabRoomMeta>;
