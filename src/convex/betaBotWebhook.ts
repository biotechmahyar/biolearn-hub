import { httpAction } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { plainPersianText, escapeTelegramHtml } from "./telegramHtml";

const CHANNEL = "genova_iaut";

function tehranDate(): string {
  const now = new Date();
  const t = new Date(now.getTime() + (3.5 * 60 * 60 * 1000));
  return t.toISOString().split("T")[0];
}

function token(): string {
  return (process.env.TELEGRAM_BETA_BOT_TOKEN || "").trim();
}

async function tg(token: string, method: string, body: any) {
  try {
    await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch { /* ignore */ }
}

async function sendMsg(token: string, chatId: number, text: string, replyMarkup?: any) {
  const body: any = { chat_id: chatId, text, parse_mode: "HTML" };
  if (replyMarkup) body.reply_markup = replyMarkup;
  await tg(token, "sendMessage", body);
}

async function answerCallback(token: string, id: string) {
  await tg(token, "answerCallbackQuery", { callback_query_id: id });
}

async function tgCall(token: string, method: string, body: any): Promise<any> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await r.json();
  } catch (e) {
    return { ok: false, description: e instanceof Error ? e.message : "network error" };
  }
}

// ── Bot app (ژن‌آموز + GENOVA LAB) ───────────────────────────────────────────
// A bot-only version of the learning app. It opens inside Telegram, signs the
// user in with their Telegram account and never shows the site home, the site
// address or any registration screen.
function appUrl(tab: "genotab" | "lab"): string {
  const base = (
    process.env.BETA_APP_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    "https://genova-4i5572.freebuff.site"
  ).replace(/\/+$/, "");
  return `${base}/bot-app?tab=${tab}`;
}

function appButtons(tab: "genotab" | "lab"): any[][] {
  // Telegram Bot API only supports three button styles: primary (blue),
  // success (green) and danger (red). Purple is not available, so ژن‌آموز
  // uses primary (blue) as the closest main-action color.
  const geneBtn = { text: "🧬 ورود به ژن‌آموز", web_app: { url: appUrl("genotab") }, style: "primary" };
  const labBtn = { text: "🧪 ورود به GENOVA LAB", web_app: { url: appUrl("lab") }, style: "success" };
  if (tab === "lab") return [[labBtn], [geneBtn]];
  return [[geneBtn], [labBtn]];
}

async function sendAppEntry(tok: string, chatId: number, tab: "genotab" | "lab") {
  const isLab = tab === "lab";
  const text = isLab
    ? "🧪 <b>GENOVA LAB</b>\n\nآزمایشگاهت را بساز، شیفت سریع بازی کن و مأموریت‌های علمی را حل کن.\n\n✨ ورود مستقیم با حساب تلگرام — بدون ثبت‌نام و بدون رفتن به سایت."
    : "🧬 <b>ژن‌آموز</b>\n\nدرس‌های تعاملی زیست‌شناسی را یاد بگیر، تمرین کن و امتیاز جمع کن.\n\n✨ ورود مستقیم با حساب تلگرام — بدون ثبت‌نام و بدون رفتن به سایت.";
  // web_app buttons open the in-Telegram app. If Telegram rejects the URL (domain not set yet), fall back to a plain link.
  const res = await tgCall(tok, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: appButtons(tab) },
  });
  if (res?.ok) return;
  const fallback = appButtons(tab).map((row) => row.map((btn: any) => ({ text: btn.text, url: btn.web_app.url })));
  await tgCall(tok, "sendMessage", { chat_id: chatId, text, parse_mode: "HTML", reply_markup: { inline_keyboard: fallback } });
}

async function sendStartMenu(tok: string, chatId: number, firstName: string) {
  const welcome = `سلام ! 👋\nبه Genova Beta خوش آمدید.\n\nاز دکمه‌های پایین استفاده کن یا مستقیم وارد شو:\n🧬 ژن‌آموز — درس‌های تعاملی زیست‌شناسی\n🧪 GENOVA LAB — بازی آزمایشگاه\n\nورود به هر دو با همین حساب تلگرام است؛ بدون ثبت‌نام در سایت.`;
  // Telegram rejects a reply_markup that mixes a reply keyboard with an inline
  // keyboard, so the inline app buttons and the reply menu go in two messages.
  const res = await tgCall(tok, "sendMessage", {
    chat_id: chatId,
    text: welcome,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: appButtons("genotab") },
  });
  if (!res?.ok) {
    const fallback = appButtons("genotab").map((row) => row.map((btn: any) => ({ text: btn.text, url: btn.web_app.url })));
    await tgCall(tok, "sendMessage", { chat_id: chatId, text: welcome, parse_mode: "HTML", reply_markup: { inline_keyboard: fallback } });
  }
  await tgCall(tok, "sendMessage", {
    chat_id: chatId,
    text: "منوی ثابت پایین فعال شد 👇",
    reply_markup: REPLY_KB,
  });
}

// ── Admin: AI post builder ──────────────────────────────────────────────────
type AiPost = {
  topic?: string;
  emoji: string;
  title: string;
  content: string;
  hashtags: string[];
  author: string;
  sourceName: string;
  sourceUrl: string;
  customText?: string;
};

const DEFAULT_EMOJI = "🧫";

const AI_POST_KB = {
  inline_keyboard: [
    [{ text: "✅ تایید و ارسال به کانال", callback_data: "aipost_approve" }],
    [{ text: "✏️ ویرایش متن", callback_data: "aipost_edit" }, { text: "😀 تغییر استیکر اول", callback_data: "aipost_emoji" }],
    [{ text: "🔄 تولید دوباره", callback_data: "aipost_regen" }, { text: "❌ لغو", callback_data: "aipost_cancel" }],
  ],
};

