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
import { StrictMode, useEffect, type ReactNode } from "react";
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

// All routes are bundled into the entry (no lazy chunks), so the app never
// waits for a separate JS file to load.
import VirtualLab from "./pages/VirtualLab.tsx";
import GenovaGame from "./pages/GenovaGame.tsx";
import GenovaLab from "./pages/GenovaLab.tsx";
import GameDisabled from "./pages/GameDisabled.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import Admin from "./pages/Admin.tsx";
import InstructorPanel from "./pages/panels/InstructorPanel.tsx";
import MentorPanel from "./pages/panels/MentorPanel.tsx";
import SupportPanel from "./pages/panels/SupportPanel.tsx";
import ContentPanel from "./pages/panels/ContentPanel.tsx";
import ContentStudio from "./pages/panels/ContentStudio.tsx";
import TelegramBotPanel from "./pages/panels/TelegramBotPanel.tsx";
import BaleBotPanel from "./pages/panels/BaleBotPanel.tsx";
import TelegramMiniApp from "./pages/TelegramMiniApp.tsx";
import BotApp from "./pages/BotApp.tsx";
import TelegramAdminCenter from "./pages/panels/TelegramAdminCenter.tsx";
import ProfileCompletion from "./pages/ProfileCompletion.tsx";
import NotFound from "./pages/NotFound.tsx";
import Courses from "./pages/Courses.tsx";
import CourseDetail from "./pages/CourseDetail.tsx";
import LessonPlayerPage from "./pages/LessonPlayerPage.tsx";
import Tests from "./pages/Tests.tsx";
import TestTake from "./pages/TestTake.tsx";
import TestResult from "./pages/TestResult.tsx";
import DailyQuiz from "./pages/DailyQuiz.tsx";
import Products from "./pages/Products.tsx";
import ProductDetail from "./pages/ProductDetail.tsx";
import Workshops from "./pages/Workshops.tsx";
import WorkshopDetail from "./pages/WorkshopDetail.tsx";
import AcademyPathDetail from "./pages/AcademyPathDetail.tsx";
import Instructors from "./pages/Instructors.tsx";
import InstructorDetail from "./pages/InstructorDetail.tsx";
import Skills from "./pages/Skills.tsx";
import SkillDetail from "./pages/SkillDetail.tsx";
import PublicResume from "./pages/PublicResume.tsx";
import ResumeEditor from "./pages/ResumeEditor.tsx";
import FreeContent from "./pages/FreeContent.tsx";
import ArticleDetail from "./pages/ArticleDetail.tsx";
import Dictionary from "./pages/Dictionary.tsx";
import AIChat from "./pages/AIChat.tsx";
import Pricing from "./pages/Pricing.tsx";
import AIManagementPanel from "./pages/panels/AIManagementPanel.tsx";
import SuperAdminPanel from "./pages/panels/SuperAdminPanel.tsx";
import Rules from "./pages/Rules.tsx";
import VerifyCertificate from "./pages/VerifyCertificate";
import About from "./pages/About.tsx";
import Marketplace from "./pages/Marketplace.tsx";
const StoreProductDetail = ProductDetail;
import SellerPanel from "./pages/SellerPanel.tsx";
import CartPage from "./pages/CartPage.tsx";
import AdminMarketplacePanel from "./pages/panels/AdminMarketplacePanel.tsx";
import DemoPreview from "./pages/DemoPreview.tsx";
import ResearchLibrary from "./pages/ResearchLibrary.tsx";
import ResearchArticle from "./pages/ResearchArticle.tsx";
import ResearchSaved from "./pages/ResearchSaved.tsx";
import BioNetworkExplorer from "./pages/BioNetworkExplorer.tsx";
import GenotabPage from "./pages/Genotab.tsx";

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
              <Route path="/genova-lab" element={<GenovaLab />} />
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

              {/* Beta bot app — bot-only ژن‌آموز + GENOVA LAB (no site header/home/registration) */}
              <Route path="/bot-app" element={<BotApp />} />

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
        </AppRouter>
        <Toaster />
      </ConvexAuthProvider>
      </SettingsProvider>
    </InstrumentationProvider>
    </WeglotProvider>
  </StrictMode>,
);
