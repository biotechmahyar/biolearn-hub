import '@vly-ai/integrations';
import { init as initSuperlog } from "@superlog/browser";
import { Toaster } from "@/components/ui/sonner";
import { RequireAuth } from "@/components/RequireAuth";
import { RoleGate } from "@/components/RoleGate";
import { SettingsProvider } from "@/lib/settings";
import { NotificationCenter } from "@/components/site/NotificationCenter";
import { SeedBootstrap } from "@/components/site/SeedBootstrap";
import { VlyToolbar } from "../vly-toolbar-readonly.tsx";
import { InstrumentationProvider } from "@/instrumentation.tsx";
import { TelegramAutoLinker } from "@/components/site/TelegramAutoLinker";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { WeglotProvider } from "@weglot/translate-react/react";
import { StrictMode, useEffect, lazy, Suspense, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, MemoryRouter, Route, Routes, useLocation } from "react-router";
import "./index.css";
import "./types/global.d.ts";

// Critical first-paint pages are bundled with the entry so the first screen and
// the login page never depend on a separate chunk request. This removes the
// "Failed to fetch dynamically imported module: Landing-*.js" failure that
// showed a black screen on slow/filtered networks (Iran).
import Landing from "./pages/Landing.tsx";
import AuthPage from "./pages/Auth.tsx";

// Retry helper for every lazy route chunk. On a flaky network a chunk fetch
// can fail once; we retry a few times and then do one cache-busted reload so a
// stale index.html can never leave the app on a black screen.
const CHUNK_RELOAD_KEY = "genova-chunk-reload-at";
function lazyWithRetry(factory: () => Promise<any>) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
    try {
      const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
      if (Date.now() - last > 30000) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
        window.location.reload();
        return await new Promise(() => {});
      }
    } catch {
      // ignore storage errors
    }
    throw lastError;
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    try {
      const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
      if (Date.now() - last > 30000) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
        window.location.reload();
      }
    } catch {
      // ignore
    }
  });
}

// Lazy load remaining route components for better code splitting
const VirtualLab = lazyWithRetry(() => import("./pages/VirtualLab.tsx"));
const GenovaGame = lazyWithRetry(() => import("./pages/GenovaGame.tsx"));
const GameDisabled = lazyWithRetry(() => import("./pages/GameDisabled.tsx"));
const Dashboard = lazyWithRetry(() => import("./pages/Dashboard.tsx"));
const Admin = lazyWithRetry(() => import("./pages/Admin.tsx"));
const InstructorPanel = lazyWithRetry(() => import("./pages/panels/InstructorPanel.tsx"));
const MentorPanel = lazyWithRetry(() => import("./pages/panels/MentorPanel.tsx"));
const SupportPanel = lazyWithRetry(() => import("./pages/panels/SupportPanel.tsx"));
const ContentPanel = lazyWithRetry(() => import("./pages/panels/ContentPanel.tsx"));
const ContentStudio = lazyWithRetry(() => import("./pages/panels/ContentStudio.tsx"));
const TelegramBotPanel = lazyWithRetry(() => import("./pages/panels/TelegramBotPanel.tsx"));
const BaleBotPanel = lazyWithRetry(() => import("./pages/panels/BaleBotPanel.tsx"));
const TelegramMiniApp = lazyWithRetry(() => import("./pages/TelegramMiniApp.tsx"));
const TelegramAdminCenter = lazyWithRetry(() => import("./pages/panels/TelegramAdminCenter.tsx"));
const ProfileCompletion = lazyWithRetry(() => import("./pages/ProfileCompletion.tsx"));
const NotFound = lazyWithRetry(() => import("./pages/NotFound.tsx"));

