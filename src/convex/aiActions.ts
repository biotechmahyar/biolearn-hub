"use node";

import { action } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";

// ── AI Provider call ────────────────────────────────────────────────────────

/**
 * Normalize an OpenAI-compatible base URL for use with the standard SDK-style
 * path (`/v1/chat/completions`). Handles every admin input form safely:
 *   https://api.groq.com/openai/v1 → https://api.groq.com/openai  (then + "/v1/chat/completions")
 *   https://api.groq.com/openai    → unchanged                    (then + "/v1/chat/completions")
 *   https://api.openai.com/v1      → https://api.openai.com       (then + "/v1/chat/completions")
 *   https://api.openai.com         → unchanged                    (then + "/v1/chat/completions")
 * The previous version stripped "/v1" but then appended "/chat/completions"
 * WITHOUT re-adding "/v1", which broke providers that REQUIRE the /v1 prefix
 * (e.g. Groq: "POST /openai/chat/completions" 404).
 */
function openaiBase(url: string): string {
  const trimmed = (url || "").trim().replace(/\/+$/, "");
  return trimmed.endsWith("/v1") ? trimmed.slice(0, -3) : trimmed;
}

function googleBase(url: string): string {
  const trimmed = (url || "").trim().replace(/\/+$/, "");
  return trimmed.endsWith("/v1beta") ? trimmed.slice(0, -7) : trimmed;
}

function anthropicBase(url: string): string {
  const trimmed = (url || "").trim().replace(/\/+$/, "");
  return trimmed.endsWith("/v1") ? trimmed.slice(0, -3) : trimmed;
}

/**
 * Admin rows can be saved without a base URL (or with a blank one). Instead of
 * requesting "/v1/chat/completions" and failing with an opaque fetch error we
 * fall back to each provider's official endpoint.
 */
function providerBase(provider: string, baseUrl: string): string {
  const trimmed = (baseUrl || "").trim().replace(/\/+$/, "");
  if (trimmed) return trimmed;
  switch (provider) {
    case "anthropic":
      return "https://api.anthropic.com";
    case "google":
      return "https://generativelanguage.googleapis.com";
    default:
      return "https://api.openai.com";
  }
}

/**
 * Call the configured AI provider and save the response to the conversation.
 * This action runs server-side (Node.js) so the API key never reaches the browser.
 */
// ── Shared provider call ────────────────────────────────────────────────────
type ChatTurn = { role: "system" | "user" | "assistant"; content: string };

/**
 * Formatting contract for the student-facing chat.
 *
 * The site renders answers with a Markdown parser (headings, lists, tables,
 * fenced code with copy, highlights). Without this the model often emits raw
 * "#" lines that used to appear literally in the bubble. It is appended to the
 * admin's own system prompt instead of replacing it.
 */
const CHAT_FORMAT_GUIDE = [
  "── قالب پاسخ (همیشه رعایت کن) ──",
  "- پاسخ را با Markdown بنویس؛ تیترها را با ## یا ### شروع کن تا به عنوان واقعی تبدیل شوند و هرگز # را به‌صورت جدا در متن رها نکن.",
  "- برای مقایسه‌ها از جدول Markdown با سرستون و ردیف استفاده کن (| مفهوم | مورد A | مورد B |).",
  "- برای هر توالی زیستی، فرمول، دستور یا کد از بلوک ``` با نام زبان استفاده کن تا کاربر بتواند کپی کند.",
  "- فهرست‌ها را با - یا 1. بنویس، هر مورد کوتاه، و از پاراگراف‌های بسیار بلند پرهیز کن.",
  "- نکتهٔ کلیدی را با **متن** و عبارت مهم را با ==متن== هایلایت کن.",
  "- اگر رنگ برای تفکیک لازم بود فقط از <span style=\"color:green\">متن</span> با رنگ‌های green/red/blue/amber/purple استفاده کن.",
  "- ایموجی را کم و فقط برای نشانه‌گذاری بخش‌ها به‌کار ببر (حداکثر یکی در هر تیتر).",
  "- پاسخ فارسی روان با معادل انگلیسی اصطلاح تخصصی در پرانتز باشد.",
].join("\n");

type ProviderConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  provider: string;
  temperature?: number;
  maxTokensPerRequest?: number;
};

/**
 * Single place that talks to the configured provider. Supports the three
 * families the admin can configure: OpenAI-compatible, Anthropic and Google.
 * Throws with the provider's own message so callers can surface it.
 */