function postParagraphs(content: string): string[] {
  return (content || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

function aiPostPlain(post: AiPost): string {
  if (post.customText && post.customText.trim()) return post.customText.trim();
  const paragraphs = postParagraphs(post.content);
  const content = paragraphs.length > 0 ? paragraphs.join("\n\n") : "";
  const tags = (post.hashtags || [])
    .map((t) => String(t).replace(/^#+/, "").trim().replace(/\s+/g, "_"))
    .filter(Boolean);
  const allTags = ["ژنوا", ...tags.filter((t) => t !== "ژنوا")];
  const tagLine = allTags.map((t) => `#${t}`).join(" ");
  const author = (post.author || "تیم Genova").trim();
  const sourceName = (post.sourceName || "Genova").trim();
  const rawUrl = (post.sourceUrl || "").trim();
  const sourceUrl = /^https?:\/\/\S+$/i.test(rawUrl) ? rawUrl : "";
  const sourceLine = sourceUrl ? `🔰منبع : ${sourceName}\n${sourceUrl}` : `🔰منبع : ${sourceName}`;
  const dots = ".".repeat(60);
  const emoji = post.emoji || DEFAULT_EMOJI;
  const head = `${emoji}${post.title}\n${content}`;
  const footer = [
    tagLine,
    `✏️نویسنده : ${author}`,
    sourceLine,
    "Genova | آموزش • پژوهش • آینده",
    "📲 @Genova_iaut",
  ].join("\n");
  return `${head}\n\n${dots}\n\n${footer}`;
}

function aiPostHtml(post: AiPost): string {
  if (post.customText && post.customText.trim()) return escapeTelegramHtml(post.customText.trim());
  const emoji = post.emoji || DEFAULT_EMOJI;
  const title = escapeTelegramHtml((post.title || "").trim());
  const paragraphs = postParagraphs(post.content);
  let contentHtml = "";
  if (paragraphs.length > 1) {
    // Multi-paragraph bodies go inside a Telegram quote, matching the channel template.
    const first = escapeTelegramHtml(paragraphs[0]);
    const rest = paragraphs.slice(1).map((p) => escapeTelegramHtml(p)).join("\n\n");
    contentHtml = `${first}\n<blockquote>${rest}</blockquote>`;
  } else if (paragraphs.length === 1) {
    contentHtml = escapeTelegramHtml(paragraphs[0]);
  }
  const tags = (post.hashtags || [])
    .map((t) => String(t).replace(/^#+/, "").trim().replace(/\s+/g, "_"))
    .filter(Boolean);
  const allTags = ["ژنوا", ...tags.filter((t) => t !== "ژنوا")];
  const tagLine = allTags.map((t) => escapeTelegramHtml(`#${t}`)).join(" ");
  const author = escapeTelegramHtml((post.author || "تیم Genova").trim());
  const sourceName = escapeTelegramHtml((post.sourceName || "Genova").trim());
  const rawUrl = (post.sourceUrl || "").trim();
  const sourceUrl = /^https?:\/\/\S+$/i.test(rawUrl) ? escapeTelegramHtml(rawUrl) : "";
  const sourceLine = sourceUrl ? `🔰منبع : ${sourceName}\n${sourceUrl}` : `🔰منبع : ${sourceName}`;
  const dots = ".".repeat(60);
  const head = `${escapeTelegramHtml(emoji)}${title}\n${contentHtml}`;
  const footer = [
    tagLine,
    `✏️نویسنده : ${author}`,
    sourceLine,
    "Genova | آموزش • پژوهش • آینده",
    "📲 @Genova_iaut",
  ].join("\n");
  return `${head}\n\n${dots}\n\n${footer}`;
}

async function callBotAi(cfg: any, system: string, user: string, maxTokens = 1200): Promise<string> {
  const base = (cfg.baseUrl || "").trim().replace(/\/+$/, "").replace(/\/(v1|v1beta)$/, "");
  if (cfg.provider === "anthropic") {
    const resp = await fetch(`${base}/v1/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": cfg.apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: cfg.model, max_tokens: maxTokens, temperature: cfg.temperature ?? 0.7, system, messages: [{ role: "user", content: user }] }),
    });
    const data: any = await resp.json();
    if (data.error) throw new Error(data.error.message ?? "AI error");
    if (!resp.ok) throw new Error(`AI error ${resp.status}`);
    return data.content?.[0]?.text ?? "";
  }
  if (cfg.provider === "google") {
    const resp = await fetch(`${base}/v1beta/models/${cfg.model}:generateContent?key=${cfg.apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `${system}\n\n${user}` }] }],
        generationConfig: { temperature: cfg.temperature ?? 0.7, maxOutputTokens: maxTokens },
      }),
    });
    const data: any = await resp.json();
    if (data.error) throw new Error(data.error.message ?? "AI error");
    if (!resp.ok) throw new Error(`AI error ${resp.status}`);
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  }
  const resp = await fetch(`${base}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({ model: cfg.model, max_tokens: maxTokens, temperature: cfg.temperature ?? 0.7, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
  });
  const data: any = await resp.json();
  if (data.error) throw new Error(data.error.message ?? "AI error");
  if (!resp.ok) throw new Error(`AI error ${resp.status}`);
  return data.choices?.[0]?.message?.content ?? "";
}

async function generateAiPost(ctx: any, topic: string, adminName: string): Promise<AiPost> {
  const cfg = await ctx.runQuery(internal.betaBot.getAiConfig, {});
  if (!cfg || !cfg.apiKey) throw new Error("هوش مصنوعی هنوز پیکربندی نشده است.");
  const system =
    `تو نویسنده محتوای علمی فارسی برای کانال تلگرام «Genova | آموزش • پژوهش • آینده» هستی.\n` +
    `موضوع داده‌شده را به یک پست کوتاه، جذاب، علمی و دقیق فارسی تبدیل کن.\n` +
    `خروجی را فقط به صورت یک آبجکت JSON معتبر بده؛ بدون بلوک کد و بدون توضیح اضافه:\n` +
    `{"emoji":"یک ایموجی مناسب موضوع","title":"عنوان کوتاه و جذاب بدون ایموجی","content":"متن اصلی در ۱ تا ۳ پاراگراف کوتاه، بدون مارک‌داون و بدون HTML؛ پاراگراف‌ها را با یک خط خالی جدا کن","hashtags":["هشتک۱","هشتک۲","هشتک۳"],"author":"نام نویسنده","sourceName":"نام منبع علمی معتبر","sourceUrl":"آدرس صفحه اصلی منبع"}\n` +
    `قوانین:\n` +
    `- فقط اطلاعات علمی درست بنویس و چیزی از خودت نساز.\n` +
    `- هشتگ‌ها بدون علامت # و بدون فاصله باشند (بین ۲ تا ۵ هشتگ).\n` +
    `- اگر نویسنده مشخص نیست نام «${adminName || "تیم Genova"}» را بگذار.\n` +
    `- sourceUrl باید آدرس واقعی و معتبر باشد (مثلاً صفحه اصلی یک مجله یا پایگاه علمی)؛ اگر مطمئن نیستی خالی بگذار.\n` +
    `- از مارک‌داون، ستاره و نقل قول استفاده نکن.`;
  const responseText = await callBotAi(cfg, system, `موضوع پست: ${topic}`, 1400);
  const cleaned = (responseText || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  let parsed: any = null;
  const s = cleaned.indexOf("{");
  const e = cleaned.lastIndexOf("}");
  if (s !== -1 && e > s) {
    try { parsed = JSON.parse(cleaned.slice(s, e + 1)); } catch { parsed = null; }
  }
  const rawHashtags = parsed?.hashtags;
  const hashtags = (Array.isArray(rawHashtags)
    ? rawHashtags
    : typeof rawHashtags === "string"
      ? rawHashtags.split(/[,\s]+/)
      : [])
    .map((t: any) => String(t).replace(/^#+/, "").trim())
    .filter(Boolean)
    .slice(0, 5);
  const emojiSrc = String(parsed?.emoji || DEFAULT_EMOJI).trim();
  const emoji = Array.from(emojiSrc)[0] || DEFAULT_EMOJI;
  const rawUrl = typeof parsed?.sourceUrl === "string" ? parsed.sourceUrl.trim() : "";
  return {
    topic,
    emoji,
    title: String(parsed?.title || topic).trim(),
    content: String(parsed?.content || (parsed ? "" : cleaned) || topic).trim(),
    hashtags,
    author: String(parsed?.author || adminName || "تیم Genova").trim(),
    sourceName: String(parsed?.sourceName || "Genova").trim(),
    sourceUrl: /^https?:\/\/\S+$/i.test(rawUrl) ? rawUrl : "",
  };
}

async function sendAiPostPreview(tok: string, chatId: number, post: AiPost) {
  const html = aiPostHtml(post);
  const preview = html.length > 3600 ? html.slice(0, 3600) + "\n…" : html;
  await sendMsg(tok, chatId, `👀 <b>پیش‌نمایش پست</b>\n\n${preview}`, AI_POST_KB);
}

const REPLY_KB = {
  keyboard: [
    [{ text: "🧬 ژن‌آموز", style: "primary" }, { text: "🧪 آزمایشگاه", style: "success" }],
    [{ text: "🤖 هوش مصنوعی" }, { text: "💬 ثبت پیام" }],
    [{ text: "👤 پروفایل" }, { text: "💰 اشتراک و سکه" }],
    [{ text: "🔗 معرفی به دوستان" }],
  ],
  resize_keyboard: true,
  is_persistent: true,
};

const AI_CANCEL_KB = {
  inline_keyboard: [[{ text: "❌ انصراف", callback_data: "cmd_cancel" }]],
};

function replyToCmd(text: string): string | null {
  switch (text) {
    case "🧬 ژن‌آموز": return "cmd_genotab";
    case "🧪 آزمایشگاه": return "cmd_lab";
    case "🤖 هوش مصنوعی": return "cmd_ai";
    case "💬 ثبت پیام": return "cmd_ask";
    case "👤 پروفایل": return "cmd_profile";
    case "💰 اشتراک و سکه": return "cmd_sub";
    case "🔗 معرفی به دوستان": return "cmd_referral";
    default: return null;
  }
}

async function isAdminUser(ctx: any, telegramId: number, username?: string): Promise<boolean> {
  if ((username ?? "").toLowerCase() === "mahyar_esfandyari") return true;
  const u = await ctx.runQuery(internal.betaBot.getUser, { telegramId });
  return !!(u && (u as any).isAdmin);
}

async function forwardToAdmins(ctx: any, tok: string, telegramId: number, firstName: string, text: string, username?: string) {
  try {
    const admins = await ctx.runQuery(internal.betaBot.getAdmins, {});
    for (const adminId of admins) {
      if (adminId === telegramId) continue;
      const uname = username ? ` (@${username})` : "";
      await sendMsg(tok, adminId, `📩 <b>پیام جدید</b>\nاز: ${escapeTelegramHtml(firstName)}${escapeTelegramHtml(uname)} (id:${telegramId})\n\n${escapeTelegramHtml(text)}`);
    }
  } catch { /* ignore */ }
}

async function aiPromptText(ctx: any, telegramId: number): Promise<string> {
  const u = await ctx.runQuery(internal.betaBot.getUser, { telegramId });
  const today = tehranDate();
  const dailyCount = (u?.dailyAiDate === today) ? (u?.dailyAiCount ?? 0) : 0;
  const freeLeft = Math.max(0, 10 - dailyCount);
  // reset if new day? For display approximate; backend resets.
  const purchased = u?.purchasedAiMessages ?? 0;
  return `🤖 سؤال خود را از هوش مصنوعی بپرسید:\n\nپیام رایگان باقیمانده: ${freeLeft}/10\nپیام خریداری‌شده: ${purchased}\n\n(برای لغو /cancel را بفرستید)`;
}

async function checkChannelMember(tok: string, userId: number): Promise<boolean> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${tok}/getChatMember?chat_id=@${CHANNEL}&user_id=${userId}`);
    const d: any = await r.json();
    if (!d.ok) return false;
    const status = d.result?.status;
    return status === "member" || status === "administrator" || status === "creator";
  } catch {
    return false;
  }
}

async function doAi(ctx: any, tok: string, chatId: number, telegramId: number, prompt: string) {
  const cfg = await ctx.runQuery(internal.betaBot.getAiConfig, {});
  if (!cfg || !cfg.apiKey) {
    await sendMsg(tok, chatId, "⚠️ هوش مصنوعی هنوز پیکربندی نشده است.");
    return;
  }
  await sendMsg(tok, chatId, "🤖 در حال فکر کردن…");
  const rawBase = (cfg.baseUrl || "").trim().replace(/\/+$/, "");
  const base = rawBase.replace(/\/v1$/, "");
  const system = (cfg.systemPrompt || "شما یک دستیار تخصصی علوم زیستی هستید.") +
    "\n\nپاسخ را کوتاه، ساده و فقط به زبان فارسی روان بده. از ایموجی مناسب استفاده کن. " +
    "از HTML، تگ، markdown و ستاره استفاده نکن. " +
    "از حروف انگلیسی و اعداد لاتین استفاده نکن و همه‌چیز را فارسی بنویس. " +
    "حرکات و اعراب (فتحه، کسره، ضمه، تشدید) روی کلمات نگذار. " +
    "پاسخ را در چند پاراگراف کوتاه بده.";
  let answer = "";
  try {
    if (cfg.provider === "anthropic") {
      const resp = await fetch(`${base}/v1/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": cfg.apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: cfg.model, max_tokens: Math.min(cfg.maxTokensPerRequest, 1024), temperature: cfg.temperature ?? 0.7, system, messages: [{ role: "user", content: prompt }] }),
      });
      const data: any = await resp.json();
      if (data.error) throw new Error(data.error.message ?? "AI error");
      answer = data.content?.[0]?.text ?? "";
    } else if (cfg.provider === "google") {
      const resp = await fetch(`${base}/v1beta/models/${cfg.model}:generateContent?key=${cfg.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: `${system}\n\n${prompt}` }] }], generationConfig: { temperature: cfg.temperature ?? 0.7, maxOutputTokens: 1024 } }),
      });
      const data: any = await resp.json();
      if (data.error) throw new Error(data.error.message ?? "AI error");
      answer = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    } else {
      const resp = await fetch(`${base}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify({ model: cfg.model, max_tokens: Math.min(cfg.maxTokensPerRequest, 1024), temperature: cfg.temperature ?? 0.7, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] }),
      });
      const data: any = await resp.json();
      if (data.error) throw new Error(data.error.message ?? "AI error");
      answer = data.choices?.[0]?.message?.content ?? "";
    }
  } catch (err) {
    await sendMsg(tok, chatId, `⚠️ ${err instanceof Error ? escapeTelegramHtml(err.message) : "خطای هوش مصنوعی"}`);
    return;
  }
  const plain = plainPersianText(answer);
  const clipped = plain.length > 3700 ? plain.slice(0, 3700) + "\n\n…" : plain;
  await sendMsg(tok, chatId, `${escapeTelegramHtml(clipped) || "پاسخی دریافت نشد."}`, AI_CANCEL_KB);
}