// Public catalog pages
const Courses = lazyWithRetry(() => import("./pages/Courses.tsx"));
const CourseDetail = lazyWithRetry(() => import("./pages/CourseDetail.tsx"));
const LessonPlayerPage = lazyWithRetry(() => import("./pages/LessonPlayerPage.tsx"));
const Tests = lazyWithRetry(() => import("./pages/Tests.tsx"));
const TestTake = lazyWithRetry(() => import("./pages/TestTake.tsx"));
const TestResult = lazyWithRetry(() => import("./pages/TestResult.tsx"));
const DailyQuiz = lazyWithRetry(() => import("./pages/DailyQuiz.tsx"));
const Products = lazyWithRetry(() => import("./pages/Products.tsx"));
const ProductDetail = lazyWithRetry(() => import("./pages/ProductDetail.tsx"));
const Workshops = lazyWithRetry(() => import("./pages/Workshops.tsx"));
const WorkshopDetail = lazyWithRetry(() => import("./pages/WorkshopDetail.tsx"));
const AcademyPathDetail = lazyWithRetry(() => import("./pages/AcademyPathDetail.tsx"));
const Instructors = lazyWithRetry(() => import("./pages/Instructors.tsx"));
const InstructorDetail = lazyWithRetry(() => import("./pages/InstructorDetail.tsx"));
const Skills = lazyWithRetry(() => import("./pages/Skills.tsx"));
const SkillDetail = lazyWithRetry(() => import("./pages/SkillDetail.tsx"));
const PublicResume = lazyWithRetry(() => import("./pages/PublicResume.tsx"));
const ResumeEditor = lazyWithRetry(() => import("./pages/ResumeEditor.tsx"));
const FreeContent = lazyWithRetry(() => import("./pages/FreeContent.tsx"));
const ArticleDetail = lazyWithRetry(() => import("./pages/ArticleDetail.tsx"));
const Dictionary = lazyWithRetry(() => import("./pages/Dictionary.tsx"));
const AIChat = lazyWithRetry(() => import("./pages/AIChat.tsx"));
const Pricing = lazyWithRetry(() => import("./pages/Pricing.tsx"));
const AIManagementPanel = lazyWithRetry(() => import("./pages/panels/AIManagementPanel.tsx"));
const SuperAdminPanel = lazyWithRetry(() => import("./pages/panels/SuperAdminPanel.tsx"));
const Rules = lazyWithRetry(() => import("./pages/Rules.tsx"));
const VerifyCertificate = lazyWithRetry(() => import("./pages/VerifyCertificate"));
const About = lazyWithRetry(() => import("./pages/About.tsx"));
const Marketplace = lazyWithRetry(() => import("./pages/Marketplace.tsx"));
const StoreProductDetail = lazyWithRetry(() => import("./pages/ProductDetail.tsx"));
const SellerPanel = lazyWithRetry(() => import("./pages/SellerPanel.tsx"));
const CartPage = lazyWithRetry(() => import("./pages/CartPage.tsx"));
const AdminMarketplacePanel = lazyWithRetry(() => import("./pages/panels/AdminMarketplacePanel.tsx"));
const DemoPreview = lazyWithRetry(() => import("./pages/DemoPreview.tsx"));
const ResearchLibrary = lazyWithRetry(() => import("./pages/ResearchLibrary.tsx"));
const ResearchArticle = lazyWithRetry(() => import("./pages/ResearchArticle.tsx"));
const ResearchSaved = lazyWithRetry(() => import("./pages/ResearchSaved.tsx"));
const BioNetworkExplorer = lazyWithRetry(() => import("./pages/BioNetworkExplorer.tsx"));
const GenotabPage = lazyWithRetry(() => import("./pages/Genotab.tsx"));

// Simple loading fallback for route transitions
function RouteLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex size-14 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-2xl border border-primary/25" />
          <span className="flex size-12 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
            <span className="block size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </span>
        </div>
        <div className="text-center">
          <p className="text-sm font-bold text-foreground">صبر کنید…</p>
          <p className="text-xs text-muted-foreground">در حال بارگذاری صفحه</p>
        </div>
      </div>
    </div>
  );
}

// Superlog browser telemetry: errors, page loads, Web Vitals and fetch/XHR
// traces. Runs only when the build has a browser ingest key.
if (import.meta.env.VITE_SUPERLOG_INGEST_KEY) {
  initSuperlog({
    service: "genova-web",
    ingestKey: import.meta.env.VITE_SUPERLOG_INGEST_KEY,
    endpoint: "https://superlog.sh/api/ingest",
    environment: import.meta.env.MODE,
  });
}

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);



