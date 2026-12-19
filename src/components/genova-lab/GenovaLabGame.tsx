import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { faNum } from "@/lib/format";
import { cn } from "@/lib/utils";
import { playUiSound } from "@/lib/genova-lab/sound";
import { LabCanvas } from "./LabCanvas";
import { QuestDialog } from "./QuestDialog";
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
import type { LabItem, LabQuest, LabState, Placement, SubmitResult } from "@/lib/genova-lab/types";
import {
  ArrowLeft,
  Bell,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  Coins,
  Dna,
  FlaskConical,
  Gamepad2,
  Info,
  Layers,
  Lock,
  LogIn,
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
} from "lucide-react";

type TabId = "lab" | "quests" | "inventory" | "collection" | "skills" | "upgrade" | "leaderboard" | "admin";

const TABS: { id: TabId; label: string; icon: typeof FlaskConical }[] = [
  { id: "lab", label: "آزمایشگاه", icon: FlaskConical },
  { id: "quests", label: "مأموریت‌ها", icon: ClipboardList },
  { id: "inventory", label: "کوله‌پشتی", icon: ShoppingBag },
  { id: "collection", label: "مجموعه", icon: Dna },
  { id: "skills", label: "مهارت‌ها", icon: BrainCircuit },
  { id: "upgrade", label: "توسعه", icon: TrendingUp },
  { id: "leaderboard", label: "رتبه‌ها", icon: Trophy },
  { id: "admin", label: "مدیریت", icon: ShieldCheck },
];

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
].map(([id, name, draw]) => ({ ...DEMO_BASE, id, name, draw }));
const DEMO_PLACEMENTS: Placement[] = [
  { id: "demo-1", itemId: "microscope", x: 2, y: 1, rotation: 0 },
  { id: "demo-2", itemId: "incubator", x: 5, y: 1, rotation: 0 },
  { id: "demo-3", itemId: "computer_station", x: 6, y: 3, rotation: 0 },
  { id: "demo-4", itemId: "petri_dish", x: 2, y: 3, rotation: 0 },
  { id: "demo-5", itemId: "pcr_thermocycler", x: 4, y: 3, rotation: 0 },
  { id: "demo-6", itemId: "potted_plant", x: 1, y: 4, rotation: 0 },
];

function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg shadow-teal-900/20">
        <FlaskConical className="size-7 animate-pulse" />
      </span>
      <p className="text-sm font-bold">{label}</p>
      <p className="text-xs text-muted-foreground">در حال آماده‌سازی آزمایشگاه…</p>
    </div>
  );
}