export const handleBetaWebhook = httpAction(async (ctx, request) => {
  const tok = token();
  if (!tok) return new Response("no token", { status: 500 });

  let update: any;
  try { update = await request.json(); } catch { return new Response("bad json", { status: 400 }); }

  // Callback queries
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat?.id;
    const telegramId = cq.from?.id;
    const firstName = cq.from?.first_name ?? "";
    const username = cq.from?.username;
    const data = cq.data ?? "";
    if (chatId && telegramId) {
      await answerCallback(tok, cq.id);
      await ctx.runMutation(internal.betaBot.upsertUser, { telegramId, firstName, username });
      const admin = await isAdminUser(ctx, telegramId, username);
      // channel membership check
      const isMem = await checkChannelMember(tok, telegramId);
      await ctx.runMutation(internal.betaBot.setChannelMember, { telegramId, isMember: isMem });
      if (data === "cmd_ai") {
        await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai" });
        await sendMsg(tok, chatId, await aiPromptText(ctx, telegramId), AI_CANCEL_KB);
      } else if (data === "cmd_ask") {
        await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ask" });
        await sendMsg(tok, chatId, "💬 پیام خود را بنویسید:\n\n(برای لغو /cancel را بفرستید)", REPLY_KB);
      } else if (data === "cmd_profile") {
        await showProfile(ctx, tok, chatId, telegramId);
      } else if (data === "cmd_sub") {
        await showSub(ctx, tok, chatId, telegramId);
      } else if (data === "cmd_referral") {
        await showReferral(ctx, tok, chatId, telegramId);
      } else if (data === "cmd_genotab") {
        await sendAppEntry(tok, chatId, "genotab");
      } else if (data === "cmd_lab") {
        await sendAppEntry(tok, chatId, "lab");
      } else if (data === "cmd_cancel") {
        await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
        await sendMsg(tok, chatId, "✅ لغو شد.", REPLY_KB);
      } else if (data === "cmd_ai_post") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai_post" });
          await sendMsg(tok, chatId, "✍️ <b>ساخت پست با هوش مصنوعی</b>\n\nموضوع پست را بنویسید تا عنوان، متن، هشتگ‌ها و منبع پیشنهادی تولید شود. بعد از تایید یا ویرایش، پست در کانال @genova_iaut منتشر می‌شود.\n\n(برای لغو /cancel)", AI_CANCEL_KB);
        }
      } else if (data === "aipost_approve" || data === "aipost_regen" || data === "aipost_edit" || data === "aipost_emoji" || data === "aipost_cancel") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
        if (data === "aipost_cancel") {
          await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
          await sendMsg(tok, chatId, "✅ ساخت پست لغو شد.", adminKb());
        } else {
          const pendingPost: any = await ctx.runQuery(internal.betaBot.getPending, { telegramId });
          const post: AiPost | null = pendingPost && pendingPost.kind === "ai_post_review" ? (pendingPost.payload as AiPost) : null;
          if (!post) {
            await sendMsg(tok, chatId, "⚠️ پستی در انتظار تایید نیست یا زمان آن تمام شده است. دوباره از «✍️ پست با هوش مصنوعی» شروع کنید.", adminKb());
            return new Response("ok", { status: 200 });
          }
          if (data === "aipost_approve") {
            const res = await tgCall(tok, "sendMessage", { chat_id: `@${CHANNEL}`, text: aiPostHtml(post), parse_mode: "HTML" });
            if (res?.ok) {
              await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
              await sendMsg(tok, chatId, `✅ پست در کانال @${CHANNEL} منتشر شد.\nhttps://t.me/${CHANNEL}`, adminKb());
            } else {
              await sendMsg(tok, chatId, `⚠️ ارسال به کانال ناموفق بود: ${escapeTelegramHtml(String(res?.description ?? "خطای نامشخص"))}`, AI_POST_KB);
            }
          } else if (data === "aipost_regen") {
            await sendMsg(tok, chatId, "🔄 در حال تولید دوباره پست…");
            try {
              const fresh = await generateAiPost(ctx, post.topic || post.title || "", firstName);
              await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai_post_review", payload: fresh });
              await sendAiPostPreview(tok, chatId, fresh);
            } catch (err) {
              await sendMsg(tok, chatId, `⚠️ ${escapeTelegramHtml(err instanceof Error ? err.message : "خطای هوش مصنوعی")}`, AI_POST_KB);
            }
          } else if (data === "aipost_edit") {
            await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "aipost_edit", payload: post });
            await sendMsg(tok, chatId, `✏️ متن فعلی پست:\n\n<pre>${escapeTelegramHtml(aiPostPlain(post))}</pre>\n\nمتن ویرایش‌شده را در یک پیام بفرستید (متن ساده، بدون مارک‌داون).\n(برای لغو /cancel)`, AI_CANCEL_KB);
          } else if (data === "aipost_emoji") {
            await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "aipost_emoji", payload: post });
            await sendMsg(tok, chatId, `😀 استیکر اول فعلی: ${escapeTelegramHtml(post.emoji || DEFAULT_EMOJI)}\n\nایموجی جدید را بفرستید (مثلاً 🧬 یا 🔬).\n(برای لغو /cancel)`, AI_CANCEL_KB);
          }
        }
      } else if (data === "cmd_buy_credit") {
        await sendMsg(tok, chatId, "💳 خرید اعتبار به زودی فعال می‌شود.", REPLY_KB);
      } else if (data === "cmd_buy_msg") {
        await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "buymsg" });
        await sendMsg(tok, chatId, "🛒 چند پیام می‌خواهید بخرید؟ (هر پیام ۱۰۰۰ تومان)\n\nعدد را بفرستید. برای لغو /cancel", REPLY_KB);
      } else if (data === "cmd_check_channel") {
        const isMem = await checkChannelMember(tok, telegramId);
        await ctx.runMutation(internal.betaBot.setChannelMember, { telegramId, isMember: isMem });
        if (isMem) {
          await sendMsg(tok, chatId, "✅ عضویت تأیید شد. اعتبار ۲۰,۰۰۰ تومانی (در صورت عدم دریافت قبلی) اعمال شد.", REPLY_KB);
        } else {
          await sendMsg(tok, chatId, "❌ هنوز عضو کانال نیستید. ابتدا به کانال بپیوندید:\nhttps://t.me/genova_iaut\n\nسپس دوباره بررسی کنید.", REPLY_KB);
        }
      } else if (data === "cmd_stats") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
        const s: any = await ctx.runQuery(internal.betaBot.getBotStats, {});
        const msg = `📊 <b>آمار Genova Beta</b>\n\n👥 کاربران: ${s.totalUsers}\n✅ عضو کانال: ${s.channelMembers}\n📅 امروز فعال: ${s.todayActive}\n🤖 AI امروز: ${s.todayAi}\n💬 پیام‌های ثبت‌شده امروز: ${s.todayMessages} (کل: ${s.totalMessages})\n💰 اعتبار کل: ${Number(s.totalCredits).toLocaleString()} تومان\n🛒 پیام خریداری‌شده باقی: ${s.purchasedRemaining}\n🔗 referralها: ${s.referrals}\n\nتاریخ: ${s.today}`;
        await sendMsg(tok, chatId, msg, adminKb());
      } else if (data === "cmd_broadcast") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "broadcast" });
          await sendMsg(tok, chatId, "📢 متن اطلاع‌رسانی را بفرستید:\n\n(برای لغو /cancel)", REPLY_KB);
        }
      } else if (data === "cmd_admin_panel") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else await sendMsg(tok, chatId, "🛠 <b>پنل مدیر</b>\n\nهر پیام کاربران به شما ارسال می‌شود. برای پاسخ، روی پیام reply کنید.\nاز دکمه‌های زیر برای مدیریت استفاده کنید:", adminKb());
      } else if (data === "cmd_users") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else await showUsers(ctx, tok, chatId);
      } else if (data === "cmd_messages") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else await showMessages(ctx, tok, chatId);
      } else if (data === "cmd_admins") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else await showAdmins(ctx, tok, chatId);
      } else if (data === "cmd_find_user") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "find_user" });
          await sendMsg(tok, chatId, "🔍 آیدی عددی یا @یوزرنیم کاربر را بفرستید:\n\n(برای لغو /cancel)", REPLY_KB);
        }
      } else if (data === "cmd_credit") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "credit" });
          await sendMsg(tok, chatId, "💰 آیدی عددی کاربر و مقدار را بفرستید:\nمثال: <code>123456789 5000</code> (افزودن)\nمثال: <code>123456789 -2000</code> (کسر)\n\nواحد: تومان — برای لغو /cancel", REPLY_KB);
        }
      } else if (data === "cmd_dm") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "dm" });
          await sendMsg(tok, chatId, "✉️ آیدی عددی کاربر و متن پیام را بفرستید:\nمثال: <code>123456789 سلام!</code>\n\n(برای لغو /cancel)", REPLY_KB);
        }
      } else if (data === "cmd_broadcast_channel") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "channel" });
          await sendMsg(tok, chatId, "📣 متن پیام کانال @genova_iaut را بفرستید:\n\n(برای لغو /cancel)", REPLY_KB);
        }
      } else if (data === "cmd_add_admin") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "add_admin" });
          await sendMsg(tok, chatId, "➕ آیدی عددی کاربر را برای ادمین شدن بفرستید:\n(برای لغو /cancel)", REPLY_KB);
        }
      } else if (data === "cmd_remove_admin") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "remove_admin" });
          await sendMsg(tok, chatId, "➖ آیدی عددی کاربر را برای حذف از ادمین‌ها بفرستید:\n(برای لغو /cancel)", REPLY_KB);
        }
      } else if (data === "cmd_reset_quota") {
        if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); }
        else {
          await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "reset_quota" });
          await sendMsg(tok, chatId, "🔄 آیدی عددی کاربر را برای ریست سهمیه روزانه AI بفرستید:\n(برای لغو /cancel)", REPLY_KB);
        }
      } else if (data === "cmd_end_chat") {
        await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
        await sendMsg(tok, chatId, "✅ مکالمه پایان یافت.", REPLY_KB);
      } else if (data === "cmd_reply_admin") {
        await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ask" });
        await sendMsg(tok, chatId, "💬 پیام خود را بنویسید:\n\n(برای لغو /cancel)", REPLY_KB);
      }
    }
    return new Response("ok", { status: 200 });
  }

  const msg = update.message;
  if (!msg) return new Response("ok", { status: 200 });
  const chatId = msg.chat?.id;
  const telegramId = msg.from?.id;
  const firstName = msg.from?.first_name ?? "";
  const username = msg.from?.username;
  const text = (msg.text ?? "").trim();
  if (!chatId || !telegramId) return new Response("ok", { status: 200 });

  await ctx.runMutation(internal.betaBot.upsertUser, { telegramId, firstName, username });

  const admin = await isAdminUser(ctx, telegramId, username);

  // Admin reply to a forwarded user message
  if (admin && msg.reply_to_message) {
    const origText = msg.reply_to_message.text ?? "";
    const m = origText.match(/id:(\d+)/);
    if (m) {
      const targetId = parseInt(m[1], 10);
      const kb = { inline_keyboard: [[{ text: "💬 پاسخ", callback_data: "cmd_reply_admin" }, { text: "✅ پایان مکالمه", callback_data: "cmd_end_chat" }]] };
      await sendMsg(tok, targetId, `👁 ادمین پیام شما را دید.\n\n💬 <b>پاسخ ادمین:</b>\n\n${escapeTelegramHtml(text)}`, kb);
      await sendMsg(tok, chatId, "✅ پاسخ ارسال شد.", REPLY_KB);
      return new Response("ok", { status: 200 });
    }
  }

  // Handle /start with referral code
  if (text.startsWith("/start")) {
    const parts = text.split(/\s+/);
    const ref = parts[1]?.trim();
    if (ref && ref.startsWith("REF")) {
      const referrerId = parseInt(ref.slice(3), 10);
      if (referrerId && referrerId !== telegramId) {
        // mark referredBy if not already
        const u = await ctx.runQuery(internal.betaBot.getUser, { telegramId });
        if (u && !u.referredBy) {
          await ctx.runMutation(internal.betaBot.upsertUser, { telegramId, firstName, username, referredBy: referrerId });
          // credit referrer
          await ctx.runMutation(internal.betaBot.addCredits, { telegramId: referrerId, amount: 5000, reason: "referral" });
        }
      }
    }
    // channel membership check
    const isMem = await checkChannelMember(tok, telegramId);
    await ctx.runMutation(internal.betaBot.setChannelMember, { telegramId, isMember: isMem });

    await sendStartMenu(tok, chatId, firstName);
    return new Response("ok", { status: 200 });
  }

  if (text === "/cancel") {
    await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
    await sendMsg(tok, chatId, "✅ لغو شد.", REPLY_KB);
    return new Response("ok", { status: 200 });
  }

  if (text === "/ai") {
    await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai" });
    await sendMsg(tok, chatId, "🤖 سؤال خود را از هوش مصنوعی بپرسید:\n\n(برای لغو /cancel را بفرستید)", AI_CANCEL_KB);
    return new Response("ok", { status: 200 });
  }
  if (text === "/ask") {
    await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ask" });
    await sendMsg(tok, chatId, "💬 پیام خود را بنویسید:\n\n(برای لغو /cancel را بفرستید)", REPLY_KB);
    return new Response("ok", { status: 200 });
  }
  if (text === "/profile") {
    await showProfile(ctx, tok, chatId, telegramId);
    return new Response("ok", { status: 200 });
  }
  if (text === "/sub" || text === "/subscription") {
    await showSub(ctx, tok, chatId, telegramId);
    return new Response("ok", { status: 200 });
  }
  if (text === "/referral") {
    await showReferral(ctx, tok, chatId, telegramId);
    return new Response("ok", { status: 200 });
  }
  if (text === "/genotab" || text === "/app" || text === "/learn") {
    await sendAppEntry(tok, chatId, "genotab");
    return new Response("ok", { status: 200 });
  }
  if (text === "/lab" || text === "/labgame") {
    await sendAppEntry(tok, chatId, "lab");
    return new Response("ok", { status: 200 });
  }
  if (text.startsWith("/broadcast ")) {
    if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    const body = text.slice("/broadcast ".length).trim();
    if (!body) { await sendMsg(tok, chatId, "⚠️ متن را بعد از /broadcast بنویسید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    const ids = await ctx.runQuery(internal.betaBot.getAllBetaUsers, {});
    let sent = 0;
    for (const id of ids) {
      if (id === telegramId) continue;
      await sendMsg(tok, id, `📢 <b>اطلاع‌رسانی:</b>\n\n${escapeTelegramHtml(body)}`, REPLY_KB);
      sent++;
    }
    await sendMsg(tok, chatId, `✅ ارسال شد به ${sent} کاربر.`, REPLY_KB);
    return new Response("ok", { status: 200 });
  }
  if (text === "/admin") {
    if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    await sendMsg(tok, chatId, "🛠 <b>پنل مدیر</b>\n\nهر پیام کاربران به شما ارسال می‌شود. برای پاسخ، روی پیام reply کنید.\nاز دکمه‌های زیر برای مدیریت استفاده کنید.", adminKb());
    return new Response("ok", { status: 200 });
  }
  if (text === "/aipost") {
    if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai_post" });
    await sendMsg(tok, chatId, "✍️ <b>ساخت پست با هوش مصنوعی</b>\n\nموضوع پست را بنویسید تا عنوان، متن، هشتگ‌ها و منبع پیشنهادی تولید شود. بعد از تایید یا ویرایش، پست در کانال @genova_iaut منتشر می‌شود.\n\n(برای لغو /cancel)", AI_CANCEL_KB);
    return new Response("ok", { status: 200 });
  }
  if (text === "/stats") {
    if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    await showStats(ctx, tok, chatId);
    return new Response("ok", { status: 200 });
  }
  if (text === "/help") {
    const help = "📖 راهنمای Genova Beta\n\n🧬 ژن‌آموز — یادگیری تعاملی زیست‌شناسی\n🧪 آزمایشگاه — بازی GENOVA LAB\n🤖 هوش مصنوعی — سؤال از AI\n💬 ثبت پیام — ثبت پیام/سؤال\n👤 پروفایل — مشاهده پروفایل\n💰 اشتراک و سکه — اعتبار و اشتراک\n🔗 معرفی به دوستان — کسب اعتبار\n\nژن‌آموز و آزمایشگاه مستقیم داخل تلگرام باز می‌شوند؛ بدون ثبت‌نام در سایت.";
    const res = await tgCall(tok, "sendMessage", {
      chat_id: chatId,
      text: help,
      reply_markup: { inline_keyboard: appButtons("genotab") },
    });
    if (!res?.ok) await sendMsg(tok, chatId, help, REPLY_KB);
    return new Response("ok", { status: 200 });
  }

  // Pending flows
  const pending = await ctx.runQuery(internal.betaBot.getPending, { telegramId });
  if (pending) {
    // ── Admin AI post flows ──
    if (pending.kind === "ai_post") {
      await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
      if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
      await sendMsg(tok, chatId, "⏳ در حال تولید پست با هوش مصنوعی…");
      try {
        const post = await generateAiPost(ctx, text, firstName);
        await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai_post_review", payload: post });
        await sendAiPostPreview(tok, chatId, post);
      } catch (err) {
        await sendMsg(tok, chatId, `⚠️ ${escapeTelegramHtml(err instanceof Error ? err.message : "خطای هوش مصنوعی")}`, adminKb());
      }
      return new Response("ok", { status: 200 });
    }
    if (pending.kind === "aipost_edit") {
      if (!admin) {
        await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
        await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB);
        return new Response("ok", { status: 200 });
      }
      const post: AiPost = { ...((pending.payload || {}) as AiPost), customText: text };
      await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai_post_review", payload: post });
      await sendAiPostPreview(tok, chatId, post);
      return new Response("ok", { status: 200 });
    }
    if (pending.kind === "aipost_emoji") {
      if (!admin) {
        await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
        await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB);
        return new Response("ok", { status: 200 });
      }
      const old = (pending.payload || {}) as AiPost;
      const emoji = Array.from<string>(String(text).trim())[0] || DEFAULT_EMOJI;
      const post: AiPost = { ...old, emoji };
      if (old.customText) {
        const chars = Array.from(old.customText);
        const oldFirst = Array.from(old.emoji || "")[0];
        post.customText = oldFirst && chars[0] === oldFirst ? [emoji, ...chars.slice(1)].join("") : `${emoji}${old.customText}`;
      }
      await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai_post_review", payload: post });
      await sendAiPostPreview(tok, chatId, post);
      return new Response("ok", { status: 200 });
    }

    // ── Admin tools ──
    const adminPendingKinds = ["find_user", "credit", "dm", "channel", "add_admin", "remove_admin", "reset_quota"];
    if (adminPendingKinds.includes(pending.kind)) {
      await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
      if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
      if (pending.kind === "find_user") {
        const q = text.trim();
        let u: any = null;
        if (/^-?\d+$/.test(q)) {
          u = await ctx.runQuery(internal.betaBot.getUser, { telegramId: parseInt(q, 10) });
        } else if (q) {
          u = await ctx.runQuery(internal.betaBot.findUserByUsername, { username: q });
        }
        if (!u) await sendMsg(tok, chatId, "❌ کاربر پیدا نشد.", adminKb());
        else await showUserCard(ctx, tok, chatId, u);
        return new Response("ok", { status: 200 });
      }
      if (pending.kind === "credit") {
        const m = text.match(/^(-?\d+)\s+(-?\d+)$/);
        if (!m) { await sendMsg(tok, chatId, "⚠️ قالب درست: <code>آیدی مبلغ</code> — مثال: <code>123456789 5000</code>", adminKb()); return new Response("ok", { status: 200 }); }
        const targetId = parseInt(m[1], 10);
        const amount = parseInt(m[2], 10);
        if (!amount) { await sendMsg(tok, chatId, "⚠️ مبلغ نامعتبر است.", adminKb()); return new Response("ok", { status: 200 }); }
        const u: any = await ctx.runQuery(internal.betaBot.getUser, { telegramId: targetId });
        if (!u) { await sendMsg(tok, chatId, `❌ کاربر با آیدی ${targetId} پیدا نشد.`, adminKb()); return new Response("ok", { status: 200 }); }
        if (amount < 0 && (u.credits ?? 0) + amount < 0) {
          await sendMsg(tok, chatId, `⚠️ اعتبار کاربر کافی نیست. اعتبار فعلی: ${Number(u.credits ?? 0).toLocaleString()} تومان`, adminKb());
          return new Response("ok", { status: 200 });
        }
        const updated: any = await ctx.runMutation(internal.betaBot.addCredits, { telegramId: targetId, amount, reason: "admin" });
        await sendMsg(tok, chatId, `✅ اعتبار ${u.firstName ?? targetId} تغییر کرد (${amount > 0 ? "+" : ""}${amount.toLocaleString()} تومان).\nاعتبار جدید: ${Number(updated?.credits ?? 0).toLocaleString()} تومان`, adminKb());
        if (amount > 0) await sendMsg(tok, targetId, `🎁 مبلغ ${amount.toLocaleString()} تومان به اعتبار شما اضافه شد.\nاعتبار فعلی: ${Number(updated?.credits ?? 0).toLocaleString()} تومان`, REPLY_KB);
        return new Response("ok", { status: 200 });
      }
      if (pending.kind === "dm") {
        const m = text.match(/^(-?\d+)\s+([\s\S]+)$/);
        if (!m) { await sendMsg(tok, chatId, "⚠️ قالب درست: <code>آیدی متن پیام</code>", adminKb()); return new Response("ok", { status: 200 }); }
        const targetId = parseInt(m[1], 10);
        const body = m[2].trim();
        const u: any = await ctx.runQuery(internal.betaBot.getUser, { telegramId: targetId });
        if (!u) { await sendMsg(tok, chatId, `❌ کاربر با آیدی ${targetId} پیدا نشد.`, adminKb()); return new Response("ok", { status: 200 }); }
        await sendMsg(tok, targetId, `✉️ <b>پیام از مدیر:</b>\n\n${escapeTelegramHtml(body)}`, REPLY_KB);
        await sendMsg(tok, chatId, `✅ پیام به ${u.firstName ?? targetId} ارسال شد.`, adminKb());
        return new Response("ok", { status: 200 });
      }
      if (pending.kind === "channel") {
        await tg(tok, "sendMessage", { chat_id: `@${CHANNEL}`, text: `📣 <b>اطلاع‌رسانی:</b>\n\n${escapeTelegramHtml(text)}`, parse_mode: "HTML" });
        await sendMsg(tok, chatId, `✅ پیام در کانال @${CHANNEL} ارسال شد.`, adminKb());
        return new Response("ok", { status: 200 });
      }
      if (pending.kind === "add_admin" || pending.kind === "remove_admin") {
        const id = parseInt(text.replace(/[^0-9]/g, ""), 10);
        if (!id) { await sendMsg(tok, chatId, "⚠️ آیدی عددی معتبر بفرستید.", adminKb()); return new Response("ok", { status: 200 }); }
        const u: any = await ctx.runMutation(internal.betaBot.setAdminFlag, { telegramId: id, isAdmin: pending.kind === "add_admin" });
        if (!u) { await sendMsg(tok, chatId, `❌ کاربر با آیدی ${id} پیدا نشد. (کاربر باید اول ربات را استارت کرده باشد)`, adminKb()); return new Response("ok", { status: 200 }); }
        await sendMsg(tok, chatId, pending.kind === "add_admin" ? `✅ ${u.firstName ?? id} ادمین شد.` : `✅ ${u.firstName ?? id} از ادمین‌ها حذف شد.`, adminKb());
        return new Response("ok", { status: 200 });
      }
      if (pending.kind === "reset_quota") {
        const id = parseInt(text.replace(/[^0-9]/g, ""), 10);
        if (!id) { await sendMsg(tok, chatId, "⚠️ آیدی عددی معتبر بفرستید.", adminKb()); return new Response("ok", { status: 200 }); }
        const u: any = await ctx.runMutation(internal.betaBot.resetDailyQuota, { telegramId: id });
        if (!u) { await sendMsg(tok, chatId, `❌ کاربر با آیدی ${id} پیدا نشد.`, adminKb()); return new Response("ok", { status: 200 }); }
        await sendMsg(tok, chatId, `✅ سهمیه روزانه AI کاربر ${u.firstName ?? id} ریست شد (۱۰ پیام رایگان).`, adminKb());
        return new Response("ok", { status: 200 });
      }
    }

    if (pending.kind === "ai") {
      const res = await ctx.runMutation(internal.betaBot.checkAndConsumeAi, { telegramId });
      if (!res.ok) {
        await sendMsg(tok, chatId, "⚠️ سهمیه روزانه تمام شده است. می‌توانید با اعتبار پیام بخرید (۱۰۰۰ تومان = ۱ پیام) یا فردا دوباره تلاش کنید.", REPLY_KB);
        return new Response("ok", { status: 200 });
      }
      // AI questions are not forwarded to admins (only direct messages are).
      await doAi(ctx, tok, chatId, telegramId, text);
      return new Response("ok", { status: 200 });
    }
    if (pending.kind === "ask") {
      await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
      await ctx.runMutation(internal.betaBot.saveMessage, { telegramId, text });
      await sendMsg(tok, chatId, "✅ پیام شما ثبت شد.", REPLY_KB);
      // forward to admins
      if (!admin) await forwardToAdmins(ctx, tok, telegramId, firstName, text, username);
      return new Response("ok", { status: 200 });
    }
    if (pending.kind === "buymsg") {
      await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
      const n = parseInt(text, 10);
      if (!n || n < 1) {
        await sendMsg(tok, chatId, "⚠️ عدد معتبر بفرستید.", REPLY_KB);
        return new Response("ok", { status: 200 });
      }
      const res: any = await ctx.runMutation(internal.betaBot.buyMessages, { telegramId, count: n });
      if (!res || !res.ok) {
        await sendMsg(tok, chatId, "⚠️ اعتبار کافی نیست.", REPLY_KB);
        return new Response("ok", { status: 200 });
      }
      await sendMsg(tok, chatId, `✅ ${n} پیام خریداری شد. اعتبار باقیمانده: ${res.credits.toLocaleString()} تومان`, REPLY_KB);
      return new Response("ok", { status: 200 });
    }
    if (pending.kind === "broadcast") {
      await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
      if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
      const ids = await ctx.runQuery(internal.betaBot.getAllBetaUsers, {});
      let sent = 0;
      for (const id of ids) {
        if (id === telegramId) continue;
        await sendMsg(tok, id, `📢 <b>اطلاع‌رسانی:</b>\n\n${escapeTelegramHtml(text)}`, REPLY_KB);
        sent++;
      }
      await sendMsg(tok, chatId, `✅ ارسال شد به ${sent} کاربر.`, REPLY_KB);
      return new Response("ok", { status: 200 });
    }
  }

  // Reply keyboard emulation
  const cmd = replyToCmd(text);
  if (cmd === "cmd_ai") {
    await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ai" });
    await sendMsg(tok, chatId, "🤖 سؤال خود را از هوش مصنوعی بپرسید:\n\n(برای لغو /cancel را بفرستید)", AI_CANCEL_KB);
    return new Response("ok", { status: 200 });
  }
  if (cmd === "cmd_ask") {
    await ctx.runMutation(internal.betaBot.setPending, { telegramId, kind: "ask" });
    await sendMsg(tok, chatId, "💬 پیام خود را بنویسید:\n\n(برای لغو /cancel را بفرستید)", REPLY_KB);
    return new Response("ok", { status: 200 });
  }
  if (cmd === "cmd_profile") {
    await showProfile(ctx, tok, chatId, telegramId);
    return new Response("ok", { status: 200 });
  }
  if (cmd === "cmd_sub") {
    await showSub(ctx, tok, chatId, telegramId);
    return new Response("ok", { status: 200 });
  }
  if (cmd === "cmd_referral") {
    await showReferral(ctx, tok, chatId, telegramId);
    return new Response("ok", { status: 200 });
  }
  if (cmd === "cmd_genotab") {
    await sendAppEntry(tok, chatId, "genotab");
    return new Response("ok", { status: 200 });
  }
  if (cmd === "cmd_lab") {
    await sendAppEntry(tok, chatId, "lab");
    return new Response("ok", { status: 200 });
  }

  // channel membership refresh on any message (lightweight: only check if not member)
  const u = await ctx.runQuery(internal.betaBot.getUser, { telegramId });
  if (u && !u.channelMember) {
    const isMem = await checkChannelMember(tok, telegramId);
    if (isMem) await ctx.runMutation(internal.betaBot.setChannelMember, { telegramId, isMember: true });
  }

  if (!admin && text) await forwardToAdmins(ctx, tok, telegramId, firstName, text, username);
  await sendMsg(tok, chatId, "از دکمه‌های پایین استفاده کنید.", REPLY_KB);
  return new Response("ok", { status: 200 });
});

