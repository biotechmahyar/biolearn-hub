import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { faNum } from "@/lib/format";
import { cn } from "@/lib/utils";
import { playUiSound } from "@/lib/genova-lab/sound";
import { getMiniAppInitData, getPlatform } from "@/lib/miniApp/platform";
import { LabCanvas } from "./LabCanvas";
import { QuestDialog } from "./QuestDialog";
import { ShiftGame } from "./ShiftGame";
import {
  AdminPanel,
  CollectionPanel,
  EquipmentThumb,
  InventoryPanel,
  LeaderboardPanel,
  RARITY_META,
  SkillsPanel,
  UpgradePanel,
} from "./LabPanels";
import GameDisabled from "@/pages/GameDisabled";
import type { LabItem, LabQuest, LabState, Placement, SubmitResult } from "@/lib/genova-lab/types";
import {
  ArrowLeft,
  Bell,
  BrainCircuit,
  ChevronRight,
  CheckCircle2,
  ClipboardList,
  Coins,
  Dna,
  FlaskConical,
  Gamepad2,
  Home,
  Info,
  Layers,
  Lock,
  LogIn,
  MoreHorizontal,
  Palette,
  PlayCircle,
  RotateCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";

type NavTab = "lab" | "shift" | "quests" | "inventory" | "more";
type MorePage = "hub" | "collection" | "skills" | "upgrade" | "leaderboard" | "admin";

const FLOOR_OPTIONS = [
  { id: "teal", label: "فیروزه‌ای", color: "#99f6e4" },
  { id: "sand", label: "شنی", color: "#fde68a" },
  { id: "slate", label: "خاکستری", color: "#cbd5e1" },
  { id: "violet", label: "بنفش", color: "#ddd6fe" },
];
const WALL_OPTIONS = [
  { id: "mint", label: "نعنایی", color: "#a7f3d0" },
  { id: "navy", label: "سرمه‌ای", color: "#334155" },
  { id: "ivory", label: "شیری", color: "#fef3c7" },
  { id: "lavender", label: "یاسی", color: "#e9d5ff" },
];

function makeRequestId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch {
    // fall through
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const DEMO_BASE: Omit<LabItem, "id" | "name" | "draw"> = {
  enName: "",
  description: "",
  category: "equipment",
  rarity: "common",
  price: 0,
  requiredLevel: 1,
  skillId: "",
  scientificRelevance: "",
  interaction: "",
  owned: 1,
  placed: 1,
  locked: false,
  canAfford: true,
};
const DEMO_ITEMS: LabItem[] = [
  ["microscope", "میکروسکوپ نوری", "microscope"],
  ["incubator", "انکوباتور", "incubator"],
  ["computer_station", "ایستگاه کامپیوتر", "computer_station"],
  ["petri_dish", "پلیت پتری", "petri_dish"],
  ["pcr_thermocycler", "دستگاه PCR", "pcr_thermocycler"],
  ["potted_plant", "گیاه آزمایشگاه", "potted_plant"],
  ["test_tube_rack", "استند لوله آزمایش", "test_tube_rack"],
].map(([id, name, draw]) => ({ ...DEMO_BASE, id, name, draw }));
const DEMO_PLACEMENTS: Placement[] = [
  { id: "demo-1", itemId: "microscope", x: 2, y: 1, rotation: 0 },
  { id: "demo-2", itemId: "incubator", x: 5, y: 1, rotation: 0 },
  { id: "demo-3", itemId: "computer_station", x: 6, y: 3, rotation: 0 },
  { id: "demo-4", itemId: "petri_dish", x: 2, y: 3, rotation: 0 },
  { id: "demo-5", itemId: "pcr_thermocycler", x: 4, y: 3, rotation: 0 },
  { id: "demo-6", itemId: "potted_plant", x: 1, y: 4, rotation: 0 },
  { id: "demo-7", itemId: "test_tube_rack", x: 6, y: 4, rotation: 0 },
];

function LoadingScreen({ label, embedded, fill }: { label: string; embedded?: boolean; fill?: boolean }) {
  return (
    <div
      className={cn(
        "gl-app dark flex flex-col items-center justify-center gap-3 bg-[#06120f] px-4 text-center text-white",
        embedded ? (fill ? "h-full min-h-0 rounded-none border-0" : "min-h-[420px] rounded-3xl border border-white/10") : "min-h-dvh",
      )}
    >
      <span className="relative flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-300 via-teal-500 to-emerald-700 text-[#04201a] shadow-[0_18px_45px_-12px_rgba(45,212,191,0.65)]">
        <FlaskConical className="size-8 animate-pulse" />
        <span className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/30" />
      </span>
      <p className="text-sm font-black">{label}</p>
      <p className="text-xs text-white/45">در حال آماده‌سازی آزمایشگاه…</p>
      <span className="mt-1 h-1 w-36 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full w-1/2 animate-pulse rounded-full bg-gradient-to-l from-amber-300 to-teal-300" />
      </span>
    </div>
  );
}

function GlowBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#071612] via-[#06110f] to-[#040c0a]" />
      <div className="absolute -top-40 right-1/4 size-[540px] rounded-full bg-teal-500/20 blur-[150px]" />
      <div className="absolute -bottom-44 -left-24 size-[480px] rounded-full bg-amber-500/[0.14] blur-[150px]" />
      <div className="absolute left-1/2 top-1/3 size-[420px] -translate-x-1/2 rounded-full bg-emerald-400/10 blur-[150px]" />
      <div
        className="absolute inset-0 opacity-[0.055]"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-white/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/50 to-transparent" />
    </div>
  );
}

