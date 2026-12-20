/**
 * GENOVA LAB — backend
 *
 * Every reward, purchase, quest answer and laboratory layout is validated here.
 * The browser never receives correct answers and never decides XP or coin
 * balances. Writes that grant value carry an idempotency key and a ledger row.
 */
import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { getCurrentUser } from "./users";
import {
  LAB_ACHIEVEMENTS,
  LAB_ITEMS,
  LAB_PROGRESSION_DEFAULT,
  LAB_QUESTS,
  LAB_QUICK_QUESTIONS,
  LAB_ROOMS,
  LAB_SHIFT,
  LAB_SKILLS,
  LAB_SPECIMENS,
  findItem,
  findQuest,
  findQuickQuestion,
  labSlotsFor,
  labUpgradeCost,
  levelTitle,
  periodKeys,
  publicItem,
  publicQuest,
  publicQuickQuestion,
  questPeriodKey,
  roomUnlocked,
  skillLevelFor,
  xpForLevel,
  type LabProgression,
} from "./genovaLabData";

const GRID_W = 8;
const GRID_H = 6;
const MAX_LAB_LEVEL = 10;
const FLOOR_THEMES = ["teal", "sand", "slate", "violet"];
const WALL_THEMES = ["mint", "navy", "ivory", "lavender"];
const MAX_TRIES_PER_QUEST = 20;

const STARTER_ITEMS: { itemId: string; quantity: number }[] = [
  { itemId: "beaker_250", quantity: 1 },
  { itemId: "test_tube_rack", quantity: 1 },
  { itemId: "pipette_basic", quantity: 1 },
  { itemId: "microscope", quantity: 1 },
  { itemId: "computer_station", quantity: 1 },
];

const STARTER_PLACEMENTS = [
  { id: "start-microscope", itemId: "microscope", x: 2, y: 1, rotation: 0 },
  { id: "start-rack", itemId: "test_tube_rack", x: 5, y: 1, rotation: 0 },
  { id: "start-beaker", itemId: "beaker_250", x: 3, y: 3, rotation: 0 },
  { id: "start-computer", itemId: "computer_station", x: 5, y: 3, rotation: 0 },
];

/* ───────────────────────── helpers ───────────────────────── */

function clampProgression(input: Partial<LabProgression>): LabProgression {
  const clamp = (n: unknown, min: number, max: number, fallback: number) => {
    const value = Number(n);
    if (!Number.isFinite(value)) return fallback;
    return Math.max(min, Math.min(max, Math.round(value)));
  };
  return {
    xpBase: clamp(input.xpBase, 50, 1000, LAB_PROGRESSION_DEFAULT.xpBase),
    xpStep: clamp(input.xpStep, 10, 500, LAB_PROGRESSION_DEFAULT.xpStep),
    maxLevel: LAB_PROGRESSION_DEFAULT.maxLevel,
    dailyAttemptLimit: clamp(input.dailyAttemptLimit, 20, 300, LAB_PROGRESSION_DEFAULT.dailyAttemptLimit),
    startingCoins: clamp(input.startingCoins, 50, 1000, LAB_PROGRESSION_DEFAULT.startingCoins),
    skillXpPerLevel: clamp(input.skillXpPerLevel, 50, 500, LAB_PROGRESSION_DEFAULT.skillXpPerLevel),
  };
}

async function getConfig(ctx: QueryCtx): Promise<LabProgression> {
  const row = await ctx.db
    .query("genovaLabConfig")
    .withIndex("by_key", (q) => q.eq("key", "progression"))
    .first();
  return clampProgression((row?.value ?? {}) as Partial<LabProgression>);
}

