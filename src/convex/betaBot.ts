import { v } from "convex/values";
import { internalQuery, internalMutation, query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";

const FREE_AI_DAILY = 10;
const GIFT_CREDIT = 20000; // toman subscription gift for channel members
const REFERRAL_CREDIT = 5000; // toman per referred friend
const MSG_PRICE = 1000; // toman per purchasable AI message
const CHANNEL = "genova_iaut";

function tehranDate(): string {
  const now = new Date();
  // Tehran is UTC+3:30
  const t = new Date(now.getTime() + (3.5 * 60 * 60 * 1000));
  return t.toISOString().split("T")[0];
}

// ── Users ────────────────────────────────────────────────────────────────────

export const getUser = internalQuery({
  args: { telegramId: v.number() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
  },
});

export const upsertUser = internalMutation({
  args: {
    telegramId: v.number(),
    firstName: v.optional(v.string()),
    username: v.optional(v.string()),
    referredBy: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    const today = tehranDate();
    const isAdmin = (args.username ?? "").toLowerCase() === "mahyar_esfandyari";
    if (existing) {
      const patch: any = {
        firstName: args.firstName ?? existing.firstName,
        username: args.username ?? existing.username,
        isAdmin: existing.isAdmin || isAdmin,
        updatedAt: Date.now(),
      };
      if (args.referredBy && !existing.referredBy) patch.referredBy = args.referredBy;
      await ctx.db.patch(existing._id, patch);
      return await ctx.db.get(existing._id);
    }
    const code = `REF${args.telegramId}`;
    const doc = await ctx.db.insert("betaBotUsers", {
      telegramId: args.telegramId,
      firstName: args.firstName,
      username: args.username,
      credits: 0,
      referredBy: args.referredBy,
      referralCode: code,
      channelMember: false,
      dailyAiDate: today,
      dailyAiCount: 0,
      dailyMsgDate: today,
      dailyMsgCount: 0,
      purchasedAiMessages: 0,
      isAdmin,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return await ctx.db.get(doc);
  },
});

export const setChannelMember = internalMutation({
  args: { telegramId: v.number(), isMember: v.boolean() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (!user) return null;
    // Grant gift only once when first detected as member
    const wasMember = user.channelMember;
    const patch: any = { channelMember: args.isMember, updatedAt: Date.now() };
    if (args.isMember && !wasMember && !user.subscriptionExpiresAt) {
      // 100,000 toman gift as credits (subscription credit)
      patch.credits = (user.credits ?? 0) + GIFT_CREDIT;
    }
    await ctx.db.patch(user._id, patch);
    return await ctx.db.get(user._id);
  },
});

export const addCredits = internalMutation({
  args: { telegramId: v.number(), amount: v.number(), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (!user) return null;
    await ctx.db.patch(user._id, {
      credits: (user.credits ?? 0) + args.amount,
      updatedAt: Date.now(),
    });
    return await ctx.db.get(user._id);
  },
});

export const deductCredits = internalMutation({
  args: { telegramId: v.number(), amount: v.number() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (!user) return { ok: false as const };
    if ((user.credits ?? 0) < args.amount) return { ok: false as const, reason: "insufficient" as const };
    await ctx.db.patch(user._id, {
      credits: (user.credits ?? 0) - args.amount,
      updatedAt: Date.now(),
    });
    return { ok: true as const };
  },
});

export const checkAndConsumeAi = internalMutation({
  args: { telegramId: v.number() },
  handler: async (ctx, args): Promise<{ ok: boolean; free: boolean; remaining: number; purchased: number }> => {
    const user = await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (!user) return { ok: false, free: false, remaining: 0, purchased: 0 };
    const today = tehranDate();
    let dailyCount = user.dailyAiCount ?? 0;
    let dailyDate = user.dailyAiDate ?? today;
    if (dailyDate !== today) {
      dailyCount = 0;
      dailyDate = today;
    }
    const freeRemaining = Math.max(0, FREE_AI_DAILY - dailyCount);
    const purchased = user.purchasedAiMessages ?? 0;
    if (freeRemaining > 0) {
      await ctx.db.patch(user._id, {
        dailyAiDate: dailyDate,
        dailyAiCount: dailyCount + 1,
        updatedAt: Date.now(),
      });
      return { ok: true, free: true, remaining: freeRemaining - 1, purchased };
    }
    if (purchased > 0) {
      await ctx.db.patch(user._id, {
        purchasedAiMessages: purchased - 1,
        updatedAt: Date.now(),
      });
      return { ok: true, free: false, remaining: 0, purchased: purchased - 1 };
    }
    // auto buy with credit
    if ((user.credits ?? 0) >= MSG_PRICE) {
      await ctx.db.patch(user._id, {
        credits: (user.credits ?? 0) - MSG_PRICE,
        updatedAt: Date.now(),
      });
      return { ok: true, free: false, remaining: 0, purchased: 0 };
    }
    return { ok: false, free: false, remaining: 0, purchased };
  },
});

export const saveMessage = internalMutation({
  args: { telegramId: v.number(), text: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db.insert("betaBotMessages", {
      telegramId: args.telegramId,
      text: args.text,
      createdAt: Date.now(),
    });
  },
});

export const buyMessages = internalMutation({
  args: { telegramId: v.number(), count: v.number() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (!user) return { ok: false as const };
    const n = Math.max(1, Math.floor(args.count));
    const cost = n * MSG_PRICE;
    if ((user.credits ?? 0) < cost) return { ok: false as const, reason: "insufficient" as const };
    await ctx.db.patch(user._id, {
      credits: (user.credits ?? 0) - cost,
      purchasedAiMessages: (user.purchasedAiMessages ?? 0) + n,
      updatedAt: Date.now(),
    });
    return { ok: true as const, credits: (user.credits ?? 0) - cost, purchased: (user.purchasedAiMessages ?? 0) + n };
  },
});

export const getAllBetaUsers = internalQuery({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("betaBotUsers").collect();
    return all.map((u: any) => u.telegramId);
  },
});

export const getAdmins = internalQuery({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("betaBotUsers").collect();
    return all.filter((u: any) => u.isAdmin).map((u: any) => u.telegramId);
  },
});

export const countReferrals = internalQuery({
  args: { telegramId: v.number() },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("betaBotUsers").collect();
    return all.filter((u: any) => u.referredBy === args.telegramId).length;
  },
});

