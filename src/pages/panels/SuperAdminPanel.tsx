import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAction, useConvex, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Activity, AlertTriangle, Archive, ArrowLeft, BookOpen, Check, ChevronDown, ChevronUp, Clock,
  Code, Copy, Database, Download, ExternalLink, Eye, EyeOff, FileText, Globe, Heart, KeyRound,
  Layers, LayoutDashboard, Loader2, Lock, LogOut, Mail, MessageSquare, Pencil, Plus, RefreshCw,
  Save, Search, Send, Settings, Shield, ShieldCheck, Sparkles, Trash2, UserPlus, Users, UserX, Zap,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Staff roles allowed into this console (mirrors the backend check).
const SYSTEM_ADMIN_ROLES = ["admin", "site_admin"];

const ROLES = ["user", "member", "instructor", "mentor", "content_manager", "support", "site_admin", "admin"];
const ROLE_LABELS: Record<string, string> = {
  user: "دانشجو", member: "عضو", instructor: "مدرس", mentor: "منتور",
  content_manager: "مدیر محتوا", support: "پشتیبانی", site_admin: "مدیر سایت", admin: "مدیر سامانه",
};
const ROLE_STYLES: Record<string, string> = {
  admin: "bg-rose-500/10 text-rose-600 border-rose-500/25",
  site_admin: "bg-violet-500/10 text-violet-600 border-violet-500/25",
  instructor: "bg-sky-500/10 text-sky-600 border-sky-500/25",
  mentor: "bg-emerald-500/10 text-emerald-600 border-emerald-500/25",
  content_manager: "bg-amber-500/10 text-amber-600 border-amber-500/25",
  support: "bg-teal-500/10 text-teal-600 border-teal-500/25",
  member: "bg-indigo-500/10 text-indigo-600 border-indigo-500/25",
  user: "bg-muted text-muted-foreground border-border",
};
const ROLE_BARS: Record<string, string> = {
  admin: "bg-rose-500", site_admin: "bg-violet-500", instructor: "bg-sky-500", mentor: "bg-emerald-500",
  content_manager: "bg-amber-500", support: "bg-teal-500", member: "bg-indigo-500", user: "bg-slate-400",
};
const TABLE_LIST = [
  "users", "categories", "courses", "exams", "questions", "orders", "enrollments", "articles",
  "workshops", "products", "aiConversations", "aiMessages", "aiConfig", "tickets", "announcements",
  "coupons", "sitePages", "siteTexts", "auditLogs", "profiles", "enrollments", "certificates",
];
const SNAPSHOT_TABLES = Array.from(new Set([
  ...TABLE_LIST, "profiles", "certificates", "examAttempts", "supportTickets", "announcements",
  "academyPaths", "genotabProgress", "dailyQuizQuestions", "popups", "resumes",
]));

const ACTION_LABELS: Record<string, string> = {
  "super_admin.login": "ورود مدیر سامانه",
  "user.role": "تغییر نقش کاربر",
  "user.edit": "ویرایش کاربر",
  "user.create": "ساخت کاربر",
  "user.delete": "حذف کاربر",
  "user.password_reset": "تغییر رمز کاربر",
  "user.revoke_sessions": "لغو نشست‌های کاربر",
  "site_text.save": "ذخیره متن سایت",
  "site_text.delete": "حذف متن سایت",
  "site_page.save": "ذخیره صفحه",
  "site_page.delete": "حذف صفحه",
  "broadcast.send": "ارسال اطلاعیه",
  "doc.replace": "ویرایش سند",
  "doc.delete": "حذف سند",
};

function fa(n: number | undefined | null) {
  const value = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return value.toLocaleString("fa-IR");
}

function fmtDate(ts?: number | null) {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleDateString("fa-IR");
  } catch {
    return "—";
  }
}

function fmtDateTime(ts?: number | null) {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return "—";
  }
}

function RoleBadge({ role }: { role?: string | null }) {
  const r = role ?? "user";
  return (
    <Badge variant="outline" className={cn("text-[10px] font-bold", ROLE_STYLES[r] ?? ROLE_STYLES.user)}>
      {ROLE_LABELS[r] ?? r}
    </Badge>
  );
}

function EmptyState({ icon, title, hint }: { icon: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">{icon}</div>
      <p className="text-sm font-bold">{title}</p>
      {hint && <p className="max-w-sm text-xs leading-6 text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Loading({ label = "در حال بارگذاری…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground">
      <Loader2 className="size-6 animate-spin text-primary" />
      <p className="text-xs">{label}</p>
    </div>
  );
}

// Scoped error boundary so a failing query never takes down the whole app.
class SuperAdminBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
          <Card className="w-full max-w-md border-destructive/20 shadow-xl">
            <CardHeader className="text-center">
              <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-destructive/10">
                <AlertTriangle className="size-7 text-destructive" />
              </div>
              <CardTitle className="text-lg">خطا در بارگذاری پنل مدیر سامانه</CardTitle>
              <CardDescription className="break-all" dir="ltr">{this.state.error}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full" onClick={() => this.setState({ error: null })}>
                <RefreshCw className="ml-1.5 size-4" /> تلاش مجدد
              </Button>
              <Button variant="outline" className="w-full" onClick={() => window.location.reload()}>
                بارگذاری دوباره صفحه
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function SuperAdminPanel() {
  return (
    <SuperAdminBoundary>
      <SuperAdminConsole />
    </SuperAdminBoundary>
  );
}

// ── Password gate ────────────────────────────────────────────────────────────

function SuperAdminConsole() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const verifyPassword = useMutation(api.superAdmin.verifyPassword);
  const checkSession = useQuery(api.superAdmin.checkSession);
  const logoutSession = useMutation(api.superAdmin.logoutSession);

  useEffect(() => {
    if (!authLoading && checkSession === true) setAuthenticated(true);
  }, [authLoading, checkSession]);

  const handleVerify = async () => {
    if (!password.trim()) return;
    setVerifying(true);
    setAuthError(null);
    try {
      await verifyPassword({ password: password.trim() });
      setAuthenticated(true);
      setPassword("");
      toast.success("دسترسی مدیر سامانه تأیید شد");
    } catch (e: any) {
      setAuthError(e?.data ?? e?.message ?? "خطا در تأیید رمز");
    } finally {
      setVerifying(false);
    }
  };

  if (authLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-muted/30"><Loading /></div>;
  }

  const isSystemAdmin =
    SYSTEM_ADMIN_ROLES.includes(user?.role ?? "") ||
    SYSTEM_ADMIN_ROLES.includes(user?.secondaryRole ?? "");

  if (!user || !isSystemAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
        <Card className="w-full max-w-sm text-center shadow-xl">
          <CardHeader>
            <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-destructive/10">
              <Lock className="size-7 text-destructive" />
            </div>
            <CardTitle className="text-lg">دسترسی غیرمجاز</CardTitle>
            <CardDescription>این پنل فقط برای مدیر سامانه است.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full" onClick={() => navigate("/")}>
              <ArrowLeft className="ml-1.5 size-4" /> بازگشت به سایت
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050b12] px-4 py-10">
        <div className="pointer-events-none absolute -top-32 right-1/4 size-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/4 size-96 rounded-full bg-sky-500/15 blur-3xl" />
        <Card className="relative w-full max-w-sm border-white/10 bg-white/95 shadow-2xl backdrop-blur dark:bg-card/95">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25">
              <ShieldCheck className="size-8" />
            </div>
            <div>
              <CardTitle className="text-xl">مرکز کنترل مدیر سامانه</CardTitle>
              <CardDescription className="mt-1.5 text-xs leading-6">
                برای ورود به پنل مدیریت کامل، رمز پنل را وارد کنید.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleVerify(); }}
                placeholder="رمز پنل مدیر سامانه"
                dir="ltr"
                className="h-11 pl-10 text-left"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {authError && (
              <p className="flex items-center gap-1.5 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertTriangle className="size-3.5 shrink-0" /> {authError}
              </p>
            )}
            <Button
              onClick={handleVerify}
              disabled={verifying || !password.trim()}
              className="h-11 w-full bg-gradient-to-l from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700"
            >
              {verifying ? <Loader2 className="ml-2 size-4 animate-spin" /> : <KeyRound className="ml-2 size-4" />}
              تأیید و ورود
            </Button>
            <Button variant="ghost" className="w-full text-muted-foreground" onClick={() => navigate("/admin")}>
              <ArrowLeft className="ml-1.5 size-4" /> بازگشت به پنل مدیریت
            </Button>
            <p className="flex items-center justify-center gap-1.5 pt-1 text-[10px] text-muted-foreground">
              <Lock className="size-3" /> نشست این پنل بعد از یک ساعت منقضی می‌شود.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <Dashboard onLogout={async () => { await logoutSession(); setAuthenticated(false); }} />;
}