async function getPlayer(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db
    .query("genovaLabPlayers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();
}

function requireUser(user: Doc<"users"> | null): Doc<"users"> {
  if (!user) throw new Error("برای ورود به GENOVA LAB وارد حساب ژنوا شوید.");
  return user;
}

function isAdminUser(user: Doc<"users">) {
  return user.role === "admin" || user.role === "site_admin";
}

/** GENOVA LAB follows its switch in the admin «تنظیمات بازی» section (siteSettings genovaLab.enabled). */
async function isLabEnabled(ctx: QueryCtx) {
  const row = await ctx.db
    .query("siteSettings")
    .withIndex("by_key", (q) => q.eq("key", "genovaLab.enabled"))
    .first();
  if (!row) return true;
  try {
    return JSON.parse(row.value) !== false;
  } catch {
    return true;
  }
}

async function ensureLabEnabled(ctx: QueryCtx) {
  if (!(await isLabEnabled(ctx))) {
    throw new Error("محیط GENOVA LAB در حال توسعه است و در دسترس نیست.");
  }
}

async function addItem(
  ctx: MutationCtx,
  userId: Id<"users">,
  itemId: string,
  quantity = 1,
  now = Date.now(),
) {
  const existing = await ctx.db
    .query("genovaLabInventory")
    .withIndex("by_user_item", (q) => q.eq("userId", userId).eq("itemId", itemId))
    .first();
  if (existing) {
    await ctx.db.patch(existing._id, {
      quantity: existing.quantity + quantity,
      updatedAt: now,
    });
  } else {
    await ctx.db.insert("genovaLabInventory", {
      userId,
      itemId,
      quantity,
      createdAt: now,
      updatedAt: now,
    });
  }
}

async function notify(
  ctx: MutationCtx,
  userId: Id<"users">,
  title: string,
  body: string,
  tone: "success" | "info" | "reward" = "info",
  now = Date.now(),
) {
  await ctx.db.insert("genovaLabNotifications", {
    userId,
    title,
    body,
    tone,
    read: false,
    createdAt: now,
  });
}

async function logEvent(
  ctx: MutationCtx,
  userId: Id<"users">,
  type: string,
  meta?: unknown,
  now = Date.now(),
) {
  await ctx.db.insert("genovaLabEvents", {
    userId,
    type,
    meta: meta ?? null,
    createdAt: now,
  });
}

function cleanRequestId(raw: string) {
  const id = String(raw ?? "").trim();
  if (id.length < 4 || id.length > 90) throw new Error("شناسهٔ درخواست نامعتبر است.");
  return id;
}

function evaluateAchievements(args: {
  level: number;
  labLevel: number;
  questsCompleted: number;
  specimensCount: number;
  completedDailyIds: string[];
}) {
  const ids: string[] = [];
  if (args.questsCompleted >= 1) ids.push("first_steps");
  if (args.level >= 5) ids.push("level_5");
  if (args.level >= 10) ids.push("level_10");
  if (args.questsCompleted >= 5) ids.push("quests_5");
  if (args.specimensCount >= 5) ids.push("specimens_5");
  if (args.labLevel >= 3) ids.push("lab_level_3");
  if (args.labLevel >= 6) ids.push("lab_level_6");
  const allDaily = LAB_QUESTS.filter((q) => q.period === "daily").map((q) => q.id);
  if (allDaily.every((id) => args.completedDailyIds.includes(id))) ids.push("all_daily");
  return ids;
}

async function completedQuestIds(ctx: QueryCtx, userId: Id<"users">) {
  const rows = await ctx.db
    .query("genovaLabQuestProgress")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  return new Set(rows.filter((r) => r.status === "completed").map((r) => r.questId));
}

/* ───────────────────────── queries ───────────────────────── */

export const getState = query({
  args: { roomId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!(await isLabEnabled(ctx))) {
      return {
        authenticated: !!user,
        disabled: true as const,
        hasPlayer: false as const,
        isAdmin: !!user && isAdminUser(user),
      };
    }
    if (!user) return { authenticated: false as const };

    const player = await getPlayer(ctx, user._id);
    if (!player) return { authenticated: true as const, hasPlayer: false as const, isAdmin: isAdminUser(user) };

    const cfg = await getConfig(ctx);
    const keys = periodKeys();
    const inventoryDocs = await ctx.db
      .query("genovaLabInventory")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const layoutDocs = await ctx.db
      .query("genovaLabLayouts")
      .withIndex("by_user_room", (q) => q.eq("userId", user._id))
      .collect();
    const progressDocs = await ctx.db
      .query("genovaLabQuestProgress")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const notifications = await ctx.db
      .query("genovaLabNotifications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(12);

    const inventoryMap = new Map<string, number>();
    for (const row of inventoryDocs) inventoryMap.set(row.itemId, row.quantity);

    const placedByItem = new Map<string, number>();
    for (const layout of layoutDocs) {
      for (const p of layout.placements) {
        placedByItem.set(p.itemId, (placedByItem.get(p.itemId) ?? 0) + 1);
      }
    }

    const completedOnce = new Set(
      progressDocs.filter((p) => p.status === "completed").map((p) => p.questId),
    );

    const quests = LAB_QUESTS.map((quest) => {
      const periodKey = questPeriodKey(quest.period, keys);
      const progress = progressDocs.find((p) => p.questId === quest.id && p.periodKey === periodKey);
      const completed = progress?.status === "completed";
      const levelOk = player.level >= quest.minLevel;
      const requiresOk = !quest.requiresQuest || completedOnce.has(quest.requiresQuest);
      return {
        ...publicQuest(quest),
        periodKey,
        progress: {
          step: completed ? quest.steps.length : (progress?.step ?? 0),
          status: completed ? ("completed" as const) : ("in_progress" as const),
          attempts: progress?.attempts ?? 0,
        },
        unlocked: levelOk && requiresOk,
        completed,
        lockReason: !levelOk
          ? `به سطح ${quest.minLevel} برس`
          : !requiresOk
            ? `ابتدا مأموریت «${findQuest(quest.requiresQuest ?? "")?.title ?? ""}» را کامل کن`
            : null,
      };
    });

    const skills = LAB_SKILLS.map((skill) => {
      const xp = player.skills.find((s) => s.skillId === skill.id)?.xp ?? 0;
      const level = skillLevelFor(xp, cfg);
      return {
        ...skill,
        xp,
        level,
        xpIntoLevel: xp % cfg.skillXpPerLevel,
        xpForNext: cfg.skillXpPerLevel,
      };
    });

    const discoveredSet = new Set(player.discoveredSpecimens);
    const specimens = LAB_SPECIMENS.map((specimen) => ({
      ...specimen,
      discovered: discoveredSet.has(specimen.id),
      count: discoveredSet.size,
    }));

    const items = LAB_ITEMS.map((item) => ({
      ...publicItem(item),
      owned: inventoryMap.get(item.id) ?? 0,
      placed: placedByItem.get(item.id) ?? 0,
      locked: player.level < item.requiredLevel,
      canAfford: player.coins >= item.price,
    }));

    const requestedRoom = args.roomId && roomUnlocked(args.roomId, player.labLevel) ? args.roomId : null;
    const activeRoom = requestedRoom ?? (roomUnlocked(player.activeRoom, player.labLevel) ? player.activeRoom : "main");
    const activeLayout = layoutDocs.find((l) => l.roomId === activeRoom);
    const layout = activeLayout
      ? { roomId: activeRoom, placements: activeLayout.placements, floorTheme: activeLayout.floorTheme, wallTheme: activeLayout.wallTheme }
      : {
          roomId: activeRoom,
          placements: activeRoom === "main" ? STARTER_PLACEMENTS : [],
          floorTheme: "teal",
          wallTheme: "mint",
        };

    const achievementIds = evaluateAchievements({
      level: player.level,
      labLevel: player.labLevel,
      questsCompleted: player.questsCompleted,
      specimensCount: discoveredSet.size,
      completedDailyIds: player.dailyKey === keys.dayKey ? player.dailyCompleted : [],
    });
    const allAchievements = Array.from(new Set([...player.achievements, ...achievementIds]));

    const xpNeeded = xpForLevel(player.level, cfg);
    const nextCost = player.labLevel >= MAX_LAB_LEVEL ? null : labUpgradeCost(player.labLevel);
    const title = levelTitle(player.level);

    return {
      authenticated: true as const,
      hasPlayer: true as const,
      isAdmin: isAdminUser(user),
      config: cfg,
      periodKeys: keys,
      player: {
        _id: player._id,
        displayName: player.displayName,
        xp: player.xp,
        xpNeeded,
        totalXp: player.totalXp,
        level: player.level,
        title,
        coins: player.coins,
        labLevel: player.labLevel,
        labSlots: player.labSlots,
        activeRoom,
        soundEnabled: player.soundEnabled,
        questsCompleted: player.questsCompleted,
        specimensCount: discoveredSet.size,
        nextLabUpgradeCost: nextCost,
        nextLabSlots: player.labLevel >= MAX_LAB_LEVEL ? player.labSlots : labSlotsFor(player.labLevel + 1),
        maxLabLevel: MAX_LAB_LEVEL,
      },
      quests,
      items,
      skills,
      specimens,
      layout,
      rooms: LAB_ROOMS.map((room) => ({ ...room, unlocked: player.labLevel >= room.unlockLabLevel })),
      achievements: LAB_ACHIEVEMENTS.map((a) => ({ ...a, unlocked: allAchievements.includes(a.id) })),
      inventory: inventoryDocs.map((row) => ({
        itemId: row.itemId,
        quantity: row.quantity,
        placed: placedByItem.get(row.itemId) ?? 0,
      })),
      notifications: notifications.map((n) => ({
        _id: n._id,
        title: n.title,
        body: n.body,
        tone: n.tone,
        read: n.read,
        createdAt: n.createdAt,
      })),
      unreadCount: notifications.filter((n) => !n.read).length,
    };
  },
});

export const getLeaderboard = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isLabEnabled(ctx))) return [];
    const user = await getCurrentUser(ctx);
    const rows = await ctx.db
      .query("genovaLabPlayers")
      .withIndex("by_totalXp")
      .order("desc")
      .take(20);
    return rows.map((row, index) => ({
      rank: index + 1,
      displayName: row.displayName,
      level: row.level,
      totalXp: row.totalXp,
      labLevel: row.labLevel,
      specimens: row.discoveredSpecimens.length,
      isMe: !!user && row.userId === user._id,
    }));
  },
});