export const getBotStats = internalQuery({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("betaBotUsers").collect();
    const messages = await ctx.db.query("betaBotMessages").collect();
    const today = tehranDate();
    const todayStart = new Date(`${today}T00:00:00+03:30`).getTime();
    let channelMembers = 0;
    let todayActive = 0;
    let todayAi = 0;
    let purchasedRemaining = 0;
    let totalCredits = 0;
    let referrals = 0;
    for (const u of users as any[]) {
      if (u.channelMember) channelMembers++;
      if (u.dailyAiDate === today) {
        todayActive++;
        todayAi += u.dailyAiCount ?? 0;
      }
      purchasedRemaining += u.purchasedAiMessages ?? 0;
      totalCredits += u.credits ?? 0;
      if (u.referredBy) referrals++;
    }
    const todayMsgs = messages.filter((m: any) => (m.createdAt ?? 0) >= todayStart).length;
    return {
      totalUsers: users.length,
      channelMembers,
      todayActive,
      todayAi,
      purchasedRemaining,
      totalCredits,
      referrals,
      totalMessages: messages.length,
      todayMessages: todayMsgs,
      today,
    };
  },
});

export const getRecentUsers = internalQuery({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("betaBotUsers").collect();
    const sorted = all.sort((a: any, b: any) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    return sorted.slice(0, Math.min(args.limit ?? 10, 30)).map((u: any) => ({
      telegramId: u.telegramId,
      firstName: u.firstName ?? "—",
      username: u.username ?? null,
      credits: u.credits ?? 0,
      channelMember: !!u.channelMember,
      isAdmin: !!u.isAdmin,
      createdAt: u.createdAt ?? 0,
    }));
  },
});

