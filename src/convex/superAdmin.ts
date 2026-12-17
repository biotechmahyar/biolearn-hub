import { action, query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId, modifyAccountCredentials, createAccount } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

// Static super admin password (will be time-based later)
const SUPER_ADMIN_PASSWORD = "GENOVA-SUPER-ADMIN-2024";
const SESSION_DURATION = 60 * 60 * 1000; // 1 hour

// ── Helpers ─────────────────────────────────────────────────────────────────

// Both the system owner ("admin") and the site manager ("site_admin") are
// trusted staff and may open the super-admin console.
const SYSTEM_ADMIN_ROLES = ["admin", "site_admin"];
const VALID_ROLES = ["user", "member", "instructor", "mentor", "content_manager", "support", "site_admin", "admin"];
const ALLOWED_USER_FIELDS = [
  "name",
  "email",
  "phone",
  "university",
  "major",
  "about",
  "firstName",
  "lastName",
  "address",
  "postalCode",
];

/** Write an entry to the auditLogs table. Never throws. */
async function logAudit(
  ctx: any,
  actionName: string,
  entityType: string,
  details?: Record<string, any>,
  entityId?: string,
  actor?: any,
) {
  try {
    const userId = actor?._id ?? (await getAuthUserId(ctx));
    if (!userId) return;
    const user = actor ?? (await ctx.db.get(userId));
    await ctx.db.insert("auditLogs", {
      userId,
      userName: (user as any)?.name ?? (user as any)?.email ?? "—",
      action: actionName,
      entityType,
      entityId,
      details: details ? JSON.stringify(details) : undefined,
      createdAt: Date.now(),
    });
  } catch {
    // audit log failure must never break the main operation
  }
}

function isSystemAdmin(user: any): boolean {
  if (!user) return false;
  return (
    SYSTEM_ADMIN_ROLES.includes(user.role) ||
    SYSTEM_ADMIN_ROLES.includes(user.secondaryRole)
  );
}

async function requireSystemAdmin(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("ورود لازم است.");
  const user = await ctx.db.get(userId);
  if (!isSystemAdmin(user)) {
    throw new Error("فقط مدیر سامانه دسترسی دارد.");
  }
  return user;
}

// Never throws: a missing/expired session (or an unavailable table) simply
// resolves to `false` so the panel can always render its password gate.
async function requireActiveSession(ctx: any): Promise<boolean> {
  try {
    const userId = await getAuthUserId(ctx);
    if (!userId) return false;
    const session = await ctx.db
      .query("superAdminSessions")
      .withIndex("by_user", (q: any) => q.eq("userId", userId))
      .order("desc")
      .first();
    if (!session) return false;
    if (Date.now() > session.expiresAt) {
      await ctx.db.delete(session._id);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// ── Authentication ──────────────────────────────────────────────────────────

export const verifyPassword = mutation({
  args: { password: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("ورود لازم است.");
    const user = await ctx.db.get(userId);
    if (!isSystemAdmin(user)) {
      throw new Error("فقط مدیر سامانه.");
    }

    // Verify the static password
    if (args.password !== SUPER_ADMIN_PASSWORD) {
      throw new Error("رمز عبور اشتباه است.");
    }

    // Create a session (delete old ones first)
    const oldSessions = await ctx.db
      .query("superAdminSessions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const s of oldSessions) {
      await ctx.db.delete(s._id);
    }

    const now = Date.now();
    await ctx.db.insert("superAdminSessions", {
      userId,
      createdAt: now,
      expiresAt: now + SESSION_DURATION,
    });
    await logAudit(ctx, "super_admin.login", "security", undefined, undefined, user);

    return { success: true, expiresAt: now + SESSION_DURATION };
  },
});

export const checkSession = query({
  args: {},
  handler: async (ctx) => {
    return await requireActiveSession(ctx);
  },
});

export const logoutSession = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;
    const sessions = await ctx.db
      .query("superAdminSessions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const s of sessions) {
      await ctx.db.delete(s._id);
    }
    return { success: true };
  },
});