export const adminOverview = query({
  args: {},
  handler: async (ctx) => {
    const user = requireUser(await getCurrentUser(ctx));
    if (!isAdminUser(user)) throw new Error("دسترسی مدیریتی لازم است.");
    const keys = periodKeys();
    const players = await ctx.db.query("genovaLabPlayers").collect();
    const ledger = await ctx.db
      .query("genovaLabLedger")
      .withIndex("by_created")
      .order("desc")
      .take(30);
    const events = await ctx.db
      .query("genovaLabEvents")
      .withIndex("by_created")
      .order("desc")
      .take(30);
    const names = new Map<string, string>();
    for (const p of players) names.set(p.userId, p.displayName);
    const cfg = await getConfig(ctx);
    const totalQuests = players.reduce((sum, p) => sum + p.questsCompleted, 0);
    const totalCoins = players.reduce((sum, p) => sum + p.coins, 0);
    const totalSpecimens = players.reduce((sum, p) => sum + p.discoveredSpecimens.length, 0);
    return {
      stats: {
        totalPlayers: players.length,
        activeToday: players.filter((p) => p.lastActiveDay === keys.dayKey).length,
        avgLevel: players.length ? Math.round((players.reduce((s, p) => s + p.level, 0) / players.length) * 10) / 10 : 0,
        totalQuests,
        totalCoins,
        totalSpecimens,
        activeTodayDate: keys.dayKey,
      },
      players: players
        .slice()
        .sort((a, b) => b.totalXp - a.totalXp)
        .slice(0, 40)
        .map((p) => ({
          userId: p.userId,
          displayName: p.displayName,
          level: p.level,
          totalXp: p.totalXp,
          coins: p.coins,
          labLevel: p.labLevel,
          questsCompleted: p.questsCompleted,
          specimens: p.discoveredSpecimens.length,
          lastActiveDay: p.lastActiveDay,
        })),
      ledger: ledger.map((row) => ({
        _id: row._id,
        displayName: names.get(row.userId) ?? "دانشمند ژنوا",
        kind: row.kind,
        xpDelta: row.xpDelta,
        coinDelta: row.coinDelta,
        coinBalanceAfter: row.coinBalanceAfter,
        memo: row.memo,
        createdAt: row.createdAt,
      })),
      events: events.map((e) => ({
        _id: e._id,
        displayName: names.get(e.userId) ?? "دانشمند ژنوا",
        type: e.type,
        meta: e.meta ?? null,
        createdAt: e.createdAt,
      })),
      config: cfg,
    };
  },
});

/* ───────────────────────── mutations ───────────────────────── */

export const bootstrap = mutation({
  args: {},
  handler: async (ctx) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const existing = await getPlayer(ctx, user._id);
    if (existing) return { ok: true, playerId: existing._id, created: false };

    const now = Date.now();
    const keys = periodKeys(now);
    const cfg = await getConfig(ctx);
    const playerId = await ctx.db.insert("genovaLabPlayers", {
      userId: user._id,
      displayName: user.name || user.firstName || "دانشمند ژنوا",
      xp: 0,
      totalXp: 0,
      level: 1,
      coins: cfg.startingCoins,
      labLevel: 1,
      labSlots: labSlotsFor(1),
      activeRoom: "main",
      soundEnabled: true,
      skills: LAB_SKILLS.map((s) => ({ skillId: s.id, xp: 0 })),
      discoveredSpecimens: [],
      achievements: [],
      questsCompleted: 0,
      dailyKey: keys.dayKey,
      dailyCompleted: [],
      lastActiveDay: keys.dayKey,
      createdAt: now,
      updatedAt: now,
    });

    for (const starter of STARTER_ITEMS) {
      await ctx.db.insert("genovaLabInventory", {
        userId: user._id,
        itemId: starter.itemId,
        quantity: starter.quantity,
        createdAt: now,
        updatedAt: now,
      });
    }

    await ctx.db.insert("genovaLabLayouts", {
      userId: user._id,
      roomId: "main",
      placements: STARTER_PLACEMENTS,
      floorTheme: "teal",
      wallTheme: "mint",
      updatedAt: now,
    });

    await ctx.db.insert("genovaLabLedger", {
      userId: user._id,
      kind: "admin_adjust",
      xpDelta: 0,
      coinDelta: cfg.startingCoins,
      coinBalanceAfter: cfg.startingCoins,
      memo: "موجودی و تجهیزات اولیهٔ آزمایشگاه",
      idempotencyKey: `bootstrap:${user._id}`,
      createdAt: now,
    });

    await notify(
      ctx,
      user._id,
      "به GENOVA LAB خوش آمدی",
      "آزمایشگاه اولیه‌ات آماده است. اولین مأموریت علمی را شروع کن و آزمایشگاهت را توسعه بده.",
      "success",
      now,
    );
    await logEvent(ctx, user._id, "player_joined", { labLevel: 1 }, now);
    return { ok: true, playerId, created: true };
  },
});

export const recordSession = mutation({
  args: {},
  handler: async (ctx) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const player = await getPlayer(ctx, user._id);
    if (!player) return { ok: false };
    const now = Date.now();
    const keys = periodKeys(now);
    if (player.lastActiveDay !== keys.dayKey) {
      await ctx.db.patch(player._id, { lastActiveDay: keys.dayKey, updatedAt: now });
      await logEvent(ctx, user._id, "session", { dayKey: keys.dayKey }, now);
    }
    return { ok: true };
  },
});