async function requestCompletion(config: ProviderConfig, turns: ChatTurn[]): Promise<string> {
  const { apiKey, model, provider, temperature, maxTokensPerRequest } = config;
  const baseUrl = providerBase(provider, config.baseUrl);
  const system = turns.find((t) => t.role === "system")?.content ?? "";
  const rest = turns.filter((t) => t.role !== "system");

  if (!apiKey || !apiKey.trim()) {
    throw new Error("کلید API برای این مدل ثبت نشده است.");
  }

  if (provider === "anthropic") {
    const resp = await fetch(`${baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokensPerRequest,
        temperature,
        messages: rest,
        system,
      }),
    });
    const data = (await resp.json()) as any;
    if (data.error) throw new Error(data.error.message ?? "Anthropic API error");
    return data.content?.[0]?.text ?? "پاسخی دریافت نشد.";
  }

  if (provider === "google") {
    const contents = rest.map((t) => ({
      role: t.role === "assistant" ? "model" : "user",
      parts: [{ text: t.content }],
    }));
    const resp = await fetch(`${baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        generationConfig: { temperature, maxOutputTokens: maxTokensPerRequest },
      }),
    });
    const data = (await resp.json()) as any;
    if (data.error) throw new Error(data.error.message ?? "Google AI error");
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "پاسخی دریافت نشد.";
  }

  // OpenAI-compatible API (openai, gapgpt, custom, local gateways)
  const resp = await fetch(`${openaiBase(baseUrl)}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: turns,
      temperature,
      max_tokens: maxTokensPerRequest,
    }),
  });
  const data = (await resp.json()) as any;
  if (data.error) throw new Error(data.error.message ?? "API error");
  return data.choices?.[0]?.message?.content ?? "پاسخی دریافت نشد.";
}

export const callAI = action({
  args: {
    conversationId: v.id("aiConversations"),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args) => {
    // Read AI config via internal query (API key stays server-side)
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });

    if (!rawConfig || !rawConfig.apiKey) {
      // No AI configured — save a helpful message
      await ctx.runMutation(internal.aiChat.saveAIMessage, {
        conversationId: args.conversationId,
        content:
          "هوش مصنوعی هنوز توسط مدیر سایت پیکربندی نشده است. لطفاً منتظر بمانید تا کلید API تنظیم شود.",
      });
      return;
    }

    const { apiKey, baseUrl, model, provider, temperature, maxTokensPerRequest } = rawConfig;

    // Build message history from DB
    const messages = await ctx.runQuery(internal.aiChat.getConversationMessagesInternal, {
      conversationId: args.conversationId,
    });

    const baseSystem = rawConfig.systemPrompt || "شما یک دستیار تخصصی علوم زیستی هستید.";
    const chatMessages: ChatTurn[] = [
      { role: "system", content: `${baseSystem}\n\n${CHAT_FORMAT_GUIDE}` },
      ...messages.map((m: any) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ];

    try {
      let responseText = "";
      let lastError: unknown = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          responseText = await requestCompletion(
            { apiKey, baseUrl, model, provider, temperature, maxTokensPerRequest },
            chatMessages,
          );
          lastError = null;
          break;
        } catch (error: unknown) {
          lastError = error;
          const m = error instanceof Error ? error.message.toLowerCase() : "";
          const transient = m.includes("overloaded") || m.includes("503") || m.includes("429") || m.includes("timeout");
          if (attempt === 1 && transient) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
            continue;
          }
          break;
        }
      }
      if (lastError) throw lastError;

      // Save the AI response
      await ctx.runMutation(internal.aiChat.saveAIMessage, {
        conversationId: args.conversationId,
        content: responseText,
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "خطای ناشناخته";
      console.error("AI call failed:", msg);
      const friendly = /overloaded|503|429|timeout/i.test(msg)
        ? "سرور هوش مصنوعی موقتاً شلوغ است. لطفاً چند لحظه بعد دوباره تلاش کنید."
        : `خطا در اتصال به هوش مصنوعی: ${msg}`;
      // Save error message so the user sees feedback
      await ctx.runMutation(internal.aiChat.saveAIMessage, {
        conversationId: args.conversationId,
        content: friendly,
      });
    }
  },
});



// ── Admin dashboard assistant ───────────────────────────────────────────────
/**
 * Stateless ask endpoint for the dashboard "AI Assistant" widget.
 *
 * Unlike `callAI` this writes nothing to the database: the widget keeps the
 * short conversation in component state. The action injects a live snapshot of
 * the platform numbers (revenue, members, tickets, best sellers) as grounding
 * context so answers are about THIS platform rather than generic advice.
 */
export const adminAssistantAsk = action({
  args: {
    messages: v.array(
      v.object({
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
      }),
    ),
    days: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx as never);
    if (!userId) throw new Error("عدم دسترسی: ابتدا وارد شوید.");

    const role: string | null = await ctx.runQuery(internal.aiChat._getRoleByUserId, { userId });
    if (role !== "admin" && role !== "site_admin") {
      throw new Error("فقط مدیر سامانه و مدیر سایت به دستیار پنل دسترسی دارند.");
    }

    // Keep the payload small: only the recent turns reach the provider.
    const history = args.messages.slice(-12);
    if (history.length === 0) throw new Error("پیامی ارسال نشده است.");

    const snapshot = await ctx.runQuery(internal.admin._getAssistantContext, {
      days: args.days ?? 30,
    });

    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, {});
    if (!rawConfig?.apiKey) {
      return {
        text: "هنوز سرویس هوش مصنوعی پیکربندی نشده است. از بخش «مدیریت هوش مصنوعی» کلید API و مدل را ثبت کنید تا دستیار فعال شود.",
        grounded: false,
      };
    }

    const system = [
      rawConfig.systemPrompt ||
        "شما دستیار تحلیلگر پنل مدیریت پلتفرم آموزشی Genova هستید.",
      "",
      "فقط بر اساس داده‌های زیر پاسخ بده. اگر پاسخ در داده‌ها نبود، صریح بگو که در دادهٔ فعلی موجود نیست و حدس نزن.",
      "پاسخ‌ها کوتاه، دقیق و به فارسی روان باشد. در صورت نیاز از فهرست کوتاه و عدد استفاده کن.",
      "",
      "── وضعیت فعلی پلتفرم ──",
      snapshot ?? "داده‌ای در دسترس نیست.",
    ].join("\n");

    try {
      const text = await requestCompletion(
        {
          apiKey: rawConfig.apiKey,
          baseUrl: rawConfig.baseUrl,
          model: rawConfig.model,
          provider: rawConfig.provider,
          temperature: rawConfig.temperature ?? 0.4,
          maxTokensPerRequest: rawConfig.maxTokensPerRequest ?? 800,
        },
        [
          { role: "system", content: system },
          ...history.map((m) => ({ role: m.role, content: m.content })),
        ],
      );
      return { text, grounded: true };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "خطای ناشناخته";
      return { text: `خطا در ارتباط با سرویس هوش مصنوعی: ${msg}`, grounded: false };
    }
  },
});



// ── Test Connection ─────────────────────────────────────────────────────────

/**
 * Test the AI API connection with a minimal request.
 * Returns safe metadata only — never exposes the API key.
 */
export const testConnection = action({
  args: { modelId: v.optional(v.id("aiModels")), apiKey: v.optional(v.string()), baseUrl: v.optional(v.string()), provider: v.optional(v.string()), model: v.optional(v.string()) },
  handler: async (
    ctx,
    args
  ): Promise<{
    connected: boolean;
    message: string;
    provider: string | null;
    model: string | null;
    testedAt?: string;
  }> => {
    let apiKey = args.apiKey;
    let baseUrl = args.baseUrl;
    let provider = args.provider;
    let model = args.model;
    
    if (!apiKey) {
      const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });
      if (rawConfig) {
        apiKey = rawConfig.apiKey;
        baseUrl = rawConfig.baseUrl;
        provider = rawConfig.provider;
        model = rawConfig.model;
      }
    }
    
    if (!apiKey || !baseUrl || !model || !provider) {
      return {
        connected: false,
        message: "کلید API تنظیم نشده است.",
        provider: provider ?? null,
        model: model ?? null,
      };
    }
    const testedAt = new Date().toISOString();

    try {
      if (provider === "anthropic") {
        const resp = await fetch(`${baseUrl}/v1/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: 10,
            messages: [{ role: "user", content: "Hi" }],
          }),
        });
        if (!resp.ok) {
          const err = await resp.text();
          return {
            connected: false,
            message: `خطای HTTP ${resp.status}: ${err.slice(0, 100)}`,
            provider,
            model,
            testedAt,
          };
        }
        return { connected: true, message: "اتصال موفق", provider, model, testedAt };
      } else if (provider === "google") {
        const resp = await fetch(
          `${baseUrl}/v1beta/models/${model}?key=${apiKey}`
        );
        if (!resp.ok) {
          const err = await resp.text();
          return {
            connected: false,
            message: `خطای HTTP ${resp.status}: ${err.slice(0, 100)}`,
            provider,
            model,
            testedAt,
          };
        }
        return { connected: true, message: "اتصال موفق", provider, model, testedAt };
      } else {
        // OpenAI-compatible — make a REAL minimal chat call with the selected
        // model. A GET /models listing alone would succeed even when the model
        // ID is wrong (e.g. "gpt-oss-120b"), giving a false "اتصال موفق".
        const resp = await fetch(`${openaiBase(baseUrl)}/v1/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [{ role: "user", content: "Hi" }],
            max_tokens: 5,
          }),
        });
        if (!resp.ok) {
          const err = await resp.text();
          return {
            connected: false,
            message: `خطای HTTP ${resp.status}: ${err.slice(0, 200)}`,
            provider,
            model,
            testedAt,
          };
        }
        return { connected: true, message: "اتصال موفق — مدل پاسخ داد", provider, model, testedAt };
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "خطای ناشناخته";
      return {
        connected: false,
        message: `خطا در اتصال: ${msg}`,
        provider,
        model,
        testedAt,
      };
    }
  },
});

// ── AI Question Generation ─────────────────────────────────────────────────

export interface GeneratedQuestion {
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: number;
}

/**
 * Generate exam questions using AI based on a prompt.
 * Returns structured questions for admin preview before saving.
 */
export const generateQuestions = action({
  args: {
    prompt: v.string(),
    count: v.number(),
    difficulty: v.number(),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args): Promise<{ questions: GeneratedQuestion[]; raw: string }> => {
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });

    if (!rawConfig || !rawConfig.apiKey) {
      throw new Error("هوش مصنوعی پیکربندی نشده است. ابتدا API key را تنظیم کنید.");
    }

    const { apiKey, baseUrl, model, provider, temperature } = rawConfig;

    const systemPrompt = `شما یک متخصص طراحی سؤال امتحانی در حوزه علوم زیستی هستید.

قوانین:
- سؤالات باید دقیق، علمی و بدون ابهام باشند.
- هر سؤال باید ۴ گزینه داشته باشد.
- فقط یک گزینه صحیح باشد.
- توضیح باید علمی و دقیق باشد.
- از اصطلاحات تخصصی صحیح استفاده کنید.

پاسخ را دقیقاً به این فرمت JSON برگردانید (بدون متن اضافی):
[
  {
    "text": "متن سؤال",
    "options": ["گزینه ۱", "گزینه ۲", "گزینه ۳", "گزینه ۴"],
    "correctIndex": 0,
    "explanation": "توضیح علمی صحیح بودن پاسخ و چرا بقیه غلط هستند",
    "difficulty": ${args.difficulty}
  }
]

فقط آرایه JSON برگردانید، هیچ متن دیگری اضافه نکنید.`;

    const userPrompt = `${args.prompt}\n\nتعداد سؤالات مورد نیاز: ${args.count}\nسطح دشواری: ${args.difficulty} (۱=آسان، ۲=متوسط، ۳=سخت)`;

    let responseText = "";

    try {
      if (provider === "anthropic") {
        const resp = await fetch(`${baseUrl}/v1/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: 4096,
            temperature: temperature ?? 0.7,
            system: systemPrompt,
            messages: [{ role: "user", content: userPrompt }],
          }),
        });
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.content?.[0]?.text ?? "";
      } else if (provider === "google") {
        const resp = await fetch(
          `${baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
              generationConfig: { temperature: temperature ?? 0.7, maxOutputTokens: 4096 },
            }),
          }
        );
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      } else {
        // OpenAI-compatible
        const resp = await fetch(`${openaiBase(baseUrl)}/v1/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: temperature ?? 0.7,
            max_tokens: 4096,
          }),
        });
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.choices?.[0]?.message?.content ?? "";
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "خطای ناشناخته";
      throw new Error(`خطا در فراخوانی هوش مصنوعی: ${msg}`);
    }

    // Parse JSON response
    try {
      // Extract JSON array from response (may be wrapped in markdown code block)
      let jsonStr = responseText.trim();
      const jsonMatch = jsonStr.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        jsonStr = jsonMatch[0];
      }
      const questions: GeneratedQuestion[] = JSON.parse(jsonStr);

      // Validate each question
      const validated = questions.filter((q) => {
        return (
          q.text &&
          Array.isArray(q.options) &&
          q.options.length >= 2 &&
          typeof q.correctIndex === "number" &&
          q.correctIndex >= 0 &&
          q.correctIndex < q.options.length &&
          q.explanation
        );
      });

      if (validated.length === 0) {
        throw new Error("هوش مصنوعی سؤالات معتبری تولید نکرد. لطفاً دوباره تلاش کنید.");
      }

      return { questions: validated, raw: responseText };
    } catch (parseError) {
      if (parseError instanceof SyntaxError) {
        throw new Error("پاسخ هوش مصنوعی قابل پردازش نیست. لطفاً دوباره تلاش کنید.");
      }
      throw parseError;
    }
  },
});