// ── Console shell ────────────────────────────────────────────────────────────

const NAV = [
  { key: "overview", label: "نمای کلی", icon: LayoutDashboard },
  { key: "users", label: "کاربران", icon: Users },
  { key: "content", label: "متن و صفحات", icon: FileText },
  { key: "ai", label: "گفتگوهای AI", icon: MessageSquare },
  { key: "data", label: "دیتابیس", icon: Database },
  { key: "broadcast", label: "اطلاع‌رسانی", icon: Send },
  { key: "audit", label: "گزارش فعالیت", icon: Activity },
  { key: "snapshot", label: "پشتیبان اضطراری", icon: Archive },
  { key: "settings", label: "تنظیمات", icon: Settings },
] as const;

type SectionKey = (typeof NAV)[number]["key"];

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [section, setSection] = useState<SectionKey>("overview");

  const activeNav = NAV.find((n) => n.key === section)!;

  return (
    <div dir="rtl" className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
              <Shield className="size-5" />
            </div>
            <div>
              <h1 className="text-sm font-black sm:text-base">مرکز کنترل ژنوا</h1>
              <p className="text-[10px] text-muted-foreground">پنل مدیر سامانه · {user?.name ?? user?.email ?? "مدیر"}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" className="hidden gap-1.5 sm:inline-flex" onClick={() => navigate("/admin")}>
              <ArrowLeft className="size-4" /> پنل مدیریت
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-destructive hover:text-destructive"
              onClick={onLogout}
            >
              <LogOut className="size-4" /> خروج
            </Button>
          </div>
        </div>
        {/* Mobile nav */}
        <div className="border-t border-border/50 px-4 py-2 lg:hidden">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {NAV.map((n) => (
              <button
                key={n.key}
                type="button"
                onClick={() => setSection(n.key)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  section === n.key
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-border/60 bg-background text-muted-foreground",
                )}
              >
                <n.icon className="size-3.5" /> {n.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-5 px-4 py-5">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24 space-y-1 rounded-2xl border border-border/60 bg-background p-2 shadow-sm">
            {NAV.map((n) => (
              <button
                key={n.key}
                type="button"
                onClick={() => setSection(n.key)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all",
                  section === n.key
                    ? "bg-gradient-to-l from-emerald-500/15 to-teal-500/5 text-emerald-700 shadow-sm dark:text-emerald-400"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <n.icon className="size-4" />
                {n.label}
                {section === n.key && <span className="mr-auto size-1.5 rounded-full bg-emerald-500" />}
              </button>
            ))}
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-4">
          <div className="flex items-center gap-2 lg:hidden">
            <activeNav.icon className="size-4 text-emerald-600" />
            <h2 className="text-sm font-bold">{activeNav.label}</h2>
          </div>
          {section === "overview" && <OverviewSection onNavigate={setSection} />}
          {section === "users" && <UsersSection />}
          {section === "content" && <ContentSection />}
          {section === "ai" && <AISection />}
          {section === "data" && <DataSection />}
          {section === "broadcast" && <BroadcastSection />}
          {section === "audit" && <AuditSection />}
          {section === "snapshot" && <SnapshotSection />}
          {section === "settings" && <SettingsSection />}
        </main>
      </div>
    </div>
  );
}

// ── Overview ─────────────────────────────────────────────────────────────────

function Kpi({
  label, value, icon, accent, hint,
}: { label: string; value: ReactNode; icon: ReactNode; accent: string; hint?: string }) {
  return (
    <Card className="overflow-hidden border-border/60 shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="flex items-center gap-3 p-4">
        <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", accent)}>{icon}</div>
        <div className="min-w-0">
          <p className="text-xl font-black leading-6">{value}</p>
          <p className="truncate text-[11px] text-muted-foreground">{label}</p>
          {hint && <p className="truncate text-[10px] text-emerald-600 dark:text-emerald-400">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function OverviewSection({ onNavigate }: { onNavigate: (s: SectionKey) => void }) {
  const stats = useQuery(api.superAdmin.getSystemStats);
  const health = useQuery(api.superAdmin.getSystemHealth);
  const users = useQuery(api.superAdmin.getAllUsers);
  const auditLog = useQuery(api.superAdmin.getAuditLog);

  const recentUsers = useMemo(
    () => [...(users ?? [])].sort((a: any, b: any) => b._creationTime - a._creationTime).slice(0, 6),
    [users],
  );

  const maxRole = Math.max(1, ...Object.values(stats?.roleCounts ?? {}).map((v) => Number(v) || 0));

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border-0 bg-gradient-to-l from-[#06251f] via-[#0b3d33] to-[#0a2a35] text-white shadow-lg">
        <CardContent className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="pointer-events-none absolute -left-10 -top-16 size-56 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
              <Sparkles className="size-3.5" /> نمای کلی سامانه
            </p>
            <h2 className="mt-1.5 text-lg font-black sm:text-2xl">همه‌چیز زیر یک نگاه</h2>
            <p className="mt-1.5 max-w-md text-xs leading-6 text-white/70">
              وضعیت کاربران، محتوا، هوش مصنوعی و امنیت سایت را از اینجا کنترل کن.
            </p>
          </div>
          <div className="relative flex flex-wrap gap-2">
            <Button size="sm" className="bg-white/10 text-white backdrop-blur hover:bg-white/20" onClick={() => onNavigate("users")}>
              <UserPlus className="ml-1.5 size-4" /> مدیریت کاربران
            </Button>
            <Button size="sm" className="bg-white/10 text-white backdrop-blur hover:bg-white/20" onClick={() => onNavigate("broadcast")}>
              <Send className="ml-1.5 size-4" /> ارسال اطلاعیه
            </Button>
            <Button size="sm" className="bg-emerald-500 text-white hover:bg-emerald-600" onClick={() => onNavigate("snapshot")}>
              <Download className="ml-1.5 size-4" /> پشتیبان‌گیری
            </Button>
          </div>
        </CardContent>
      </Card>

      {!stats ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label="کل کاربران" value={fa(stats.users)} icon={<Users className="size-5 text-sky-600" />} accent="bg-sky-500/10" hint={`+${fa(stats.newUsers24h)} در ۲۴ ساعت`} />
            <Kpi label="کاربر جدید (۷ روز)" value={fa(stats.newUsers7d)} icon={<UserPlus className="size-5 text-emerald-600" />} accent="bg-emerald-500/10" />
            <Kpi label="نشست‌های فعال" value={fa(stats.activeSessions)} icon={<Activity className="size-5 text-violet-600" />} accent="bg-violet-500/10" />
            <Kpi label="گفتگوهای AI" value={fa(stats.aiConversations)} icon={<MessageSquare className="size-5 text-amber-600" />} accent="bg-amber-500/10" hint={`${fa(stats.aiMessages)} پیام`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border-border/60 shadow-sm lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm"><Layers className="size-4 text-emerald-600" /> ترکیب نقش کاربران</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(stats.roleCounts ?? {}).sort((a, b) => b[1] - a[1]).map(([role, count]) => (
                  <div key={role}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium">{ROLE_LABELS[role] ?? role}</span>
                      <span className="text-muted-foreground">{fa(count)} نفر</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full transition-all", ROLE_BARS[role] ?? "bg-slate-400")} style={{ width: `${(count / maxRole) * 100}%` }} />
                    </div>
                  </div>
                ))}
                {Object.keys(stats.roleCounts ?? {}).length === 0 && (
                  <p className="py-4 text-center text-xs text-muted-foreground">داده‌ای نیست</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm"><Heart className="size-4 text-rose-500" /> سلامت سیستم</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border bg-background p-3 text-xs">
                  <span className="text-muted-foreground">هوش مصنوعی</span>
                  <Badge variant="outline" className={health?.aiConfigured ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600" : "border-destructive/30 bg-destructive/10 text-destructive"}>
                    {health?.aiConfigured ? `فعال · ${health.aiProvider ?? "—"}` : "غیرفعال"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border bg-background p-3 text-xs">
                  <span className="text-muted-foreground">سفارش امروز</span>
                  <span className="font-bold">{fa(health?.ordersToday)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border bg-background p-3 text-xs">
                  <span className="text-muted-foreground">کاربر جدید امروز</span>
                  <span className="font-bold">{fa(health?.newUsersToday)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border bg-background p-3 text-xs">
                  <span className="text-muted-foreground">زمان سرور</span>
                  <span className="font-mono text-[10px]" dir="ltr">{health?.serverTime ? new Date(health.serverTime).toLocaleTimeString("fa-IR") : "—"}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["دوره‌ها", stats.courses, BookOpen],
              ["آزمون‌ها", stats.exams, FileText],
              ["سؤالات", stats.questions, Database],
              ["مقالات", stats.articles, FileText],
              ["کارگاه‌ها", stats.workshops, BookOpen],
              ["تیکت‌ها", stats.tickets, MessageSquare],
              ["سفارشات", stats.orders, Zap],
              ["ثبت‌نام‌ها", stats.enrollments, Users],
              ["محصولات", stats.products, Globe],
              ["پیام‌های AI", stats.aiMessages, MessageSquare],
            ].map(([label, value, Icon]: any) => (
              <div key={label} className="rounded-2xl border border-border/60 bg-background p-3 shadow-sm">
                <Icon className="mb-2 size-4 text-muted-foreground" />
                <p className="text-lg font-black">{fa(value)}</p>
                <p className="text-[10px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border-border/60 shadow-sm">
              <CardHeader className="flex-row items-center justify-between pb-3">
                <CardTitle className="flex items-center gap-2 text-sm"><UserPlus className="size-4 text-sky-600" /> تازه‌ترین کاربران</CardTitle>
                <Button variant="ghost" size="sm" className="h-7 text-xs text-emerald-600" onClick={() => onNavigate("users")}>
                  همه <ExternalLink className="mr-1 size-3" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {recentUsers.map((u: any) => (
                  <div key={u._id} className="flex items-center gap-2.5 rounded-xl border bg-background p-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/20 to-sky-500/20 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {(u.name ?? u.email ?? "؟").slice(0, 1)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">{u.name ?? "بدون نام"}</p>
                      <p className="truncate text-[10px] text-muted-foreground" dir="ltr">{u.email ?? "—"}</p>
                    </div>
                    <RoleBadge role={u.role} />
                  </div>
                ))}
                {recentUsers.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">کاربری نیست</p>}
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-sm">
              <CardHeader className="flex-row items-center justify-between pb-3">
                <CardTitle className="flex items-center gap-2 text-sm"><Activity className="size-4 text-amber-600" /> آخرین فعالیت‌ها</CardTitle>
                <Button variant="ghost" size="sm" className="h-7 text-xs text-emerald-600" onClick={() => onNavigate("audit")}>
                  همه <ExternalLink className="mr-1 size-3" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {(auditLog ?? []).slice(0, 5).map((l: any) => (
                  <div key={l._id} className="flex items-center gap-2.5 rounded-xl border bg-background p-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted"><Clock className="size-3.5 text-muted-foreground" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">{ACTION_LABELS[l.action] ?? l.action}</p>
                      <p className="truncate text-[10px] text-muted-foreground">{l.userName ?? "—"} · {fmtDateTime(l.createdAt)}</p>
                    </div>
                  </div>
                ))}
                {(auditLog ?? []).length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">هنوز فعالیتی ثبت نشده</p>}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

// ── Users ────────────────────────────────────────────────────────────────────

function UsersSection() {
  const { user: me } = useAuth();
  const users = useQuery(api.superAdmin.getAllUsers);
  const updateRole = useMutation(api.superAdmin.updateUserRole);
  const updateField = useMutation(api.superAdmin.updateUserField);
  const deleteUserM = useMutation(api.superAdmin.deleteUser);
  const revokeSessions = useMutation(api.superAdmin.revokeAllSessions);
  const createUser = useAction(api.superAdmin.superAdminCreateUserAction);
  const setPassword = useAction(api.superAdmin.superAdminSetPasswordAction);

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Selected user dialog
  const [selUser, setSelUser] = useState<any>(null);
  const detail = useQuery(api.superAdmin.getUserDetail, selUser ? { userId: selUser._id } : "skip");
  const [eName, setEName] = useState("");
  const [eEmail, setEEmail] = useState("");
  const [eRole, setERole] = useState("user");
  const [savingEdit, setSavingEdit] = useState(false);
  const [newPass, setNewPass] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  // New user dialog
  const [newOpen, setNewOpen] = useState(false);
  const [nName, setNName] = useState("");
  const [nEmail, setNEmail] = useState("");
  const [nPass, setNPass] = useState("");
  const [nRole, setNRole] = useState("user");
  const [creating, setCreating] = useState(false);

  const openUser = (u: any) => {
    setSelUser(u);
    setEName(u.name ?? "");
    setEEmail(u.email ?? "");
    setERole(u.role ?? "user");
    setNewPass("");
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...(users ?? [])]
      .filter((u: any) => {
        const role = u.role ?? "user";
        if (roleFilter !== "all" && role !== roleFilter) return false;
        if (!q) return true;
        return `${u.name ?? ""} ${u.email ?? ""} ${u.firstName ?? ""} ${u.lastName ?? ""}`.toLowerCase().includes(q);
      })
      .sort((a: any, b: any) => b._creationTime - a._creationTime);
  }, [users, query, roleFilter]);

  const handleSaveEdit = async () => {
    if (!selUser) return;
    setSavingEdit(true);
    try {
      if (eRole !== (selUser.role ?? "user")) {
        await updateRole({ userId: selUser._id, role: eRole });
      }
      if (eName !== (selUser.name ?? "")) {
        await updateField({ userId: selUser._id, field: "name", value: eName });
      }
      if (eEmail.trim() !== (selUser.email ?? "")) {
        await updateField({ userId: selUser._id, field: "email", value: eEmail.trim() });
      }
      toast.success("تغییرات ذخیره شد");
      setSelUser(null);
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "ذخیره ناموفق بود");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSetPassword = async () => {
    if (!selUser || newPass.length < 4) return;
    setSavingPass(true);
    try {
      await setPassword({ userId: selUser._id, password: newPass });
      toast.success("رمز عبور تغییر کرد و نشست‌های کاربر بسته شد");
      setNewPass("");
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "تغییر رمز ناموفق بود");
    } finally {
      setSavingPass(false);
    }
  };

  const handleDelete = async () => {
    if (!selUser) return;
    if (!window.confirm(`حساب «${selUser.name ?? selUser.email ?? "کاربر"}» برای همیشه حذف شود؟`)) return;
    setBusyAction(true);
    try {
      await deleteUserM({ userId: selUser._id });
      toast.success("کاربر حذف شد");
      setSelUser(null);
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "حذف ناموفق بود");
    } finally {
      setBusyAction(false);
    }
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      await createUser({ email: nEmail, name: nName, password: nPass, role: nRole });
      toast.success("حساب جدید ساخته شد");
      setNewOpen(false);
      setNName(""); setNEmail(""); setNPass(""); setNRole("user");
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "ساخت حساب ناموفق بود");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base"><Users className="size-4 text-emerald-600" /> مدیریت کاربران</CardTitle>
            <CardDescription className="mt-1 text-xs">
              {users ? `${fa(filtered.length)} کاربر از ${fa(users.length)} کاربر` : "در حال بارگذاری…"}
            </CardDescription>
          </div>
          <Button size="sm" className="gap-1.5 bg-gradient-to-l from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700" onClick={() => setNewOpen(true)}>
            <UserPlus className="size-4" /> افزودن کاربر
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجو با نام یا ایمیل…"
                className="pr-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه نقش‌ها</SelectItem>
                {ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {users === undefined ? (
            <Loading />
          ) : filtered.length === 0 ? (
            <EmptyState icon={<Users className="size-5" />} title="کاربری پیدا نشد" hint="عبارت جستجو یا فیلتر نقش را تغییر بده." />
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>کاربر</TableHead>
                    <TableHead>نقش</TableHead>
                    <TableHead>ورود</TableHead>
                    <TableHead>عضویت</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((u: any) => (
                    <TableRow key={u._id} className="cursor-pointer transition-colors hover:bg-emerald-500/[0.04]" onClick={() => openUser(u)}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/20 to-sky-500/20 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            {(u.name ?? u.email ?? "؟").slice(0, 1)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold">{u.name ?? "بدون نام"}</p>
                            <p className="truncate text-[10px] text-muted-foreground" dir="ltr">{u.email ?? "—"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><RoleBadge role={u.role} /></TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(u.providers ?? []).map((p: string) => (
                            <Badge key={p} variant="secondary" className="text-[9px]" dir="ltr">{p}</Badge>
                          ))}
                          {(u.providers ?? []).length === 0 && <span className="text-[10px] text-muted-foreground">—</span>}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{fmtDate(u._creationTime)}</TableCell>
                      <TableCell className="text-left">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 gap-1 text-xs"
                          onClick={(e) => { e.stopPropagation(); openUser(u); }}
                        >
                          <Pencil className="size-3" /> مدیریت
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* User management dialog */}
      <Dialog open={!!selUser} onOpenChange={(o) => { if (!o) setSelUser(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/20 to-sky-500/20 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                {(selUser?.name ?? selUser?.email ?? "؟").slice(0, 1)}
              </div>
              <div>
                <span className="block text-base">{selUser?.name ?? "بدون نام"}</span>
                <span className="block text-[11px] font-normal text-muted-foreground" dir="ltr">{selUser?.email ?? "—"}</span>
              </div>
            </DialogTitle>
            <DialogDescription className="text-xs">
              جزئیات، ویرایش، تغییر رمز و امنیت حساب کاربر
            </DialogDescription>
          </DialogHeader>

          {detail === undefined ? (
            <Loading />
          ) : detail ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["ثبت‌نام", fa(detail.enrollmentCount)],
                  ["آزمون", fa(detail.examAttempts)],
                  ["معدل", `${fa(Math.round(detail.avgScore ?? 0))}٪`],
                  ["گفتگو AI", fa(detail.aiConversations)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-xl border bg-muted/30 p-2.5 text-center">
                    <p className="text-base font-black">{v}</p>
                    <p className="text-[10px] text-muted-foreground">{l}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <span>عضویت: {fmtDate(detail._creationTime)}</span>
                {detail.university && <span>· دانشگاه: {detail.university}</span>}
                {detail.major && <span>· رشته: {detail.major}</span>}
                {detail.providers?.length > 0 && (
                  <span className="flex items-center gap-1">
                    · روش ورود: {detail.providers.map((p: string) => <Badge key={p} variant="secondary" className="text-[9px]" dir="ltr">{p}</Badge>)}
                  </span>
                )}
              </div>

              <div className="rounded-2xl border p-3">
                <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold"><Pencil className="size-3.5 text-emerald-600" /> اطلاعات حساب</p>
                <div className="space-y-2.5">
                  <div>
                    <p className="mb-1 text-[10px] text-muted-foreground">نام</p>
                    <Input value={eName} onChange={(e) => setEName(e.target.value)} placeholder="نام کامل" />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] text-muted-foreground">ایمیل ورود</p>
                    <Input value={eEmail} onChange={(e) => setEEmail(e.target.value)} placeholder="name@genova.com" dir="ltr" className="text-left" />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] text-muted-foreground">نقش</p>
                    <Select value={eRole} onValueChange={setERole}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full" onClick={handleSaveEdit} disabled={savingEdit}>
                    {savingEdit ? <Loader2 className="ml-1.5 size-3.5 animate-spin" /> : <Save className="ml-1.5 size-3.5" />} ذخیره تغییرات
                  </Button>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.04] p-3">
                <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold"><KeyRound className="size-3.5 text-amber-600" /> تغییر رمز عبور</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="flex-1">
                    <PasswordInput
                      ltr
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="رمز جدید (حداقل ۴ کاراکتر)"
                      dir="ltr"
                      autoComplete="new-password"
                    />
                  </div>
                  <Button
                    variant="outline"
                    className="shrink-0 border-amber-500/30"
                    onClick={handleSetPassword}
                    disabled={savingPass || newPass.length < 4}
                  >
                    {savingPass ? <Loader2 className="ml-1.5 size-3.5 animate-spin" /> : <KeyRound className="ml-1.5 size-3.5" />} تغییر رمز
                  </Button>
                </div>
                <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
                  بعد از تغییر رمز، همه نشست‌های فعال این کاربر بسته می‌شود.
                </p>
              </div>

              <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row">
                <Button
                  variant="outline"
                  className="flex-1 gap-1.5 text-xs"
                  disabled={busyAction}
                  onClick={async () => {
                    setBusyAction(true);
                    try {
                      const r = await revokeSessions({ userId: selUser._id });
                      toast.success(`${fa(r.revoked)} نشست بسته شد`);
                    } catch (e: any) {
                      toast.error(e?.data ?? e?.message ?? "خطا");
                    } finally { setBusyAction(false); }
                  }}
                >
                  <UserX className="size-3.5" /> لغو همه نشست‌ها
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 gap-1.5 text-xs text-destructive hover:text-destructive"
                  disabled={busyAction || selUser?._id === me?._id}
                  onClick={handleDelete}
                >
                  <Trash2 className="size-3.5" /> حذف حساب
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState icon={<AlertTriangle className="size-5" />} title="کاربر پیدا نشد" />
          )}
        </DialogContent>
      </Dialog>

      {/* Create user dialog */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus className="size-4 text-emerald-600" /> افزودن کاربر جدید</DialogTitle>
            <DialogDescription className="text-xs">حساب با ایمیل و رمز عبور ساخته می‌شود و کاربر می‌تواند فوراً وارد شود.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">نام</p>
              <Input value={nName} onChange={(e) => setNName(e.target.value)} placeholder="نام کامل" />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">ایمیل</p>
              <Input value={nEmail} onChange={(e) => setNEmail(e.target.value)} placeholder="name@genova.com" dir="ltr" className="text-left" />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">رمز عبور</p>
              <PasswordInput ltr value={nPass} onChange={(e) => setNPass(e.target.value)} placeholder="حداقل ۴ کاراکتر" dir="ltr" autoComplete="new-password" />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">نقش</p>
              <Select value={nRole} onValueChange={setNRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button
              className="w-full"
              onClick={handleCreate}
              disabled={creating || !nEmail.trim() || nPass.length < 4}
            >
              {creating ? <Loader2 className="ml-1.5 size-3.5 animate-spin" /> : <Plus className="ml-1.5 size-3.5" />} ساخت حساب
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Content (site texts + custom pages) ──────────────────────────────────────

function ContentSection() {
  const siteTexts = useQuery(api.superAdmin.getSiteTexts);
  const sitePages = useQuery(api.superAdmin.getSitePages);
  const saveText = useMutation(api.superAdmin.updateSiteText);
  const deleteText = useMutation(api.superAdmin.deleteSiteText);
  const savePage = useMutation(api.superAdmin.saveSitePage);
  const deletePage = useMutation(api.superAdmin.deleteSitePage);

  // texts
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [editKey, setEditKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // pages
  const [pageOpen, setPageOpen] = useState(false);
  const [pSlug, setPSlug] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [pHtml, setPHtml] = useState("");
  const [savingPage, setSavingPage] = useState(false);

  const handleAddText = async () => {
    if (!newKey.trim()) return;
    setSavingKey("__new__");
    try {
      await saveText({ key: newKey.trim(), value: newValue });
      toast.success("متن ذخیره شد");
      setNewKey("");
      setNewValue("");
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "ذخیره ناموفق بود");
    } finally {
      setSavingKey(null);
    }
  };

  const openPage = (p?: any) => {
    setPSlug(p?.slug ?? "");
    setPTitle(p?.title ?? "");
    setPHtml(p?.htmlContent ?? "");
    setPageOpen(true);
  };

  const handleSavePage = async () => {
    const slug = pSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
    if (!slug || !pTitle.trim()) {
      toast.error("نامک (slug) و عنوان صفحه لازم است");
      return;
    }
    setSavingPage(true);
    try {
      await savePage({ slug, title: pTitle.trim(), htmlContent: pHtml });
      toast.success("صفحه ذخیره شد");
      setPageOpen(false);
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "ذخیره ناموفق بود");
    } finally {
      setSavingPage(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><FileText className="size-4 text-emerald-600" /> متن‌های پویای سایت</CardTitle>
          <CardDescription className="text-xs">
            متن‌هایی که در بخش‌های مختلف سایت استفاده می‌شوند را اینجا مدیریت کن.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 rounded-xl border border-dashed bg-muted/20 p-3 sm:grid-cols-[1fr_2fr_auto]">
            <Input value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="کلید (مثل hero.title)" dir="ltr" className="font-mono text-xs text-left" />
            <Input value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder="مقدار متن" />
            <Button onClick={handleAddText} disabled={!newKey.trim() || savingKey === "__new__"}>
              {savingKey === "__new__" ? <Loader2 className="ml-1.5 size-3.5 animate-spin" /> : <Plus className="ml-1.5 size-3.5" />} افزودن / به‌روزرسانی
            </Button>
          </div>

          {siteTexts === undefined ? (
            <Loading />
          ) : siteTexts.length === 0 ? (
            <EmptyState icon={<FileText className="size-5" />} title="هنوز متنی ثبت نشده" hint="از فرم بالا یک کلید و مقدار اضافه کن." />
          ) : (
            <div className="space-y-2">
              {siteTexts.map((t: any) => (
                <div key={t._id} className="rounded-xl border bg-background p-3">
                  {editKey === t.key ? (
                    <div className="space-y-2">
                      <p className="font-mono text-[11px] text-muted-foreground" dir="ltr">{t.key}</p>
                      <Textarea value={editValue} onChange={(e) => setEditValue(e.target.value)} rows={3} />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          disabled={savingKey === t.key}
                          onClick={async () => {
                            setSavingKey(t.key);
                            try {
                              await saveText({ key: t.key, value: editValue });
                              toast.success("ذخیره شد");
                              setEditKey(null);
                            } catch (e: any) {
                              toast.error(e?.data ?? e?.message ?? "خطا");
                            } finally { setSavingKey(null); }
                          }}
                        >
                          {savingKey === t.key ? <Loader2 className="ml-1 size-3 animate-spin" /> : <Save className="ml-1 size-3" />} ذخیره
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditKey(null)}>انصراف</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400" dir="ltr">{t.key}</p>
                        <p className="mt-1 break-words text-xs leading-6 text-muted-foreground">{t.value || "—"}</p>
                        {t.updatedAt && <p className="mt-1 text-[10px] text-muted-foreground/70">{fmtDateTime(t.updatedAt)}</p>}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button size="icon" variant="ghost" className="size-8" onClick={() => { setEditKey(t.key); setEditValue(t.value ?? ""); }}>
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8 text-destructive hover:text-destructive"
                          onClick={async () => {
                            if (!window.confirm(`متن «${t.key}» حذف شود؟`)) return;
                            try {
                              await deleteText({ key: t.key });
                              toast.success("حذف شد");
                            } catch (e: any) {
                              toast.error(e?.data ?? e?.message ?? "خطا");
                            }
                          }}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader className="flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base"><Globe className="size-4 text-sky-600" /> صفحات سفارشی</CardTitle>
            <CardDescription className="mt-1 text-xs">صفحات HTML مستقل برای مسیرهای دلخواه سایت.</CardDescription>
          </div>
          <Button size="sm" className="gap-1.5" onClick={() => openPage()}>
            <Plus className="size-3.5" /> صفحه جدید
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {sitePages === undefined ? (
            <Loading />
          ) : sitePages.length === 0 ? (
            <EmptyState icon={<Globe className="size-5" />} title="صفحه‌ای ثبت نشده" hint="با دکمه «صفحه جدید» یک صفحه بساز." />
          ) : (
            sitePages.map((p: any) => (
              <div key={p._id} className="flex items-center gap-3 rounded-xl border bg-background p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10"><Globe className="size-4 text-sky-600" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{p.title}</p>
                  <p className="font-mono text-[10px] text-muted-foreground" dir="ltr">/{p.slug}</p>
                </div>
                <Badge variant="secondary" className="text-[10px]">{fmtDate(p.updatedAt)}</Badge>
                <Button size="icon" variant="ghost" className="size-8" onClick={() => openPage(p)}>
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive hover:text-destructive"
                  onClick={async () => {
                    if (!window.confirm(`صفحه «${p.title}» حذف شود؟`)) return;
                    try {
                      await deletePage({ slug: p.slug });
                      toast.success("حذف شد");
                    } catch (e: any) {
                      toast.error(e?.data ?? e?.message ?? "خطا");
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={pageOpen} onOpenChange={setPageOpen}>
        <DialogContent className="sm:max-w-xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Code className="size-4 text-sky-600" /> صفحه سفارشی</DialogTitle>
            <DialogDescription className="text-xs">نامک فقط حروف انگلیسی، عدد و خط تیره باشد.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">نامک (slug)</p>
                <Input value={pSlug} onChange={(e) => setPSlug(e.target.value)} placeholder="about-us" dir="ltr" className="font-mono text-xs text-left" />
              </div>
              <div>
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">عنوان</p>
                <Input value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="عنوان صفحه" />
              </div>
            </div>
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">محتوای HTML</p>
              <Textarea value={pHtml} onChange={(e) => setPHtml(e.target.value)} rows={10} dir="ltr" className="font-mono text-xs text-left" placeholder="<h1>…</h1>" />
            </div>
            <Button className="w-full" onClick={handleSavePage} disabled={savingPage}>
              {savingPage ? <Loader2 className="ml-1.5 size-3.5 animate-spin" /> : <Save className="ml-1.5 size-3.5" />} ذخیره صفحه
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── AI conversations ─────────────────────────────────────────────────────────

function AISection() {
  const aiConversations = useQuery(api.superAdmin.getAIConversations);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...(aiConversations ?? [])]
      .filter((c: any) => !q || `${c.title ?? ""} ${c.userName ?? ""}`.toLowerCase().includes(q))
      .sort((a: any, b: any) => (b.updatedAt ?? b._creationTime ?? 0) - (a.updatedAt ?? a._creationTime ?? 0));
  }, [aiConversations, query]);

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base"><MessageSquare className="size-4 text-amber-600" /> گفتگوهای هوش مصنوعی</CardTitle>
          <CardDescription className="mt-1 text-xs">
            {aiConversations ? `${fa(filtered.length)} گفتگو` : "در حال بارگذاری…"}
          </CardDescription>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی عنوان یا کاربر…" className="pr-9" />
        </div>
      </CardHeader>
      <CardContent>
        {aiConversations === undefined ? (
          <Loading />
        ) : filtered.length === 0 ? (
          <EmptyState icon={<MessageSquare className="size-5" />} title="گفتگویی پیدا نشد" hint="وقتی کاربران با دستیار هوشمند چت کنند اینجا نمایش داده می‌شود." />
        ) : (
          <div className="space-y-2">
            {filtered.map((c: any) => {
              const open = expanded === c._id;
              const msgs: any[] = c.messages ?? [];
              return (
                <div key={c._id} className="overflow-hidden rounded-xl border bg-background">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : c._id)}
                    className="flex w-full items-center gap-3 p-3 text-right transition-colors hover:bg-muted/40"
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10"><MessageSquare className="size-4 text-amber-600" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{c.title || "بدون عنوان"}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {c.userName ?? "ناشناس"} · {fa(c.messageCount)} پیام · {fmtDate(c.updatedAt ?? c._creationTime)}
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">{fa(c.messageCount)}</Badge>
                    {open ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
                  </button>
                  {open && (
                    <div className="space-y-2 border-t bg-muted/20 p-3">
                      {msgs.length === 0 && <p className="py-2 text-center text-xs text-muted-foreground">پیامی ثبت نشده.</p>}
                      {msgs.slice(0, 60).map((m: any) => (
                        <div key={m._id} className={cn("flex flex-col gap-1 rounded-xl border bg-background p-2.5", m.role === "user" ? "border-sky-500/20" : "border-emerald-500/20")}>
                          <div className="flex items-center justify-between">
                            <Badge variant={m.role === "user" ? "default" : "secondary"} className="text-[9px]">
                              {m.role === "user" ? "کاربر" : "دستیار"}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground">{fmtDateTime(m._creationTime)}</span>
                          </div>
                          <p className="whitespace-pre-wrap break-words text-xs leading-6 text-muted-foreground">{m.content}</p>
                        </div>
                      ))}
                      {msgs.length > 60 && <p className="text-center text-[10px] text-muted-foreground">+{fa(msgs.length - 60)} پیام دیگر</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Database editor ──────────────────────────────────────────────────────────

function DataSection() {
  const convex = useConvex();
  const updateDocJson = useMutation(api.superAdmin.updateDocumentJson);
  const deleteDoc = useMutation(api.superAdmin.deleteDocument);

  const [edTable, setEdTable] = useState("users");
  const [edData, setEdData] = useState<any[]>([]);
  const [edLoading, setEdLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [loaded, setLoaded] = useState(false);

  const [editDoc, setEditDoc] = useState<any>(null);
  const [editJson, setEditJson] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTable = async (t: string) => {
    setEdTable(t);
    setEdLoading(true);
    setLoaded(true);
    try {
      const d = await convex.query(api.superAdmin.getTableData, { table: t });
      setEdData(d as any[]);
    } catch {
      setEdData([]);
    } finally {
      setEdLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return edData;
    return edData.filter((d) => JSON.stringify(d).toLowerCase().includes(q));
  }, [edData, search]);

  const openEditor = (doc: any) => {
    setEditDoc(doc);
    setEditJson(JSON.stringify(doc, null, 2));
  };

  const handleSave = async () => {
    if (!editDoc) return;
    setSaving(true);
    try {
      await updateDocJson({ table: edTable, documentId: editDoc._id, json: editJson });
      toast.success("سند ذخیره شد");
      setEditDoc(null);
      await loadTable(edTable);
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "ذخیره ناموفق بود");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Database className="size-4 text-violet-600" /> مرور و ویرایش دیتابیس</CardTitle>
        <CardDescription className="text-xs">
          مستقیماً سندهای جدول‌ها را ببین، ویرایش کن یا حذف کن. همه تغییرات در گزارش فعالیت ثبت می‌شود.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select value={edTable} onValueChange={loadTable}>
            <SelectTrigger className="w-full sm:w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Array.from(new Set(TABLE_LIST)).map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="gap-1.5 bg-gradient-to-l from-violet-600 to-indigo-600 text-white hover:from-violet-700 hover:to-indigo-700"
            onClick={() => loadTable(edTable)}
            disabled={edLoading}
          >
            {edLoading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />} بارگذاری جدول
          </Button>
          {loaded && (
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو در سندها…" className="pr-9" />
            </div>
          )}
        </div>

        {!loaded ? (
          <EmptyState icon={<Database className="size-5" />} title="یک جدول انتخاب کن" hint="بعد از انتخاب، دکمه «بارگذاری جدول» را بزن." />
        ) : edLoading ? (
          <Loading />
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Database className="size-5" />} title="سندی نیست" hint={search ? "عبارت جستجو را تغییر بده." : "این جدول خالی است."} />
        ) : (
          <>
            <p className="text-[11px] text-muted-foreground">{fa(filtered.length)} سند از {fa(edData.length)} سند</p>
            <div className="max-h-[520px] overflow-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="sticky top-0 bg-muted/80 backdrop-blur">
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>شناسه</TableHead>
                    <TableHead>خلاصه سند</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((doc: any, i: number) => (
                    <TableRow key={doc._id} className="align-top">
                      <TableCell className="text-xs text-muted-foreground">{fa(i + 1)}</TableCell>
                      <TableCell className="font-mono text-[10px] text-muted-foreground" dir="ltr">{String(doc._id).slice(0, 12)}</TableCell>
                      <TableCell className="max-w-md">
                        <pre className="max-h-16 overflow-hidden whitespace-pre-wrap break-all text-[10px] leading-5 text-muted-foreground">{JSON.stringify(doc).slice(0, 220)}</pre>
                      </TableCell>
                      <TableCell className="text-left">
                        <div className="flex justify-end gap-1">
                          <Button size="icon" variant="ghost" className="size-8" title="کپی JSON" onClick={() => { navigator.clipboard.writeText(JSON.stringify(doc, null, 2)); toast.success("کپی شد"); }}>
                            <Copy className="size-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="size-8" title="ویرایش" onClick={() => openEditor(doc)}>
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 text-destructive hover:text-destructive"
                            title="حذف"
                            onClick={async () => {
                              if (!window.confirm("این سند برای همیشه حذف شود؟")) return;
                              try {
                                await deleteDoc({ table: edTable, documentId: doc._id });
                                toast.success("حذف شد");
                                setEdData((prev) => prev.filter((x) => x._id !== doc._id));
                              } catch (e: any) {
                                toast.error(e?.data ?? e?.message ?? "حذف ناموفق بود");
                              }
                            }}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>

      <Dialog open={!!editDoc} onOpenChange={(o) => { if (!o) setEditDoc(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Code className="size-4 text-violet-600" /> ویرایش سند JSON</DialogTitle>
            <DialogDescription className="text-xs">
              جدول <span className="font-mono">{edTable}</span> · فیلدهای _id و _creationTime قابل تغییر نیستند.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={editJson}
            onChange={(e) => setEditJson(e.target.value)}
            rows={16}
            dir="ltr"
            className="font-mono text-[11px] leading-5 text-left"
            spellCheck={false}
          />
          <div className="flex gap-2">
            <Button className="flex-1" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="ml-1.5 size-3.5 animate-spin" /> : <Save className="ml-1.5 size-3.5" />} ذخیره سند
            </Button>
            <Button variant="outline" onClick={() => setEditDoc(null)}>انصراف</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// ── Broadcast ────────────────────────────────────────────────────────────────

function BroadcastSection() {
  const sendBroadcast = useMutation(api.superAdmin.sendBroadcast);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [targetRole, setTargetRole] = useState("all");
  const [sending, setSending] = useState(false);
  const [lastSent, setLastSent] = useState<number | null>(null);

  const handleSend = async () => {
    if (!subject.trim() || !body.trim()) {
      toast.error("موضوع و متن پیام را کامل کن");
      return;
    }
    setSending(true);
    try {
      const r = await sendBroadcast({ subject: subject.trim(), body: body.trim(), targetRole: targetRole === "all" ? undefined : targetRole });
      setLastSent(r.sent);
      toast.success(`اطلاعیه منتشر شد (${fa(r.sent)} کاربر هدف)`);
      setSubject("");
      setBody("");
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "ارسال ناموفق بود");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="border-border/60 shadow-sm lg:col-span-3">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Send className="size-4 text-emerald-600" /> ارسال اطلاعیه</CardTitle>
          <CardDescription className="text-xs">پیام تو در بخش اطلاعیه‌های سایت به کاربران نمایش داده می‌شود.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">موضوع</p>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="مثلاً: به‌روزرسانی جدید سایت" />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-medium text-muted-foreground">مخاطب</p>
              <Select value={targetRole} onValueChange={setTargetRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه کاربران</SelectItem>
                  {ROLES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">متن پیام</p>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} placeholder="متن اطلاعیه را بنویس…" />
            <p className="mt-1 text-[10px] text-muted-foreground">{fa(body.length)} کاراکتر</p>
          </div>
          <Button
            className="w-full gap-1.5 bg-gradient-to-l from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700"
            onClick={handleSend}
            disabled={sending || !subject.trim() || !body.trim()}
          >
            {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} ارسال اطلاعیه
          </Button>
          {lastSent !== null && (
            <p className="flex items-center gap-1.5 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
              <Check className="size-3.5" /> آخرین اطلاعیه با موفقیت برای {fa(lastSent)} کاربر هدف منتشر شد.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm lg:col-span-2">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm"><Eye className="size-4 text-muted-foreground" /> پیش‌نمایش</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-2xl border bg-gradient-to-b from-muted/40 to-background p-4">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/10"><Mail className="size-4 text-emerald-600" /></div>
              <div>
                <p className="text-[10px] text-muted-foreground">اطلاعیه ژنوا</p>
                <p className="text-xs font-bold">{subject.trim() || "موضوع اطلاعیه"}</p>
              </div>
            </div>
            <p className="whitespace-pre-wrap break-words text-xs leading-6 text-muted-foreground">
              {body.trim() || "متن پیام اینجا نمایش داده می‌شود…"}
            </p>
            <div className="mt-3 flex items-center justify-between border-t pt-2 text-[10px] text-muted-foreground">
              <span>مخاطب: {targetRole === "all" ? "همه کاربران" : ROLE_LABELS[targetRole]}</span>
              <span>همین حالا</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Audit log ────────────────────────────────────────────────────────────────

function AuditSection() {
  const auditLog = useQuery(api.superAdmin.getAuditLog);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (auditLog ?? []).filter((l: any) =>
      !q || `${ACTION_LABELS[l.action] ?? ""} ${l.action ?? ""} ${l.userName ?? ""} ${l.details ?? ""}`.toLowerCase().includes(q),
    );
  }, [auditLog, query]);

  const detailText = (details?: string) => {
    if (!details) return "";
    try {
      const parsed = JSON.parse(details);
      if (typeof parsed?.text === "string") return parsed.text;
      return JSON.stringify(parsed);
    } catch {
      return details;
    }
  };

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base"><Activity className="size-4 text-emerald-600" /> گزارش فعالیت مدیران</CardTitle>
          <CardDescription className="mt-1 text-xs">همه عملیات حساس پنل اینجا ثبت می‌شود.</CardDescription>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو در گزارش…" className="pr-9" />
        </div>
      </CardHeader>
      <CardContent>
        {auditLog === undefined ? (
          <Loading />
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Activity className="size-5" />} title="فعالیتی ثبت نشده" hint="ورود به پنل و تغییرات کاربران از این پس اینجا ثبت می‌شود." />
        ) : (
          <div className="relative space-y-2 pr-4">
            <div className="absolute bottom-2 right-1.5 top-2 w-px bg-border" />
            {filtered.map((l: any) => (
              <div key={l._id} className="relative rounded-xl border bg-background p-3">
                <span className="absolute -right-[13px] top-4 size-2 rounded-full bg-emerald-500 ring-4 ring-background" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="secondary" className="text-[10px] font-bold">{ACTION_LABELS[l.action] ?? l.action}</Badge>
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Clock className="size-3" /> {fmtDateTime(l.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-xs font-medium">{l.userName ?? "—"}</p>
                {detailText(l.details) && (
                  <p className="mt-1 break-all text-[10px] leading-5 text-muted-foreground" dir="auto">{detailText(l.details)}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Emergency snapshot export ────────────────────────────────────────────────

function SnapshotSection() {
  const convex = useConvex();
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lastExport, setLastExport] = useState<{ at: string; tables: number; rows: number } | null>(null);

  const sections = [
    ["هویت و نقش کاربران", "users, profiles, roles"],
    ["احراز هویت و نشست‌ها", "authAccounts, authSessions"],
    ["محتوای آموزشی", "courses, lessons, articles, workshops"],
    ["یادگیری و پیشرفت", "enrollments, certificates, genotabProgress"],
    ["آزمون و ارزیابی", "exams, questions, examAttempts"],
    ["فروش و پرداخت", "orders, coupons, wallet"],
    ["ارتباطات", "announcements, tickets, aiConversations"],
    ["تنظیمات و سامانه", "siteSettings, siteTexts, aiConfig"],
    ["ممیزی", "auditLogs, popups, resumes"],
  ];

  const exportSnapshot = async () => {
    setExporting(true);
    setProgress(0);
    try {
      const tables: Record<string, any[]> = {};
      let rows = 0;
      let done = 0;
      for (const t of SNAPSHOT_TABLES) {
        try {
          const data = await convex.query(api.superAdmin.getTableData, { table: t });
          tables[t] = data as any[];
          rows += (data as any[]).length;
        } catch {
          tables[t] = [];
        }
        done++;
        setProgress(Math.round((done / SNAPSHOT_TABLES.length) * 100));
      }
      const payload = {
        generator: "Genova Super Admin",
        version: 1,
        generatedAt: new Date().toISOString(),
        tables,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `genova-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setLastExport({ at: new Date().toISOString(), tables: SNAPSHOT_TABLES.length, rows });
      toast.success("فایل پشتیبان دانلود شد");
    } catch (e: any) {
      toast.error(e?.message ?? "خروجی گرفتن ناموفق بود");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border-amber-500/25 bg-gradient-to-l from-amber-500/[0.07] to-transparent shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Archive className="size-4 text-amber-600" /> پشتیبان اضطراری (Snapshot)
          </CardTitle>
          <CardDescription className="text-xs leading-6">
            از تمام جدول‌های اصلی سایت یک فایل JSON کامل بگیر و روی سیستم خودت نگه دار.
            این فایل برای بازیابی سریع نسخه اضطراری استفاده می‌شود.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-600">قرارداد v1</Badge>
            <Badge variant="secondary">{fa(SNAPSHOT_TABLES.length)} جدول</Badge>
            <Badge variant="secondary">شامل auditLogs و تنظیمات</Badge>
          </div>
          {exporting && (
            <div className="space-y-1.5">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-gradient-to-l from-amber-500 to-orange-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-[11px] text-muted-foreground">در حال جمع‌آوری داده‌ها… {fa(progress)}٪</p>
            </div>
          )}
          <Button
            className="gap-1.5 bg-gradient-to-l from-amber-600 to-orange-600 text-white hover:from-amber-700 hover:to-orange-700"
            onClick={exportSnapshot}
            disabled={exporting}
          >
            {exporting ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} دانلود فایل پشتیبان
          </Button>
          {lastExport && (
            <p className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
              <Check className="size-3.5" /> آخرین خروجی: {fmtDateTime(new Date(lastExport.at).getTime())} · {fa(lastExport.tables)} جدول · {fa(lastExport.rows)} سند
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map(([title, detail]) => (
          <Card key={title} className="border-border/60 shadow-sm transition-shadow hover:shadow-md">
            <CardContent className="py-4">
              <div className="mb-2 flex size-9 items-center justify-center rounded-xl bg-amber-500/10"><Layers className="size-4 text-amber-600" /></div>
              <p className="text-sm font-bold">{title}</p>
              <p className="mt-1 font-mono text-[10px] leading-5 text-muted-foreground" dir="ltr">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ── Settings ─────────────────────────────────────────────────────────────────

function SettingsSection() {
  const getSetting = useQuery(api.siteSettings.getSetting, { key: "emergency.url" });
  const setSettingM = useMutation(api.siteSettings.setSetting);
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (getSetting !== undefined) {
      setUrl(typeof getSetting === "string" ? getSetting : "");
    }
  }, [getSetting]);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await setSettingM({ key: "emergency.url", value: JSON.stringify(url.trim()), description: "آدرس نسخه اضطراری سایت" });
      setSaved(true);
      toast.success("ذخیره شد");
    } catch (e: any) {
      toast.error(e?.data ?? e?.message ?? "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Zap className="size-4 text-amber-500" /> لینک نسخه اضطراری</CardTitle>
          <CardDescription className="text-xs">این آدرس در صفحه ورود با عنوان «نسخه اضطراری» نمایش داده می‌شود.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {getSetting === undefined ? (
            <Loading />
          ) : (
            <>
              <div className="relative">
                <Globe className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input dir="ltr" placeholder="https://nibrc.ir/emergency" value={url} onChange={(e) => setUrl(e.target.value)} className="pr-9 text-left" />
              </div>
              <p className="text-[10px] leading-5 text-muted-foreground">
                اگر خالی باشد، آدرس پیش‌فرض استفاده می‌شود.
              </p>
              <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} ذخیره
              </Button>
              {saved && <p className="text-xs text-emerald-600 dark:text-emerald-400">✓ ذخیره شد</p>}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="size-4 text-emerald-600" /> امنیت پنل</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs leading-6 text-muted-foreground">
          <div className="flex items-start gap-2 rounded-xl border bg-muted/20 p-3">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
            <p>ورود به این پنل علاوه بر حساب مدیر سامانه، یک رمز پنل جداگانه می‌خواهد.</p>
          </div>
          <div className="flex items-start gap-2 rounded-xl border bg-muted/20 p-3">
            <Clock className="mt-0.5 size-3.5 shrink-0 text-sky-600" />
            <p>نشست پنل بعد از یک ساعت خودکار منقضی می‌شود و باید دوباره رمز را وارد کنی.</p>
          </div>
          <div className="flex items-start gap-2 rounded-xl border bg-muted/20 p-3">
            <Activity className="mt-0.5 size-3.5 shrink-0 text-violet-600" />
            <p>همه عملیات حساس — تغییر نقش، تغییر رمز کاربران، حذف و ویرایش داده‌ها — در گزارش فعالیت ثبت می‌شود.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