function RouteSyncer() {
  const location = useLocation();
  const usesMemoryRouter = window.location.pathname === "/mini";

  useEffect(() => {
    window.parent.postMessage(
      { type: "iframe-route-change", path: location.pathname },
      "*",
    );
  }, [location.pathname]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type !== "navigate") return;
      // /mini uses an in-memory router so Telegram/Bale initData survives
      // internal navigation. Native browser history is only valid elsewhere.
      if (usesMemoryRouter) return;
      if (event.data.direction === "back") window.history.back();
      if (event.data.direction === "forward") window.history.forward();
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [usesMemoryRouter]);

  return null;
}

function AppRouter({ children }: { children: ReactNode }) {
  // A direct /mini launch must not depend on host history. MemoryRouter keeps
  // the WebView on the same document, preserving the messenger SDK/initData
  // when the user moves between /mini, /auth and back.
  if (window.location.pathname === "/mini") {
    const initialEntry = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    return <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>;
  }
  return <BrowserRouter>{children}</BrowserRouter>;
}


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WeglotProvider>
    <VlyToolbar />
    <InstrumentationProvider>
      <SettingsProvider>
      <ConvexAuthProvider client={convex}>
        <AppRouter>
          <NotificationCenter />
          <SeedBootstrap />
          <TelegramAutoLinker />
          <RouteSyncer />
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route
                path="/auth"
                element={<AuthPage redirectAfterAuth="/dashboard" />}
              />

              {/* New experiences (public) */}
              <Route path="/lab" element={<VirtualLab />} />

              {/* Research Library — inside Virtual Lab (spec §23) */}
              <Route path="/virtual-lab/research" element={<ResearchLibrary />} />
              <Route path="/virtual-lab/research/articles" element={<ResearchLibrary />} />
              <Route
                path="/virtual-lab/research/article/:id"
                element={<ResearchArticle />}
              />
              <Route path="/virtual-lab/research/saved" element={<ResearchSaved />} />
              {/* BioNetwork Explorer — interactive biological networks (spec §7) */}
              <Route path="/virtual-lab/network" element={<BioNetworkExplorer />} />
              <Route path="/virtual-lab/bio-network" element={<BioNetworkExplorer />} />
              <Route path="/game" element={<GenovaGame />} />
              <Route path="/game/disabled" element={<GameDisabled />} />

              {/* Catalog */}
              <Route path="/courses" element={<Courses />} />
              <Route path="/courses/:slug" element={<CourseDetail />} />
              <Route path="/courses/:slug/lesson/:lessonId" element={<LessonPlayerPage />} />
              <Route path="/tests" element={<Tests />} />
              <Route path="/tests/:slug" element={<RequireAuth><TestTake /></RequireAuth>} />
              <Route path="/tests/result/:attemptId" element={<RequireAuth><TestResult /></RequireAuth>} />
              <Route path="/daily-quiz" element={<DailyQuiz />} />
              <Route path="/products" element={<Products />} />
              <Route path="/products/:slug" element={<ProductDetail />} />
              <Route path="/workshops" element={<Workshops />} />
              <Route path="/workshops/:slug" element={<WorkshopDetail />} />
              <Route path="/academy-path/:slug" element={<AcademyPathDetail />} />
              <Route path="/instructors" element={<Instructors />} />
              <Route path="/instructors/:slug" element={<InstructorDetail />} />
              <Route path="/skills" element={<Skills />} />
              <Route path="/skills/:slug" element={<SkillDetail />} />
              <Route path="/u/:slug" element={<PublicResume />} />
              <Route path="/free-content" element={<FreeContent />} />
              <Route path="/free-content/:slug" element={<ArticleDetail />} />
              <Route path="/dictionary" element={<Dictionary />} />
              <Route path="/rules" element={<Rules />} />
              <Route path="/verify-certificate" element={<VerifyCertificate />} />
              <Route path="/about" element={<About />} />

              {/* Marketplace */}
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/marketplace/:slug" element={<StoreProductDetail />} />

              {/* AI Chat — requires auth, redirects to /auth if not logged in */}
              <Route path="/ai-chat" element={<AIChat />} />
              <Route path="/pricing" element={<Pricing />} />

              {/* Authenticated */}
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <Dashboard />
                  </RequireAuth>
                }
              />
              {/* ژن‌آموز (Genotab) — Duolingo-style biology learning */}
              <Route
                path="/genotab"
                element={
                  <RequireAuth>
                    <GenotabPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/dashboard/store/sell"
                element={
                  <RequireAuth>
                    <SellerPanel />
                  </RequireAuth>
                }
              />
              <Route
                path="/cart"
                element={
                  <RequireAuth>
                    <CartPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/complete-profile"
                element={
                  <RequireAuth>
                    <ProfileCompletion />
                  </RequireAuth>
                }
              />
              <Route
                path="/resume"
                element={
                  <RequireAuth>
                    <ResumeEditor />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireAuth>
                    <Admin />
                  </RequireAuth>
                }
              />

              {/* AI Management Panel — admin/site_admin only */}
              <Route
                path="/panel/ai-management"
                element={
                  <RoleGate allowed={["admin", "site_admin"]} title="ai management">
                    <AIManagementPanel />
                  </RoleGate>
                }
              />

              {/* Super Admin Panel — system admin / site admin, password gated */}
              <Route
                path="/panel/super-admin"
                element={
                  <RoleGate allowed={["admin", "site_admin"]} title="super admin">
                    <SuperAdminPanel />
                  </RoleGate>
                }
              />

              {/* Telegram Bot Panel — admin/site_admin only */}
              <Route
                path="/panel/telegram-bot"
                element={
                  <RoleGate allowed={["admin", "site_admin"]} title="telegram bot">
                    <TelegramBotPanel />
                  </RoleGate>
                }
              />

              {/* Bale Bot Panel — admin/site_admin only */}
              <Route
                path="/panel/bale-bot"
                element={
                  <RoleGate allowed={["admin", "site_admin"]} title="bale bot">
                    <BaleBotPanel />
                  </RoleGate>
                }
              />

              {/* Telegram Admin Center — مدیر سامانه (admin) only */}
              <Route
                path="/panel/telegram-admin"
                element={
                  <RoleGate allowed={["admin"]} title="telegram admin">
                    <TelegramAdminCenter />
                  </RoleGate>
                }
              />

              {/* Role-specific panels — each role gets its own workspace */}
              <Route
                path="/panel/instructor"
                element={
                  <RoleGate allowed={["instructor", "admin", "site_admin"]} title="instructor studio">
                    <InstructorPanel />
                  </RoleGate>
                }
              />
              <Route
                path="/panel/mentor"
                element={
                  <RoleGate allowed={["mentor", "admin", "site_admin"]} title="mentor desk">
                    <MentorPanel />
                  </RoleGate>
                }
              />
              <Route
                path="/panel/support"
                element={
                  <RoleGate allowed={["support", "admin", "site_admin"]} title="support desk">
                    <SupportPanel />
                  </RoleGate>
                }
              />
              <Route
                path="/panel/content"
                element={
                  <RoleGate allowed={["content_manager", "admin", "site_admin"]} title="content studio">
                    <ContentPanel />
                  </RoleGate>
                }
              />

              {/* CMS Content Studio — rich text editor with TipTap */}
              <Route
                path="/panel/content-studio"
                element={
                  <RoleGate allowed={["content_manager", "admin", "site_admin"]} title="content studio">
                    <ContentStudio />
                  </RoleGate>
                }
              />

              {/* Telegram Mini App (public) */}
              <Route path="/mini" element={<TelegramMiniApp />} />

              {/* Admin Marketplace Panel */}
              <Route
                path="/panel/admin-marketplace"
                element={
                  <RoleGate allowed={["admin", "site_admin"]} title="admin marketplace">
                    <AdminMarketplacePanel />
                  </RoleGate>
                }
              />

              {/* Site Demos — public preview routes (noindex) */}
              <Route path="/demo/:demoSlug" element={<DemoPreview />} />
              <Route path="/demo/:demoSlug/*" element={<DemoPreview />} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AppRouter>
        <Toaster />
      </ConvexAuthProvider>
      </SettingsProvider>
    </InstrumentationProvider>
    </WeglotProvider>
  </StrictMode>,
);
