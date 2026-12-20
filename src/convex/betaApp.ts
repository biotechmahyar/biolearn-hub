/**
 * Beta Telegram bot app (ژن‌آموز + GENOVA LAB)
 * ─────────────────────────────────────────────────────────────────────────────
 * Users who open the bot app are identified only by their Telegram account and
 * get an internal app-only profile (no site login, no site registration and no
 * site Telegram linking). The mapping lives in `betaAppUsers`, so bot users and
 * site accounts never collide.
 */
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internalMutation, internalQuery, query } from "./_generated/server";

export const findByTelegramId = internalQuery({
  args: { telegramId: v.number() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("betaAppUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
  },
});

export const linkBetaUser = internalMutation({
  args: {
    telegramId: v.number(),
    userId: v.id("users"),
    firstName: v.optional(v.string()),
    username: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("betaAppUsers")
      .withIndex("by_telegramId", (q) => q.eq("telegramId", args.telegramId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        userId: args.userId,
        firstName: args.firstName ?? existing.firstName,
        username: args.username ?? existing.username,
        updatedAt: now,
      });
      return existing._id;
    }
    return await ctx.db.insert("betaAppUsers", {
      telegramId: args.telegramId,
      userId: args.userId,
      firstName: args.firstName,
      username: args.username,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/** Who is signed in inside the bot app. Returns null outside a session. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    const link = await ctx.db
      .query("betaAppUsers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    return {
      name: (user.name ?? link?.firstName ?? "").trim() || "دانشجوی ژنوا",
      isBotUser: Boolean(link),
    };
  },
});