// ── Full User Management ────────────────────────────────────────────────────

export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireActiveSession(ctx))) return [];
    const users = await ctx.db.query("users").collect();
    // Get auth accounts for each user
    const results = [];
    for (const u of users) {
      const accounts = await ctx.db
        .query("authAccounts")
        .filter((q) => q.eq(q.field("userId"), u._id))
        .collect();
      const passwordAccount = accounts.find((a: any) => a.provider === "password");
      results.push({
        ...u,
        hasPassword: !!passwordAccount,
        accountCount: accounts.length,
        providers: accounts.map((a: any) => a.provider),
      });
    }
    return results;
  },
});

export const updateUserRole = mutation({
  args: { userId: v.id("users"), role: v.string() },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    if (!VALID_ROLES.includes(args.role)) throw new Error("نقش نامعتبر است.");
    const meId = await getAuthUserId(ctx);
    if (args.userId === meId && !SYSTEM_ADMIN_ROLES.includes(args.role)) {
      throw new Error("نمی‌توانید نقش مدیر سامانه را از خودتان بگیرید.");
    }
    const target: any = await ctx.db.get(args.userId);
    if (!target) throw new Error("کاربر پیدا نشد.");
    await ctx.db.patch(args.userId, { role: args.role as any });
    await logAudit(ctx, "user.role", "user", { target: target.email ?? target.name, from: target.role ?? "user", to: args.role }, args.userId);
    return { success: true };
  },
});

export const updateUserField = mutation({
  args: {
    userId: v.id("users"),
    field: v.string(),
    value: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    if (!ALLOWED_USER_FIELDS.includes(args.field)) throw new Error("ویرایش این فیلد مجاز نیست.");
    const value = args.field === "email" ? args.value.trim().toLowerCase() : args.value;
    if (args.field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      throw new Error("ایمیل معتبر وارد کنید.");
    }
    const target: any = await ctx.db.get(args.userId);
    if (!target) throw new Error("کاربر پیدا نشد.");
    await ctx.db.patch(args.userId, { [args.field]: value } as any);
    await logAudit(ctx, "user.edit", "user", { target: target.email ?? target.name, field: args.field }, args.userId);
    return { success: true };
  },
});

export const deleteUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    const meId = await getAuthUserId(ctx);
    if (args.userId === meId) throw new Error("نمی‌توانید حساب خودتان را حذف کنید.");
    const target: any = await ctx.db.get(args.userId);
    if (!target) throw new Error("کاربر پیدا نشد.");
    // Delete auth accounts
    const accounts = await ctx.db
      .query("authAccounts")
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .collect();
    for (const a of accounts) {
      await ctx.db.delete(a._id);
    }
    // Delete sessions
    const sessions = await ctx.db
      .query("authSessions")
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .collect();
    for (const s of sessions) {
      await ctx.db.delete(s._id);
    }
    await ctx.db.delete(args.userId);
    await logAudit(ctx, "user.delete", "user", { target: target.email ?? target.name }, args.userId);
    return { success: true };
  },
});

// ── Site Content Management ─────────────────────────────────────────────────

export const getSiteTexts = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireActiveSession(ctx))) return [];
    return await ctx.db.query("siteTexts").collect();
  },
});

export const updateSiteText = mutation({
  args: { key: v.string(), value: v.string() },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    const userId = await getAuthUserId(ctx);
    const existing = await ctx.db
      .query("siteTexts")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        value: args.value,
        updatedBy: userId!,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("siteTexts", {
        key: args.key,
        value: args.value,
        updatedBy: userId!,
        updatedAt: Date.now(),
      });
    }
    await logAudit(ctx, "site_text.save", "siteText", { key: args.key }, undefined, userId ? await ctx.db.get(userId) : undefined);
    return { success: true };
  },
});