export function GenovaLabGame() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [roomId, setRoomId] = useState<string | null>(null);
  const stateArgs = isAuthenticated ? (roomId ? { roomId } : {}) : "skip";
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

  const [tab, setTab] = useState<TabId>("lab");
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

  // Bootstrap a new player profile once.
  useEffect(() => {
    if (!isAuthenticated || !rawState || rawState.hasPlayer !== false || bootRef.current) return;
    bootRef.current = true;
    setBootError(false);
    bootstrap({})
      .catch((error) => {
        bootRef.current = false;
        setBootError(true);
        toast.error(error instanceof Error ? error.message : "راه‌اندازی آزمایشگاه انجام نشد.");
      });
  }, [isAuthenticated, rawState, bootstrap, bootNonce]);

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
      layoutRoomRef.current = null; // force applying the incoming layout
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

  const tabs = useMemo(() => TABS.filter((t) => t.id !== "admin" || isAdmin), [isAdmin]);
  const slotsUsed = currentPlacements.length;

  /* ───────────────────────── unauthenticated landing ───────────────────────── */
  if (authLoading) return <LoadingScreen label="GENOVA LAB" />;

  if (!isAuthenticated || (rawState && rawState.authenticated === false)) {
    return (
      <div className="bg-background">
        <section className="relative overflow-hidden border-b border-teal-500/20 bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900 text-white">
          <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_15%_20%,rgba(45,212,191,0.35),transparent_45%),radial-gradient(circle_at_85%_75%,rgba(56,189,248,0.25),transparent_45%)]" />
          <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-16">
            <div>
              <Badge className="rounded-full border-teal-300/30 bg-teal-400/10 text-teal-100 backdrop-blur">
                <Gamepad2 className="ml-1.5 size-3.5" /> بازی رسمی ژنوا · GENOVA LAB
              </Badge>
              <h1 className="mt-5 text-4xl font-black leading-tight sm:text-5xl lg:text-6xl">
                GENOVA <span className="bg-gradient-to-l from-teal-300 via-emerald-300 to-sky-300 bg-clip-text text-transparent">LAB</span>
              </h1>
              <p className="mt-2 font-mono text-sm font-semibold text-teal-200/90" dir="ltr">Build Your Lab. Discover Science.</p>
              <p className="mt-4 max-w-xl text-sm leading-8 text-teal-50/85 sm:text-[15px]">
                وارد آزمایشگاه ایزومتریک خودت شو؛ تجهیزات را بچین و جابه‌جا کن، مأموریت‌های علمی را حل کن، نمونه‌ها را کشف کن،
                مهارت‌هایت را ارتقا بده و آزمایشگاهت را گام‌به‌گام به یک مرکز پژوهشی کامل تبدیل کن.
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {[
                  { icon: FlaskConical, text: "آزمایشگاه ایزومتریک تعاملی با ۲۳ تجهیز" },
                  { icon: ClipboardList, text: "مأموریت‌های روزانه، هفتگی و علمی" },
                  { icon: Dna, text: "۱۲ نمونهٔ علمی برای کشف و مجموعه" },
                  { icon: Sparkles, text: "سطح، مهارت، سکه و پیشرفت ذخیره‌شده" },
                ].map((f) => (
                  <div key={f.text} className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur">
                    <f.icon className="size-4 shrink-0 text-teal-300" />
                    <span className="text-xs leading-5 text-teal-50/90">{f.text}</span>
                  </div>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="h-12 rounded-full bg-gradient-to-l from-teal-400 to-emerald-400 px-7 text-slate-950 hover:from-teal-300 hover:to-emerald-300">
                  <Link to="/auth?returnTo=%2Fgenova-lab">
                    <LogIn className="ml-2 size-4" />
                    ورود و شروع بازی
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 rounded-full border-white/20 bg-white/5 px-7 text-white hover:bg-white/10 hover:text-white">
                  <a href="#game-about">
                    <Info className="ml-2 size-4" />
                    دربارهٔ بازی
                  </a>
                </Button>
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-[11px] text-teal-100/70">
                <ShieldCheck className="size-3.5 text-emerald-300" />
                پیشرفت تو با حساب ژنوا ذخیره می‌شود و پاداش‌ها سمت سرور بررسی می‌شوند.
              </p>
            </div>

            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/50 p-2 shadow-2xl">
                <LabCanvas
                  placements={DEMO_PLACEMENTS}
                  items={DEMO_ITEMS}
                  selectedId={null}
                  readOnly
                  floorTheme="teal"
                  wallTheme="navy"
                  roomAccent="#2dd4bf"
                  className="relative h-[340px] w-full sm:h-[420px]"
                />
                <div className="pointer-events-none absolute right-4 top-4 rounded-full bg-slate-950/70 px-3 py-1 text-[10px] font-semibold text-teal-100 backdrop-blur">
                  پیش‌نمایش آزمایشگاه ایزومتریک
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[10px] text-teal-100/80">
                {[
                  ["آزمایشگاه", "ایزومتریک ۲.۵D"],
                  ["مأموریت", "علمی و تعاملی"],
                  ["ذخیره", "خودکار روی سرور"],
                ].map(([a, b]) => (
                  <div key={a} className="rounded-xl border border-white/10 bg-white/5 px-2 py-2 backdrop-blur">
                    <p className="text-xs font-bold text-white">{a}</p>
                    <p className="mt-0.5">{b}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="game-about" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-primary">یک بازی مستقل در اکوسیستم ژنوا</p>
            <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">آزمایشگاهت را بساز. علم را کشف کن.</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              GENOVA LAB یک بازی شبیه‌سازی آزمایشگاه است؛ نه دورهٔ آنلاین و نه آزمایشگاه مجازی. اینجا آزمایشگاه شخصی‌ات را می‌سازی،
              تمرین‌های علمی حل می‌کنی و پیشرفتت را ذخیره می‌بینی.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Layers, title: "آزمایشگاه را بساز", desc: "تجهیزات را بخر، در اتاق‌های آزمایشگاه بچین، جابه‌جا کن و بچرخان. چیدمان تو ذخیره می‌شود." },
              { icon: ClipboardList, title: "مأموریت‌های علمی", desc: "پرسش مفهومی، شناسایی نمونه و تجهیز، تحلیل تصویر و مرتب‌سازی مراحل آزمایش را تمرین کن." },
              { icon: Dna, title: "کشف و مجموعه", desc: "با تکمیل مأموریت‌ها نمونه‌های علمی مثل باکتری‌ها، سلول‌ها، DNA و باکتریوفاژ را کشف کن." },
              { icon: TrendingUp, title: "رشد و توسعه", desc: "سطح بگیر، مهارت‌هایت را بالا ببر، آزمایشگاه را توسعه بده و اتاق‌های تخصصی را باز کن." },
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border border-border/70 bg-card p-5">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><f.icon className="size-5" /></span>
                <h3 className="mt-3 text-sm font-extrabold">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-6 text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-3xl border border-border/70 bg-card/70 p-6 sm:p-8">
            <h3 className="text-center text-lg font-extrabold">مسیر شروع در ۴ قدم</h3>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["۱", "وارد شو", "با حساب ژنوا وارد شو تا آزمایشگاه اولیه‌ات ساخته شود."],
                ["۲", "اولین مأموریت", "مأموریت «اولین کلنی تو» را کامل کن و اولین نمونه‌ات را کشف کن."],
                ["۳", "تجهیز و چیدمان", "با سکه‌های پاداش تجهیز بخر و در آزمایشگاه بچین."],
                ["۴", "توسعه بده", "آزمایشگاه را ارتقا بده تا اتاق‌های میکروبیولوژی، مولکولی و کشت سلول باز شوند."],
              ].map(([n, title, desc]) => (
                <div key={n} className="rounded-2xl border border-border/60 bg-background p-4">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-xs font-black text-primary-foreground">{n}</span>
                  <p className="mt-2.5 text-sm font-bold">{title}</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
              <Button asChild size="lg" className="h-12 rounded-full px-8">
                <Link to="/auth?returnTo=%2Fgenova-lab">
                  <PlayCircle className="ml-2 size-4" />
                  ساخت آزمایشگاه من
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-8">
                <Link to="/">
                  بازگشت به صفحه اصلی
                  <ArrowLeft className="mr-2 size-4" />
                </Link>
              </Button>
            </div>
          </div>
          <p className="mx-auto mt-6 max-w-3xl text-center text-[11px] leading-6 text-muted-foreground">
            توجه: GENOVA LAB یک بازی آموزشی است. مفاهیم علمی آن برای یادگیری 제공 می‌شود و جایگزین آموزش عملی آزمایشگاه، پروتکل واقعی یا مشاورهٔ تخصصی نیست.
          </p>
        </section>
      </div>
    );
  }

  if (rawState === undefined) return <LoadingScreen label="در حال دریافت اطلاعات آزمایشگاه" />;

  if (!state) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg">
          <FlaskConical className="size-7 animate-pulse" />
        </span>
        <p className="text-sm font-bold">در حال ساخت آزمایشگاه اولیه…</p>
        {bootError ? (
          <>
            <p className="text-xs text-rose-500">ساخت آزمایشگاه انجام نشد. دوباره تلاش کن.</p>
            <Button size="sm" className="rounded-full" onClick={() => setBootNonce((n) => n + 1)}>تلاش دوباره</Button>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">چند لحظه صبر کن…</p>
        )}
      </div>
    );
  }

  const player = state.player;
  const xpPercent = Math.min(100, Math.round((player.xp / Math.max(1, player.xpNeeded)) * 100));
  const activeTab: TabId = tab === "admin" && !isAdmin ? "lab" : tab;
  const questGroups: { id: string; label: string; hint: string; period: LabQuest["period"] }[] = [
    { id: "daily", label: "مأموریت‌های روزانه", hint: "هر روز از نو فعال می‌شوند", period: "daily" },
    { id: "weekly", label: "مأموریت هفتگی", hint: "هر هفته یک بار", period: "weekly" },
    { id: "once", label: "مأموریت‌های علمی", hint: "مسیر یادگیری یک‌بار برای همیشه", period: "once" },
  ];

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-5 sm:py-6">
      {/* ── HUD ─────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl border border-teal-500/25 bg-gradient-to-l from-slate-950 via-teal-950 to-slate-900 p-4 text-white shadow-xl sm:p-5">
        <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_12%_15%,rgba(45,212,191,0.45),transparent_42%),radial-gradient(circle_at_88%_80%,rgba(56,189,248,0.3),transparent_42%)]" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl border border-teal-300/30 bg-white/10 backdrop-blur">
              <FlaskConical className="size-5 text-teal-300" />
            </span>
            <div>
              <p className="text-base font-black tracking-wide sm:text-lg">GENOVA LAB</p>
              <p className="font-mono text-[10px] text-teal-100/70" dir="ltr">Build Your Lab. Discover Science.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-9 rounded-full border-white/15 bg-white/5 px-3 text-[11px] text-white hover:bg-white/10 hover:text-white"
              onClick={toggleSound}
              title={soundOn ? "صدای بازی روشن است" : "صدای بازی خاموش است"}
            >
              {soundOn ? <Volume2 className="ml-1.5 size-4" /> : <VolumeX className="ml-1.5 size-4" />}
              {soundOn ? "صدا روشن" : "صدا خاموش"}
            </Button>
            <button
              type="button"
              onClick={openNotifications}
              className="relative flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/10"
              title="اعلان‌ها"
            >
              <Bell className="size-4" />
              {state.unreadCount > 0 && (
                <span className="absolute -left-1 -top-1 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white">
                  {faNum(Math.min(9, state.unreadCount))}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="relative mt-4 grid gap-3 lg:grid-cols-[1.35fr_1fr]">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur">
            <div className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400/30 to-emerald-500/20 ring-2 ring-teal-300/50">
              <div className="text-center">
                <p className="text-[9px] text-teal-100/70">سطح</p>
                <p className="text-xl font-black leading-none">{faNum(player.level)}</p>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="truncate text-sm font-extrabold">{player.displayName}</p>
                <Badge className="border-0 bg-teal-400/15 text-[10px] text-teal-100">{player.title.fa}</Badge>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-gradient-to-l from-teal-300 to-emerald-300 transition-all" style={{ width: `${xpPercent}%` }} />
                </div>
                <span className="shrink-0 text-[10px] text-teal-100/80" dir="ltr">{faNum(player.xp)} / {faNum(player.xpNeeded)} XP</span>
              </div>
              <p className="mt-1.5 text-[10px] text-teal-100/60">مجموع تجربه: {faNum(player.totalXp)} XP · مأموریت‌های کامل‌شده: {faNum(player.questsCompleted)}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "سکهٔ آزمایشگاه", value: faNum(player.coins), icon: Coins, tone: "text-amber-300" },
              { label: "سطح آزمایشگاه", value: `${faNum(player.labLevel)} / ${faNum(player.maxLabLevel)}`, icon: TrendingUp, tone: "text-teal-300" },
              { label: "ظرفیت چیدمان", value: `${faNum(slotsUsed)} / ${faNum(player.labSlots)}`, icon: Layers, tone: "text-sky-300" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/10 bg-white/5 px-2.5 py-2.5 text-center backdrop-blur">
                <s.icon className={cn("mx-auto size-4", s.tone)} />
                <p className="mt-1 text-sm font-black">{s.value}</p>
                <p className="text-[9px] leading-3 text-teal-100/70">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Game workspace ──────────────────────────────────────────────── */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_440px]">
        <section className="min-w-0 space-y-3">
          <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-background to-muted/30 shadow-sm">
            <LabCanvas
              placements={currentPlacements}
              items={state.items}
              selectedId={selectedId}
              onSelect={(id) => setSelectedId(id)}
              onMove={handleMove}
              floorTheme={floorTheme}
              wallTheme={wallTheme}
              roomAccent={roomMeta?.accent ?? "#0d9488"}
              className="relative h-[360px] w-full sm:h-[480px] xl:h-[590px]"
            />

            <div className="pointer-events-none absolute right-3 top-3 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-border/60 bg-background/85 px-3 py-1 text-[11px] font-bold shadow-sm backdrop-blur">
                {roomMeta?.name ?? "آزمایشگاه اصلی"}
              </span>
              <span className="rounded-full border border-border/60 bg-background/85 px-3 py-1 text-[10px] text-muted-foreground shadow-sm backdrop-blur">
                {faNum(slotsUsed)} از {faNum(player.labSlots)} قطعه
              </span>
            </div>
            <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-border/60 bg-background/85 px-3 py-1 text-[10px] text-muted-foreground shadow-sm backdrop-blur">
              {roomMeta?.enName ?? "Main Laboratory"}
            </div>

            {selectedPlacement && selectedItem && (
              <div className="absolute bottom-3 left-1/2 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-border/70 bg-background/95 px-3 py-2 shadow-xl backdrop-blur">
                <EquipmentThumb draw={selectedItem.draw} className="hidden size-11 sm:block" />
                <div className="min-w-0 text-right">
                  <p className="truncate text-xs font-extrabold">{selectedItem.name}</p>
                  <p className="text-[10px] text-muted-foreground">چرخش: {faNum(selectedPlacement.rotation)}° · برای جابه‌جایی بکش</p>
                </div>
                <Button size="sm" variant="outline" className="h-8 rounded-full px-3 text-[11px]" onClick={() => handleRotate(selectedPlacement.id)}>
                  <RotateCw className="ml-1 size-3.5" /> چرخش ۹۰°
                </Button>
                <Button size="sm" variant="outline" className="h-8 rounded-full border-rose-400/40 px-3 text-[11px] text-rose-600 hover:bg-rose-500/10 dark:text-rose-300" onClick={() => handleRemove(selectedPlacement.id)}>
                  <Trash2 className="ml-1 size-3.5" /> برداشتن
                </Button>
              </div>
            )}

            {!selectedPlacement && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-border/60 bg-background/85 px-3 py-1.5 text-center text-[10px] text-muted-foreground shadow-sm backdrop-blur sm:text-[11px]">
                روی تجهیز بزن تا انتخاب شود · با کشیدن، آن را جابه‌جا کن · با دکمه‌ها بچرخان یا بردار
              </div>
            )}
          </div>

          <div className="hidden flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-muted-foreground sm:flex">
            <span className="flex items-center gap-1.5"><Target className="size-3.5 text-primary" /> هدف: ساخت و توسعهٔ آزمایشگاه شخصی و کشف نمونه‌های علمی</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-emerald-500" /> چیدمان، سکه و پیشرفت روی سرور ذخیره می‌شود</span>
          </div>
        </section>

        {/* ── Side panel ─────────────────────────────────────────────────── */}
        <aside className="min-w-0 rounded-3xl border border-border/70 bg-card/70 p-3 shadow-sm xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { setTab(t.id); playUiSound("click", soundOn); }}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                    activeTab === t.id
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border/70 bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {activeTab === "lab" && (
            <div className="space-y-3">
              {selectedItem ? (
                <div className="rounded-2xl border border-primary/25 bg-primary/5 p-3">
                  <div className="flex items-start gap-2.5">
                    <div className={cn("rounded-xl border bg-background p-0.5", RARITY_META[selectedItem.rarity].chip)}>
                      <EquipmentThumb draw={selectedItem.draw} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[13px] font-extrabold">{selectedItem.name}</p>
                        <Badge variant="outline" className={cn("rounded-full px-1.5 py-0 text-[9px]", RARITY_META[selectedItem.rarity].chip)}>
                          {RARITY_META[selectedItem.rarity].label}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[10px] text-muted-foreground" dir="ltr">{selectedItem.enName}</p>
                      <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{selectedItem.description}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 rounded-xl bg-background/70 p-2.5 text-[10px] leading-5 text-muted-foreground">
                    <b className="text-foreground">اهمیت علمی:</b> {selectedItem.scientificRelevance}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <Button size="sm" variant="outline" className="h-8 rounded-full px-3 text-[11px]" onClick={() => selectedPlacement && handleRotate(selectedPlacement.id)}>
                      <RotateCw className="ml-1 size-3.5" /> چرخش ۹۰°
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 rounded-full border-rose-400/40 px-3 text-[11px] text-rose-600 hover:bg-rose-500/10 dark:text-rose-300" onClick={() => selectedPlacement && handleRemove(selectedPlacement.id)}>
                      <Trash2 className="ml-1 size-3.5" /> برداشتن از آزمایشگاه
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border/70 bg-background/60 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold"><Info className="size-3.5 text-primary" /> راهنمای آزمایشگاه</p>
                  <ul className="mt-2 space-y-1.5 text-[11px] leading-5 text-muted-foreground">
                    <li>• روی هر تجهیز بزن تا انتخاب شود؛ سپس با کشیدن آن را به خانهٔ خالی ببر.</li>
                    <li>• با دکمهٔ «چرخش ۹۰°» جهت قطعه را عوض کن یا آن را به کوله‌پشتی برگردان.</li>
                    <li>• برای رفتن به اتاق دیگر یا عوض‌کردن رنگ کف و دیوار از پایین استفاده کن.</li>
                    <li>• هر قطعه فقط یک بار در هر خانه جا می‌گیرد و تعداد قطعات از ظرفیت چیدمان بیشتر نمی‌شود.</li>
                  </ul>
                </div>
              )}

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold"><FlaskConical className="size-3.5 text-primary" /> اتاق‌های آزمایشگاه</h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {state.rooms.map((room) => (
                    <button
                      key={room.id}
                      type="button"
                      disabled={!room.unlocked}
                      onClick={() => handleSelectRoom(room.id)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-right text-[11px] font-semibold transition-colors",
                        effectiveRoom === room.id
                          ? "border-primary bg-primary/10 text-primary"
                          : room.unlocked
                            ? "border-border/70 bg-background hover:border-primary/40"
                            : "cursor-not-allowed border-dashed border-border/60 bg-muted/20 text-muted-foreground",
                      )}
                    >
                      {room.unlocked ? <FlaskConical className="size-3.5 shrink-0" /> : <Lock className="size-3.5 shrink-0" />}
                      <span className="min-w-0">
                        <span className="block truncate">{room.name}</span>
                        {!room.unlocked && <span className="block text-[9px] font-normal text-muted-foreground">سطح آزمایشگاه {faNum(room.unlockLabLevel)}</span>}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold"><Palette className="size-3.5 text-primary" /> رنگ کف</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {FLOOR_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        title={f.label}
                        onClick={() => handleThemeChange("floor", f.id)}
                        className={cn(
                          "size-7 rounded-lg border-2 shadow-sm transition-transform hover:scale-105",
                          floorTheme === f.id ? "border-primary ring-2 ring-primary/30" : "border-border",
                        )}
                        style={{ background: f.color }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold"><Palette className="size-3.5 text-primary" /> رنگ دیوار</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {WALL_OPTIONS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        title={w.label}
                        onClick={() => handleThemeChange("wall", w.id)}
                        className={cn(
                          "size-7 rounded-lg border-2 shadow-sm transition-transform hover:scale-105",
                          wallTheme === w.id ? "border-primary ring-2 ring-primary/30" : "border-border",
                        )}
                        style={{ background: w.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {player.questsCompleted === 0 && (
                <button
                  type="button"
                  onClick={() => setTab("quests")}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border border-teal-500/30 bg-teal-500/10 px-3 py-2.5 text-right"
                >
                  <span className="flex items-center gap-2 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                    <Sparkles className="size-4" /> از مأموریت «اولین کلنی تو» شروع کن
                  </span>
                  <ArrowLeft className="size-4 text-teal-600 dark:text-teal-300" />
                </button>
              )}
            </div>
          )}

          {activeTab === "quests" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-extrabold">مأموریت‌های علمی</h3>
                <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
                  هر مأموریت چند مرحله دارد؛ پاسخ‌ها سمت سرور بررسی می‌شوند و پاداش فقط یک بار برای هر دوره ثبت می‌شود.
                </p>
              </div>
              {questGroups.map((group) => {
                const list = state.quests.filter((q) => q.period === group.period);
                return (
                  <div key={group.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold">{group.label}</h4>
                      <span className="text-[10px] text-muted-foreground">{group.hint}</span>
                    </div>
                    {list.map((quest) => {
                      const done = quest.completed;
                      const inProgress = !done && quest.progress.step > 0;
                      const pct = done ? 100 : Math.round((quest.progress.step / Math.max(1, quest.stepCount)) * 100);
                      return (
                        <div
                          key={quest.id}
                          className={cn(
                            "rounded-2xl border p-3 transition-colors",
                            done
                              ? "border-emerald-500/30 bg-emerald-500/5"
                              : quest.unlocked
                                ? "border-border/70 bg-card hover:border-primary/40"
                                : "border-dashed border-border/60 bg-muted/20",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className={cn("text-[13px] font-extrabold", !quest.unlocked && "text-muted-foreground")}>{quest.title}</p>
                                {done && <Badge className="rounded-full border-0 bg-emerald-500/15 px-1.5 py-0 text-[9px] text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="ml-0.5 size-3" /> کامل</Badge>}
                                {inProgress && <Badge variant="secondary" className="rounded-full px-1.5 py-0 text-[9px]">در حال انجام</Badge>}
                                {!quest.unlocked && <Lock className="size-3.5 text-muted-foreground" />}
                              </div>
                              <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{quest.description}</p>
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary">+{faNum(quest.xp)} XP</span>
                            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">+{faNum(quest.coins)} سکه</span>
                            <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{faNum(quest.estimatedMinutes)} دقیقه</span>
                            <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{quest.difficulty}</span>
                          </div>
                          {!done && quest.unlocked && (
                            <div className="mt-2 flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-[9px] text-muted-foreground">{faNum(quest.progress.step)} / {faNum(quest.stepCount)}</span>
                            </div>
                          )}
                          {!quest.unlocked && quest.lockReason && (
                            <p className="mt-2 rounded-lg bg-background/70 px-2 py-1.5 text-[10px] text-muted-foreground">قفل: {quest.lockReason}</p>
                          )}
                          <div className="mt-2.5">
                            {quest.unlocked ? (
                              <Button
                                size="sm"
                                variant={done ? "outline" : "default"}
                                className="h-8 rounded-full px-4 text-[11px]"
                                onClick={() => setActiveQuestId(quest.id)}
                              >
                                {done ? "مرور مأموریت" : inProgress ? "ادامهٔ مأموریت" : "شروع مأموریت"}
                                {!done && <ArrowLeft className="mr-1.5 size-3.5" />}
                              </Button>
                            ) : (
                              <Button size="sm" variant="outline" disabled className="h-8 rounded-full px-4 text-[11px]">
                                <Lock className="ml-1 size-3.5" /> قفل است
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "inventory" && (
            <InventoryPanel
              items={state.items}
              coins={player.coins}
              slotsUsed={slotsUsed}
              slotsMax={player.labSlots}
              busyItemId={busyItemId}
              onBuy={handleBuy}
              onQuickPlace={handleQuickPlace}
            />
          )}

          {activeTab === "collection" && (
            <CollectionPanel specimens={state.specimens} achievements={state.achievements} />
          )}

          {activeTab === "skills" && <SkillsPanel skills={state.skills} />}

          {activeTab === "upgrade" && (
            <UpgradePanel
              player={player}
              rooms={state.rooms}
              activeRoom={effectiveRoom}
              upgrading={upgrading}
              onUpgrade={handleUpgrade}
              onSelectRoom={handleSelectRoom}
            />
          )}

          {activeTab === "leaderboard" && <LeaderboardPanel />}

          {activeTab === "admin" && isAdmin && <AdminPanel />}
        </aside>
      </div>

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
        <DialogContent className="max-h-[85vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
              <Bell className="size-4 text-primary" /> اعلان‌های آزمایشگاه
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {state.notifications.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">هنوز اعلانی نداری. مأموریت‌ها را شروع کن!</p>
            ) : (
              state.notifications.map((n) => (
                <div
                  key={n._id}
                  className={cn(
                    "rounded-2xl border p-3",
                    n.tone === "reward" || n.tone === "success" ? "border-emerald-500/30 bg-emerald-500/5" : "border-border/70 bg-card",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-extrabold">{n.title}</p>
                    <span className="shrink-0 text-[9px] text-muted-foreground">
                      {new Date(n.createdAt).toLocaleString("fa-IR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{n.body}</p>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Level up celebration ────────────────────────────────────────── */}
      {levelUp && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-amber-300/40 bg-gradient-to-br from-amber-50 via-background to-teal-50 p-6 text-center shadow-2xl dark:from-slate-900 dark:via-slate-900 dark:to-teal-950">
            <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_50%_0%,rgba(251,191,36,0.55),transparent_55%)]" />
            <div className="relative">
              <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
                <Sparkles className="size-8" />
              </span>
              <p className="mt-4 text-xs font-semibold text-amber-600 dark:text-amber-300">سطح جدید باز شد!</p>
              <p className="mt-1 text-4xl font-black">
                {faNum(levelUp.level)}
              </p>
              <p className="mt-1 text-lg font-extrabold">{levelUp.title}</p>
              <p className="mt-2 text-xs leading-6 text-muted-foreground">
                سطح جدیدی از آزمایشگاه و مأموریت‌ها در دسترس تو قرار گرفت. ادامه بده تا آزمایشگاهت را کامل‌تر کنی.
              </p>
              <Button className="mt-5 h-11 w-full rounded-full" onClick={() => setLevelUp(null)}>
                ادامهٔ پژوهش
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