export const setSound = mutation({
  args: { enabled: v.boolean() },
  handler: async (ctx, args) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const player = await getPlayer(ctx, user._id);
    if (!player) return { ok: false };
    await ctx.db.patch(player._id, { soundEnabled: args.enabled, updatedAt: Date.now() });
    return { ok: true };
  },
});

export const selectRoom = mutation({
  args: { roomId: v.string() },
  handler: async (ctx, args) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const player = await getPlayer(ctx, user._id);
    if (!player) throw new Error("ابتدا بازی را شروع کن.");
    if (!LAB_ROOMS.some((r) => r.id === args.roomId)) throw new Error("اتاق انتخاب‌شده معتبر نیست.");
    if (!roomUnlocked(args.roomId, player.labLevel)) throw new Error("این اتاق هنوز باز نشده است.");
    await ctx.db.patch(player._id, { activeRoom: args.roomId, updatedAt: Date.now() });
    return { ok: true, roomId: args.roomId };
  },
});

export const saveLayout = mutation({
  args: {
    roomId: v.string(),
    placements: v.array(
      v.object({
        id: v.string(),
        itemId: v.string(),
        x: v.number(),
        y: v.number(),
        rotation: v.number(),
      }),
    ),
    floorTheme: v.string(),
    wallTheme: v.string(),
  },
  handler: async (ctx, args) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const player = await getPlayer(ctx, user._id);
    if (!player) throw new Error("ابتدا بازی را شروع کن.");
    if (!LAB_ROOMS.some((r) => r.id === args.roomId)) throw new Error("اتاق انتخاب‌شده معتبر نیست.");
    if (!roomUnlocked(args.roomId, player.labLevel)) throw new Error("این اتاق هنوز باز نشده است.");
    if (!FLOOR_THEMES.includes(args.floorTheme) || !WALL_THEMES.includes(args.wallTheme)) {
      throw new Error("طرح انتخاب‌شده معتبر نیست.");
    }
    if (args.placements.length > player.labSlots) {
      throw new Error(`ظرفیت چیدمان آزمایشگاه ${player.labSlots} قطعه است.`);
    }
    if (args.placements.length > GRID_W * GRID_H) throw new Error("تعداد قطعات بیش از ظرفیت اتاق است.");

    const inventoryDocs = await ctx.db
      .query("genovaLabInventory")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const inventoryMap = new Map(inventoryDocs.map((row) => [row.itemId, row.quantity]));

    const allLayouts = await ctx.db
      .query("genovaLabLayouts")
      .withIndex("by_user_room", (q) => q.eq("userId", user._id))
      .collect();
    const placedElsewhere = new Map<string, number>();
    for (const layout of allLayouts) {
      if (layout.roomId === args.roomId) continue;
      for (const p of layout.placements) {
        placedElsewhere.set(p.itemId, (placedElsewhere.get(p.itemId) ?? 0) + 1);
      }
    }

    const seenIds = new Set<string>();
    const seenCells = new Set<string>();
    const placedHere = new Map<string, number>();
    const cleanPlacements = args.placements.map((p) => {
      const id = String(p.id ?? "").trim();
      if (!id || id.length > 80 || seenIds.has(id)) throw new Error("شناسهٔ قطعه نامعتبر یا تکراری است.");
      seenIds.add(id);
      const item = findItem(p.itemId);
      if (!item) throw new Error("قطعهٔ انتخاب‌شده در فهرست تجهیزات وجود ندارد.");
      if (!Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 0 || p.x >= GRID_W || p.y < 0 || p.y >= GRID_H) {
        throw new Error("محل قرارگیری قطعه خارج از محدودهٔ آزمایشگاه است.");
      }
      const cell = `${p.x}:${p.y}`;
      if (seenCells.has(cell)) throw new Error("دو قطعه نمی‌توانند در یک خانه قرار بگیرند.");
      seenCells.add(cell);
      if (!Number.isFinite(p.rotation)) throw new Error("زاویهٔ چرخش قطعه معتبر نیست.");
      const rotation = ((Math.round(p.rotation / 90) * 90) % 360 + 360) % 360;
      placedHere.set(p.itemId, (placedHere.get(p.itemId) ?? 0) + 1);
      return { id, itemId: p.itemId, x: p.x, y: p.y, rotation };
    });

    for (const [itemId, count] of placedHere) {
      const owned = inventoryMap.get(itemId) ?? 0;
      if ((placedElsewhere.get(itemId) ?? 0) + count > owned) {
        throw new Error(`تعداد قطعهٔ «${findItem(itemId)?.name ?? itemId}» بیش از موجودی کوله‌پشتی است.`);
      }
    }

    const now = Date.now();
    const existing = allLayouts.find((l) => l.roomId === args.roomId);
    if (existing) {
      await ctx.db.patch(existing._id, {
        placements: cleanPlacements,
        floorTheme: args.floorTheme,
        wallTheme: args.wallTheme,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("genovaLabLayouts", {
        userId: user._id,
        roomId: args.roomId,
        placements: cleanPlacements,
        floorTheme: args.floorTheme,
        wallTheme: args.wallTheme,
        updatedAt: now,
      });
    }
    await ctx.db.patch(player._id, { updatedAt: now });
    return { ok: true, count: cleanPlacements.length };
  },
});

export const purchaseItem = mutation({
  args: { itemId: v.string(), requestId: v.string() },
  handler: async (ctx, args) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const player = await getPlayer(ctx, user._id);
    if (!player) throw new Error("ابتدا بازی را شروع کن.");
    const requestId = cleanRequestId(args.requestId);
    const idempotencyKey = `purchase:${user._id}:${requestId}`;
    const duplicate = await ctx.db
      .query("genovaLabLedger")
      .withIndex("by_idem", (q) => q.eq("idempotencyKey", idempotencyKey))
      .first();
    if (duplicate) return { ok: true, duplicate: true, coins: player.coins };

    const item = findItem(args.itemId);
    if (!item) throw new Error("این تجهیز در فهرست موجود نیست.");
    if (player.level < item.requiredLevel) throw new Error(`برای خرید این تجهیز به سطح ${item.requiredLevel} نیاز داری.`);
    if (player.coins < item.price) throw new Error("سکهٔ آزمایشگاه کافی نداری. مأموریت‌ها را کامل کن.");
    if (item.category === "equipment" && player.labLevel < 1) throw new Error("آزمایشگاه آماده نیست.");

    const now = Date.now();
    const coins = player.coins - item.price;
    await ctx.db.patch(player._id, { coins, updatedAt: now });
    await addItem(ctx, user._id, item.id, 1, now);
    await ctx.db.insert("genovaLabLedger", {
      userId: user._id,
      kind: "purchase",
      xpDelta: 0,
      coinDelta: -item.price,
      coinBalanceAfter: coins,
      memo: `خرید ${item.name}`,
      idempotencyKey,
      createdAt: now,
    });
    await notify(ctx, user._id, "تجهیز جدید خریداری شد", `${item.name} به کوله‌پشتی اضافه شد. آن را در آزمایشگاه بچین.`, "info", now);
    await logEvent(ctx, user._id, "purchase", { itemId: item.id, price: item.price }, now);
    return { ok: true, coins, itemId: item.id, itemName: item.name, duplicate: false };
  },
});

