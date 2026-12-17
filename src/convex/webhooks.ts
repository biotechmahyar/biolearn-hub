"use node";

/**
 * Outbound webhooks via Svix.
 * ─────────────────────────────────────────────────────────────────────────────
 * Svix signs every request to the Standard Webhooks spec, retries failed
 * deliveries and keeps the delivery log. Customers point their endpoints at
 * this app's Svix application; we only emit events.
 *
 * Required env: SVIX_API_KEY.
 */
import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { Svix } from "svix";

const SVIX_APP_UID = "genova";
const SVIX_APP_NAME = "Genova";

function createSvixClient(): Svix | null {
  const apiKey = process.env.SVIX_API_KEY;
  if (!apiKey) return null;
  return new Svix(apiKey);
}

export const send = internalAction({
  args: {
    eventType: v.string(),
    payload: v.any(),
  },
  handler: async (_ctx, args) => {
    const svix = createSvixClient();
    if (!svix) {
      console.warn(`[webhooks] SVIX_API_KEY is not set; skipping ${args.eventType}`);
      return { ok: false, skipped: true } as const;
    }

    try {
      const app = await svix.application.getOrCreate({
        uid: SVIX_APP_UID,
        name: SVIX_APP_NAME,
      });
      const message = await svix.message.create(app.id, {
        eventType: args.eventType,
        payload: args.payload,
      });
      return { ok: true, messageId: message.id } as const;
    } catch (err) {
      console.error(`[webhooks] Svix delivery failed for ${args.eventType}`, err);
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      } as const;
    }
  },
});