export const findUserByUsername = internalQuery({
  args: { username: v.string() },
  handler: async (ctx, args) => {
    const needle = args.username.replace(/^@/, "").toLowerCase();
    const all = await ctx.db.query("betaBotUsers").collect();
    return all.find((u: any) => (u.username ?? "").toLowerCase() === needle) ?? null;
  },
});

export const getRecentMessages = internalQuery({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const users = await ctx.db.query("betaBotUsers").collect();
    const byId = new Map<number, any>();
    for (const u of users as any[]) byId.set(u.telegramId, u);
    const messages = await ctx.db.query("betaBotMessages").collect();
    const sorted = messages.sort((a: any, b: any) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    return sorted.slice(0, Math.min(args.limit ?? 10, 20)).map((m: any) => {
      const u = byId.get(m.telegramId);
      return {
        telegramId: m.telegramId,
        firstName: u?.firstName ?? "—",
        username: u?.username ?? null,
        text: m.text ?? "",
        createdAt: m.createdAt ?? 0,
      };
    });
  },
});

export const setAdminFlag = internalMutation({
  args: { telegramId: v.number(), isAdmin: v.boolean() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (!user) return null;
    await ctx.db.patch(user._id, { isAdmin: args.isAdmin, updatedAt: Date.now() });
    return await ctx.db.get(user._id);
  },
});

export const resetDailyQuota = internalMutation({
  args: { telegramId: v.number() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("betaBotUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (!user) return null;
    await ctx.db.patch(user._id, { dailyAiCount: 0, dailyAiDate: tehranDate(), updatedAt: Date.now() });
    return await ctx.db.get(user._id);
  },
});

// ── Pending input ────────────────────────────────────────────────────────────

export const setPending = internalMutation({
  args: { telegramId: v.number(), kind: v.string(), payload: v.optional(v.any()) },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("betaBotPending")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { kind: args.kind, payload: args.payload, createdAt: now });
      return;
    }
    await ctx.db.insert("betaBotPending", { telegramId: args.telegramId, kind: args.kind, payload: args.payload, createdAt: now });
  },
});

export const clearPending = internalMutation({
  args: { telegramId: v.number() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("betaBotPending")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (existing) await ctx.db.delete(existing._id);
  },
});

export const getPending = internalQuery({
  args: { telegramId: v.number() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("betaBotPending")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (!row) return null;
    if (Date.now() - row.createdAt > 15 * 60 * 1000) return null;
    return { kind: row.kind, payload: row.payload };
  },
});

// ── AI config reuse ──────────────────────────────────────────────────────────

export const getAiConfig = internalQuery({
  args: {},
  handler: async (ctx) => {
    const models = await ctx.db.query("aiModels").collect();
    const model = models.find((m: any) => m.active);
    if (model) {
      return {
        apiKey: model.apiKey,
        baseUrl: model.baseUrl,
        model: model.model,
        provider: model.provider,
        temperature: model.temperature,
        maxTokensPerRequest: model.maxTokens ?? 2048,
        systemPrompt: model.systemPrompt ?? "شما یک دستیار تخصصی علوم زیستی هستید. پاسخ‌ها را کوتاه و کاربردی بدهید.",
      };
    }
    const config = await ctx.db.query("aiConfig").first();
    if (!config) return null;
    return {
      apiKey: config.apiKeyEncrypted,
      baseUrl: config.baseUrl,
      model: config.model,
      provider: config.provider,
      temperature: config.temperature,
      maxTokensPerRequest: config.maxTokensPerRequest,
      systemPrompt: config.systemPrompt,
    };
  },
});