async function showProfile(ctx: any, tok: string, chatId: number, telegramId: number) {
  const u = await ctx.runQuery(internal.betaBot.getUser, { telegramId });
  const refCount = await ctx.runQuery(internal.betaBot.countReferrals, { telegramId });
  const text = `👤 <b>پروفایل</b>\n\nنام: ${escapeTelegramHtml(u?.firstName ?? "—")}\nusername: ${u?.username ? "@" + escapeTelegramHtml(u.username) : "—"}\nاعتبار: ${(u?.credits ?? 0).toLocaleString()} تومان\nمعرفی‌ها: ${refCount}\nعضو کانال: ${u?.channelMember ? "✅" : "❌"}`;
  await sendMsg(tok, chatId, text, REPLY_KB);
}

async function showSub(ctx: any, tok: string, chatId: number, telegramId: number) {
  const u = await ctx.runQuery(internal.betaBot.getUser, { telegramId });
  const today = tehranDate();
  const dailyCount = (u?.dailyAiDate === today) ? (u?.dailyAiCount ?? 0) : 0;
  const freeLeft = Math.max(0, 10 - dailyCount);
  const purchased = u?.purchasedAiMessages ?? 0;
  const text = `💰 <b>اشتراک و سکه</b>\n\nاعتبار فعلی: ${(u?.credits ?? 0).toLocaleString()} تومان\nپیام رایگان باقیمانده: ${freeLeft}/10\nپیام خریداری‌شده: ${purchased}\nعضو کانال ژنوا: ${u?.channelMember ? "✅ (هدیه ۲۰,۰۰۰ تومان اعمال شد)" : "❌ برای دریافت هدیه ۲۰,۰۰۰ تومانی به کانال بپیوندید"}\n\n💳 خرید اعتبار: به زودی`;
  const kb = {
    inline_keyboard: [
      [{ text: "🛒 خرید پیام (۱۰۰۰ تومان = ۱)", callback_data: "cmd_buy_msg" }],
      [{ text: "💳 خرید اعتبار (به زودی)", callback_data: "cmd_buy_credit" }],
      [{ text: "🔗 معرفی به دوستان", callback_data: "cmd_referral" }],
      [{ text: "📢 عضویت در کانال", url: "https://t.me/genova_iaut" }],
      [{ text: "✅ بررسی عضویت", callback_data: "cmd_check_channel" }],
    ],
  };
  await sendMsg(tok, chatId, text, kb);
}