export const upgradeLab = mutation({
  args: { requestId: v.string() },
  handler: async (ctx, args) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const player = await getPlayer(ctx, user._id);
    if (!player) throw new Error("ابتدا بازی را شروع کن.");
    const requestId = cleanRequestId(args.requestId);
    const idempotencyKey = `lab_upgrade:${user._id}:${requestId}`;
    const duplicate = await ctx.db
      .query("genovaLabLedger")
      .withIndex("by_idem", (q) => q.eq("idempotencyKey", idempotencyKey))
      .first();
    if (duplicate) {
      return { ok: true, duplicate: true, labLevel: player.labLevel, labSlots: player.labSlots, coins: player.coins, unlockedRooms: [] as string[] };
    }
    if (player.labLevel >= MAX_LAB_LEVEL) throw new Error("آزمایشگاه به بالاترین سطح توسعه رسیده است.");
    const cost = labUpgradeCost(player.labLevel);
    if (player.coins < cost) throw new Error(`برای توسعهٔ آزمایشگاه ${cost} سکه لازم است.`);

    const now = Date.now();
    const newLevel = player.labLevel + 1;
    const newSlots = labSlotsFor(newLevel);
    const coins = player.coins - cost;
    const unlockedRooms = LAB_ROOMS.filter((r) => r.unlockLabLevel === newLevel).map((r) => r.name);

    await ctx.db.patch(player._id, { labLevel: newLevel, labSlots: newSlots, coins, updatedAt: now });
    await ctx.db.insert("genovaLabLedger", {
      userId: user._id,
      kind: "lab_upgrade",
      xpDelta: 0,
      coinDelta: -cost,
      coinBalanceAfter: coins,
      memo: `توسعهٔ آزمایشگاه به سطح ${newLevel}`,
      idempotencyKey,
      createdAt: now,
    });
    await notify(
      ctx,
      user._id,
      `آزمایشگاه به سطح ${newLevel} رسید`,
      unlockedRooms.length
        ? `ظرفیت چیدمان ${newSlots} قطعه شد و ${unlockedRooms.join("، ")} باز شد.`
        : `ظرفیت چیدمان آزمایشگاه به ${newSlots} قطعه افزایش یافت.`,
      "success",
      now,
    );
    await logEvent(ctx, user._id, "lab_upgrade", { labLevel: newLevel, cost }, now);
    return { ok: true, duplicate: false, labLevel: newLevel, labSlots: newSlots, coins, unlockedRooms };
  },
});