export const deleteSiteText = mutation({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    const existing = await ctx.db
      .query("siteTexts")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();
    if (existing) await ctx.db.delete(existing._id);
    await logAudit(ctx, "site_text.delete", "siteText", { key: args.key });
    return { success: true };
  },
});

// ── Custom Pages ────────────────────────────────────────────────────────────

export const getSitePages = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireActiveSession(ctx))) return [];
    return await ctx.db.query("sitePages").collect();
  },
});

export const saveSitePage = mutation({
  args: {
    slug: v.string(),
    title: v.string(),
    htmlContent: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    const userId = await getAuthUserId(ctx);
    const existing = await ctx.db
      .query("sitePages")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        title: args.title,
        htmlContent: args.htmlContent,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("sitePages", {
        slug: args.slug,
        title: args.title,
        htmlContent: args.htmlContent,
        createdBy: userId!,
        updatedAt: Date.now(),
      });
    }
    await logAudit(ctx, "site_page.save", "sitePage", { slug: args.slug, title: args.title });
    return { success: true };
  },
});

export const deleteSitePage = mutation({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    const existing = await ctx.db
      .query("sitePages")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (existing) await ctx.db.delete(existing._id);
    await logAudit(ctx, "site_page.delete", "sitePage", { slug: args.slug });
    return { success: true };
  },
});

// ── System Stats ────────────────────────────────────────────────────────────

// Reads are intentionally defensive: a table that does not exist yet must not
// throw, otherwise the whole console fails to render.
async function safeRows(ctx: any, table: string): Promise<any[]> {
  try {
    return await ctx.db.query(table).collect();
  } catch {
    return [];
  }
}

export const getSystemStats = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireActiveSession(ctx))) return null;

    const users = await safeRows(ctx, "users");
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    const roleCounts: Record<string, number> = {};
    for (const u of users) {
      const r = (u as any).role ?? "user";
      roleCounts[r] = (roleCounts[r] ?? 0) + 1;
    }
    const sessions = await safeRows(ctx, "authSessions");
    const activeSessions = sessions.filter((s: any) => !s.expirationTime || s.expirationTime > now).length;

    return {
      users: users.length,
      newUsers24h: users.filter((u: any) => now - u._creationTime < day).length,
      newUsers7d: users.filter((u: any) => now - u._creationTime < 7 * day).length,
      activeSessions,
      roleCounts,
      courses: (await safeRows(ctx, "courses")).length,
      exams: (await safeRows(ctx, "exams")).length,
      questions: (await safeRows(ctx, "questions")).length,
      orders: (await safeRows(ctx, "orders")).length,
      enrollments: (await safeRows(ctx, "enrollments")).length,
      aiConversations: (await safeRows(ctx, "aiConversations")).length,
      aiMessages: (await safeRows(ctx, "aiMessages")).length,
      articles: (await safeRows(ctx, "articles")).length,
      workshops: (await safeRows(ctx, "workshops")).length,
      products: (await safeRows(ctx, "products")).length,
      tickets: (await safeRows(ctx, "tickets")).length,
    };
  },
});

// ── AI Data Access ──────────────────────────────────────────────────────────

export const getAIConversations = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireActiveSession(ctx))) return [];
    try {
      const convos = await safeRows(ctx, "aiConversations");
      const results = [];
      for (const c of convos) {
        const u = await ctx.db.get(c.userId);
        let msgs: any[] = [];
        try {
          msgs = await ctx.db
            .query("aiMessages")
            .withIndex("by_conversation", (q) => q.eq("conversationId", c._id))
            .collect();
        } catch {
          msgs = [];
        }
        results.push({
          ...c,
          userName: (u as any)?.name ?? (u as any)?.email ?? "ناشناس",
          messageCount: msgs.length,
          messages: msgs,
        });
      }
      return results;
    } catch {
      return [];
    }
  },
});