// ── AI Article Generation ──────────────────────────────────────────────────

export interface GeneratedArticle {
  title: string;
  category: string;
  excerpt: string;
  body: string;
}

/**
 * Generate free articles using AI based on a prompt.
 * Returns structured articles for admin preview before saving.
 */
export const generateArticles = action({
  args: {
    prompt: v.string(),
    count: v.number(),
    category: v.string(),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args): Promise<{ articles: GeneratedArticle[]; raw: string }> => {
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });

    if (!rawConfig || !rawConfig.apiKey) {
      throw new Error("هوش مصنوعی پیکربندی نشده است. ابتدا API key را تنظیم کنید.");
    }

    const { apiKey, baseUrl, model, provider, temperature } = rawConfig;

    const systemPrompt = `شما یک متخصص تولید محتوای آموزشی در حوزه علوم زیستی هستید.

قوانین:
- مقالات باید علمی، دقیق و قابل فهم برای دانشجویان باشند.
- هر مقاله باید عنوان جذاب، خلاصه کوتاه و متن کامل داشته باشد.
- از اصطلاحات تخصصی صحیح استفاده کنید.
- مقالات باید آموزشی و مفید باشند.

پاسخ را دقیقاً به این فرمت JSON برگردانید (بدون متن اضافی):
[
  {
    "title": "عنوان مقاله",
    "category": "دسته‌بندی",
    "excerpt": "خلاصه کوتاه برای کارت مقاله",
    "body": "متن کامل مقاله با پاراگراف‌ها جدا شده با خط خالی"
  }
]

فقط آرایه JSON برگردانید، هیچ متن دیگری اضافه نکنید.`;

    const userPrompt = `${args.prompt}\n\nتعداد مقالات مورد نیاز: ${args.count}\nدسته‌بندی: ${args.category || 'عمومی'}`;

    let responseText = "";

    try {
      if (provider === "anthropic") {
        const resp = await fetch(`${baseUrl}/v1/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: 4096,
            temperature: temperature ?? 0.7,
            system: systemPrompt,
            messages: [{ role: "user", content: userPrompt }],
          }),
        });
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.content?.[0]?.text ?? "";
      } else if (provider === "google") {
        const resp = await fetch(
          `${baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
              generationConfig: { temperature: temperature ?? 0.7, maxOutputTokens: 4096 },
            }),
          }
        );
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      } else {
        // OpenAI-compatible
        const resp = await fetch(`${openaiBase(baseUrl)}/v1/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: temperature ?? 0.7,
            max_tokens: 4096,
          }),
        });
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.choices?.[0]?.message?.content ?? "";
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "خطای ناشناخته";
      throw new Error(`خطا در فراخوانی هوش مصنوعی: ${msg}`);
    }

    try {
      let jsonStr = responseText.trim();
      const jsonMatch = jsonStr.match(/\[\s\S*\]/);
      if (jsonMatch) {
        jsonStr = jsonMatch[0];
      }
      const articles: GeneratedArticle[] = JSON.parse(jsonStr);

      const validated = articles.filter((a) => {
        return a.title && a.excerpt && a.body && a.body.length > 50;
      });

      if (validated.length === 0) {
        throw new Error("هوش مصنوعی مقاله معتبری تولید نکرد. لطفاً دوباره تلاش کنید.");
      }

      return { articles: validated, raw: responseText };
    } catch (parseError) {
      if (parseError instanceof SyntaxError) {
        throw new Error("پاسخ هوش مصنوعی قابل پردازش نیست. لطفاً دوباره تلاش کنید.");
      }
      throw parseError;
    }
  },
});

// ── AI Writing Assistant (Content Studio) ─────────────────────────────────

/**
 * Single-turn AI text processing for the Content Studio editor.
 * Used for: Rewrite, Improve, Simplify, Expand, Shorten, Grammar,
 * Translate, Generate Heading, Generate Summary, etc.
 *
 * This action reads config server-side and returns the AI response.
 * The API key never reaches the browser.
 */
export const rewriteText = action({
  args: {
    prompt: v.string(),
    selectedText: v.optional(v.string()),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args): Promise<{ ok: boolean; result?: string; error?: string }> => {
    // Read AI config server-side
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, {
      modelId: args.modelId ?? undefined,
    });

    if (!rawConfig || !rawConfig.apiKey) {
      return { ok: false, error: "هوش مصنوعی هنوز پیکربندی نشده است." };
    }

    const { apiKey, baseUrl, model, provider, temperature } = rawConfig;

    const systemPrompt = "You are a professional scientific writing assistant specializing in biology. Respond ONLY with the requested text transformation — no explanations, no markdown formatting, no code blocks, just the transformed text.";
    
    const userMessage = args.selectedText
      ? `${args.prompt}\n\n---\nText:\n${args.selectedText}`
      : args.prompt;

    const chatMessages = [
      { role: "system" as const, content: systemPrompt },
      { role: "user" as const, content: userMessage },
    ];

    try {
      let responseText = "";

      if (provider === "anthropic") {
        const resp = await fetch(`${baseUrl}/v1/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: 2048,
            temperature: temperature ?? 0.7,
            messages: chatMessages.filter((m) => m.role !== "system"),
            system: systemPrompt,
          }),
        });
        const data = (await resp.json()) as any;
        if (data.error) return { ok: false, error: data.error.message ?? "Anthropic API error" };
        responseText = data.content?.[0]?.text ?? "";
      } else if (provider === "google") {
        const contents = chatMessages
          .filter((m) => m.role !== "system")
          .map((m) => ({ role: "user", parts: [{ text: m.content }] }));
        const resp = await fetch(`${baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents, generationConfig: { temperature: temperature ?? 0.7, maxOutputTokens: 2048 } }),
        });
        const data = (await resp.json()) as any;
        if (data.error) return { ok: false, error: data.error.message ?? "Google AI error" };
        responseText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      } else {
        // OpenAI-compatible
        const resp = await fetch(`${openaiBase(baseUrl)}/v1/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({ model, messages: chatMessages, temperature: temperature ?? 0.7, max_tokens: 2048 }),
        });
        const data = (await resp.json()) as any;
        if (data.error) return { ok: false, error: data.error.message ?? "API error" };
        responseText = data.choices?.[0]?.message?.content ?? "";
      }

      if (!responseText.trim()) {
        return { ok: false, error: "پاسخ خالی از هوش مصنوعی دریافت شد." };
      }

      return { ok: true, result: responseText.trim() };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "خطای ناشناخته";
      console.error("AI rewriteText failed:", msg);
      return { ok: false, error: `خطا در اتصال: ${msg}` };
    }
  },
});

