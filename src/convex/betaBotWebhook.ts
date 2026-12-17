import { httpAction } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { mdToTelegramHtml, escapeTelegramHtml } from "./telegramHtml";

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

const REPLY_KB = {
  keyboard: [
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
      await sendMsg(tok, adminId, `📩 <b>پیام جدید</b>\nاز: ${firstName}${uname} (id:${telegramId})\n\n${text}`);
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
    "\n\nپاسخ را کوتاه، ساده و فارسی بده. از ایموجی مناسب استفاده کن. " +
    "از markdown استفاده نکن؛ فقط HTML تلگرام (<b>, <i>, <code>) در صورت نیاز. " +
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
  const html = mdToTelegramHtml(answer);
  const truncated = html.length > 3800 ? html.slice(0, 3800) + "\n\n…" : html;
  await sendMsg(tok, chatId, `${truncated || "پاسخی دریافت نشد."}`, AI_CANCEL_KB);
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
      } else if (data === "cmd_cancel") {
        await ctx.runMutation(internal.betaBot.clearPending, { telegramId });
        await sendMsg(tok, chatId, "✅ لغو شد.", REPLY_KB);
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
      await sendMsg(tok, targetId, `👁 ادمین پیام شما را دید.\n\n💬 <b>پاسخ ادمین:</b>\n\n${text}`, kb);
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

    const welcome = `سلام ${firstName}! 👋\nبه Genova Beta خوش آمدید.\n\nاز دکمه‌های پایین استفاده کنید:`;
    await sendMsg(tok, chatId, welcome, REPLY_KB);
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
  if (text.startsWith("/broadcast ")) {
    if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    const body = text.slice("/broadcast ".length).trim();
    if (!body) { await sendMsg(tok, chatId, "⚠️ متن را بعد از /broadcast بنویسید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    const ids = await ctx.runQuery(internal.betaBot.getAllBetaUsers, {});
    let sent = 0;
    for (const id of ids) {
      if (id === telegramId) continue;
      await sendMsg(tok, id, `📢 <b>اطلاع‌رسانی:</b>\n\n${body}`, REPLY_KB);
      sent++;
    }
    await sendMsg(tok, chatId, `✅ ارسال شد به ${sent} کاربر.`, REPLY_KB);
    return new Response("ok", { status: 200 });
  }
  if (text === "/admin") {
    if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    const kb = {
      inline_keyboard: [
        [{ text: "📊 آمار", callback_data: "cmd_stats" }, { text: "👥 کاربران", callback_data: "cmd_users" }],
        [{ text: "🔍 جستجوی کاربر", callback_data: "cmd_find_user" }, { text: "📝 پیام‌ها", callback_data: "cmd_messages" }],
        [{ text: "💰 تغییر اعتبار", callback_data: "cmd_credit" }, { text: "✉️ پیام مستقیم", callback_data: "cmd_dm" }],
        [{ text: "📢 اطلاع‌رسانی به کاربران", callback_data: "cmd_broadcast" }, { text: "📣 پیام در کانال", callback_data: "cmd_broadcast_channel" }],
        [{ text: "🛡 ادمین‌ها", callback_data: "cmd_admins" }, { text: "🔄 ریست سهمیه AI", callback_data: "cmd_reset_quota" }],
      ],
    };
    await sendMsg(tok, chatId, "🛠 <b>پنل مدیر</b>\n\nهر پیام کاربران به شما ارسال می‌شود. برای پاسخ، روی پیام reply کنید.\nاز دکمه‌های زیر برای مدیریت استفاده کنید:", kb);
    return new Response("ok", { status: 200 });
  }
  if (text === "/stats") {
    if (!admin) { await sendMsg(tok, chatId, "⛔️ دسترسی ندارید.", REPLY_KB); return new Response("ok", { status: 200 }); }
    await showStats(ctx, tok, chatId);
    return new Response("ok", { status: 200 });
  }
  if (text === "/help") {
    await sendMsg(tok, chatId, "📖 راهنمای Genova Beta\n\n🤖 هوش مصنوعی — سؤال از AI\n💬 ثبت پیام — ثبت پیام/سؤال\n👤 پروفایل — مشاهده پروفایل\n💰 اشتراک و سکه — اعتبار و اشتراک\n🔗 معرفی به دوستان — کسب اعتبار", REPLY_KB);
    return new Response("ok", { status: 200 });
  }

  // Pending flows
  const pending = await ctx.runQuery(internal.betaBot.getPending, { telegramId });
  if (pending) {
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
        await sendMsg(tok, targetId, `✉️ <b>پیام از مدیر:</b>\n\n${body}`, REPLY_KB);
        await sendMsg(tok, chatId, `✅ پیام به ${u.firstName ?? targetId} ارسال شد.`, adminKb());
        return new Response("ok", { status: 200 });
      }
      if (pending.kind === "channel") {
        await tg(tok, "sendMessage", { chat_id: `@${CHANNEL}`, text: `📣 <b>اطلاع‌رسانی:</b>\n\n${text}`, parse_mode: "HTML" });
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
        await sendMsg(tok, id, `📢 <b>اطلاع‌رسانی:</b>\n\n${text}`, REPLY_KB);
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
  const text = `👤 <b>پروفایل</b>\n\nنام: ${u?.firstName ?? "—"}\nusername: ${u?.username ? "@" + u.username : "—"}\nاعتبار: ${(u?.credits ?? 0).toLocaleString()} تومان\nمعرفی‌ها: ${refCount}\nعضو کانال: ${u?.channelMember ? "✅" : "❌"}`;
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
  const text = `🔗 <b>معرفی به دوستان</b>\n\nبه ازای هر دوستی که با لینک شما عضو شود، ۵,۰۰۰ تومان اعتبار دریافت می‌کنید.\n\n🔗 لینک اختصاصی شما:\n<code>${link}</code>`;
  await sendMsg(tok, chatId, text, REPLY_KB);
}

// ── Admin panel helpers ─────────────────────────────────────────────────────

function adminKb() {
  return {
    inline_keyboard: [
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