// ── All Data Access (for inspection) ────────────────────────────────────────

export const getAllTableCounts = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireActiveSession(ctx))) return {};
    const tables = [
      "users", "categories", "courses", "exams", "questions",
      "orders", "enrollments", "articles", "workshops", "products",
      "aiConversations", "aiMessages", "aiConfig",      "tickets",
      "announcements",
      "coupons",
      "sitePages",
      "siteTexts",
      "mentorGroups",
      "mentorQuestions",
      "mentorSessions",
      "aiUsage",
      "aiTokenQuotas",
      "aiPrompts",
    ];
    const counts: Record<string, number> = {};
    for (const t of tables) {
      try {
        counts[t] = (await ctx.db.query(t as any).collect()).length;
      } catch {
        counts[t] = -1;
      }
    }
    return counts;
  },
});

// ── User Detail with Password ───────────────────────────────────────────────

export const getUserDetail = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) return null;
    const user = await ctx.db.get(args.userId);
    if (!user) return null;
    // Get auth accounts
    const accounts = await ctx.db
      .query("authAccounts")
      .filter((q: any) => q.eq(q.field("userId"), args.userId))
      .collect();
    const passwordAccount = accounts.find((a: any) => a.provider === "password");
    // Get enrollments
    const enrollments = await ctx.db
      .query("enrollments")
      .filter((q: any) => q.eq(q.field("userId"), args.userId))
      .collect();
    // Get exam attempts
    const attempts = await ctx.db
      .query("examAttempts")
      .filter((q: any) => q.eq(q.field("userId"), args.userId))
      .collect();
    // Get AI usage
    const aiUsage = await ctx.db
      .query("aiUsage")
      .filter((q: any) => q.eq(q.field("userId"), args.userId))
      .collect();
    // Get AI conversations count
    const aiConvos = await ctx.db
      .query("aiConversations")
      .withIndex("by_user", (q: any) => q.eq("userId", args.userId))
      .collect();
    return {
      ...user,
      passwordHash: passwordAccount?.secret ?? null,
      providers: accounts.map((a: any) => a.provider),
      enrollmentCount: enrollments.length,
      examAttempts: attempts.length,
      avgScore: attempts.length > 0 ? attempts.reduce((s: number, a: any) => s + (a.percent ?? 0), 0) / attempts.length : 0,
      aiUsageDays: aiUsage.length,
      aiConversations: aiConvos.length,
    };
  },
});

// ── Data Editor ─────────────────────────────────────────────────────────────

export const getTableData = query({
  args: { table: v.string() },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) return [];
    try {
      const data = await ctx.db.query(args.table as any).collect();
      return data;
    } catch {
      return [];
    }
  },
});

export const updateDocument = mutation({
  args: {
    table: v.string(),
    documentId: v.string(),
    field: v.string(),
    value: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    try {
      await ctx.db.patch(args.documentId as any, { [args.field]: args.value } as any);
      await logAudit(ctx, "doc.edit", args.table, { field: args.field, documentId: args.documentId }, args.documentId);
      return { success: true };
    } catch (e: any) {
      throw new Error("خطا در ویرایش: " + e.message);
    }
  },
});