async function showReferral(ctx: any, tok: string, chatId: number, telegramId: number) {
  const link = `https://t.me/Genovabeta_bot?start=REF${telegramId}`;
  const text = `🔗 <b>معرفی به دوستان</b>\n\nبه ازای هر دوستی که با لینک شما عضو شود، ۵,۰۰۰ تومان اعتبار دریافت می‌کنید.\n\n🔗 لینک اختصاصی شما:\n<code>${escapeTelegramHtml(link)}</code>`;
  await sendMsg(tok, chatId, text, REPLY_KB);
}

// ── Admin panel helpers ─────────────────────────────────────────────────────

function adminKb() {
  return {
    inline_keyboard: [
      [{ text: "✍️ پست با هوش مصنوعی", callback_data: "cmd_ai_post" }],
      [{ text: "📊 آمار", callback_data: "cmd_stats" }, { text: "👥 کاربران", callback_data: "cmd_users" }],
      [{ text: "🔍 جستجوی کاربر", callback_data: "cmd_find_user" }, { text: "📝 پیام‌ها", callback_data: "cmd_messages" }],
      [{ text: "💰 تغییر اعتبار", callback_data: "cmd_credit" }, { text: "✉️ پیام مستقیم", callback_data: "cmd_dm" }],
      [{ text: "📢 اطلاع‌رسانی به کاربران", callback_data: "cmd_broadcast" }, { text: "📣 پیام در کانال", callback_data: "cmd_broadcast_channel" }],
      [{ text: "🛡 ادمین‌ها", callback_data: "cmd_admins" }, { text: "🔄 ریست سهمیه AI", callback_data: "cmd_reset_quota" }],
    ],
  };
}

