/**
 * Mini App Platform Adapter
 *
 * Provides a thin abstraction over the browser-level platform APIs
 * for Mini App environments. This allows the Mini App UI to remain
 * platform-agnostic without redesigning anything.
 *
 * Supported platforms:
 *   - "telegram" — window.Telegram.WebApp
 *   - "bale"     — window.Bale.WebApp
 *   - "browser"  — plain browser fallback (no platform injection)
 *
 * Platform detection is deferred until first access of `platform`
 * to ensure SDKs loaded via <script> tags in index.html are available.
 *
 * Detection is only a UI hint: the server decides which platform a request
 * really came from by validating the initData HMAC against the bot tokens
 * (both messengers ship SDKs that read the same URL parameters).
 */

// ── Types ──────────────────────────────────────────────────────────────────

export type PlatformName = "telegram" | "bale" | "browser";

export interface MiniAppPlatform {
  /** Which platform was detected at page load. */
  name: PlatformName;

  /** Whether a platform WebApp SDK is available in the current window. */
  isAvailable(): boolean;

  /** Return initData if running inside a supported Mini App, else null. */
  getInitData(): string | null;

  /** Return the platform-injected user object, or null. */
  getUser(): Record<string, unknown> | null;

  /** Notify the host that the Mini App has finished its initial render. */
  ready(): void;

  /** Close / dismiss the Mini App (no-op on plain browser). */
  close(): void;

  /** Open a URL externally. Falls back to window.open. */
  openLink(url: string): void;

  /** Show a platform-native alert. Falls back to window.alert. */
  showAlert(message: string): Promise<void>;

  /** Show a platform-native confirm dialog. Falls back to window.confirm. */
  showConfirm(message: string): Promise<boolean>;

  /**
   * Show/hide the platform's native back button (Telegram/Bale header).
   * No-op in a plain browser, where back is handled by the browser itself.
   */
  showBackButton(visible: boolean): void;

  /**
   * Subscribe to native back-button presses.
   * Returns an unsubscribe function. No-op in a plain browser.
   */
  onBackButton(handler: () => void): () => void;
}

/**
 * Read initData straight from the launch URL. Messenger WebViews pass it as
 * `tgWebAppData` in the hash (Telegram) or query string (some Bale builds).
 * This keeps Mini App sign-in working even when the external SDK script is
 * blocked or slow to load.
 */