// Replace a whole document from a JSON editor. Unknown fields are rejected so
// a typo cannot corrupt the document schema.
export const updateDocumentJson = mutation({
  args: {
    table: v.string(),
    documentId: v.string(),
    json: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    let parsed: any;
    try {
      parsed = JSON.parse(args.json);
    } catch {
      throw new Error("JSON نامعتبر است.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("سند باید یک شیء JSON باشد.");
    }
    delete parsed._id;
    delete parsed._creationTime;
    const existing: any = await ctx.db.get(args.documentId as any);
    if (!existing) throw new Error("سند پیدا نشد.");
    const unknown = Object.keys(parsed).filter((k) => !(k in existing));
    if (unknown.length) throw new Error("فیلدهای ناشناخته: " + unknown.join(", "));
    try {
      await ctx.db.patch(args.documentId as any, parsed);
    } catch (e: any) {
      throw new Error("خطا در ذخیره: " + e.message);
    }
    await logAudit(ctx, "doc.replace", args.table, { documentId: args.documentId }, args.documentId);
    return { success: true };
  },
});

export const deleteDocument = mutation({
  args: {
    table: v.string(),
    documentId: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    try {
      await ctx.db.delete(args.documentId as any);
      await logAudit(ctx, "doc.delete", args.table, { documentId: args.documentId }, args.documentId);
      return { success: true };
    } catch (e: any) {
      throw new Error("خطا در حذف: " + e.message);
    }
  },
});

// ── Audit Log ───────────────────────────────────────────────────────────────

export const getAuditLog = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireActiveSession(ctx))) return [];
    try {
      return await ctx.db.query("auditLogs").withIndex("by_created", (q) => q).order("desc").take(150);
    } catch {
      return [];
    }
  },
});

export const addAuditLog = mutation({
  args: {
    action: v.string(),
    details: v.string(),
    entityType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;
    const user = await ctx.db.get(userId);
    await logAudit(
      ctx,
      args.action,
      args.entityType ?? "super_admin",
      args.details ? { text: args.details } : undefined,
      undefined,
      user,
    );
  },
});

// ── Email Broadcast ─────────────────────────────────────────────────────────

export const sendBroadcast = mutation({
  args: {
    subject: v.string(),
    body: v.string(),
    targetRole: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("ورود لازم است.");
    const actor: any = await ctx.db.get(userId);
    // Count the audience for the response; announcements are site-wide.
    let targets = await ctx.db.query("users").collect();
    if (args.targetRole && args.targetRole !== "all") {
      targets = targets.filter((u) => (u as any).role === args.targetRole);
    }
    await ctx.db.insert("announcements", {
      authorId: userId,
      authorName: actor?.name ?? actor?.email ?? "مدیر سامانه",
      authorRole: actor?.role ?? "admin",
      targetType: "all",
      title: args.subject,
      body: args.body,
      createdAt: Date.now(),
    });
    await logAudit(
      ctx,
      "broadcast.send",
      "announcement",
      { subject: args.subject, targetRole: args.targetRole ?? "all", audience: targets.length },
      undefined,
      actor,
    );
    return { success: true, sent: targets.length };
  },
});

// ── System Health ───────────────────────────────────────────────────────────

export const getSystemHealth = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireActiveSession(ctx))) return null;
    const now = Date.now();
    // Count active sessions (last 24h)
    const allUsers = await safeRows(ctx, "users");
    const recentUsers = allUsers.filter((u: any) => {
      const created = u._creationTime;
      return now - created < 24 * 60 * 60 * 1000;
    });
    // Count orders today
    const allOrders = await safeRows(ctx, "orders");
    const todayOrders = allOrders.filter((o: any) => {
      const created = o._creationTime;
      return now - created < 24 * 60 * 60 * 1000;
    });
    // AI config status
    let aiConfig: any = null;
    try {
      aiConfig = await ctx.db.query("aiConfig").first();
    } catch {
      aiConfig = null;
    }
    return {
      totalUsers: allUsers.length,
      newUsersToday: recentUsers.length,
      totalOrders: allOrders.length,
      ordersToday: todayOrders.length,
      aiConfigured: !!aiConfig,
      aiProvider: aiConfig?.provider ?? null,
      serverTime: new Date().toISOString(),
    };
  },
});

// ── User Sessions ───────────────────────────────────────────────────────────

export const getUserSessions = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) return [];
    try {
      const sessions = await ctx.db
        .query("authSessions")
        .filter((q: any) => q.eq(q.field("userId"), args.userId))
        .collect();
      return sessions;
    } catch {
      return [];
    }
  },
});