function fmtDate(ms: number): string {
  try {
    const d = new Date(ms + 3.5 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  } catch { return "—"; }
}

async function showStats(ctx: any, tok: string, chatId: number) {
  const s: any = await ctx.runQuery(internal.betaBot.getBotStats, {});
  const msg = `📊 <b>آمار Genova Beta</b>\n\n👥 کاربران: ${s.totalUsers}\n✅ عضو کانال: ${s.channelMembers}\n📅 امروز فعال: ${s.todayActive}\n🤖 AI امروز: ${s.todayAi}\n💬 پیام‌های ثبت‌شده امروز: ${s.todayMessages} (کل: ${s.totalMessages})\n💰 اعتبار کل: ${Number(s.totalCredits).toLocaleString()} تومان\n🛒 پیام خریداری‌شده باقی: ${s.purchasedRemaining}\n🔗 referralها: ${s.referrals}\n\nتاریخ: ${s.today}`;
  await sendMsg(tok, chatId, msg, adminKb());
}

async function showUsers(ctx: any, tok: string, chatId: number) {
  const users: any[] = await ctx.runQuery(internal.betaBot.getRecentUsers, { limit: 10 });
  if (!users.length) {
    await sendMsg(tok, chatId, "👥 هنوز کاربری ثبت نشده است.", adminKb());
    return;
  }
  let msg = `👥 <b>آخرین ${users.length} کاربر</b>\n\n`;
  users.forEach((u, i) => {
    const uname = u.username ? ` (@${u.username})` : "";
    msg += `${i + 1}. ${escapeTelegramHtml(u.firstName || "—")}${escapeTelegramHtml(uname)}${u.isAdmin ? " 🛡" : ""}\n   id: <code>${u.telegramId}</code> | اعتبار: ${Number(u.credits).toLocaleString()} تومان | کانال: ${u.channelMember ? "✅" : "❌"}\n`;
  });
  await sendMsg(tok, chatId, msg, adminKb());
}

async function showMessages(ctx: any, tok: string, chatId: number) {
  const msgs: any[] = await ctx.runQuery(internal.betaBot.getRecentMessages, { limit: 10 });
  if (!msgs.length) {
    await sendMsg(tok, chatId, "📝 هنوز پیامی ثبت نشده است.", adminKb());
    return;
  }
  let msg = `📝 <b>آخرین ${msgs.length} پیام</b>\n\n`;
  msgs.forEach((m, i) => {
    const uname = m.username ? ` (@${m.username})` : "";
    msg += `${i + 1}. ${escapeTelegramHtml(m.firstName || "—")}${escapeTelegramHtml(uname)} — id: <code>${m.telegramId}</code>\n   ${escapeTelegramHtml(m.text.slice(0, 120))}${m.text.length > 120 ? "…" : ""}\n\n`;
  });
  await sendMsg(tok, chatId, msg, adminKb());
}

async function showAdmins(ctx: any, tok: string, chatId: number) {
  const ids: number[] = await ctx.runQuery(internal.betaBot.getAdmins, {});
  let msg = `🛡 <b>ادمین‌ها (${ids.length})</b>\n\n`;
  for (const id of ids) {
    const u: any = await ctx.runQuery(internal.betaBot.getUser, { telegramId: id });
    const uname = u?.username ? ` (@${u.username})` : "";
    msg += `• ${escapeTelegramHtml(u?.firstName ?? "—")}${escapeTelegramHtml(uname)} — <code>${id}</code>\n`;
  }
  msg += "\nبرای تغییر ادمین‌ها از دکمه‌های زیر استفاده کنید.";
  await sendMsg(tok, chatId, msg, {
    inline_keyboard: [
      [{ text: "➕ افزودن ادمین", callback_data: "cmd_add_admin" }, { text: "➖ حذف ادمین", callback_data: "cmd_remove_admin" }],
      [{ text: "🔙 بازگشت به پنل", callback_data: "cmd_admin_panel" }],
    ],
  });
}

async function showUserCard(ctx: any, tok: string, chatId: number, u: any) {
  const refCount = await ctx.runQuery(internal.betaBot.countReferrals, { telegramId: u.telegramId });
  const today = tehranDate();
  const dailyCount = u.dailyAiDate === today ? (u.dailyAiCount ?? 0) : 0;
  const txt = `👤 <b>کارت کاربر</b>\n\nنام: ${escapeTelegramHtml(u.firstName ?? "—")}\nusername: ${u.username ? "@" + escapeTelegramHtml(u.username) : "—"}\nid: <code>${u.telegramId}</code>\nاعتبار: ${Number(u.credits ?? 0).toLocaleString()} تومان\nپیام رایگان باقی امروز: ${Math.max(0, 10 - dailyCount)}/10\nپیام خریداری‌شده: ${u.purchasedAiMessages ?? 0}\nمعرفی‌ها: ${refCount}\nعضو کانال: ${u.channelMember ? "✅" : "❌"}\nادمین: ${u.isAdmin ? "✅" : "❌"}\nعضویت از: ${fmtDate(u.createdAt ?? 0)}`;
  await sendMsg(tok, chatId, txt, adminKb());
}