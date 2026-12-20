import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { faNum } from "@/lib/format";
import { cn } from "@/lib/utils";
import { drawEquipment } from "@/lib/genova-lab/art";
import { spriteUrl } from "@/lib/genova-lab/sprites";
import type {
  LabAchievement,
  LabItem,
  LabRarity,
  LabRoom,
  LabSkill,
  LabSpecimen,
  LabState,
} from "@/lib/genova-lab/types";
import {
  Activity,
  ArrowLeft,
  Award,
  BrainCircuit,
  CheckCircle2,
  Coins,
  Dna,
  FlaskConical,
  Home,
  Layers,
  Lock,
  Microscope,
  Palette,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";

export const RARITY_META: Record<LabRarity, { label: string; text: string; chip: string; dot: string }> = {
  common: { label: "معمولی", text: "text-slate-600 dark:text-slate-300", chip: "border-slate-400/40 bg-slate-500/10 text-slate-600 dark:text-slate-300", dot: "#94a3b8" },
  uncommon: { label: "کمیاب", text: "text-emerald-700 dark:text-emerald-300", chip: "border-emerald-400/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", dot: "#10b981" },
  rare: { label: "نادر", text: "text-sky-700 dark:text-sky-300", chip: "border-sky-400/40 bg-sky-500/10 text-sky-700 dark:text-sky-300", dot: "#0ea5e9" },
  epic: { label: "حماسی", text: "text-violet-700 dark:text-violet-300", chip: "border-violet-400/40 bg-violet-500/10 text-violet-700 dark:text-violet-300", dot: "#8b5cf6" },
  legendary: { label: "افسانه‌ای", text: "text-amber-700 dark:text-amber-300", chip: "border-amber-400/50 bg-amber-500/10 text-amber-700 dark:text-amber-300", dot: "#f59e0b" },
};

export const SPECIMEN_CATEGORIES: Record<string, { label: string; accent: string }> = {
  microbiology: { label: "میکروبیولوژی", accent: "emerald" },
  cell: { label: "زیست‌شناسی سلولی", accent: "sky" },
  molecular: { label: "زیست‌شناسی مولکولی", accent: "violet" },
  genetics: { label: "ژنتیک", accent: "rose" },
  biochem: { label: "بیوشیمی", accent: "amber" },
};

export const SKILL_ICONS: Record<string, typeof Microscope> = {
  microbiology: Microscope,
  molecular: Dna,
  genetics: BrainCircuit,
  cell: Layers,
  biochem: FlaskConical,
  techniques: Sparkles,
  bioinformatics: Activity,
};

export const SKILL_COLORS: Record<string, string> = {
  microbiology: "from-emerald-500 to-teal-600",
  molecular: "from-sky-500 to-blue-600",
  genetics: "from-violet-500 to-purple-600",
  cell: "from-teal-500 to-emerald-600",
  biochem: "from-amber-500 to-orange-600",
  techniques: "from-rose-500 to-pink-600",
  bioinformatics: "from-indigo-500 to-blue-700",
};

/** Equipment thumbnail: realistic raster sprite when available, canvas fallback otherwise. */
export function EquipmentThumb({ draw, className }: { draw: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const src = spriteUrl(draw);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || src) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = 76;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size - 15);
    ctx.scale(0.64, 0.64);
    // soft floor shadow
    ctx.beginPath();
    ctx.ellipse(0, 4, 38, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15,23,42,0.16)";
    ctx.fill();
    drawEquipment(ctx, draw, 0);
    ctx.restore();
  }, [draw, src]);
  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        draggable={false}
        className={cn("size-[76px] shrink-0 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.35)]", className)}
        aria-hidden
      />
    );
  }
  return <canvas ref={ref} className={cn("size-[76px] shrink-0", className)} aria-hidden />;
}

/* ───────────────────────── Inventory ───────────────────────── */