export function GenovaLabGame({ embedded = false, fill = false, onExit }: { embedded?: boolean; fill?: boolean; onExit?: () => void } = {}) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { signIn } = useAuthActions();
  const enabled = useQuery(api.siteSettings.isGenovaLabEnabled);

  const [roomId, setRoomId] = useState<string | null>(null);
  const canQuery = enabled === true && isAuthenticated;
  const stateArgs = canQuery ? (roomId ? { roomId } : {}) : "skip";
  const rawState = useQuery(api.genovaLab.getState, stateArgs) as any;
  const state: LabState | null =
    rawState && rawState.authenticated === true && rawState.hasPlayer === true ? (rawState as LabState) : null;
  const isAdmin = rawState?.isAdmin === true;

  const bootstrap = useMutation(api.genovaLab.bootstrap);
  const recordSession = useMutation(api.genovaLab.recordSession);
  const selectRoomMutation = useMutation(api.genovaLab.selectRoom);
  const saveLayout = useMutation(api.genovaLab.saveLayout);
  const purchaseItem = useMutation(api.genovaLab.purchaseItem);
  const upgradeLab = useMutation(api.genovaLab.upgradeLab);
  const submitQuestAnswer = useMutation(api.genovaLab.submitQuestAnswer);
  const setSoundMutation = useMutation(api.genovaLab.setSound);
  const markRead = useMutation(api.genovaLab.markNotificationsRead);

  const [tab, setTab] = useState<NavTab>("lab");
  const [morePage, setMorePage] = useState<MorePage>("hub");
  const mainRef = useRef<HTMLElement | null>(null);
  const [placements, setPlacements] = useState<Placement[] | null>(null);
  const [floorTheme, setFloorTheme] = useState("teal");
  const [wallTheme, setWallTheme] = useState("mint");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeQuestId, setActiveQuestId] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [levelUp, setLevelUp] = useState<{ level: number; title: string } | null>(null);
  const [bootError, setBootError] = useState(false);
  const [bootNonce, setBootNonce] = useState(0);

  const bootRef = useRef(false);
  const sessionRef = useRef(false);
  const soundInitRef = useRef(false);
  const layoutRoomRef = useRef<string | null>(null);
  const serverLayoutRef = useRef<LabState["layout"] | null>(null);
  const localDirtyRef = useRef(false);
  const appliedSigRef = useRef("");
  const saveTimerRef = useRef<number | null>(null);
  const saveSeqRef = useRef(0);
  const pendingSaveRef = useRef<{ roomId: string; placements: Placement[]; floorTheme: string; wallTheme: string } | null>(null);
  const effectiveRoomRef = useRef("main");
  const miniAuthTriedRef = useRef(false);

  // The game is a standalone, bright "day lab" experience. While it is mounted
  // the site's dark theme flag is parked so every panel keeps the same palette.
  useEffect(() => {
    // GENOVA LAB is a dark neon-biolab experience. Keep the site's dark flag
    // on while mounted so portalled dialogs (toasts, quests) share the palette.
    const root = document.documentElement;
    const hadDark = root.classList.contains("dark");
    root.classList.add("dark");
    return () => {
      if (!hadDark) root.classList.remove("dark");
    };
  }, []);

  // Opening /genova-lab from the Telegram/Bale bot passes initData — sign in
  // automatically so bot users land straight inside their lab.
  useEffect(() => {
    if (embedded || miniAuthTriedRef.current || isAuthenticated || authLoading) return;
    const initData = getMiniAppInitData();
    if (!initData || !initData.includes("hash=")) return;
    miniAuthTriedRef.current = true;
    const platform = getPlatform();
    const providerId = platform.name === "bale" ? "bale_miniapp" : "telegram_miniapp";
    signIn(providerId, { initData } as never).catch(() => {
      miniAuthTriedRef.current = false;
    });
  }, [embedded, isAuthenticated, authLoading, signIn]);

  // Bootstrap a new player profile once.
  useEffect(() => {
    if (!canQuery || !rawState || rawState.hasPlayer !== false || bootRef.current) return;
    bootRef.current = true;
    setBootError(false);
    bootstrap({})
      .catch((error) => {
        bootRef.current = false;
        setBootError(true);
        toast.error(error instanceof Error ? error.message : "راه‌اندازی آزمایشگاه انجام نشد.");
      });
  }, [canQuery, rawState, bootstrap, bootNonce]);

  // Daily session heartbeat.
  useEffect(() => {
    if (state && !sessionRef.current) {
      sessionRef.current = true;
      recordSession({}).catch(() => {});
    }
  }, [state, recordSession]);

  // Load saved sound preference once.
  useEffect(() => {
    if (state && !soundInitRef.current) {
      soundInitRef.current = true;
      setSoundOn(state.player.soundEnabled);
    }
  }, [state]);

  // Keep the requested room id aligned with the persisted active room.
  useEffect(() => {
    if (state && roomId === null) setRoomId(state.layout.roomId);
  }, [state, roomId]);

  const applyServerLayout = (layout: LabState["layout"]) => {
    setPlacements(layout.placements);
    setFloorTheme(layout.floorTheme);
    setWallTheme(layout.wallTheme);
  };

  // Sync server layout into local editable state.
  useEffect(() => {
    const layout = state?.layout;
    if (!layout) return;
    serverLayoutRef.current = layout;
    effectiveRoomRef.current = layout.roomId;
    if (layoutRoomRef.current !== layout.roomId) {
      layoutRoomRef.current = layout.roomId;
      localDirtyRef.current = false;
      appliedSigRef.current = JSON.stringify(layout);
      applyServerLayout(layout);
      setSelectedId(null);
      return;
    }
    if (!localDirtyRef.current) {
      const sig = JSON.stringify(layout);
      if (appliedSigRef.current !== sig) {
        appliedSigRef.current = sig;
        applyServerLayout(layout);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.layout]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const effectiveRoom = state?.layout.roomId ?? "main";
  const roomMeta = state?.rooms.find((r) => r.id === effectiveRoom) ?? state?.rooms[0];
  const currentPlacements = placements ?? state?.layout.placements ?? [];
  const selectedPlacement = currentPlacements.find((p) => p.id === selectedId) ?? null;
  const selectedItem = selectedPlacement ? state?.items.find((i) => i.id === selectedPlacement.itemId) ?? null : null;
  const activeQuest = state?.quests.find((q) => q.id === activeQuestId) ?? null;

  const scheduleSave = (nextPlacements: Placement[], nextFloor: string, nextWall: string) => {
    if (!state) return;
    localDirtyRef.current = true;
    pendingSaveRef.current = {
      roomId: effectiveRoomRef.current,
      placements: nextPlacements,
      floorTheme: nextFloor,
      wallTheme: nextWall,
    };
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      const payload = pendingSaveRef.current;
      if (!payload) return;
      const seq = ++saveSeqRef.current;
      try {
        await saveLayout(payload);
        if (seq === saveSeqRef.current) localDirtyRef.current = false;
      } catch (error) {
        if (seq === saveSeqRef.current) {
          localDirtyRef.current = false;
          const server = serverLayoutRef.current;
          if (server) applyServerLayout(server);
          toast.error(error instanceof Error ? error.message : "ذخیرهٔ چیدمان انجام نشد.");
        }
      }
    }, 140);
  };

  const handleSelectRoom = async (nextRoom: string) => {
    if (!state || nextRoom === effectiveRoom) return;
    const room = state.rooms.find((r) => r.id === nextRoom);
    if (!room?.unlocked) {
      toast.error("این اتاق هنوز باز نشده است.");
      return;
    }
    playUiSound("click", soundOn);
    try {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      await selectRoomMutation({ roomId: nextRoom });
      localDirtyRef.current = false;
      layoutRoomRef.current = null;
      setRoomId(nextRoom);
      setSelectedId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ورود به اتاق انجام نشد.");
    }
  };

  const handleMove = (id: string, x: number, y: number) => {
    if (!placements && !state) return;
    const list = currentPlacements;
    const target = list.find((p) => p.id === id);
    if (!target) return;
    if (list.some((p) => p.id !== id && p.x === x && p.y === y)) {
      toast.error("این خانه اشغال است؛ خانهٔ خالی انتخاب کن.");
      playUiSound("error", soundOn);
      return;
    }
    const next = list.map((p) => (p.id === id ? { ...p, x, y } : p));
    setPlacements(next);
    playUiSound("place", soundOn);
    scheduleSave(next, floorTheme, wallTheme);
  };

  const handleRotate = (id: string) => {
    const list = currentPlacements;
    const next = list.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p));
    setPlacements(next);
    playUiSound("click", soundOn);
    scheduleSave(next, floorTheme, wallTheme);
  };

  const handleRemove = (id: string) => {
    const list = currentPlacements;
    const next = list.filter((p) => p.id !== id);
    setPlacements(next);
    setSelectedId(null);
    playUiSound("click", soundOn);
    scheduleSave(next, floorTheme, wallTheme);
    toast("قطعه از آزمایشگاه برداشته شد و به کوله‌پشتی برگشت.");
  };

  const handleQuickPlace = (item: LabItem) => {
    if (!state) return;
    const list = currentPlacements;
    if (list.length >= state.player.labSlots) {
      toast.error(`ظرفیت چیدمان این آزمایشگاه ${faNum(state.player.labSlots)} قطعه است. آزمایشگاه را توسعه بده.`);
      playUiSound("error", soundOn);
      return;
    }
    const free = item.owned - item.placed;
    if (free <= 0) {
      toast.error("همهٔ نسخه‌های این تجهیز الان در آزمایشگاه‌ها چیده شده‌اند.");
      return;
    }
    let cell: { x: number; y: number } | null = null;
    for (let gy = 0; gy < 6 && !cell; gy++) {
      for (let gx = 0; gx < 8 && !cell; gx++) {
        if (!list.some((p) => p.x === gx && p.y === gy)) cell = { x: gx, y: gy };
      }
    }
    if (!cell) {
      toast.error("خانهٔ خالی در این اتاق نیست.");
      return;
    }
    const newPlacement: Placement = {
      id: `${item.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      itemId: item.id,
      x: cell.x,
      y: cell.y,
      rotation: 0,
    };
    const next = [...list, newPlacement];
    setPlacements(next);
    setSelectedId(newPlacement.id);
    setTab("lab");
    playUiSound("place", soundOn);
    scheduleSave(next, floorTheme, wallTheme);
    toast.success(`${item.name} در آزمایشگاه چیده شد. می‌توانی آن را بکشی و جابه‌جا کنی.`);
  };

  const handleThemeChange = (kind: "floor" | "wall", value: string) => {
    const nextFloor = kind === "floor" ? value : floorTheme;
    const nextWall = kind === "wall" ? value : wallTheme;
    if (kind === "floor") setFloorTheme(value);
    else setWallTheme(value);
    playUiSound("click", soundOn);
    scheduleSave(currentPlacements, nextFloor, nextWall);
  };

  const handleBuy = async (item: LabItem) => {
    if (busyItemId) return;
    setBusyItemId(item.id);
    try {
      await purchaseItem({ itemId: item.id, requestId: makeRequestId() });
      playUiSound("reward", soundOn);
      toast.success(`${item.name} خریداری شد و به کوله‌پشتی اضافه شد.`);
    } catch (error) {
      playUiSound("error", soundOn);
      toast.error(error instanceof Error ? error.message : "خرید انجام نشد.");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleUpgrade = async () => {
    if (upgrading) return;
    setUpgrading(true);
    try {
      const result = (await upgradeLab({ requestId: makeRequestId() })) as {
        labLevel: number;
        labSlots: number;
        coins: number;
        unlockedRooms: string[];
        duplicate?: boolean;
      };
      playUiSound("levelup", soundOn);
      toast.success(
        result.unlockedRooms.length
          ? `آزمایشگاه به سطح ${faNum(result.labLevel)} رسید و ${result.unlockedRooms.join("، ")} باز شد.`
          : `آزمایشگاه به سطح ${faNum(result.labLevel)} رسید؛ ظرفیت چیدمان ${faNum(result.labSlots)} قطعه شد.`,
      );
    } catch (error) {
      playUiSound("error", soundOn);
      toast.error(error instanceof Error ? error.message : "توسعهٔ آزمایشگاه انجام نشد.");
    } finally {
      setUpgrading(false);
    }
  };

  const handleSubmitAnswer = async (quest: LabQuest, stepIndex: number, answer: string): Promise<SubmitResult> => {
    try {
      const result = (await submitQuestAnswer({
        questId: quest.id,
        stepIndex,
        answer,
        requestId: makeRequestId(),
      })) as SubmitResult;
      if (result.done) {
        playUiSound("reward", result.rewards.levelUp ? false : soundOn);
        if (result.rewards.levelUp) {
          playUiSound("levelup", soundOn);
          setLevelUp({ level: result.rewards.newLevel, title: result.rewards.newTitle });
        }
        toast.success(`مأموریت «${quest.title}» کامل شد: +${faNum(result.rewards.xp)} XP و +${faNum(result.rewards.coins)} سکه`);
      } else if (result.correct) {
        playUiSound("success", soundOn);
      } else {
        playUiSound("error", soundOn);
      }
      return result;
    } catch (error) {
      playUiSound("error", soundOn);
      toast.error(error instanceof Error ? error.message : "ثبت پاسخ انجام نشد.");
      throw error;
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    playUiSound("click", next);
    setSoundMutation({ enabled: next }).catch(() => {});
  };

  const openNotifications = () => {
    setNotifOpen(true);
    if (state && state.unreadCount > 0) markRead({}).catch(() => {});
  };

  const slotsUsed = currentPlacements.length;
  const returnTo = embedded ? "%2Fmini" : "%2Fgenova-lab";

  /* ───────────────────────── guards ───────────────────────── */

  if (enabled === undefined) return <LoadingScreen label="GENOVA LAB" embedded={embedded} fill={fill} />;
  if (enabled === false) return <GameDisabled variant="lab" embedded={embedded} onBack={onExit} />;
  if (authLoading) return <LoadingScreen label="GENOVA LAB" embedded={embedded} fill={fill} />;

  /* ───────────────────────── unauthenticated landing ───────────────────────── */

  if (!isAuthenticated || (rawState && rawState.authenticated === false)) {
    return (
      <div
        className={cn(
          "gl-app dark relative isolate overflow-hidden bg-[#050f0d] text-white",
          embedded ? "min-h-[520px] rounded-3xl border border-white/10" : "min-h-dvh",
        )}
      >
        <GlowBackdrop />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-amber-300/50 to-transparent" />

        {!embedded && (
          <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-300 via-teal-500 to-emerald-700 text-[#03211b] shadow-[0_10px_30px_-8px_rgba(45,212,191,0.7)]">
                <FlaskConical className="size-5" />
                <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/30" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-black tracking-wide">GENOVA LAB</p>
                <p className="hidden font-mono text-[9px] text-teal-200/60 sm:block" dir="ltr">Build Your Lab. Discover Science.</p>
              </div>
            </div>
            <Link
              to="/"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-[10px] font-semibold text-white/85 backdrop-blur transition-colors hover:border-white/20 hover:bg-white/10 sm:px-3.5 sm:text-[11px]"
            >
              <Home className="size-3.5 text-amber-300" />
              بازگشت به سایت ژنوا
            </Link>
          </header>
        )}

        <section className="relative z-10 mx-auto grid max-w-7xl gap-8 px-4 pb-12 pt-4 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pb-16 lg:pt-10">
          <div>
            <Badge className="rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-amber-200 backdrop-blur">
              <Gamepad2 className="ml-1.5 size-3.5" /> بازی رسمی ژنوا · GENOVA LAB
            </Badge>
            <h1 className="mt-5 text-4xl font-black leading-[1.15] sm:text-5xl lg:text-6xl">
              آزمایشگاهت را بساز،
              <span className="mt-1 block bg-gradient-to-l from-amber-200 via-amber-400 to-orange-400 bg-clip-text text-transparent">
                علم را کشف کن.
              </span>
            </h1>
            <p className="mt-3 font-mono text-xs font-semibold tracking-wide text-teal-200/80" dir="ltr">
              GENOVA LAB — Build Your Lab. Discover Science.
            </p>
            <p className="mt-4 max-w-xl text-sm leading-8 text-white/70 sm:text-[15px]">
              وارد آزمایشگاه خودت شو؛ تجهیزات واقعی را بچین و جابه‌جا کن، در «شیفت سریع» علمی رقابت کن،
              مأموریت‌ها را حل کن، نمونه‌ها را کشف کن و آزمایشگاهت را گام‌به‌گام به یک مرکز پژوهشی کامل تبدیل کن.
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {[
                { icon: Zap, text: "شیفت سریع: ۶ سؤال، ۱۲ ثانیه برای هر سؤال، کمبو و جایزه" },
                { icon: FlaskConical, text: "آزمایشگاه ایزومتریک تعاملی با ۲۳ تجهیز واقعی" },
                { icon: ClipboardList, text: "مأموریت‌های روزانه، هفتگی و علمی" },
                { icon: Dna, text: "۱۲ نمونهٔ علمی برای کشف و مجموعه" },
              ].map((f) => (
                <div key={f.text} className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 backdrop-blur">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400/25 to-emerald-500/10 text-teal-300">
                    <f.icon className="size-4" />
                  </span>
                  <span className="text-xs leading-5 text-white/75">{f.text}</span>
                </div>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="group h-12 rounded-full border border-amber-200/40 bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 px-7 text-[#201403] shadow-[0_16px_40px_-12px_rgba(251,191,36,0.65)] hover:from-amber-200 hover:to-orange-300">
                <Link to={`/auth?returnTo=${returnTo}`}>
                  <LogIn className="ml-2 size-4" />
                  ورود و شروع بازی
                </Link>
              </Button>
              {!embedded && (
                <Button asChild size="lg" variant="outline" className="h-12 rounded-full border-white/15 bg-white/[0.05] px-7 text-white hover:border-teal-300/40 hover:bg-teal-400/10 hover:text-white">
                  <a href="#game-about">
                    <Info className="ml-2 size-4" />
                    دربارهٔ بازی
                  </a>
                </Button>
              )}
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-[11px] text-white/50">
              <ShieldCheck className="size-3.5 text-emerald-300" />
              پیشرفت تو با حساب ژنوا ذخیره می‌شود و پاداش‌ها سمت سرور بررسی می‌شوند.
            </p>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[38px] bg-gradient-to-br from-teal-400/20 via-transparent to-amber-400/15 blur-2xl" />
            <div className="relative rounded-[32px] border border-white/10 bg-gradient-to-b from-white/[0.09] to-white/[0.02] p-1.5 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]">
              <div className="relative overflow-hidden rounded-[26px]">
                <LabCanvas
                  placements={DEMO_PLACEMENTS}
                  items={DEMO_ITEMS}
                  selectedId={null}
                  readOnly
                  floorTheme="teal"
                  wallTheme="mint"
                  roomAccent="#2dd4bf"
                  className="relative h-[300px] w-full sm:h-[400px]"
                />
                <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-white/20 bg-[#06130f]/75 px-3 py-1.5 text-[10px] font-bold text-teal-100 backdrop-blur">
                  <span className="size-1.5 animate-pulse rounded-full bg-emerald-300" />
                  پیش‌نمایش زندهٔ آزمایشگاه
                </div>
                <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-2xl border border-amber-300/25 bg-[#06130f]/80 px-3 py-2 backdrop-blur">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-[#241503]">
                    <Zap className="size-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-black text-amber-200">شیفت سریع</p>
                    <p className="text-[9px] text-white/55">سرگرمی + یادگیری</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative mt-3 grid grid-cols-3 gap-2 text-center text-[10px]">
              {[
                ["۶ سؤال", "هر شیفت سریع"],
                ["۲۳ تجهیز", "با آرت واقعی"],
                ["ذخیره", "خودکار روی سرور"],
              ].map(([a, b]) => (
                <div key={a} className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-2 py-2.5 backdrop-blur">
                  <p className="text-xs font-black text-white">{a}</p>
                  <p className="mt-0.5 text-white/50">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {!embedded && (
          <section id="game-about" className="relative z-10 mx-auto max-w-7xl scroll-mt-24 px-4 pb-16 sm:px-6">
            <div className="rounded-[32px] border border-white/[0.08] bg-white/[0.035] p-6 backdrop-blur sm:p-8">
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-bold text-amber-300">یک بازی مستقل در اکوسیستم ژنوا</p>
                <h2 className="mt-1.5 text-2xl font-black text-white sm:text-3xl">آزمایشگاهت را بساز. علم را کشف کن.</h2>
                <p className="mt-3 text-sm leading-7 text-white/55">
                  GENOVA LAB یک بازی است؛ نه دورهٔ آنلاین و نه آزمایشگاه مجازی. اینجا سرگرم می‌شوی و در همین حال
                  مفاهیم علوم زیستی را تمرین می‌کنی.
                </p>
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { icon: Zap, title: "شیفت سریع", desc: "شش سؤال، ۱۲ ثانیه برای هر سؤال. کمبو بساز و مثل یک بازی واقعی هیجان داشته باش.", tone: "from-amber-300/25 to-orange-500/10 text-amber-300" },
                  { icon: FlaskConical, title: "آزمایشگاه را بساز", desc: "تجهیزات را بخر، در اتاق‌های آزمایشگاه بچین، جابه‌جا کن و بچرخان.", tone: "from-teal-300/25 to-emerald-500/10 text-teal-300" },
                  { icon: ClipboardList, title: "مأموریت‌های علمی", desc: "پرسش مفهومی، شناسایی نمونه و تجهیز، تحلیل تصویر و مرتب‌سازی مراحل آزمایش.", tone: "from-sky-300/25 to-blue-500/10 text-sky-300" },
                  { icon: TrendingUp, title: "رشد و توسعه", desc: "سطح بگیر، مهارت‌ها را بالا ببر، آزمایشگاه را توسعه بده و اتاق‌های تخصصی را باز کن.", tone: "from-fuchsia-300/25 to-purple-500/10 text-fuchsia-300" },
                ].map((f) => (
                  <div key={f.title} className="rounded-3xl border border-white/[0.07] bg-[#07130f]/60 p-4">
                    <span className={cn("flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br", f.tone)}>
                      <f.icon className="size-5" />
                    </span>
                    <h3 className="mt-3 text-sm font-black text-white">{f.title}</h3>
                    <p className="mt-1.5 text-[11px] leading-6 text-white/55">{f.desc}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
                <Button asChild size="lg" className="h-12 rounded-full border border-amber-200/40 bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 px-8 text-[#201403] shadow-[0_16px_40px_-12px_rgba(251,191,36,0.6)] hover:from-amber-200 hover:to-orange-300">
                  <Link to={`/auth?returnTo=${returnTo}`}>
                    <PlayCircle className="ml-2 size-4" />
                    ساخت آزمایشگاه من
                  </Link>
                </Button>
              </div>
              <p className="mx-auto mt-6 max-w-3xl text-center text-[11px] leading-6 text-white/35">
                توجه: GENOVA LAB یک بازی آموزشی است. مفاهیم علمی آن برای یادگیری ارائه می‌شود و جایگزین آموزش عملی آزمایشگاه، پروتکل واقعی یا مشاورهٔ تخصصی نیست.
              </p>
            </div>
          </section>
        )}
      </div>
    );
  }

  if (rawState === undefined) return <LoadingScreen label="در حال دریافت اطلاعات آزمایشگاه" embedded={embedded} fill={fill} />;

  if (!state) {
    return (
      <div
        className={cn(
          "gl-app dark flex flex-col items-center justify-center gap-3 bg-[#06120f] px-4 text-center text-white",
          embedded ? "min-h-[420px] rounded-3xl border border-white/10" : "min-h-dvh",
        )}
      >
        <span className="relative flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-300 via-teal-500 to-emerald-700 text-[#04201a] shadow-[0_18px_45px_-12px_rgba(45,212,191,0.65)]">
          <FlaskConical className="size-8 animate-pulse" />
        </span>
        <p className="text-sm font-black">در حال ساخت آزمایشگاه اولیه…</p>
        {bootError ? (
          <>
            <p className="text-xs text-rose-300">ساخت آزمایشگاه انجام نشد. دوباره تلاش کن.</p>
            <Button size="sm" className="rounded-full bg-amber-300 text-[#201403] hover:bg-amber-200" onClick={() => setBootNonce((n) => n + 1)}>تلاش دوباره</Button>
          </>
        ) : (
          <p className="text-xs text-white/45">چند لحظه صبر کن…</p>
        )}
      </div>
    );
  }

  const player = state.player;
  const xpPercent = Math.min(100, Math.round((player.xp / Math.max(1, player.xpNeeded)) * 100));
  const activeTab: NavTab = tab === "more" && morePage === "admin" && !isAdmin ? "more" : tab;
  const resolvedMorePage: MorePage = morePage === "admin" && !isAdmin ? "hub" : morePage;
  const openQuests = state.quests.filter((q) => q.unlocked && !q.completed).length;
  const discoveredSpecimens = state.specimens.filter((s) => s.discovered).length;

  const scrollTop = () => mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  const goTab = (next: NavTab) => {
    if (next === "more" && tab === "more") setMorePage("hub");
    setTab(next);
    playUiSound("click", soundOn);
    scrollTop();
  };
  const openMore = (page: MorePage) => {
    setMorePage(page);
    setTab("more");
    playUiSound("click", soundOn);
    scrollTop();
  };

  const questGroups: { id: string; label: string; hint: string; period: LabQuest["period"]; icon: typeof Zap; tone: string }[] = [
    { id: "daily", label: "مأموریت‌های روزانه", hint: "هر روز از نو فعال می‌شوند", period: "daily", icon: Zap, tone: "from-amber-300 to-orange-500" },
    { id: "weekly", label: "مأموریت هفتگی", hint: "هر هفته یک بار", period: "weekly", icon: Trophy, tone: "from-fuchsia-300 to-purple-500" },
    { id: "once", label: "مأموریت‌های علمی", hint: "مسیر یادگیری یک‌بار برای همیشه", period: "once", icon: BrainCircuit, tone: "from-teal-300 to-emerald-500" },
  ];

  const GL_CARD = "rounded-[26px] border border-white/[0.08] bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl";

  const playerCard = (
    <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#081815]/85 p-3.5 shadow-[0_24px_55px_-28px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
      <div className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-teal-400/20 blur-[70px]" />
      <div className="pointer-events-none absolute -bottom-20 -left-12 size-44 rounded-full bg-amber-400/15 blur-[70px]" />
      <div className="relative flex items-center gap-3">
        <div className="relative shrink-0">
          <div className="flex size-[62px] items-center justify-center rounded-[22px] border border-amber-200/40 bg-gradient-to-br from-amber-200 via-amber-400 to-orange-600 text-[#1d1203] shadow-[0_12px_30px_-8px_rgba(251,191,36,0.7)]">
            <div className="text-center leading-none">
              <p className="text-[9px] font-bold opacity-70">سطح</p>
              <p className="text-[26px] font-black">{faNum(player.level)}</p>
            </div>
          </div>
          <span className="absolute -bottom-1.5 -left-1.5 flex size-6 items-center justify-center rounded-full border-2 border-[#081815] bg-gradient-to-br from-teal-300 to-emerald-500 text-[#04201a]">
            <Sparkles className="size-3" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[15px] font-black text-white">{player.displayName}</p>
            <span className="shrink-0 rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 text-[9px] font-bold text-amber-200">{player.title.fa}</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="absolute inset-y-0 right-0 rounded-full bg-gradient-to-l from-teal-300 to-emerald-400 shadow-[0_0_12px_rgba(45,212,191,0.6)]" style={{ width: `${xpPercent}%` }} />
            </div>
            <span className="shrink-0 text-[9px] font-bold text-white/55" dir="ltr">{faNum(player.xp)} / {faNum(player.xpNeeded)}</span>
          </div>
          <p className="mt-1.5 text-[10px] text-white/40">مجموع تجربه: {faNum(player.totalXp)} XP · {player.title.fa}</p>
        </div>
      </div>
      <div className="relative mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          { label: "سکه", value: faNum(player.coins), icon: Coins, tone: "text-amber-300", glow: "from-amber-400/15" },
          { label: "سطح آزمایشگاه", value: `${faNum(player.labLevel)}/${faNum(player.maxLabLevel)}`, icon: TrendingUp, tone: "text-teal-300", glow: "from-teal-400/15" },
          { label: "چیدمان", value: `${faNum(slotsUsed)}/${faNum(player.labSlots)}`, icon: Layers, tone: "text-sky-300", glow: "from-sky-400/15" },
        ].map((s) => (
          <div key={s.label} className={cn("relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-b to-transparent px-2 py-2", s.glow)}>
            <s.icon className={cn("mx-auto size-4", s.tone)} />
            <p className="mt-1 text-[13px] font-black leading-4 text-white">{s.value}</p>
            <p className="mt-0.5 text-[8px] text-white/45">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const moreCards = [
    {
      id: "upgrade" as MorePage,
      title: "توسعهٔ آزمایشگاه",
      desc: "اتاق‌های تخصصی و ظرفیت چیدمان بیشتر",
      icon: TrendingUp,
      gradient: "from-amber-300/30 via-orange-500/15 to-[#2a1a05]/60",
      iconBg: "from-amber-200 to-orange-500 text-[#241503]",
      statLabel: "سطح آزمایشگاه",
      stat: `${faNum(player.labLevel)} از ${faNum(player.maxLabLevel)}`,
    },
    {
      id: "collection" as MorePage,
      title: "مجموعهٔ نمونه‌ها",
      desc: "نمونه‌های علمی کشف‌شده و دستاوردها",
      icon: Dna,
      gradient: "from-teal-300/30 via-emerald-500/15 to-[#05201b]/60",
      iconBg: "from-teal-200 to-emerald-500 text-[#04201a]",
      statLabel: "کشف‌شده",
      stat: `${faNum(discoveredSpecimens)} از ${faNum(state.specimens.length)}`,
    },
    {
      id: "skills" as MorePage,
      title: "مهارت‌های علمی",
      desc: "مسیر یادگیری و سطح هر مهارت",
      icon: BrainCircuit,
      gradient: "from-sky-300/25 via-blue-500/15 to-[#07182b]/60",
      iconBg: "from-sky-200 to-blue-500 text-[#04162a]",
      statLabel: "مهارت‌ها",
      stat: `${faNum(state.skills.length)} حوزه`,
    },
    {
      id: "leaderboard" as MorePage,
      title: "رتبه‌بندی پژوهشگران",
      desc: "۲۰ دانشمند برتر آزمایشگاه",
      icon: Trophy,
      gradient: "from-fuchsia-300/25 via-purple-500/15 to-[#1d0a2b]/60",
      iconBg: "from-fuchsia-200 to-purple-500 text-[#210a2c]",
      statLabel: "مجموع تجربه تو",
      stat: `${faNum(player.totalXp)} XP`,
    },
  ];

  const moreTitles: Record<Exclude<MorePage, "hub">, { title: string; desc: string; icon: typeof TrendingUp }> = {
    upgrade: { title: "توسعهٔ آزمایشگاه", desc: "آزمایشگاه را ارتقا بده و اتاق‌های تازه باز کن", icon: TrendingUp },
    collection: { title: "مجموعهٔ نمونه‌ها", desc: "نمونه‌های کشف‌شده و دستاوردهای علمی", icon: Dna },
    skills: { title: "مهارت‌های علمی", desc: "سطح مهارت‌های تو در هر حوزه", icon: BrainCircuit },
    leaderboard: { title: "رتبه‌بندی پژوهشگران", desc: "جدول ۲۰ دانشمند برتر GENOVA LAB", icon: Trophy },
    admin: { title: "مدیریت آزمایشگاه", desc: "آمار، اقتصاد و تنظیمات پیشرفت", icon: ShieldCheck },
  };

  const navItems: { id: NavTab; label: string; icon: typeof FlaskConical; badge?: number; tag?: string }[] = [
    { id: "lab", label: "آزمایشگاه", icon: FlaskConical },
    { id: "shift", label: "شیفت سریع", icon: Zap, tag: "سریع" },
    { id: "quests", label: "مأموریت‌ها", icon: ClipboardList, badge: openQuests },
    { id: "inventory", label: "کوله‌پشتی", icon: ShoppingBag },
    { id: "more", label: "بیشتر", icon: MoreHorizontal },
  ];

  return (
    <div
      className={cn(
        "gl-app dark relative isolate flex flex-col overflow-hidden bg-[#06110f] text-white",
        embedded
          ? fill
            ? "h-full min-h-0 rounded-none border-0"
            : "h-[calc(100dvh-9.5rem)] min-h-[560px] rounded-3xl border border-white/10 shadow-2xl"
          : "h-dvh",
      )}
    >
      <GlowBackdrop />

      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <header className="relative z-30 flex shrink-0 items-center gap-2 border-b border-white/[0.07] bg-[#061310]/80 px-3 py-2.5 backdrop-blur-xl sm:px-5">
        {embedded ? (
          onExit ? (
            <button
              type="button"
              onClick={onExit}
              className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="بازگشت"
            >
              <ArrowLeft className="size-4" />
            </button>
          ) : null
        ) : (
          <Link
            to="/"
            className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-white/70 transition-colors hover:bg-white/10 hover:text-amber-200"
            title="بازگشت به سایت ژنوا"
            aria-label="بازگشت به سایت ژنوا"
          >
            <Home className="size-4" />
          </Link>
        )}

        <span className="relative hidden size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-300 via-teal-500 to-emerald-700 text-[#03211b] shadow-[0_8px_22px_-6px_rgba(45,212,191,0.7)] sm:flex">
          <FlaskConical className="size-4" />
          <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/30" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-black leading-4 tracking-wide sm:text-sm">GENOVA LAB</p>
          <p className="truncate text-[10px] leading-4 text-white/45">
            {roomMeta?.name ?? "آزمایشگاه اصلی"} · سطح {faNum(player.level)} · {player.title.fa}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-gradient-to-l from-amber-400/15 to-amber-400/5 px-2.5 py-1.5 text-[11px] font-black text-amber-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <Coins className="size-3.5 text-amber-300" />
            {faNum(player.coins)}
          </span>
          <span className="hidden items-center gap-1.5 rounded-full border border-teal-300/20 bg-teal-400/10 px-2.5 py-1.5 text-[11px] font-bold text-teal-200 md:inline-flex">
            <TrendingUp className="size-3.5" />
            آزمایشگاه {faNum(player.labLevel)}
          </span>
          <button
            type="button"
            onClick={toggleSound}
            className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/65 transition-colors hover:bg-white/10 hover:text-white"
            title={soundOn ? "صدای بازی روشن است" : "صدای بازی خاموش است"}
            aria-label={soundOn ? "خاموش کردن صدا" : "روشن کردن صدا"}
          >
            {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          </button>
          <button
            type="button"
            onClick={openNotifications}
            className="relative flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/65 transition-colors hover:bg-white/10 hover:text-white"
            title="اعلان‌ها"
            aria-label="اعلان‌ها"
          >
            <Bell className="size-4" />
            {state.unreadCount > 0 && (
              <span className="absolute -left-1 -top-1 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white ring-2 ring-[#06110f]">
                {faNum(Math.min(9, state.unreadCount))}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* ── Scrollable content ──────────────────────────────────────────── */}
      <main ref={mainRef} className="gl-scrollbar relative z-10 flex-1 overflow-y-auto overflow-x-hidden">
        <div
          className={cn(
            "mx-auto w-full px-3 pb-40 pt-3 sm:px-5 sm:pt-4",
            activeTab === "lab" ? "max-w-[1440px]" : "max-w-4xl",
          )}
        >
          {/* ── Lab tab ─────────────────────────────────────────────── */}
          {activeTab === "lab" && (
            <div className="space-y-3">
              <div className="xl:hidden">{playerCard}</div>
              <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_384px]">
                <section className="min-w-0 space-y-3">
                  <div className="relative rounded-[30px] border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-1.5 shadow-[0_34px_70px_-36px_rgba(0,0,0,0.95)]">
                    <div className="relative overflow-hidden rounded-[24px]">
                      <LabCanvas
                        placements={currentPlacements}
                        items={state.items}
                        selectedId={selectedId}
                        onSelect={(id) => setSelectedId(id)}
                        onMove={handleMove}
                        floorTheme={floorTheme}
                        wallTheme={wallTheme}
                        roomAccent={roomMeta?.accent ?? "#0d9488"}
                        className="relative h-[312px] w-full sm:h-[440px] xl:h-[556px]"
                      />

                      <div className="pointer-events-none absolute right-3 top-3 flex flex-wrap items-center gap-1.5">
                        <span className="flex items-center gap-1.5 rounded-full border border-white/20 bg-[#06130f]/80 px-3 py-1.5 text-[11px] font-black text-white shadow-lg backdrop-blur-md">
                          <span className="size-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]" />
                          {roomMeta?.name ?? "آزمایشگاه اصلی"}
                        </span>
                        <span className="rounded-full border border-white/15 bg-[#06130f]/70 px-3 py-1.5 text-[10px] font-bold text-white/70 shadow-lg backdrop-blur-md">
                          {faNum(slotsUsed)} از {faNum(player.labSlots)} قطعه
                        </span>
                      </div>
                      <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/15 bg-[#06130f]/70 px-3 py-1.5 font-mono text-[9px] font-semibold tracking-wider text-teal-100/80 shadow-lg backdrop-blur-md" dir="ltr">
                        {roomMeta?.enName ?? "Main Laboratory"}
                      </div>

                      {selectedPlacement && selectedItem && (
                        <div className="absolute bottom-3 left-1/2 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-[22px] border border-amber-300/25 bg-[#071511]/92 px-3 py-2 text-white shadow-[0_20px_45px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl">
                          <EquipmentThumb draw={selectedItem.draw} className="hidden size-11 sm:block" />
                          <div className="min-w-0 text-right">
                            <p className="truncate text-xs font-black">{selectedItem.name}</p>
                            <p className="text-[10px] text-white/45">چرخش: {faNum(selectedPlacement.rotation)}° · برای جابه‌جایی بکش</p>
                          </div>
                          <button
                            type="button"
                            className="flex h-8 items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-3 text-[11px] font-bold text-white/85 transition-colors hover:bg-white/10"
                            onClick={() => handleRotate(selectedPlacement.id)}
                          >
                            <RotateCw className="size-3.5" /> چرخش ۹۰°
                          </button>
                          <button
                            type="button"
                            className="flex h-8 items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 text-[11px] font-bold text-rose-200 transition-colors hover:bg-rose-500/25"
                            onClick={() => handleRemove(selectedPlacement.id)}
                          >
                            <Trash2 className="size-3.5" /> برداشتن
                          </button>
                        </div>
                      )}

                      {!selectedPlacement && (
                        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-[#06130f]/78 px-3.5 py-1.5 text-center text-[10px] font-semibold text-white/70 shadow-lg backdrop-blur-md sm:text-[11px]">
                          روی تجهیز بزن تا انتخاب شود · با کشیدن جابه‌جا کن
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => goTab("shift")}
                      className="group relative flex items-center gap-3 overflow-hidden rounded-[24px] border border-amber-300/25 bg-gradient-to-l from-amber-400/20 via-orange-500/10 to-white/[0.02] p-3 text-right transition-transform active:scale-[0.99]"
                    >
                      <span className="pointer-events-none absolute -left-8 -top-10 size-28 rounded-full bg-amber-400/20 blur-2xl" />
                      <span className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-[#241503] shadow-[0_10px_24px_-8px_rgba(251,191,36,0.75)]">
                        <Zap className="size-5" />
                      </span>
                      <span className="relative min-w-0 flex-1">
                        <span className="block text-[13px] font-black text-amber-100">شیفت سریع علمی</span>
                        <span className="mt-0.5 block text-[10px] leading-4 text-white/50">۶ سؤال · ۱۲ ثانیه · کمبو و جایزه</span>
                      </span>
                      <ArrowLeft className="relative size-4 shrink-0 text-amber-200/80 transition-transform group-hover:-translate-x-1" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openMore("upgrade")}
                      className="group relative flex items-center gap-3 overflow-hidden rounded-[24px] border border-teal-300/20 bg-gradient-to-l from-teal-400/15 via-emerald-500/[0.07] to-white/[0.02] p-3 text-right transition-transform active:scale-[0.99]"
                    >
                      <span className="pointer-events-none absolute -left-8 -top-10 size-28 rounded-full bg-teal-400/20 blur-2xl" />
                      <span className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-200 via-teal-400 to-emerald-600 text-[#04201a] shadow-[0_10px_24px_-8px_rgba(45,212,191,0.7)]">
                        <TrendingUp className="size-5" />
                      </span>
                      <span className="relative min-w-0 flex-1">
                        <span className="block text-[13px] font-black text-teal-100">توسعهٔ آزمایشگاه</span>
                        <span className="mt-0.5 block text-[10px] leading-4 text-white/50">سطح {faNum(player.labLevel)} از {faNum(player.maxLabLevel)} · اتاق‌های بیشتر</span>
                      </span>
                      <ArrowLeft className="relative size-4 shrink-0 text-teal-200/80 transition-transform group-hover:-translate-x-1" />
                    </button>
                  </div>

                  <div className="hidden flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-white/40 sm:flex">
                    <span className="flex items-center gap-1.5"><Target className="size-3.5 text-teal-300" /> هدف: ساخت و توسعهٔ آزمایشگاه شخصی و کشف نمونه‌های علمی</span>
                    <span className="flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-emerald-300" /> چیدمان، سکه و پیشرفت روی سرور ذخیره می‌شود</span>
                  </div>
                </section>

                <aside className="gl-scrollbar min-w-0 space-y-3 xl:sticky xl:top-0 xl:max-h-[calc(100dvh-6.5rem)] xl:overflow-y-auto xl:pb-2">
                  <div className="hidden xl:block">{playerCard}</div>

                  <div className={cn(GL_CARD, "p-3.5")}>
                    {selectedItem && selectedPlacement ? (
                      <>
                        <div className="flex items-start gap-3">
                          <div className={cn("relative flex size-[76px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-gradient-to-br from-white/[0.12] to-white/[0.02]", RARITY_META[selectedItem.rarity].chip)}>
                            <span className="pointer-events-none absolute inset-x-3 bottom-2 h-2 rounded-full bg-black/40 blur-md" />
                            <EquipmentThumb draw={selectedItem.draw} className="relative size-[68px]" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-[13px] font-black text-white">{selectedItem.name}</p>
                              <Badge variant="outline" className={cn("rounded-full px-2 py-0 text-[9px] font-bold", RARITY_META[selectedItem.rarity].chip)}>
                                {RARITY_META[selectedItem.rarity].label}
                              </Badge>
                            </div>
                            <p className="mt-0.5 font-mono text-[10px] text-white/40" dir="ltr">{selectedItem.enName}</p>
                            <p className="mt-1.5 text-[11px] leading-5 text-white/60">{selectedItem.description}</p>
                          </div>
                        </div>
                        <div className="mt-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.04] p-2.5 text-[10px] leading-5 text-white/65">
                          <b className="text-amber-200">اهمیت علمی:</b> {selectedItem.scientificRelevance}
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            className="flex h-8 items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-3 text-[11px] font-bold text-white/85 hover:bg-white/10"
                            onClick={() => handleRotate(selectedPlacement.id)}
                          >
                            <RotateCw className="size-3.5" /> چرخش ۹۰°
                          </button>
                          <button
                            type="button"
                            className="flex h-8 items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25"
                            onClick={() => handleRemove(selectedPlacement.id)}
                          >
                            <Trash2 className="size-3.5" /> برداشتن از آزمایشگاه
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="flex items-center gap-2 text-xs font-black text-white">
                          <span className="flex size-7 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300/25 to-orange-500/10 text-amber-300"><Info className="size-4" /></span>
                          راهنمای آزمایشگاه
                        </p>
                        <ul className="mt-2.5 space-y-2 text-[11px] leading-5 text-white/60">
                          <li className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-amber-300" /> روی هر تجهیز بزن تا انتخاب شود؛ سپس با کشیدن آن را به خانهٔ خالی ببر.</li>
                          <li className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-teal-300" /> با دکمهٔ «چرخش ۹۰°» جهت قطعه را عوض کن یا آن را به کوله‌پشتی برگردان.</li>
                          <li className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-sky-300" /> برای عوض‌کردن اتاق یا رنگ کف و دیوار از پایین استفاده کن.</li>
                          <li className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-fuchsia-300" /> هر قطعه فقط یک بار در هر خانه جا می‌گیرد و تعداد قطعات از ظرفیت چیدمان بیشتر نمی‌شود.</li>
                        </ul>
                      </>
                    )}
                  </div>

                  <div className={cn(GL_CARD, "p-3.5")}>
                    <h4 className="mb-2.5 flex items-center gap-2 text-xs font-black text-white">
                      <span className="flex size-7 items-center justify-center rounded-xl bg-gradient-to-br from-teal-300/25 to-emerald-500/10 text-teal-300"><FlaskConical className="size-4" /></span>
                      اتاق‌های آزمایشگاه
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {state.rooms.map((room) => (
                        <button
                          key={room.id}
                          type="button"
                          disabled={!room.unlocked}
                          onClick={() => handleSelectRoom(room.id)}
                          className={cn(
                            "flex items-center gap-2 rounded-2xl border px-2.5 py-2.5 text-right text-[11px] font-bold transition-colors",
                            effectiveRoom === room.id
                              ? "border-amber-300/45 bg-amber-400/10 text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                              : room.unlocked
                                ? "border-white/[0.08] bg-white/[0.03] text-white/65 hover:border-teal-300/40 hover:text-white"
                                : "cursor-not-allowed border-dashed border-white/[0.08] bg-white/[0.015] text-white/30",
                          )}
                        >
                          {room.unlocked ? <FlaskConical className="size-3.5 shrink-0" /> : <Lock className="size-3.5 shrink-0" />}
                          <span className="min-w-0">
                            <span className="block truncate">{room.name}</span>
                            {!room.unlocked && <span className="block text-[9px] font-normal text-white/35">سطح آزمایشگاه {faNum(room.unlockLabLevel)}</span>}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={cn(GL_CARD, "p-3.5")}>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-black text-white"><Palette className="size-3.5 text-amber-300" /> رنگ کف</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {FLOOR_OPTIONS.map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              title={f.label}
                              onClick={() => handleThemeChange("floor", f.id)}
                              className={cn(
                                "size-7 rounded-xl border-2 shadow-md transition-transform hover:scale-110",
                                floorTheme === f.id ? "border-amber-300 ring-2 ring-amber-300/30" : "border-white/20",
                              )}
                              style={{ background: f.color }}
                            />
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-black text-white"><Palette className="size-3.5 text-teal-300" /> رنگ دیوار</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {WALL_OPTIONS.map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              title={w.label}
                              onClick={() => handleThemeChange("wall", w.id)}
                              className={cn(
                                "size-7 rounded-xl border-2 shadow-md transition-transform hover:scale-110",
                                wallTheme === w.id ? "border-amber-300 ring-2 ring-amber-300/30" : "border-white/20",
                              )}
                              style={{ background: w.color }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {player.questsCompleted === 0 && (
                    <button
                      type="button"
                      onClick={() => goTab("quests")}
                      className="flex w-full items-center justify-between gap-2 rounded-[24px] border border-teal-300/25 bg-gradient-to-l from-teal-400/15 to-emerald-500/[0.05] px-3.5 py-3 text-right transition-colors hover:border-teal-300/40"
                    >
                      <span className="flex items-center gap-2 text-[11px] font-bold text-teal-100">
                        <Sparkles className="size-4 text-teal-300" /> از مأموریت «اولین کلنی تو» شروع کن
                      </span>
                      <ArrowLeft className="size-4 text-teal-300" />
                    </button>
                  )}
                </aside>
              </div>
            </div>
          )}

          {/* ── Quick Shift tab ──────────────────────────────────────── */}
          {activeTab === "shift" && (
            <div className="space-y-3">
              {playerCard}
              <ShiftGame
                soundOn={soundOn}
                onLevelUp={(info) => setLevelUp(info)}
                onExit={() => goTab("lab")}
              />
            </div>
          )}

          {/* ── Quests tab ───────────────────────────────────────────── */}
          {activeTab === "quests" && (
            <div className="space-y-3">
              {playerCard}
              <div className={cn(GL_CARD, "p-4 sm:p-5")}>
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-[#241503] shadow-[0_10px_24px_-8px_rgba(251,191,36,0.7)]">
                    <ClipboardList className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-black text-white">مأموریت‌های علمی</h3>
                    <p className="mt-1 text-[11px] leading-5 text-white/50">
                      هر مأموریت چند مرحله دارد؛ پاسخ‌ها سمت سرور بررسی می‌شوند و پاداش فقط یک بار برای هر دوره ثبت می‌شود.
                    </p>
                  </div>
                  {openQuests > 0 && (
                    <span className="shrink-0 rounded-full border border-amber-300/30 bg-amber-400/10 px-2.5 py-1 text-[10px] font-black text-amber-200">
                      {faNum(openQuests)} فعال
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-4">
                  {questGroups.map((group) => {
                    const list = state.quests.filter((q) => q.period === group.period);
                    const GroupIcon = group.icon;
                    return (
                      <div key={group.id} className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="flex items-center gap-2 text-xs font-black text-white">
                            <span className={cn("flex size-6 items-center justify-center rounded-lg bg-gradient-to-br text-[#0b1b18]", group.tone)}>
                              <GroupIcon className="size-3.5" />
                            </span>
                            {group.label}
                          </h4>
                          <span className="text-[10px] text-white/35">{group.hint}</span>
                        </div>
                        {list.map((quest) => {
                          const done = quest.completed;
                          const inProgress = !done && quest.progress.step > 0;
                          const pct = done ? 100 : Math.round((quest.progress.step / Math.max(1, quest.stepCount)) * 100);
                          return (
                            <div
                              key={quest.id}
                              className={cn(
                                "rounded-[22px] border p-3.5 transition-colors",
                                done
                                  ? "border-emerald-400/25 bg-emerald-500/[0.07]"
                                  : quest.unlocked
                                    ? "border-white/[0.08] bg-white/[0.035] hover:border-amber-300/30"
                                    : "border-dashed border-white/[0.07] bg-white/[0.015]",
                              )}
                            >
                              <div className="flex items-start gap-3">
                                <span
                                  className={cn(
                                    "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-2xl",
                                    done
                                      ? "bg-gradient-to-br from-emerald-300 to-teal-500 text-[#04201a]"
                                      : quest.unlocked
                                        ? "bg-gradient-to-br from-amber-300/25 to-orange-500/10 text-amber-300"
                                        : "bg-white/[0.04] text-white/30",
                                  )}
                                >
                                  {done ? <CheckCircle2 className="size-[18px]" /> : quest.unlocked ? <GroupIcon className="size-4" /> : <Lock className="size-4" />}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <p className={cn("text-[13px] font-black text-white", !quest.unlocked && "text-white/40")}>{quest.title}</p>
                                    {done && (
                                      <span className="rounded-full border border-emerald-300/25 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-bold text-emerald-200">
                                        کامل
                                      </span>
                                    )}
                                    {inProgress && (
                                      <span className="rounded-full border border-amber-300/25 bg-amber-400/10 px-2 py-0.5 text-[9px] font-bold text-amber-200">
                                        در حال انجام
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1 text-[11px] leading-5 text-white/55">{quest.description}</p>
                                  {!quest.unlocked && quest.lockReason && (
                                    <p className="mt-1 text-[10px] font-bold text-rose-300">{quest.lockReason}</p>
                                  )}
                                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                                    <span className="rounded-full border border-teal-300/20 bg-teal-400/10 px-2 py-0.5 font-bold text-teal-200">+{faNum(quest.xp)} XP</span>
                                    <span className="rounded-full border border-amber-300/20 bg-amber-400/10 px-2 py-0.5 font-bold text-amber-200">+{faNum(quest.coins)} سکه</span>
                                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-white/45">{faNum(quest.estimatedMinutes)} دقیقه</span>
                                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-white/45">{quest.difficulty}</span>
                                  </div>
                                  {!done && quest.unlocked && (
                                    <div className="mt-2.5 flex items-center gap-2">
                                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                                        <div className="h-full rounded-full bg-gradient-to-l from-amber-300 to-orange-400" style={{ width: `${pct}%` }} />
                                      </div>
                                      <span className="text-[9px] font-bold text-white/45">{faNum(quest.progress.step)} / {faNum(quest.stepCount)}</span>
                                    </div>
                                  )}
                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                    {done ? (
                                      <button
                                        type="button"
                                        className="flex h-9 items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-4 text-[11px] font-bold text-white/75 transition-colors hover:bg-white/10"
                                        onClick={() => setActiveQuestId(quest.id)}
                                      >
                                        مرور مأموریت
                                      </button>
                                    ) : quest.unlocked ? (
                                      <button
                                        type="button"
                                        className="flex h-9 items-center gap-1.5 rounded-full border border-amber-200/40 bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 px-4 text-[11px] font-black text-[#241503] shadow-[0_10px_24px_-10px_rgba(251,191,36,0.75)] transition-transform active:scale-[0.98]"
                                        onClick={() => setActiveQuestId(quest.id)}
                                      >
                                        {inProgress ? "ادامهٔ مأموریت" : "شروع مأموریت"}
                                        <ArrowLeft className="size-3.5" />
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled
                                        className="flex h-9 cursor-not-allowed items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-4 text-[11px] font-bold text-white/30"
                                      >
                                        <Lock className="size-3.5" /> قفل است
                                      </button>
                                    )}
                                    {quest.rewardItem && (
                                      <span className="text-[9px] text-white/35">جایزه: تجهیز آزمایشگاهی</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── Inventory tab ────────────────────────────────────────── */}
          {activeTab === "inventory" && (
            <div className="space-y-3">
              {playerCard}
              <div className={cn(GL_CARD, "p-3 sm:p-4")}>
                <InventoryPanel
                  items={state.items}
                  coins={player.coins}
                  slotsUsed={slotsUsed}
                  slotsMax={player.labSlots}
                  busyItemId={busyItemId}
                  onBuy={handleBuy}
                  onQuickPlace={handleQuickPlace}
                />
              </div>
            </div>
          )}

          {/* ── More tab: hub + sub pages ────────────────────────────── */}
          {activeTab === "more" && resolvedMorePage === "hub" && (
            <div className="space-y-3">
              {playerCard}
              <div className="flex items-end justify-between px-1 pt-1">
                <div>
                  <h3 className="text-[15px] font-black text-white">بیشتر</h3>
                  <p className="mt-0.5 text-[11px] text-white/45">مجموعه، مهارت‌ها، توسعه و رتبه‌بندی</p>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[9px] text-teal-200/70" dir="ltr">LAB HUB</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {moreCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => openMore(card.id)}
                      className={cn(
                        "group relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br p-4 text-right shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_50px_-26px_rgba(0,0,0,0.9)] transition-transform active:scale-[0.985]",
                        card.gradient,
                      )}
                    >
                      <span className="pointer-events-none absolute -left-12 -top-14 size-40 rounded-full bg-white/10 blur-3xl" />
                      <div className="relative flex items-start justify-between gap-3">
                        <span className={cn("flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg", card.iconBg)}>
                          <Icon className="size-6" />
                        </span>
                        <span className="flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/20 text-white/70 transition-transform group-hover:-translate-x-1">
                          <ArrowLeft className="size-4" />
                        </span>
                      </div>
                      <p className="relative mt-5 text-[15px] font-black text-white">{card.title}</p>
                      <p className="relative mt-1 text-[11px] leading-5 text-white/55">{card.desc}</p>
                      <div className="relative mt-4 flex items-end justify-between gap-2 border-t border-white/10 pt-3">
                        <div>
                          <p className="text-[9px] text-white/40">{card.statLabel}</p>
                          <p className="mt-0.5 text-lg font-black leading-5 text-white">{card.stat}</p>
                        </div>
                        <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[9px] font-bold text-white/70">مشاهده</span>
                      </div>
                    </button>
                  );
                })}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openMore("admin")}
                    className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-rose-400/20 via-slate-500/10 to-[#0a1512]/60 p-4 text-right shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-transform active:scale-[0.985] sm:col-span-2"
                  >
                    <div className="relative flex items-center gap-3">
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-200 to-rose-500 text-[#2a0713]">
                        <ShieldCheck className="size-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-black text-white">مدیریت آزمایشگاه</p>
                        <p className="mt-0.5 text-[11px] text-white/55">آمار بازیکنان، اقتصاد و تنظیمات پیشرفت</p>
                      </div>
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/20 text-white/70">
                        <ArrowLeft className="size-4" />
                      </span>
                    </div>
                  </button>
                )}

                {!embedded && (
                  <Link
                    to="/"
                    className="group relative flex items-center gap-3 overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.035] p-4 text-right transition-colors hover:border-white/20 sm:col-span-2"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-white/70">
                      <Home className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-black text-white">بازگشت به سایت ژنوا</p>
                      <p className="mt-0.5 text-[11px] text-white/45">خروج از آزمایشگاه و ادامهٔ مسیر یادگیری</p>
                    </div>
                    <ArrowLeft className="size-4 shrink-0 text-white/50" />
                  </Link>
                )}
              </div>
            </div>
          )}

          {activeTab === "more" && resolvedMorePage !== "hub" && (
            <div className="space-y-3">
              {(() => {
                const meta = moreTitles[resolvedMorePage as Exclude<MorePage, "hub">];
                const Icon = meta.icon;
                return (
                  <div className="flex items-center gap-2.5 px-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMorePage("hub");
                        scrollTop();
                        playUiSound("click", soundOn);
                      }}
                      className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                      aria-label="بازگشت به بیشتر"
                    >
                      <ChevronRight className="size-5" />
                    </button>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300/25 to-orange-500/10 text-amber-300">
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-black text-white">{meta.title}</p>
                      <p className="truncate text-[11px] text-white/45">{meta.desc}</p>
                    </div>
                  </div>
                );
              })()}
              <div className={cn(GL_CARD, "p-3 sm:p-4")}>
                {resolvedMorePage === "collection" && (
                  <CollectionPanel specimens={state.specimens} achievements={state.achievements} />
                )}
                {resolvedMorePage === "skills" && <SkillsPanel skills={state.skills} />}
                {resolvedMorePage === "upgrade" && (
                  <UpgradePanel
                    player={player}
                    rooms={state.rooms}
                    activeRoom={effectiveRoom}
                    upgrading={upgrading}
                    onUpgrade={handleUpgrade}
                    onSelectRoom={handleSelectRoom}
                  />
                )}
                {resolvedMorePage === "leaderboard" && <LeaderboardPanel />}
                {resolvedMorePage === "admin" && isAdmin && <AdminPanel />}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Bottom navigation dock ──────────────────────────────────────── */}
      <nav
        className={cn(
          "absolute bottom-0 left-1/2 z-40 w-full max-w-[560px] -translate-x-1/2 px-3",
          embedded ? "pb-2" : "pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        )}
        aria-label="منوی بازی"
      >
        <div className="relative rounded-[30px] border border-white/10 bg-[#081714]/92 px-1.5 pb-2 pt-2 shadow-[0_28px_60px_-14px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.10)] backdrop-blur-2xl">
          <span className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-l from-transparent via-amber-300/60 to-transparent" />
          <div className="flex items-end justify-between gap-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTab(item.id)}
                  className="group relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl pb-0.5 pt-1"
                  aria-current={active ? "page" : undefined}
                >
                  {active && <span className="pointer-events-none absolute -top-5 size-16 rounded-full bg-amber-400/30 blur-2xl" />}
                  <span
                    className={cn(
                      "relative flex size-11 items-center justify-center rounded-2xl transition-all duration-300",
                      active
                        ? "-translate-y-4 border border-amber-100/60 bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-[#241503] shadow-[0_14px_32px_-8px_rgba(251,191,36,0.85)]"
                        : "bg-white/[0.045] text-white/55 group-hover:bg-white/[0.09] group-hover:text-white/85",
                    )}
                  >
                    <Icon className={cn("transition-transform", active ? "size-[22px]" : "size-[19px]")} strokeWidth={active ? 2.6 : 2.1} />
                    {item.badge ? (
                      <span className={cn("absolute -left-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white ring-2 ring-[#081714]", active && "translate-y-[18px]")}>
                        {faNum(Math.min(9, item.badge))}
                      </span>
                    ) : null}
                    {item.tag && (
                      <span className={cn("absolute -right-3 -top-2 rounded-full border border-amber-300/40 bg-[#2a1c04] px-1.5 py-px text-[8px] font-black text-amber-300", active && "translate-y-[14px]")}>
                        {item.tag}
                      </span>
                    )}
                  </span>
                  <span className={cn("truncate text-[9.5px] font-bold transition-colors sm:text-[10.5px]", active ? "-mt-3 text-amber-300" : "text-white/45 group-hover:text-white/70")}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ── Quest dialog ────────────────────────────────────────────────── */}
      <QuestDialog
        quest={activeQuest}
        open={!!activeQuest}
        onOpenChange={(open) => {
          if (!open) setActiveQuestId(null);
        }}
        onSubmit={handleSubmitAnswer}
      />

      {/* ── Notifications dialog ────────────────────────────────────────── */}
      <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
        <DialogContent className="max-h-[85vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto rounded-[28px] border border-white/10 bg-[#0a1a17] text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-black text-white">
              <span className="flex size-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300"><Bell className="size-4" /></span>
              اعلان‌های آزمایشگاه
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {state.notifications.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-white/45">هنوز اعلانی نداری. مأموریت‌ها را شروع کن!</p>
            ) : (
              state.notifications.map((n) => (
                <div
                  key={n._id}
                  className={cn(
                    "rounded-2xl border p-3",
                    n.tone === "reward" || n.tone === "success"
                      ? "border-emerald-400/25 bg-emerald-500/10"
                      : "border-white/[0.08] bg-white/[0.04]",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-black text-white">{n.title}</p>
                    <span className="shrink-0 text-[9px] text-white/35">
                      {new Date(n.createdAt).toLocaleString("fa-IR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-white/60">{n.body}</p>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Level up celebration ────────────────────────────────────────── */}
      {levelUp && (
        <div className="absolute inset-0 z-[70] flex items-center justify-center bg-[#030b09]/80 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-sm overflow-hidden rounded-[32px] border border-amber-300/40 bg-gradient-to-br from-[#2a1c06] via-[#0c1f1a] to-[#06120f] p-6 text-center text-white shadow-[0_40px_90px_-20px_rgba(251,191,36,0.35)]">
            <div className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(circle_at_50%_0%,rgba(251,191,36,0.4),transparent_58%)]" />
            <span className="pointer-events-none absolute left-6 top-5 size-2 animate-ping rounded-full bg-amber-400" />
            <span className="pointer-events-none absolute right-8 top-10 size-1.5 animate-ping rounded-full bg-teal-400" />
            <span className="pointer-events-none absolute bottom-16 left-10 size-1.5 animate-ping rounded-full bg-orange-400" />
            <div className="relative">
              <span className="mx-auto flex size-[68px] items-center justify-center rounded-[24px] border border-amber-200/50 bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-[#241503] shadow-[0_18px_45px_-10px_rgba(251,191,36,0.75)]">
                <Sparkles className="size-8" />
              </span>
              <p className="mt-4 text-xs font-bold text-amber-300">سطح جدید باز شد!</p>
              <p className="mt-1 text-5xl font-black text-transparent [background:linear-gradient(180deg,#fff7d6,#fbbf24)] [-webkit-background-clip:text] [background-clip:text]">{faNum(levelUp.level)}</p>
              <p className="mt-1.5 text-lg font-black text-white">{levelUp.title}</p>
              <p className="mt-2 text-xs leading-6 text-white/55">
                سطح جدیدی از آزمایشگاه و مأموریت‌ها در دسترس تو قرار گرفت. ادامه بده تا آزمایشگاهت را کامل‌تر کنی.
              </p>
              <Button className="mt-5 h-11 w-full rounded-full border border-amber-200/40 bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 text-[#241503] hover:from-amber-200 hover:to-orange-300" onClick={() => setLevelUp(null)}>
                ادامهٔ پژوهش
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