// ── AI Course Design Generation ───────────────────────────────────────────

export interface GeneratedCourseDesign {
  title: string;
  summary: string;
  description: string;
  audience: string[];
  prerequisites: string[];
  syllabus: { title: string; durationMin: number; free: boolean }[];
  pkgEconomy: number;
  pkgBasic: number;
  pkgPlus: number;
  pkgPremium: number;
  pkgEconomyFeatures: string[];
  pkgBasicFeatures: string[];
  pkgPlusFeatures: string[];
  pkgPremiumFeatures: string[];
}

export const generateCourseDesign = action({
  args: {
    skill: v.string(),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args): Promise<{ course: GeneratedCourseDesign; raw: string }> => {
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });

    if (!rawConfig || !rawConfig.apiKey) {
      throw new Error("هوش مصنوعی پیکربندی نشده است. ابتدا API key را تنظیم کنید.");
    }

    const { apiKey, baseUrl, model, provider, temperature } = rawConfig;

    const systemPrompt = `شما یک طراح دوره آموزشی متخصص در حوزه علوم زیستی هستید.

قوانین:
- دوره باید علمی، کاربردی و جذاب باشد.
- قیمت‌ها باید واقع‌بینانه و مناسب بازار ایران باشند (تومان).
- سرفصل‌ها باید منطقی و پیش‌رونده باشند.
- هر پکیج باید ارزش افزوده مشخصی نسبت به پکیج قبلی داشته باشد.

پاسخ را دقیقاً به این فرمت JSON برگردانید (بدون متن اضافی):
{
  "title": "عنوان جذاب و حرفه‌ای دوره",
  "summary": "خلاصه ۲-۳ جمله‌ای دوره",
  "description": "توضیحات کامل ۳-۵ پاراگرافی دوره",
  "audience": ["مخاطب ۱", "mpeg2"],
  "prerequisites": ["پیش‌نیاز ۱"],
  "syllabus": [{"title": "جلسه ۱: عنوان", "durationMin": 60, "free": true}],
  "pkgEconomy": 299000,
  "pkgBasic": 499000,
  "pkgPlus": 799000,
  "pkgPremium": 1299000,
  "pkgEconomyFeatures": ["ویژگی ۱"],
  "pkgBasicFeatures": ["ویژگی ۱", "ویژگی ۲"],
  "pkgPlusFeatures": ["ویژگی ۱", "ویژگی ۲", "ویژگی ۳"],
  "pkgPremiumFeatures": ["همه ویژگی‌ها", "پشتیبانی ویژه", "گواهینامه"]
}

فقط آبجکت JSON برگردانید، هیچ متن دیگری اضافه نکنید.`;

    const userPrompt = `موضوع/مهارت دوره: ${args.skill}`;

    let responseText = "";

    try {
      if (provider === "anthropic") {
        const resp = await fetch(`${baseUrl}/v1/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: 4096,
            temperature: temperature ?? 0.7,
            system: systemPrompt,
            messages: [{ role: "user", content: userPrompt }],
          }),
        });
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.content?.[0]?.text ?? "";
      } else if (provider === "google") {
        const resp = await fetch(
          `${baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
              generationConfig: { temperature: temperature ?? 0.7, maxOutputTokens: 4096 },
            }),
          }
        );
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      } else {
        const resp = await fetch(`${openaiBase(baseUrl)}/v1/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: temperature ?? 0.7,
            max_tokens: 4096,
          }),
        });
        const data = await resp.json() as any;
        if (data.error) throw new Error(data.error.message ?? "AI error");
        responseText = data.choices?.[0]?.message?.content ?? "";
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "خطای ناشناخته";
      throw new Error(`خطا در فراخوانی هوش مصنوعی: ${msg}`);
    }

    // Parse JSON response
    try {
      let jsonStr = responseText.trim();
      // Extract JSON object from response (may be wrapped in markdown code block)
      const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        jsonStr = jsonMatch[0];
      }
      const course: GeneratedCourseDesign = JSON.parse(jsonStr);

      // Validate required fields
      if (!course.title || !course.summary || !course.description) {
        throw new Error("پاسخ هوش مصنوعی ناقص است.");
      }

      return { course, raw: responseText };
    } catch (parseError) {
      if (parseError instanceof SyntaxError) {
        throw new Error("پاسخ هوش مصنوعی قابل پردازش نیست. لطفاً دوباره تلاش کنید.");
      }
      throw parseError;
    }
  },
});

// ── Helper: call AI provider with system+user prompt ──────────────────────
async function callAIProvider(
  rawConfig: any,
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 4096,
): Promise<string> {
  const { apiKey, model, provider, temperature } = rawConfig;
  if (!apiKey || !String(apiKey).trim()) {
    throw new ConvexError("کلید API برای مدل هوش مصنوعی ثبت نشده است.");
  }

  // Same URL normalization the chat path uses, so a missing/blank base URL or
  // a URL that already ends in /v1 or /v1beta never breaks these actions.
  const base = providerBase(provider, rawConfig.baseUrl || "");
  let url: string;
  let headers: Record<string, string> = { "Content-Type": "application/json" };
  let body: any;

  if (provider === "anthropic") {
    url = `${anthropicBase(base)}/v1/messages`;
    headers = { ...headers, "x-api-key": apiKey, "anthropic-version": "2023-06-01" };
    body = {
      model,
      max_tokens: maxTokens,
      temperature: temperature ?? 0.7,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    };
  } else if (provider === "google") {
    url = `${googleBase(base)}/v1beta/models/${model}:generateContent?key=${apiKey}`;
    body = {
      contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
      generationConfig: { temperature: temperature ?? 0.7, maxOutputTokens: maxTokens },
    };
  } else {
    url = `${openaiBase(base)}/v1/chat/completions`;
    headers = { ...headers, Authorization: `Bearer ${apiKey}` };
    body = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: temperature ?? 0.7,
      max_tokens: maxTokens,
    };
  }

  // Abort before the Convex client gives up, so the user gets a readable
  // message instead of an opaque "Server Error".
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 55_000);
  let resp: Response;
  try {
    resp = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: controller.signal });
  } catch (e: any) {
    if (e?.name === "AbortError") {
      throw new ConvexError("پاسخ هوش مصنوعی بیش از حد طول کشید؛ لطفاً دوباره تلاش کنید.");
    }
    throw new ConvexError(`ارتباط با سرویس هوش مصنوعی برقرار نشد: ${e instanceof Error ? e.message : "خطای شبکه"}`);
  } finally {
    clearTimeout(timer);
  }

  const rawText = await resp.text();
  let data: any = null;
  try {
    data = JSON.parse(rawText);
  } catch {
    data = null;
  }
  if (!resp.ok || data?.error) {
    const msg = data?.error?.message ?? data?.message ?? rawText.slice(0, 300) ?? "";
    throw new ConvexError(`خطا از سرویس هوش مصنوعی (${resp.status}): ${msg || "پاسخ نامعتبر"}`);
  }
  if (provider === "anthropic") return data?.content?.[0]?.text ?? "";
  if (provider === "google") return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return data?.choices?.[0]?.message?.content ?? "";
}

// ── AI Workshop Structure Generation ──────────────────────────────────────

export interface GeneratedWorkshopStructure {
  title: string;
  description: string;
  goal: string;
  audience: string;
  level: string;
  prerequisites: string[];
  agenda: string[];
  sessions: { title: string; durationMin: number; description: string }[];
  expectedOutcome: string;
  resources: string[];
}

export const generateWorkshopStructure = action({
  args: {
    topic: v.string(),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args): Promise<{ workshop: GeneratedWorkshopStructure; raw: string }> => {
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });
    if (!rawConfig || !rawConfig.apiKey) {
      throw new Error("هوش مصنوعی پیکربندی نشده است.");
    }

    const systemPrompt = `شما یک طراح کارگاه آموزشی متخصص در حوزه علوم زیستی هستید.

قوانین:
- ساختار کارگاه باید علمی، کاربردی و جذاب باشد.
- جلسات باید منطقی و پیش‌رونده باشند.
- زمان هر جلسه باید واقع‌بینانه باشد.
- خروجی مورد انتظار باید مشخص و قابل سنجش باشد.

پاسخ را دقیقاً به این فرمت JSON برگردانید (بدون متن اضافی):
{
  "title": "عنوان کارگاه",
  "description": "توضیحات کارگاه",
  "goal": "هدف آموزشی کارگاه",
  "audience": "مخاطب هدف",
  "level": "مبتدی/متوسط/پیشرفته",
  "prerequisites": ["پیش‌نیاز ۱"],
  "agenda": ["موضوع ۱", "موضوع ۲"],
  "sessions": [{"title": "جلسه ۱", "durationMin": 60, "description": "توضیح جلسه"}],
  "expectedOutcome": "خروجی مورد انتظار",
  "resources": ["منبع ۱"]
}

فقط آبجکت JSON برگردانید.`;

    const responseText = await callAIProvider(rawConfig, systemPrompt, `موضوع کارگاه: ${args.topic}`);
    try {
      let jsonStr = responseText.trim();
      const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
      if (jsonMatch) jsonStr = jsonMatch[0];
      const workshop: GeneratedWorkshopStructure = JSON.parse(jsonStr);
      if (!workshop.title) throw new Error("پاسخ ناقص است.");
      return { workshop, raw: responseText };
    } catch (e) {
      if (e instanceof SyntaxError) throw new Error("پاسخ هوش مصنوعی قابل پردازش نیست.");
      throw e;
    }
  },
});

// ── AI Teaching Tips ──────────────────────────────────────────────────────

export interface TeachingTips {
  keyConcepts: string[];
  difficultTopics: string[];
  teachingTips: string[];
  suggestedActivities: string[];
  furtherReading: string[];
}

export const generateTeachingTips = action({
  args: {
    workshopTitle: v.string(),
    agenda: v.array(v.string()),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args): Promise<{ tips: TeachingTips; raw: string }> => {
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });
    if (!rawConfig || !rawConfig.apiKey) {
      throw new Error("هوش مصنوعی پیکربندی نشده است.");
    }

    const systemPrompt = `شما یک متخصص آموزش علوم زیستی هستید.

قوانین:
- نکات تدریس باید عملی و کاربردی باشند.
- مفاهیم دشوار باید شناسایی و راهکار ارائه شود.
- پیشنهادات باید متنوع و جذاب باشند.

پاسخ را دقیقاً به این فرمت JSON برگردانید (بدون متن اضافی):
{
  "keyConcepts": ["مفهوم مهم ۱"],
  "difficultTopics": ["موضوع دشوار ۱"],
  "teachingTips": ["نکته تدریس ۱"],
  "suggestedActivities": ["فعالیت پیشنهادی ۱"],
  "furtherReading": ["منبع تکمیلی ۱"]
}

فقط آبجکت JSON برگردانید.`;

    const userPrompt = `عنوان کارگاه: ${args.workshopTitle}\nسرفصل‌ها: ${args.agenda.join("، ")}`;
    const responseText = await callAIProvider(rawConfig, systemPrompt, userPrompt);
    try {
      let jsonStr = responseText.trim();
      const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
      if (jsonMatch) jsonStr = jsonMatch[0];
      const tips: TeachingTips = JSON.parse(jsonStr);
      return { tips, raw: responseText };
    } catch (e) {
      if (e instanceof SyntaxError) throw new Error("پاسخ هوش مصنوعی قابل پردازش نیست.");
      throw e;
    }
  },
});

// ── AI Academy Path Planning ──────────────────────────────────────────────

export interface GeneratedAcademyPath {
  title: string;
  description: string;
  level: string;
  steps: { title: string; description: string; durationMin: number; prerequisites: string[] }[];
  totalDuration: string;
  learningOutcomes: string[];
  suggestedResources: string[];
}

export const generateAcademyPath = action({
  args: {
    topic: v.string(),
    audienceLevel: v.string(),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args): Promise<{ path: GeneratedAcademyPath; raw: string }> => {
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });
    if (!rawConfig || !rawConfig.apiKey) {
      throw new Error("هوش مصنوعی پیکربندی نشده است.");
    }

    const systemPrompt = `شما یک طراح مسیر آموزشی متخصص در حوزه علوم زیستی هستید.

قوانین:
- مسیر آموزشی باید منطقی و پیش‌رونده باشد.
- هر قدم باید پیش‌نیاز مشخصی داشته باشد.
- زمان کل باید واقع‌بینانه باشد.
- نتایج یادگیری باید قابل سنجش باشند.

پاسخ را دقیقاً به این فرمت JSON برگردانید (بدون متن اضافی):
{
  "title": "عنوان مسیر آموزشی",
  "description": "توضیحات مسیر",
  "level": "مبتدی/متوسط/پیشرفته/ترکیبی",
  "steps": [{"title": "قدم ۱", "description": "توضیح", "durationMin": 60, "prerequisites": []}],
  "totalDuration": "مدت کل پیشنهادی",
  "learningOutcomes": ["نتیجه یادگیری ۱"],
  "suggestedResources": ["منبع پیشنهادی ۱"]
}

فقط آبجکت JSON برگردانید.`;

    const userPrompt = `موضوع مسیر: ${args.topic}\nسطح مخاطب: ${args.audienceLevel}`;
    const responseText = await callAIProvider(rawConfig, systemPrompt, userPrompt);
    try {
      let jsonStr = responseText.trim();
      const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
      if (jsonMatch) jsonStr = jsonMatch[0];
      const path: GeneratedAcademyPath = JSON.parse(jsonStr);
      if (!path.title) throw new Error("پاسخ ناقص است.");
      return { path, raw: responseText };
    } catch (e) {
      if (e instanceof SyntaxError) throw new Error("پاسخ هوش مصنوعی قابل پردازش نیست.");
      throw e;
    }
  },
});

// Server-side helpers for generateDictionaryTerms: extract JSON from a model
// reply that may (a) be wrapped in code fences, (b) include preamble text, or
// (c) be cut off mid-array when the token limit is reached. The last case used
// to crash with a bare SyntaxError (shown to the user as "Server Error").
function extractDictionaryTerms(text: string): any[] {
  const cleaned = (text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  // 1) Full object or array parse.
  const candidates: string[] = [];
  const objStart = cleaned.indexOf("{");
  const objEnd = cleaned.lastIndexOf("}");
  if (objStart !== -1 && objEnd > objStart) candidates.push(cleaned.slice(objStart, objEnd + 1));
  const arrStart = cleaned.indexOf("[");
  const arrEnd = cleaned.lastIndexOf("]");
  if (arrStart !== -1 && arrEnd > arrStart) candidates.push(cleaned.slice(arrStart, arrEnd + 1));
  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      if (parsed && Array.isArray(parsed.terms) && parsed.terms.length > 0) return parsed.terms;
    } catch { /* try next */ }
  }

  // 2) Salvage every complete object that looks like a term (handles a
  //    truncated final object).
  const out: any[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] !== "{") continue;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let j = i; j < cleaned.length; j++) {
      const ch = cleaned[j];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            const obj = JSON.parse(cleaned.slice(i, j + 1));
            if (obj && typeof obj === "object" && !Array.isArray(obj) && (obj.term || obj.fullName)) {
              out.push(obj);
            }
          } catch { /* skip broken object */ }
          i = j;
          break;
        }
      }
    }
  }
  return out;
}

function termFieldText(value: any): string {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map((x) => String(x)).join("\n");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export const generateDictionaryTerms = action({
  args: {
    topic: v.string(),
    count: v.optional(v.number()),
    modelId: v.optional(v.id("aiModels")),
  },
  handler: async (ctx, args): Promise<{ terms: any[]; raw: string }> => {
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, { modelId: args.modelId ?? undefined });
    if (!rawConfig || !rawConfig.apiKey) {
      throw new ConvexError("هوش مصنوعی پیکربندی نشده است.");
    }

    const topic = (args.topic || "").trim();
    if (!topic) throw new ConvexError("موضوع را وارد کنید.");
    const count = Math.max(1, Math.min(20, Math.floor(Number(args.count) || 5)));
    // Enough room for the requested number of terms, capped to keep responses fast.
    const maxTokens = Math.min(8000, 600 + count * 900);

    const systemPrompt = `شما یک متخصص میکروبیولوژی و علوم زیستی هستید که دیکشنری تخصصی می‌سازید.

قوانین:
- هر اصطلاح باید دقیق و علمی باشد.
- اطلاعات باید مناسب آزمون و مطالعه باشد.
- از منابع معتبر علمی استفاده کنید.
- خروجی فقط یک آبجکت JSON معتبر و فشرده باشد؛ بدون بلوک کد، بدون توضیح اضافه و بدون کاما در آخر لیست.
- مقدار همه فیلدها رشته (string) باشد. اگر چند مورد دارید با \\n جدا کنید.
- فقط فیلدهای "term" و "fullName" اجباری‌اند؛ بقیه فیلدها را فقط اگر اطلاعات مفیدی دارید بنویسید.

فرمت خروجی:
{"terms":[{"term":"نام اصطلاح (انگلیسی)","fullName":"نام کامل فارسی","gramStatus":"گرم مثبت/منفی","shape":"شکل","oxygen":"نیاز اکسیژنی","habitat":"زیستگاه","diseases":"بیماری‌ها","virulence":"ویرولانس","diagnosis":"روش تشخیص","characteristics":"ویژگی‌های کلیدی","examNotes":"نکات آزمونی"}]}

تعداد اصطلاحات: ${count}
موضوع: ${topic}`;

    const responseText = await callAIProvider(
      rawConfig,
      systemPrompt,
      `دقیقاً ${count} اصطلاح تخصصی درباره "${topic}" به صورت JSON با کلید terms برگردان.`,
      maxTokens,
    );

    const found = extractDictionaryTerms(responseText);
    if (found.length === 0) {
      throw new ConvexError("پاسخ هوش مصنوعی قابل پردازش نبود؛ دوباره تلاش کنید یا تعداد را کمتر کنید.");
    }
    const terms = found
      .filter((t) => t && typeof t === "object" && (t.term || t.fullName))
      .slice(0, count)
      .map((t) => ({
        term: termFieldText(t.term),
        fullName: termFieldText(t.fullName),
        gramStatus: termFieldText(t.gramStatus),
        shape: termFieldText(t.shape),
        oxygen: termFieldText(t.oxygen),
        habitat: termFieldText(t.habitat),
        diseases: termFieldText(t.diseases),
        virulence: termFieldText(t.virulence),
        diagnosis: termFieldText(t.diagnosis),
        characteristics: termFieldText(t.characteristics),
        examNotes: termFieldText(t.examNotes),
      }));
    return { terms, raw: responseText };
  },
});

// ── Virtual Lab assistant ────────────────────────────────────────────────────
/**
 * Stateless ask endpoint for the public Virtual Lab page.
 *
 * Like `adminAssistantAsk` this keeps the conversation in component state and
 * writes nothing to the database. It runs on the site default model (the same
 * one the admin configured) and grounds the answer in whichever lab tool the
 * visitor currently has open, so the replies stay about real bioinformatics
 * work instead of generic biology chat.
 */
// ── Research Library: Persian translation of one paper ─────────────────────
/**
 * Translates a paper's title/summary/abstract into Persian using the site's
 * configured AI provider. Nothing is stored — the result is returned to the
 * client and cached client-side per session. Strictly faithful: no invented
 * science, unchanged numbers/identifiers, and an explicit note when the
 * abstract is too short to translate meaningfully (spec §17 rules).
 */
export const translatePaperToPersian = action({
  args: {
    title: v.string(),
    abstract: v.optional(v.string()),
    genovaSummary: v.optional(v.string()),
    keyFindings: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const rawConfig: any = await ctx.runQuery(internal.aiChat.getAIConfigRaw, {});
    if (!rawConfig || !rawConfig.apiKey) {
      throw new Error("هوش مصنوعی هنوز توسط مدیر سایت پیکربندی نشده است.");
    }

    const parts: string[] = [`TITLE: ${args.title}`];
    if (args.genovaSummary) parts.push(`GENOVA_SUMMARY: ${args.genovaSummary.slice(0, 1500)}`);
    if (args.abstract) parts.push(`ABSTRACT: ${args.abstract.slice(0, 4500)}`);
    if (args.keyFindings && args.keyFindings.length > 0) {
      parts.push(`KEY_FINDINGS:\n${args.keyFindings.map((f, i) => `${i + 1}. ${f}`).join("\n")}`);
    }

    const systemPrompt =
      "تو مترجم تخصصی متن‌های علمی حوزهٔ علوم زیستی به زبان فارسی هستی. " +
      "فقط متن داده‌شده را ترجمه کن؛ هیچ اطلاعات علمی جدیدی اضافه نکن و هیچ نتیجه‌گیری نساز. " +
      "اصطلاحات تخصصی را در کنار معادل فارسی، به انگلیسی داخل پرانتز نگه دار (مثال: کریسپر (CRISPR)). " +
      "اعداد، نام ژن‌ها، DOIها و شناسه‌ها را دست‌نخورده باقی بگذار. " +
      "اگر بخشی از متن برای ترجمهٔ معنادار بیش از حد کوتاه یا نامفهوم است، صریح بگو. " +
      "خروجی را دقیقاً در این قالب JSON بده و هیچ چیز دیگری ننویس:\n" +
      '{"title":"...","summary":"...","abstract":"...","findings":["..."]}';

    const responseText = await callAIProvider(rawConfig, systemPrompt, parts.join("\n\n"), 4096);

    // Parse leniently — models sometimes wrap JSON in code fences.
    const jsonText = responseText.replace(/^```(?:json)?\s*/m, "").replace(/```\s*$/m, "").trim();
    const start = jsonText.indexOf("{");
    const end = jsonText.lastIndexOf("}");
    if (start === -1 || end === -1) {
      throw new Error("پاسخ هوش مصنوعی قابل تفسیر نبود؛ دوباره تلاش کنید.");
    }
    try {
      const parsed = JSON.parse(jsonText.slice(start, end + 1)) as {
        title?: string;
        summary?: string;
        abstract?: string;
        findings?: string[];
      };
      return {
        title: parsed.title ?? "",
        summary: parsed.summary ?? "",
        abstract: parsed.abstract ?? "",
        findings: Array.isArray(parsed.findings) ? parsed.findings : [],
        model: rawConfig.model ?? "",
      };
    } catch {
      throw new Error("پاسخ هوش مصنوعی قابل تفسیر نبود؛ دوباره تلاش کنید.");
    }
  },
});

export const labAssistantAsk = action({
  args: {
    messages: v.array(
      v.object({
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
      }),
    ),
    tool: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const history = args.messages.slice(-10);
    if (history.length === 0) throw new Error("پیامی ارسال نشده است.");

    const rawConfig: any = await _ctx.runQuery(internal.aiChat.getAIConfigRaw, {});
    if (!rawConfig || !rawConfig.apiKey) {
      throw new Error("هوش مصنوعی هنوز توسط مدیر سایت پیکربندی نشده است.");
    }

    const toolLine = args.tool
      ? `کاربر همین حالا در آزمایشگاه مجازی روی ابزار «${args.tool}» کار می‌کند.`
      : "کاربر در صفحهٔ نمای کلی آزمایشگاه مجازی است.";

    const systemPrompt = `تو دستیار تخصصی آزمایشگاه مجازی ژنوا هستی؛ یک ابزار بیوانفورماتیک برای تحلیل DNA، RNA، پروتئین، پرایمر و آنزیم‌های محدودکننده.
${toolLine}
پاسخ‌ها باید کوتاه، دقیق و فنی باشند. اگر کاربر روش یا پارامتری را پرسید، مراحل و فرمول را دقیق بنویس. اگر چیزی را نمی‌دانی صریح بگو و حدس نزن. هرگز منبع یا مقالهٔ جعلی نساز.`;

    const responseText = await callAIProvider(
      rawConfig,
      systemPrompt,
      history[history.length - 1].content,
      2000,
    );

    return { text: responseText, model: rawConfig.model ?? "" };
  },
});
