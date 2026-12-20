/**
 * Beta Telegram bot Mini App auth provider
 * ─────────────────────────────────────────────────────────────────────────────
 * Signs a user into the bot-only app (ژن‌آموز + GENOVA LAB) directly from the
 * Telegram `initData` signed by @Genovabeta_bot. No site account, no password
 * and no registration:
 *   1. `initData` is validated with HMAC-SHA256 against `TELEGRAM_BETA_BOT_TOKEN`.
 *   2. An existing bot mapping (`betaAppUsers`) resolves the app profile.
 *   3. On first launch a fresh app-only user is created (synthetic e-mail,
 *      no site linking) and mapped to that Telegram id.
 */
import { ConvexCredentials } from "@convex-dev/auth/providers/ConvexCredentials";
import { createAccount } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { validateMiniAppInitData } from "./miniAppAuth";

export function makeBetaMiniAppProvider() {
  return ConvexCredentials({
    id: "beta_miniapp",
    async authorize(
      credentials: Record<string, unknown>,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ctx: any,
    ): Promise<{ userId: Id<"users"> }> {
      const initData = credentials?.initData as string | undefined;
      if (!initData || typeof initData !== "string") {
        throw new Error("اطلاعات ورود تلگرام یافت نشد. ربات را دوباره باز کنید.");
      }

      const token = (process.env.TELEGRAM_BETA_BOT_TOKEN || "").trim();
      if (!token) {
        throw new Error("ربات بتا هنوز پیکربندی نشده است.");
      }

      const validated = await validateMiniAppInitData(initData, token);
      const telegramId = validated.user.id;
      const firstName =
        typeof validated.user.first_name === "string" ? validated.user.first_name.trim() : "";
      const username =
        typeof validated.user.username === "string" ? validated.user.username : undefined;

      // Returning bot user → reuse the app profile.
      const existing = (await ctx.runQuery(internal.betaApp.findByTelegramId, {
        telegramId,
      })) as { userId: Id<"users"> } | null;
      if (existing?.userId) {
        return { userId: existing.userId };
      }

      // First launch → create an app-only user (no site registration).
      const { user } = await createAccount(ctx, {
        provider: "beta_miniapp",
        account: { id: String(telegramId) },
        profile: {
          name: firstName || "دانشجوی ژنوا",
          email: `beta-${telegramId}@bot.genova.local`,
        },
      });

      await ctx.runMutation(internal.betaApp.linkBetaUser, {
        telegramId,
        userId: user._id,
        firstName: firstName || undefined,
        username,
      });

      return { userId: user._id };
    },
  });
}