export function InventoryPanel({
  items,
  coins,
  slotsUsed,
  slotsMax,
  busyItemId,
  onBuy,
  onQuickPlace,
}: {
  items: LabItem[];
  coins: number;
  slotsUsed: number;
  slotsMax: number;
  busyItemId: string | null;
  onBuy: (item: LabItem) => void;
  onQuickPlace: (item: LabItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | "equipment" | "decor">("all");
  const [rarity, setRarity] = useState<"all" | LabRarity>("all");

  const filtered = items.filter((item) => {
    const matchesQuery = !query.trim() || `${item.name} ${item.enName}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesCategory = category === "all" || item.category === category;
    const matchesRarity = rarity === "all" || item.rarity === rarity;
    return matchesQuery && matchesCategory && matchesRarity;
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold">کوله‌پشتی تجهیزات</h3>
          <p className="mt-0.5 text-[11px] text-muted-foreground">تجهیز بخر، در آزمایشگاه بچین و جابه‌جا کن.</p>
        </div>
        <Badge variant="secondary" className="shrink-0 rounded-full text-[10px]">
          <Coins className="ml-1 size-3 text-amber-500" /> {faNum(coins)}
        </Badge>
      </div>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجوی تجهیز (فارسی یا انگلیسی)" className="h-9 rounded-xl pr-9 text-xs" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          ["all", "همه"],
          ["equipment", "تجهیزات"],
          ["decor", "تزئینات"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setCategory(id as typeof category)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors",
              category === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
        <span className="mx-1 w-px bg-border" />
        {(["all", "common", "uncommon", "rare", "epic", "legendary"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setRarity(id)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors",
              rarity === id ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {id === "all" ? "همهٔ کیفیت‌ها" : RARITY_META[id].label}
          </button>
        ))}
      </div>

      <p className="text-[10px] text-muted-foreground">جای خالی چیدمان: {faNum(Math.max(0, slotsMax - slotsUsed))} از {faNum(slotsMax)}</p>

      <div className="space-y-2.5">
        {filtered.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">تجهیزی با این فیلترها پیدا نشد.</p>
        )}
        {filtered.map((item) => {
          const rarityInfo = RARITY_META[item.rarity];
          const canPlace = item.owned > 0 && slotsUsed < slotsMax;
          return (
            <div key={item.id} className="rounded-2xl border border-border/70 bg-card p-3">
              <div className="flex items-start gap-2.5">
                <div className={cn("rounded-xl border bg-gradient-to-br from-muted/60 to-background p-0.5", rarityInfo.chip)}>
                  <EquipmentThumb draw={item.draw} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[13px] font-extrabold">{item.name}</p>
                    <Badge variant="outline" className={cn("rounded-full px-1.5 py-0 text-[9px]", rarityInfo.chip)}>{rarityInfo.label}</Badge>
                    {item.category === "decor" && <Badge variant="outline" className="rounded-full px-1.5 py-0 text-[9px]">تزئینی</Badge>}
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted-foreground" dir="ltr">{item.enName}</p>
                  <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{item.description}</p>
                  <p className="mt-1 text-[10px] leading-5 text-primary/80">کاربرد علمی: {item.scientificRelevance}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                    <span>موجودی: <b className="text-foreground">{faNum(item.owned)}</b></span>
                    <span>در آزمایشگاه: <b className="text-foreground">{faNum(item.placed)}</b></span>
                    {item.locked && <span className="text-rose-500">نیاز به سطح {faNum(item.requiredLevel)}</span>}
                  </div>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                <span className="flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-400">
                  <Coins className="size-3.5" /> {faNum(item.price)} سکه
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-full px-3 text-[11px]"
                    disabled={!canPlace || item.owned <= item.placed || busyItemId === item.id}
                    onClick={() => onQuickPlace(item)}
                  >
                    <Layers className="ml-1 size-3.5" />
                    {item.owned <= item.placed && item.owned > 0 ? "همه چیده شده" : "چیدن در آزمایشگاه"}
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 rounded-full px-3 text-[11px]"
                    disabled={item.locked || !item.canAfford || busyItemId === item.id}
                    onClick={() => onBuy(item)}
                  >
                    <Coins className="ml-1 size-3.5" />
                    {busyItemId === item.id ? "در حال خرید…" : item.owned > 0 ? "خرید یکی دیگر" : "خرید"}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── Collection & achievements ───────────────────────── */

export function CollectionPanel({ specimens, achievements }: { specimens: LabSpecimen[]; achievements: LabAchievement[] }) {
  const [category, setCategory] = useState<string>("all");
  const found = specimens.filter((s) => s.discovered).length;
  const categories = Object.keys(SPECIMEN_CATEGORIES);
  const filtered = specimens.filter((s) => category === "all" || s.category === category);

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-extrabold">مجموعهٔ نمونه‌های علمی</h3>
        <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
          با کامل‌کردن مأموریت‌ها نمونه‌های جدید کشف کن. اطلاعات علمی این بخش آموزشی است.
        </p>
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span>پیشرفت مجموعه</span>
          <span className="text-primary">{faNum(found)} از {faNum(specimens.length)}</span>
        </div>
        <Progress value={(found / Math.max(1, specimens.length)) * 100} className="mt-2 h-2" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={cn(
            "rounded-full border px-2.5 py-1 text-[10px] font-semibold",
            category === "all" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground",
          )}
        >
          همه
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[10px] font-semibold",
              category === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground",
            )}
          >
            {SPECIMEN_CATEGORIES[c].label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filtered.map((s) => {
          const rarityInfo = RARITY_META[s.rarity];
          return (
            <div
              key={s.id}
              className={cn(
                "rounded-2xl border p-3",
                s.discovered ? "border-border/70 bg-card" : "border-dashed border-border/70 bg-muted/20",
              )}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl border",
                    s.discovered ? "border-primary/25 bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground",
                  )}
                >
                  {s.discovered ? <Dna className="size-5" /> : <Lock className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className={cn("text-[13px] font-extrabold", !s.discovered && "text-muted-foreground")}>
                      {s.discovered ? s.name : "نمونهٔ کشف‌نشده"}
                    </p>
                    {s.discovered && <Badge variant="outline" className={cn("rounded-full px-1.5 py-0 text-[9px]", rarityInfo.chip)}>{rarityInfo.label}</Badge>}
                    <Badge variant="secondary" className="rounded-full px-1.5 py-0 text-[9px]">{SPECIMEN_CATEGORIES[s.category]?.label ?? s.category}</Badge>
                  </div>
                  {s.discovered ? (
                    <>
                      {s.scientificName && <p className="mt-0.5 text-[10px] text-muted-foreground" dir="ltr">{s.scientificName}</p>}
                      <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{s.description}</p>
                      <ul className="mt-1.5 space-y-0.5">
                        {s.facts.map((f) => (
                          <li key={f} className="flex items-start gap-1.5 text-[10px] leading-5 text-foreground/80">
                            <span className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{s.discovery}</p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-1">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold"><Trophy className="size-4 text-amber-500" /> دستاوردها</h4>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {achievements.map((a) => (
            <div
              key={a.id}
              className={cn(
                "flex items-start gap-2 rounded-xl border p-2.5",
                a.unlocked ? "border-amber-400/40 bg-amber-500/10" : "border-border/70 bg-muted/20 opacity-70",
              )}
            >
              <Award className={cn("mt-0.5 size-4 shrink-0", a.unlocked ? "text-amber-500" : "text-muted-foreground")} />
              <div>
                <p className="text-[11px] font-bold">{a.title}</p>
                <p className="text-[10px] leading-4 text-muted-foreground">{a.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Skills ───────────────────────── */

export function SkillsPanel({ skills }: { skills: LabSkill[] }) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-extrabold">مهارت‌های علمی</h3>
        <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
          هر مأموریت به مهارت‌های مرتبط خودش تجربه می‌دهد. مهارت‌ها مسیر یادگیری تو را نشان می‌دهند و با مأموریت‌های تازه گره خورده‌اند.
        </p>
      </div>
      {skills.map((skill) => {
        const Icon = SKILL_ICONS[skill.id] ?? Sparkles;
        const gradient = SKILL_COLORS[skill.id] ?? "from-teal-500 to-emerald-600";
        return (
          <div key={skill.id} className="rounded-2xl border border-border/70 bg-card p-3">
            <div className="flex items-start gap-2.5">
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm", gradient)}>
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-extrabold">{skill.name}</p>
                  <Badge variant="secondary" className="shrink-0 rounded-full text-[10px]">سطح {faNum(skill.level)}</Badge>
                </div>
                <p className="mt-0.5 text-[10px] text-muted-foreground" dir="ltr">{skill.enName}</p>
                <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{skill.description}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Progress value={(skill.xpIntoLevel / Math.max(1, skill.xpForNext)) * 100} className="h-1.5 flex-1" />
                  <span className="shrink-0 text-[10px] text-muted-foreground">{faNum(skill.xpIntoLevel)} / {faNum(skill.xpForNext)} XP</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ───────────────────────── Lab upgrade ───────────────────────── */

function labLevelTitle(level: number) {
  if (level <= 1) return "آزمایشگاه پایه";
  if (level <= 2) return "آزمایشگاه مجهز";
  if (level <= 4) return "آزمایشگاه پیشرفته";
  if (level <= 5) return "آزمایشگاه تخصصی";
  return "آزمایشگاه جامع";
}

export function UpgradePanel({
  player,
  rooms,
  activeRoom,
  upgrading,
  onUpgrade,
  onSelectRoom,
}: {
  player: LabState["player"];
  rooms: LabRoom[];
  activeRoom: string;
  upgrading: boolean;
  onUpgrade: () => void;
  onSelectRoom: (roomId: string) => void;
}) {
  const cost = player.nextLabUpgradeCost;
  const maxed = cost === null;
  const canAfford = cost !== null && player.coins >= cost;
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-extrabold">توسعهٔ آزمایشگاه</h3>
        <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
          با توسعهٔ آزمایشگاه، ظرفیت چیدمان بیشتر می‌شود و اتاق‌های تخصصی جدید باز می‌شوند.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-teal-500/30 bg-gradient-to-br from-teal-600 via-emerald-700 to-slate-900 p-4 text-white">
        <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_85%_15%,rgba(255,255,255,0.5),transparent_45%)]" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-teal-100/80">سطح فعلی آزمایشگاه</span>
            <Badge className="border-0 bg-white/15 text-white">سطح {faNum(player.labLevel)} از {faNum(player.maxLabLevel)}</Badge>
          </div>
          <p className="mt-2 text-xl font-black">{labLevelTitle(player.labLevel)}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/10 px-2 py-2 backdrop-blur">
              <p className="text-base font-black">{faNum(player.labSlots)}</p>
              <p className="text-[10px] text-teal-50/80">ظرفیت چیدمان</p>
            </div>
            <div className="rounded-xl bg-white/10 px-2 py-2 backdrop-blur">
              <p className="text-base font-black">{faNum(player.labLevel + 1)}</p>
              <p className="text-[10px] text-teal-50/80">سطح بعدی</p>
            </div>
            <div className="rounded-xl bg-white/10 px-2 py-2 backdrop-blur">
              <p className="text-base font-black">{faNum(player.coins)}</p>
              <p className="text-[10px] text-teal-50/80">سکهٔ تو</p>
            </div>
          </div>
          {maxed ? (
            <p className="mt-4 rounded-xl bg-white/10 px-3 py-2 text-center text-[11px]">آزمایشگاه به بالاترین سطح توسعه رسیده است.</p>
          ) : (
            <Button
              className="mt-4 h-10 w-full rounded-full bg-white text-primary hover:bg-white/90"
              disabled={!canAfford || upgrading}
              onClick={onUpgrade}
            >
              <TrendingUp className="ml-1.5 size-4" />
              {upgrading ? "در حال توسعه…" : `توسعه به سطح ${faNum(player.labLevel + 1)} — ${faNum(cost ?? 0)} سکه`}
            </Button>
          )}
          {!maxed && !canAfford && (
            <p className="mt-2 text-center text-[10px] text-amber-200">سکهٔ کافی نداری؛ با مأموریت‌های روزانه و هفتگی سکه جمع کن.</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-extrabold">اتاق‌های آزمایشگاه</h4>
        {rooms.map((room) => (
          <div key={room.id} className={cn("rounded-2xl border p-3", room.unlocked ? "border-border/70 bg-card" : "border-dashed border-border/70 bg-muted/20")}>
            <div className="flex items-start gap-2.5">
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", room.unlocked ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                {room.unlocked ? <Home className="size-4.5" /> : <Lock className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[13px] font-bold">{room.name}</p>
                  {activeRoom === room.id && <Badge className="rounded-full px-1.5 py-0 text-[9px]">اتاق فعال</Badge>}
                </div>
                <p className="mt-0.5 text-[10px] text-muted-foreground" dir="ltr">{room.enName}</p>
                <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{room.description}</p>
                {room.unlocked ? (
                  activeRoom !== room.id && (
                    <Button size="sm" variant="outline" className="mt-2 h-8 rounded-full px-3 text-[11px]" onClick={() => onSelectRoom(room.id)}>
                      ورود به اتاق
                    </Button>
                  )
                ) : (
                  <p className="mt-1.5 text-[10px] font-semibold text-rose-500">با رسیدن آزمایشگاه به سطح {faNum(room.unlockLabLevel)} باز می‌شود.</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Leaderboard ───────────────────────── */

export function LeaderboardPanel() {
  const rows = useQuery(api.genovaLab.getLeaderboard, {});
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-extrabold">جدول پژوهشگران</h3>
        <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">۲۰ دانشمند برتر GENOVA LAB بر اساس مجموع امتیاز تجربه.</p>
      </div>
      {rows === undefined ? (
        <p className="py-8 text-center text-xs text-muted-foreground">در حال بارگذاری جدول…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-xs text-muted-foreground">هنوز کسی وارد آزمایشگاه نشده؛ اولین نفر باش!</p>
      ) : (
        <div className="space-y-1.5">
          {rows.map((row) => (
            <div
              key={`${row.rank}-${row.displayName}`}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-3 py-2",
                row.isMe ? "border-primary/50 bg-primary/10" : "border-border/70 bg-card",
              )}
            >
              <span className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-black",
                row.rank === 1 ? "bg-amber-400/20 text-amber-600 dark:text-amber-300" : row.rank <= 3 ? "bg-sky-400/15 text-sky-600 dark:text-sky-300" : "bg-muted text-muted-foreground",
              )}>
                {faNum(row.rank)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{row.displayName}{row.isMe ? " (تو)" : ""}</p>
                <p className="text-[10px] text-muted-foreground">سطح {faNum(row.level)} · آزمایشگاه {faNum(row.labLevel)} · {faNum(row.specimens)} نمونه</p>
              </div>
              <span className="shrink-0 text-[11px] font-extrabold text-primary">{faNum(row.totalXp)} XP</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Admin panel ───────────────────────── */

const LEDGER_LABELS: Record<string, string> = {
  quest_reward: "پاداش مأموریت",
  purchase: "خرید تجهیز",
  lab_upgrade: "توسعهٔ آزمایشگاه",
  admin_adjust: "تنظیم مدیریت",
};

const EVENT_LABELS: Record<string, string> = {
  player_joined: "ورود بازیکن جدید",
  session: "نشست روزانه",
  quest_answer: "پاسخ مأموریت",
  quest_completed: "تکمیل مأموریت",
  purchase: "خرید",
  lab_upgrade: "توسعهٔ آزمایشگاه",
  specimen_discovered: "کشف نمونه",
};

export function AdminPanel() {
  const overview = useQuery(api.genovaLab.adminOverview, {}) as any;
  const setProgression = useMutation(api.genovaLab.adminSetProgression);
  const [xpBase, setXpBase] = useState("100");
  const [xpStep, setXpStep] = useState("50");
  const [dailyLimit, setDailyLimit] = useState("80");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (overview?.config) {
      setXpBase(String(overview.config.xpBase));
      setXpStep(String(overview.config.xpStep));
      setDailyLimit(String(overview.config.dailyAttemptLimit));
    }
  }, [overview?.config?.xpBase, overview?.config?.xpStep, overview?.config?.dailyAttemptLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  if (overview === undefined) {
    return <p className="py-10 text-center text-xs text-muted-foreground">در حال بارگذاری گزارش مدیریتی…</p>;
  }

  const stats = overview.stats;
  const statCards = [
    { label: "بازیکنان", value: faNum(stats.totalPlayers), icon: Users },
    { label: "فعال امروز", value: faNum(stats.activeToday), icon: Activity },
    { label: "میانگین سطح", value: faNum(stats.avgLevel), icon: TrendingUp },
    { label: "مأموریت‌های کامل‌شده", value: faNum(stats.totalQuests), icon: CheckCircle2 },
    { label: "سکهٔ در گردش", value: faNum(stats.totalCoins), icon: Coins },
    { label: "نمونه‌های کشف‌شده", value: faNum(stats.totalSpecimens), icon: Dna },
  ];

  const saveConfig = async () => {
    setSaving(true);
    try {
      await setProgression({
        xpBase: Number(xpBase),
        xpStep: Number(xpStep),
        dailyAttemptLimit: Number(dailyLimit),
      });
      toast.success("تنظیمات پیشرفت ذخیره شد.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "خطا در ذخیرهٔ تنظیمات");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="flex items-center gap-1.5 text-sm font-extrabold"><ShieldCheck className="size-4 text-primary" /> پنل مدیریت GENOVA LAB</h3>
        <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
          مشاهدهٔ بازیکنان، اقتصاد، رویدادها و تنظیم فرمول پیشرفت. پاسخ‌ها و پاداش‌ها همیشه سمت سرور بررسی می‌شوند.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {statCards.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border/70 bg-card p-3">
            <s.icon className="size-4 text-primary" />
            <p className="mt-1.5 text-lg font-black">{s.value}</p>
            <p className="text-[10px] leading-4 text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-3">
        <h4 className="text-xs font-extrabold">فرمول پیشرفت و سهمیهٔ پاسخ روزانه</h4>
        <p className="mt-1 text-[10px] leading-5 text-muted-foreground">
          XP لازم برای سطح بعد = پایه + گام × (سطح فعلی − ۱). تغییرات فقط روی محاسبات بعدی اعمال می‌شود.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground">XP پایه</span>
            <Input type="number" value={xpBase} onChange={(e) => setXpBase(e.target.value)} className="h-9 text-xs" dir="ltr" />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground">گام XP</span>
            <Input type="number" value={xpStep} onChange={(e) => setXpStep(e.target.value)} className="h-9 text-xs" dir="ltr" />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground">سقف پاسخ روزانه</span>
            <Input type="number" value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} className="h-9 text-xs" dir="ltr" />
          </label>
        </div>
        <Button size="sm" className="mt-3 rounded-full" disabled={saving} onClick={saveConfig}>
          <Save className="ml-1.5 size-3.5" /> {saving ? "در حال ذخیره…" : "ذخیرهٔ تنظیمات"}
        </Button>
        <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
          محتوای علمی، تجهیزات و مأموریت‌ها در کد نسخه‌بندی‌شده نگهداری می‌شوند؛ ویرایش آن‌ها از طریق انتشار نسخهٔ جدید انجام می‌شود.
        </p>
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-3">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold"><Users className="size-3.5 text-primary" /> بازیکنان (۴۰ نفر برتر)</h4>
        {overview.players.length === 0 ? (
          <p className="mt-3 text-[11px] text-muted-foreground">هنوز بازیکنی ثبت نشده است.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[520px] text-[10px]">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="px-2 py-1.5 text-right font-medium">نام</th>
                  <th className="px-2 py-1.5 text-right font-medium">سطح</th>
                  <th className="px-2 py-1.5 text-right font-medium">XP کل</th>
                  <th className="px-2 py-1.5 text-right font-medium">سکه</th>
                  <th className="px-2 py-1.5 text-right font-medium">آزمایشگاه</th>
                  <th className="px-2 py-1.5 text-right font-medium">مأموریت</th>
                  <th className="px-2 py-1.5 text-right font-medium">آخرین فعالیت</th>
                </tr>
              </thead>
              <tbody>
                {overview.players.map((p: any) => (
                  <tr key={p.userId} className="border-b last:border-0">
                    <td className="px-2 py-1.5 font-semibold">{p.displayName}</td>
                    <td className="px-2 py-1.5">{faNum(p.level)}</td>
                    <td className="px-2 py-1.5">{faNum(p.totalXp)}</td>
                    <td className="px-2 py-1.5">{faNum(p.coins)}</td>
                    <td className="px-2 py-1.5">{faNum(p.labLevel)}</td>
                    <td className="px-2 py-1.5">{faNum(p.questsCompleted)}</td>
                    <td className="px-2 py-1.5 text-muted-foreground" dir="ltr">{p.lastActiveDay}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-3">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold"><Coins className="size-3.5 text-amber-500" /> آخرین تراکنش‌های اقتصادی</h4>
        {overview.ledger.length === 0 ? (
          <p className="mt-2 text-[11px] text-muted-foreground">تراکنشی ثبت نشده است.</p>
        ) : (
          <div className="mt-2 space-y-1.5">
            {overview.ledger.map((row: any) => (
              <div key={row._id} className="flex items-center justify-between gap-2 rounded-xl bg-muted/40 px-2.5 py-1.5 text-[10px]">
                <span className="min-w-0 truncate"><b>{row.displayName}</b> · {LEDGER_LABELS[row.kind] ?? row.kind} · {row.memo}</span>
                <span className={cn("shrink-0 font-bold", row.coinDelta >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500")} dir="ltr">
                  {row.coinDelta >= 0 ? "+" : ""}{row.coinDelta}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-3">
        <h4 className="flex items-center gap-1.5 text-xs font-extrabold"><RefreshCw className="size-3.5 text-primary" /> آخرین رویدادها</h4>
        {overview.events.length === 0 ? (
          <p className="mt-2 text-[11px] text-muted-foreground">رویدادی ثبت نشده است.</p>
        ) : (
          <div className="mt-2 space-y-1">
            {overview.events.map((e: any) => (
              <div key={e._id} className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                <span className="truncate"><b className="text-foreground">{e.displayName}</b> · {EVENT_LABELS[e.type] ?? e.type}</span>
                <span className="shrink-0" dir="ltr">{new Date(e.createdAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