export const submitQuestAnswer = mutation({
  args: {
    questId: v.string(),
    stepIndex: v.number(),
    answer: v.string(),
    requestId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const player = await getPlayer(ctx, user._id);
    if (!player) throw new Error("ابتدا بازی را شروع کن.");
    cleanRequestId(args.requestId);

    const quest = findQuest(args.questId);
    if (!quest) throw new Error("مأموریت پیدا نشد.");
    const cfg = await getConfig(ctx);
    const now = Date.now();
    const keys = periodKeys(now);
    const periodKey = questPeriodKey(quest.period, keys);
    if (player.level < quest.minLevel) throw new Error(`برای این مأموریت به سطح ${quest.minLevel} نیاز داری.`);

    if (quest.requiresQuest) {
      const req = await ctx.db
        .query("genovaLabQuestProgress")
        .withIndex("by_user_quest_period", (q) =>
          q.eq("userId", user._id).eq("questId", quest.requiresQuest ?? "").eq("periodKey", "once"),
        )
        .first();
      if (!req || req.status !== "completed") {
        throw new Error(`ابتدا مأموریت «${findQuest(quest.requiresQuest)?.title ?? ""}» را کامل کن.`);
      }
    }

    if (!Number.isInteger(args.stepIndex) || args.stepIndex < 0 || args.stepIndex >= quest.steps.length) {
      throw new Error("مرحلهٔ مأموریت معتبر نیست.");
    }

    let progress = await ctx.db
      .query("genovaLabQuestProgress")
      .withIndex("by_user_quest_period", (q) =>
        q.eq("userId", user._id).eq("questId", quest.id).eq("periodKey", periodKey),
      )
      .first();

    if (progress?.status === "completed") {
      throw new Error("این مأموریت در این دوره کامل شده است.");
    }
    const currentStep = progress?.step ?? 0;
    if (args.stepIndex !== currentStep) {
      throw new Error("ترتیب مراحل مأموریت را رعایت کن و مرحلهٔ جاری را پاسخ بده.");
    }
    if ((progress?.attempts ?? 0) >= MAX_TRIES_PER_QUEST) {
      throw new Error("تعداد تلاش‌های این مأموریت زیاد شده است. کمی بعد دوباره امتحان کن.");
    }

    // Rolling 24h anti-abuse cap on answer submissions.
    const recentEvents = await ctx.db
      .query("genovaLabEvents")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const attemptsLastDay = recentEvents.filter(
      (e) => e.type === "quest_answer" && e.createdAt >= now - 24 * 60 * 60 * 1000,
    ).length;
    if (attemptsLastDay >= cfg.dailyAttemptLimit) {
      throw new Error("سهمیهٔ پاسخ‌های امروز پر شده است. فردا ادامه بده.");
    }

    const step = quest.steps[args.stepIndex];
    const normalize = (value: string) =>
      String(value ?? "")
        .trim()
        .replace(/\s+/g, "")
        .replace(/[،]/g, ",")
        .toLowerCase();
    const isCorrect = normalize(args.answer) === normalize(step.correct);
    await logEvent(ctx, user._id, "quest_answer", { questId: quest.id, stepIndex: args.stepIndex, correct: isCorrect }, now);

    if (!isCorrect) {
      const attempts = (progress?.attempts ?? 0) + 1;
      if (progress) {
        await ctx.db.patch(progress._id, { attempts, updatedAt: now });
      } else {
        await ctx.db.insert("genovaLabQuestProgress", {
          userId: user._id,
          questId: quest.id,
          periodKey,
          step: 0,
          answers: [],
          status: "in_progress",
          attempts,
          createdAt: now,
          updatedAt: now,
        });
      }
      return {
        correct: false as const,
        done: false as const,
        explanation: step.explanation,
        attemptsLeft: Math.max(0, MAX_TRIES_PER_QUEST - attempts),
      };
    }

    const answers = [...(progress?.answers ?? []), args.answer.trim()];
    const nextStep = args.stepIndex + 1;

    if (nextStep < quest.steps.length) {
      if (progress) {
        await ctx.db.patch(progress._id, { step: nextStep, answers, updatedAt: now });
      } else {
        await ctx.db.insert("genovaLabQuestProgress", {
          userId: user._id,
          questId: quest.id,
          periodKey,
          step: nextStep,
          answers,
          status: "in_progress",
          attempts: 0,
          createdAt: now,
          updatedAt: now,
        });
      }
      return {
        correct: true as const,
        done: false as const,
        step: nextStep,
        explanation: step.explanation,
        stepCount: quest.steps.length,
      };
    }

    // Final step: grant the reward exactly once per quest + period.
    const rewardKey = `quest:${user._id}:${quest.id}:${periodKey}`;
    const alreadyRewarded = await ctx.db
      .query("genovaLabLedger")
      .withIndex("by_idem", (q) => q.eq("idempotencyKey", rewardKey))
      .first();
    if (alreadyRewarded) throw new Error("پاداش این مأموریت قبلاً ثبت شده است.");

    let level = player.level;
    let xp = player.xp + quest.xp;
    const totalXp = player.totalXp + quest.xp;
    let leveledTo = player.level;
    while (level < cfg.maxLevel) {
      const needed = xpForLevel(level, cfg);
      if (xp < needed) break;
      xp -= needed;
      level += 1;
      leveledTo = level;
    }
    if (level >= cfg.maxLevel) xp = Math.min(xp, xpForLevel(cfg.maxLevel, cfg));

    const coins = player.coins + quest.coins;
    const questsCompleted = player.questsCompleted + 1;

    const skillGain = Math.max(20, Math.round((quest.xp * 0.6) / Math.max(1, quest.skills.length)));
    const skillsMap = new Map<string, number>();
    for (const s of player.skills) skillsMap.set(s.skillId, s.xp);
    for (const s of LAB_SKILLS) if (!skillsMap.has(s.id)) skillsMap.set(s.id, 0);
    const leveledSkills: { skillId: string; name: string; level: number }[] = [];
    for (const skillId of quest.skills) {
      const before = skillsMap.get(skillId) ?? 0;
      const beforeLevel = skillLevelFor(before, cfg);
      const after = before + skillGain;
      skillsMap.set(skillId, after);
      const afterLevel = skillLevelFor(after, cfg);
      if (afterLevel > beforeLevel) {
        const def = LAB_SKILLS.find((s) => s.id === skillId);
        leveledSkills.push({ skillId, name: def?.name ?? skillId, level: afterLevel });
      }
    }
    const skills = LAB_SKILLS.map((s) => ({ skillId: s.id, xp: skillsMap.get(s.id) ?? 0 }));

    const discoveredBefore = new Set(player.discoveredSpecimens);
    const newSpecimenIds = (quest.rewardSpecimens ?? []).filter((id) => !discoveredBefore.has(id));
    for (const id of newSpecimenIds) discoveredBefore.add(id);
    const discoveredSpecimens = Array.from(discoveredBefore);

    const dailyCompleted = quest.period === "daily"
      ? Array.from(new Set([...(player.dailyKey === keys.dayKey ? player.dailyCompleted : []), quest.id]))
      : player.dailyCompleted;
    const dailyKey = quest.period === "daily" ? keys.dayKey : player.dailyKey;

    const achievementIds = evaluateAchievements({
      level,
      labLevel: player.labLevel,
      questsCompleted,
      specimensCount: discoveredSpecimens.length,
      completedDailyIds: dailyKey === keys.dayKey ? dailyCompleted : [],
    });
    const newAchievementIds = achievementIds.filter((id) => !player.achievements.includes(id));
    const achievements = Array.from(new Set([...player.achievements, ...achievementIds]));

    await ctx.db.patch(player._id, {
      xp,
      totalXp,
      level,
      coins,
      skills,
      discoveredSpecimens,
      achievements,
      questsCompleted,
      dailyKey,
      dailyCompleted,
      lastActiveDay: keys.dayKey,
      updatedAt: now,
    });

    await ctx.db.insert("genovaLabLedger", {
      userId: user._id,
      kind: "quest_reward",
      xpDelta: quest.xp,
      coinDelta: quest.coins,
      coinBalanceAfter: coins,
      memo: `پاداش مأموریت ${quest.title}`,
      idempotencyKey: rewardKey,
      createdAt: now,
    });

    if (progress) {
      await ctx.db.patch(progress._id, {
        step: quest.steps.length,
        answers,
        status: "completed",
        attempts: progress.attempts,
        completedAt: now,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("genovaLabQuestProgress", {
        userId: user._id,
        questId: quest.id,
        periodKey,
        step: quest.steps.length,
        answers,
        status: "completed",
        attempts: 0,
        completedAt: now,
        createdAt: now,
        updatedAt: now,
      });
    }

    if (quest.rewardItem) {
      await addItem(ctx, user._id, quest.rewardItem, 1, now);
    }

    const rewardItem = quest.rewardItem ? findItem(quest.rewardItem) ?? null : null;
    const newSpecimens = newSpecimenIds
      .map((id) => LAB_SPECIMENS.find((s) => s.id === id))
      .filter((s): s is (typeof LAB_SPECIMENS)[number] => !!s)
      .map((s) => ({ id: s.id, name: s.name, scientificName: s.scientificName ?? null, category: s.category, rarity: s.rarity }));
    const newAchievements = newAchievementIds
      .map((id) => LAB_ACHIEVEMENTS.find((a) => a.id === id))
      .filter((a): a is (typeof LAB_ACHIEVEMENTS)[number] => !!a)
      .map((a) => ({ id: a.id, title: a.title, description: a.description }));

    await notify(
      ctx,
      user._id,
      `مأموریت «${quest.title}» کامل شد`,
      `+${quest.xp} XP و +${quest.coins} سکهٔ آزمایشگاه${rewardItem ? ` و ${rewardItem.name}` : ""}.`,
      "reward",
      now,
    );
    if (leveledTo > player.level) {
      await notify(
        ctx,
        user._id,
        `سطح ${leveledTo} — ${levelTitle(leveledTo).fa}`,
        "سطح جدیدی از آزمایشگاه برایت باز شد. تجهیزات و مأموریت‌های تازه را ببین.",
        "success",
        now,
      );
    }
    for (const specimen of newSpecimens) {
      await notify(ctx, user._id, "نمونهٔ جدید کشف شد", `${specimen.name}${specimen.scientificName ? ` (${specimen.scientificName})` : ""} به مجموعه اضافه شد.`, "success", now);
    }
    for (const achievement of newAchievements) {
      await notify(ctx, user._id, "دستاورد جدید", `${achievement.title} — ${achievement.description}`, "success", now);
    }
    await logEvent(
      ctx,
      user._id,
      "quest_completed",
      { questId: quest.id, xp: quest.xp, coins: quest.coins, period: quest.period, periodKey },
      now,
    );
    if (newSpecimens.length) {
      await logEvent(ctx, user._id, "specimen_discovered", { specimenIds: newSpecimens.map((s) => s.id) }, now);
    }

    const newXpNeeded = xpForLevel(level, cfg);
    return {
      correct: true as const,
      done: true as const,
      explanation: step.explanation,
      rewards: {
        xp: quest.xp,
        coins: quest.coins,
        levelUp: leveledTo > player.level,
        oldLevel: player.level,
        newLevel: leveledTo,
        newTitle: levelTitle(leveledTo).fa,
        item: rewardItem ? { id: rewardItem.id, name: rewardItem.name, rarity: rewardItem.rarity } : null,
        newSpecimens,
        newAchievements,
        leveledSkills,
      },
      player: {
        level,
        xp,
        xpNeeded: newXpNeeded,
        totalXp,
        coins,
        questsCompleted,
      },
    };
  },
});

/* ───────────────────────── Quick Shift (شیفت سریع) ───────────────────────── */

export const startChallenge = mutation({
  args: {},
  handler: async (ctx) => {
    await ensureLabEnabled(ctx);
    const user = requireUser(await getCurrentUser(ctx));
    const player = await getPlayer(ctx, user._id);
    if (!player) throw new Error("ابتدا بازی را شروع کن.");

    const now = Date.now();
    const keys = periodKeys(now);
    const rows = await ctx.db
      .query("genovaLabChallenges")
      .withIndex("by_user_day", (q) => q.eq("userId", user._id).eq("dayKey", keys.dayKey))
      .collect();

    const active = rows.find((r) => r.status === "active");
    if (active && now - active.updatedAt < LAB_SHIFT.ttlMs) {
      const questions = active.questionIds
        .map((id) => findQuickQuestion(id))
        .filter((q): q is (typeof LAB_QUICK_QUESTIONS)[number] => !!q)
        .map(publicQuickQuestion);
      return {
        challengeId: active._id,
        questions,
        secondsPerQuestion: LAB_SHIFT.secondsPerQuestion,
        dailyLimit: LAB_SHIFT.dailyLimit,
        usedToday: rows.length,
        index: active.index,
        correct: active.correct,
        combo: active.combo,
        bestCombo: active.bestCombo,
        resumed: true,
      };
    }
    if (active) {
      await ctx.db.patch(active._id, { status: "expired", updatedAt: now });
    }
    if (rows.length >= LAB_SHIFT.dailyLimit) {
      throw new Error("سهمیهٔ شیفت سریع امروز پر شده است. فردا دوباره برگرد.");
    }

    const pool = LAB_QUICK_QUESTIONS.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, LAB_SHIFT.questionCount);
    const questionIds = picked.map((q) => q.id);
    const challengeId = await ctx.db.insert("genovaLabChallenges", {
      userId: user._id,
      questionIds,
      index: 0,
      correct: 0,
      wrong: 0,
      combo: 0,
      bestCombo: 0,
      status: "active",
      xpEarned: 0,
      coinsEarned: 0,
      dayKey: keys.dayKey,
      answers: [],
      createdAt: now,
      updatedAt: now,
    });
    await logEvent(ctx, user._id, "challenge_started", { challengeId }, now);
    return {
      challengeId,
      questions: picked.map(publicQuickQuestion),
      secondsPerQuestion: LAB_SHIFT.secondsPerQuestion,
      dailyLimit: LAB_SHIFT.dailyLimit,
      usedToday: rows.length + 1,
      index: 0,
      correct: 0,
      combo: 0,
      bestCombo: 0,
      resumed: false,
    };
  },
});

export const answerChallenge = mutation({
  args: {
    challengeId: v.id("genovaLabChallenges"),
    questionId: v.string(),
    optionId: v.string(),
    requestId: v.string(),
  },
  handler: async (ctx, args) => {
    await ensureLabEnabled(ctx);
    const user = requireUser(await getCurrentUser(ctx));
    cleanRequestId(args.requestId);
    const player = await getPlayer(ctx, user._id);
    if (!player) throw new Error("ابتدا بازی را شروع کن.");

    const challenge = await ctx.db.get(args.challengeId);
    if (!challenge || challenge.userId !== user._id) throw new Error("شیفت سریع پیدا نشد.");
    if (challenge.status !== "active") throw new Error("این شیفت سریع تمام شده است. شیفت جدید شروع کن.");
    const now = Date.now();
    if (now - challenge.updatedAt > LAB_SHIFT.ttlMs) {
      await ctx.db.patch(challenge._id, { status: "expired", updatedAt: now });
      throw new Error("زمان این شیفت سریع تمام شد. شیفت جدید شروع کن.");
    }
    const currentQuestionId = challenge.questionIds[challenge.index];
    if (!currentQuestionId || currentQuestionId !== args.questionId) {
      throw new Error("این سؤال دیگر فعال نیست.");
    }
    const question = findQuickQuestion(currentQuestionId);
    if (!question) throw new Error("سؤال پیدا نشد.");
    if (args.optionId !== "timeout" && !question.options.some((o) => o.id === args.optionId)) {
      throw new Error("گزینهٔ انتخابی معتبر نیست.");
    }

    const isCorrect = args.optionId === question.correct;
    const combo = isCorrect ? challenge.combo + 1 : 0;
    const bestCombo = Math.max(challenge.bestCombo, combo);
    const correct = challenge.correct + (isCorrect ? 1 : 0);
    const wrong = challenge.wrong + (isCorrect ? 0 : 1);
    const nextIndex = challenge.index + 1;
    const answers = [...challenge.answers, { questionId: question.id, optionId: args.optionId, correct: isCorrect }];
    const done = nextIndex >= challenge.questionIds.length;

    await logEvent(
      ctx,
      user._id,
      "challenge_answer",
      { challengeId: challenge._id, questionId: question.id, correct: isCorrect },
      now,
    );

    if (!done) {
      await ctx.db.patch(challenge._id, {
        index: nextIndex,
        correct,
        wrong,
        combo,
        bestCombo,
        answers,
        updatedAt: now,
      });
      return {
        correct: isCorrect,
        done: false as const,
        correctOptionId: question.correct,
        explanation: question.explanation,
        index: nextIndex,
        combo,
        bestCombo,
      };
    }

    // Final question: settle the reward exactly once for this challenge.
    const rewardKey = `challenge:${challenge._id}`;
    const already = await ctx.db
      .query("genovaLabLedger")
      .withIndex("by_idem", (q) => q.eq("idempotencyKey", rewardKey))
      .first();
    if (already) throw new Error("پاداش این شیفت قبلاً ثبت شده است.");

    const cfg = await getConfig(ctx);
    const allCorrect = correct === challenge.questionIds.length;
    const xpGain = correct * LAB_SHIFT.xpPerCorrect + bestCombo * LAB_SHIFT.comboBonusXp + (allCorrect ? LAB_SHIFT.allCorrectBonusXp : 0);
    const coinGain = correct * LAB_SHIFT.coinsPerCorrect + Math.floor(bestCombo / 2) + (allCorrect ? LAB_SHIFT.allCorrectBonusCoins : 0);

    let level = player.level;
    let xp = player.xp + xpGain;
    const totalXp = player.totalXp + xpGain;
    let leveledTo = player.level;
    while (level < cfg.maxLevel) {
      const needed = xpForLevel(level, cfg);
      if (xp < needed) break;
      xp -= needed;
      level += 1;
      leveledTo = level;
    }
    if (level >= cfg.maxLevel) xp = Math.min(xp, xpForLevel(cfg.maxLevel, cfg));

    const coins = player.coins + coinGain;
    const skillsMap = new Map<string, number>();
    for (const s of player.skills) skillsMap.set(s.skillId, s.xp);
    for (const s of LAB_SKILLS) if (!skillsMap.has(s.id)) skillsMap.set(s.id, 0);
    for (const a of answers) {
      if (!a.correct) continue;
      const q = findQuickQuestion(a.questionId);
      if (!q) continue;
      skillsMap.set(q.skill, (skillsMap.get(q.skill) ?? 0) + LAB_SHIFT.skillXpPerCorrect);
    }
    const skills = LAB_SKILLS.map((s) => ({ skillId: s.id, xp: skillsMap.get(s.id) ?? 0 }));
    const keys = periodKeys(now);

    await ctx.db.patch(player._id, {
      xp,
      totalXp,
      level,
      coins,
      skills,
      lastActiveDay: keys.dayKey,
      updatedAt: now,
    });
    await ctx.db.patch(challenge._id, {
      index: nextIndex,
      correct,
      wrong,
      combo,
      bestCombo,
      answers,
      status: "completed",
      xpEarned: xpGain,
      coinsEarned: coinGain,
      completedAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("genovaLabLedger", {
      userId: user._id,
      kind: "challenge_reward",
      xpDelta: xpGain,
      coinDelta: coinGain,
      coinBalanceAfter: coins,
      memo: `پاداش شیفت سریع (${correct} از ${challenge.questionIds.length} پاسخ درست)`,
      idempotencyKey: rewardKey,
      createdAt: now,
    });
    await logEvent(
      ctx,
      user._id,
      "challenge_completed",
      { challengeId: challenge._id, correct, total: challenge.questionIds.length, bestCombo, xp: xpGain, coins: coinGain },
      now,
    );
    await notify(
      ctx,
      user._id,
      allCorrect ? "شیفت بی‌نقص!" : "شیفت سریع کامل شد",
      `${correct} پاسخ درست از ${challenge.questionIds.length} · +${xpGain} XP و +${coinGain} سکه`,
      "reward",
      now,
    );
    if (leveledTo > player.level) {
      await notify(
        ctx,
        user._id,
        `سطح ${leveledTo} — ${levelTitle(leveledTo).fa}`,
        "سطح جدیدی از آزمایشگاه برایت باز شد.",
        "success",
        now,
      );
    }

    return {
      correct: isCorrect,
      done: true as const,
      correctOptionId: question.correct,
      explanation: question.explanation,
      index: nextIndex,
      combo,
      bestCombo,
      rewards: {
        xp: xpGain,
        coins: coinGain,
        levelUp: leveledTo > player.level,
        oldLevel: player.level,
        newLevel: leveledTo,
        newTitle: levelTitle(leveledTo).fa,
        allCorrect,
        correctCount: correct,
        totalQuestions: challenge.questionIds.length,
        bestCombo,
      },
      player: {
        level,
        xp,
        xpNeeded: xpForLevel(level, cfg),
        totalXp,
        coins,
      },
    };
  },
});

export const markNotificationsRead = mutation({
  args: {},
  handler: async (ctx) => {
    const user = requireUser(await getCurrentUser(ctx));
    await ensureLabEnabled(ctx);
    const rows = await ctx.db
      .query("genovaLabNotifications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const row of rows) {
      if (!row.read) await ctx.db.patch(row._id, { read: true });
    }
    return { ok: true };
  },
});

export const adminSetProgression = mutation({
  args: {
    xpBase: v.number(),
    xpStep: v.number(),
    dailyAttemptLimit: v.number(),
  },
  handler: async (ctx, args) => {
    const user = requireUser(await getCurrentUser(ctx));
    if (!isAdminUser(user)) throw new Error("دسترسی مدیریتی لازم است.");
    const current = await getConfig(ctx);
    const next = clampProgression({ ...current, ...args });
    const now = Date.now();
    const existing = await ctx.db
      .query("genovaLabConfig")
      .withIndex("by_key", (q) => q.eq("key", "progression"))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, { value: next, updatedBy: user._id, updatedAt: now });
    } else {
      await ctx.db.insert("genovaLabConfig", {
        key: "progression",
        value: next,
        updatedBy: user._id,
        updatedAt: now,
      });
    }
    return { ok: true, config: next };
  },
});