function getInitDataFromUrl(): string | null {
  try {
    const parts = [
      window.location.hash.replace(/^#/, ""),
      window.location.search.replace(/^\?/, ""),
    ];
    for (const part of parts) {
      if (!part) continue;
      const raw = new URLSearchParams(part).get("tgWebAppData");
      if (!raw) continue;
      if (raw.includes("hash=")) return raw;
      try {
        const decoded = decodeURIComponent(raw);
        if (decoded.includes("hash=")) return decoded;
      } catch {
        // keep the raw value
      }
      if (raw.includes("user")) return raw;
    }
  } catch {
    // SSR or restricted context
  }
  return null;
}

// ── SDK Access Helpers ─────────────────────────────────────────────────────

/**
 * Safely access the Telegram WebApp object.
 * Returns null if not available (normal browser or SSR).
 */
function getTelegramWebApp(): Record<string, unknown> | null {
  try {
    const tg = (window as unknown as Record<string, unknown>)?.Telegram;
    if (tg && typeof tg === "object") {
      const webApp = (tg as Record<string, unknown>)?.WebApp;
      if (webApp && typeof webApp === "object") {
        return webApp as Record<string, unknown>;
      }
    }
  } catch {
    // SSR or restricted context
  }
  return null;
}

/**
 * Safely access the Bale WebApp object.
 * Returns null if the Bale SDK is not loaded (normal browser or SSR).
 *
 * Note: the official Bale SDK assigns `window.Bale` unconditionally, even in a
 * plain browser, so object presence alone proves nothing — pair this with
 * {@link getBaleInitData} before treating the visitor as a Bale user.
 */
function getBaleWebApp(): Record<string, unknown> | null {
  try {
    const bale = (window as unknown as Record<string, unknown>)?.Bale;
    if (bale && typeof bale === "object") {
      const webApp = (bale as Record<string, unknown>)?.WebApp;
      if (webApp && typeof webApp === "object") {
        return webApp as Record<string, unknown>;
      }
    }
  } catch {
    // SSR or restricted context
  }
  return null;
}

/**
 * Some Bale WebView versions expose the same official SDK as `window.WebApp`.
 * Prefer the documented `window.Bale.WebApp`, but keep this fallback so a
 * partially-loaded SDK cannot leave the Mini App stuck on the auth screen.
 */
function getLegacyBaleWebApp(): Record<string, unknown> | null {
  try {
    const webApp = (window as unknown as Record<string, unknown>)?.WebApp;
    return webApp && typeof webApp === "object"
      ? (webApp as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

// ── Telegram Adapter ───────────────────────────────────────────────────────

const telegramPlatform: MiniAppPlatform = {
  name: "telegram",

  isAvailable() {
    // The Telegram SDK is also present in a normal browser. Require initData
    // so a browser tab is never mistaken for a Telegram Mini App.
    return this.getInitData() !== null;
  },

  getInitData() {
    const webApp = getTelegramWebApp();
    const initData = webApp?.initData;
    if (typeof initData === "string" && initData.length > 0) return initData;
    return getInitDataFromUrl();
  },

  getUser() {
    const webApp = getTelegramWebApp();
    const initDataUnsafe = webApp?.initDataUnsafe;
    if (initDataUnsafe && typeof initDataUnsafe === "object") {
      const user = (initDataUnsafe as Record<string, unknown>)?.user;
      return user && typeof user === "object"
        ? (user as Record<string, unknown>)
        : null;
    }
    return null;
  },

  ready() {
    const webApp = getTelegramWebApp();
    if (typeof webApp?.ready === "function") {
      webApp.ready();
    }
  },

  close() {
    const webApp = getTelegramWebApp();
    if (typeof webApp?.close === "function") {
      webApp.close();
    }
  },

  openLink(url: string) {
    window.open(url, "_blank");
  },

  async showAlert(message: string) {
    const webApp = getTelegramWebApp();
    if (typeof webApp?.showAlert === "function") {
      await new Promise<void>((resolve) => {
        (webApp as Record<string, Function>).showAlert(message, () => resolve());
      });
    } else {
      window.alert(message);
    }
  },

  async showConfirm(message: string) {
    const webApp = getTelegramWebApp();
    if (typeof webApp?.showConfirm === "function") {
      return new Promise<boolean>((resolve) => {
        (webApp as Record<string, Function>).showConfirm(message, (ok: boolean) => resolve(ok));
      });
    }
    return window.confirm(message);
  },

  showBackButton(visible: boolean) {
    const backButton = getTelegramWebApp()?.BackButton as Record<string, Function> | undefined;
    if (!backButton) return;
    try {
      visible ? backButton.show?.() : backButton.hide?.();
    } catch {
      // Older clients do not implement the back button — ignore.
    }
  },

  onBackButton(handler: () => void) {
    const backButton = getTelegramWebApp()?.BackButton as Record<string, Function> | undefined;
    if (typeof backButton?.onClick !== "function") return () => {};
    backButton.onClick(handler);
    return () => {
      backButton.offClick?.(handler);
    };
  },
};

// ── Bale Adapter ───────────────────────────────────────────────────────────

/**
 * The initData Bale actually injected, or null when we are not inside Bale.
 *
 * Because the Bale SDK defines `window.Bale` in every browser, a non-empty
 * `initData` is the only reliable "we are really inside Bale" signal.
 */
function getBaleInitData(): string | null {
  const documentedData = getBaleWebApp()?.initData;
  if (typeof documentedData === "string" && documentedData.length > 0) {
    return documentedData;
  }
  const legacyData = getLegacyBaleWebApp()?.initData;
  if (typeof legacyData === "string" && legacyData.length > 0) return legacyData;
  return getInitDataFromUrl();
}

const balePlatform: MiniAppPlatform = {
  name: "bale",

  isAvailable() {
    return getBaleInitData() !== null;
  },

  getInitData() {
    return getBaleInitData();
  },

  getUser() {
    const webApp = getBaleWebApp();
    const initDataUnsafe = webApp?.initDataUnsafe;
    if (initDataUnsafe && typeof initDataUnsafe === "object") {
      const user = (initDataUnsafe as Record<string, unknown>)?.user;
      return user && typeof user === "object"
        ? (user as Record<string, unknown>)
        : null;
    }
    return null;
  },

  ready() {
    // The SDK is loaded asynchronously, so it may arrive after React mounts.
    // Notify the host as soon as it becomes available (Bale keeps its loading
    // overlay until ready() is called).
    let tries = 0;
    const ping = (): boolean => {
      const webApp = getBaleWebApp() ?? getLegacyBaleWebApp();
      if (typeof webApp?.ready === "function") {
        webApp.ready();
        return true;
      }
      return false;
    };
    if (ping()) return;
    const timer = setInterval(() => {
      tries += 1;
      if (ping() || tries >= 40) clearInterval(timer);
    }, 250);
  },

  close() {
    if (!getBaleInitData()) return; // not actually inside Bale — nothing to close
    const webApp = getBaleWebApp() ?? getLegacyBaleWebApp();
    if (typeof webApp?.close === "function") {
      webApp.close();
    }
  },

  openLink(url: string) {
    const webApp = getBaleWebApp() ?? getLegacyBaleWebApp();
    // Only route through the Bale bridge when we are really inside Bale,
    // otherwise the link would silently go nowhere.
    if (getBaleInitData() && typeof webApp?.openLink === "function") {
      webApp.openLink(url);
    } else {
      window.open(url, "_blank");
    }
  },

  async showAlert(message: string) {
    // Bale SDK does not document showAlert — use browser fallback
    window.alert(message);
  },

  async showConfirm(message: string) {
    // Bale SDK does not document showConfirm — use browser fallback
    return window.confirm(message);
  },

  showBackButton(visible: boolean) {
    if (!getBaleInitData()) return; // not really inside Bale
    const backButton = (getBaleWebApp() ?? getLegacyBaleWebApp())?.BackButton as Record<string, Function> | undefined;
    if (!backButton) return;
    try {
      visible ? backButton.show?.() : backButton.hide?.();
    } catch {
      // ignore
    }
  },

  onBackButton(handler: () => void) {
    if (!getBaleInitData()) return () => {};
    const backButton = (getBaleWebApp() ?? getLegacyBaleWebApp())?.BackButton as Record<string, Function> | undefined;
    if (typeof backButton?.onClick !== "function") return () => {};
    backButton.onClick(handler);
    return () => {
      backButton.offClick?.(handler);
    };
  },
};

// ── Browser Fallback ───────────────────────────────────────────────────────

const browserPlatform: MiniAppPlatform = {
  name: "browser",

  isAvailable() {
    return false;
  },

  getInitData() {
    return null;
  },

  getUser() {
    return null;
  },

  ready() {
    // no-op
  },

  close() {
    // no-op
  },

  openLink(url: string) {
    window.open(url, "_blank");
  },

  async showAlert(message: string) {
    window.alert(message);
  },

  async showConfirm(message: string) {
    return window.confirm(message);
  },

  // The browser handles its own back navigation.
  showBackButton() {
    // no-op
  },

  onBackButton() {
    return () => {};
  },
};

// ── Platform Detection ─────────────────────────────────────────────────────

/**
 * Detect which platform is active.
 *
 * Detection is deferred: called on first access of `platform`, not at
 * module-import time. This ensures SDKs loaded via <script> tags in
 * index.html have been evaluated before we check for them.
 *
 * Priority: Telegram > Bale > Browser fallback.
 *
 * Telegram and Bale use mutually exclusive global objects
 * (window.Telegram vs window.Bale), so they never conflict.
 */
function detectPlatform(): MiniAppPlatform {
  if (telegramPlatform.isAvailable()) {
    return telegramPlatform;
  }
  if (balePlatform.isAvailable()) {
    return balePlatform;
  }
  return browserPlatform;
}

/**
 * Singleton platform instance.
 *
 * Lazily resolved on first access to ensure SDKs loaded via <script> tags
 * in index.html are available when detection runs. Once resolved, the
 * same instance is returned for the lifetime of the page.
 */
let _platform: MiniAppPlatform | null = null;

export function getPlatform(): MiniAppPlatform {
  if (!_platform) {
    _platform = detectPlatform();
  }
  return _platform;
}

/**
 * Read Mini App initData from whichever supported SDK actually received it.
 *
 * Telegram and Bale use the same `tgWebApp*` transport and both SDKs are
 * loaded on every page, so the first non-empty value is the real initData.
 * Platform attribution is intentionally left to the server, which decides it
 * from the HMAC signature — the client never has to guess.
 */
export function getMiniAppInitData(): string | null {
  // Both SDKs are loaded in the browser, and a plain browser tab can expose
  // an empty/stale value on the other SDK. Prefer Bale's own value when it is
  // present so a Bale WebView is not mistaken for a normal browser/Telegram
  // context. The server still verifies the HMAC and decides the real platform.
  return balePlatform.getInitData() ?? telegramPlatform.getInitData() ?? getInitDataFromUrl();
}

/**
 * Backward-compatible property export.
 * Code using `import { platform } from ...` continues to work unchanged
 * because Vite/Bundlers resolve property access to the getter.
 */
export const platform: MiniAppPlatform = /* @__PURE__ */ (() => getPlatform())();