export const revokeAllSessions = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) throw new Error("دسترسی منقضی شده.");
    try {
      const sessions = await ctx.db
        .query("authSessions")
        .filter((q: any) => q.eq(q.field("userId"), args.userId))
        .collect();
      for (const s of sessions) {
        await ctx.db.delete(s._id);
      }
      const target: any = await ctx.db.get(args.userId);
      await logAudit(ctx, "user.revoke_sessions", "user", { target: target?.email ?? target?.name, count: sessions.length }, args.userId);
      return { success: true, revoked: sessions.length };
    } catch {
      return { success: true, revoked: 0 };
    }
  },
});

// ── User account actions (password hashing needs an ActionCtx) ───────────────

// Small read used by the password-reset action (session protected).
export const getUserAccountInfo = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    if (!(await requireActiveSession(ctx))) return null;
    const user: any = await ctx.db.get(args.userId);
    if (!user) return null;
    const account = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) => q.eq("provider", "password").eq("providerAccountId", user.email ?? ""))
      .first();
    return { email: user.email ?? null, name: user.name ?? null, hasPassword: !!account };
  },
});

export const superAdminCreateUserAction = action({
  args: {
    email: v.string(),
    name: v.optional(v.string()),
    role: v.optional(v.string()),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await ctx.runQuery(api.superAdmin.checkSession, {}))) {
      throw new Error("دسترسی منقضی شده. دوباره وارد شوید.");
    }
    const email = args.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("ایمیل معتبر وارد کنید.");
    if (args.password.length < 4) throw new Error("رمز عبور باید حداقل ۴ کاراکتر باشد.");
    const role = args.role && VALID_ROLES.includes(args.role) ? args.role : "user";
    let user: any;
    try {
      const created = await createAccount(ctx, {
        provider: "password",
        account: { id: email, secret: args.password },
        profile: { email, name: args.name ?? "" },
      });
      user = created.user;
    } catch (e: any) {
      const msg = String(e?.message ?? "");
      throw new Error(msg.includes("already exists") ? "حسابی با این ایمیل از قبل وجود دارد." : "ساخت حساب ناموفق بود: " + msg);
    }
    if (role !== "user" && user?._id) {
      await ctx.runMutation(api.superAdmin.updateUserRole, { userId: user._id, role });
    }
    await ctx.runMutation(api.superAdmin.addAuditLog, {
      action: "user.create",
      details: `ساخت حساب ${email} با نقش ${role}`,
      entityType: "user",
    });
    return { ok: true, userId: user?._id };
  },
});

export const superAdminSetPasswordAction = action({
  args: { userId: v.id("users"), password: v.string() },
  handler: async (ctx, args) => {
    if (!(await ctx.runQuery(api.superAdmin.checkSession, {}))) {
      throw new Error("دسترسی منقضی شده. دوباره وارد شوید.");
    }
    if (args.password.length < 4) throw new Error("رمز عبور باید حداقل ۴ کاراکتر باشد.");
    const info = await ctx.runQuery(api.superAdmin.getUserAccountInfo, { userId: args.userId });
    if (!info?.email) throw new Error("این کاربر ایمیل ندارد؛ ابتدا از بخش ویرایش، ایمیل را ثبت کنید.");
    if (!info.hasPassword) {
      throw new Error("این کاربر تا حالا ورود با رمز نداشته است؛ ابتدا برایش حساب رمزی بسازید یا از کد یک‌بارمصرف استفاده کند.");
    }
    await modifyAccountCredentials(ctx, {
      provider: "password",
      account: { id: info.email, secret: args.password },
    });
    await ctx.runMutation(api.superAdmin.revokeAllSessions, { userId: args.userId });
    await ctx.runMutation(api.superAdmin.addAuditLog, {
      action: "user.password_reset",
      details: `تغییر رمز ${info.email}`,
      entityType: "user",
    });
    return { ok: true };
  },
});
