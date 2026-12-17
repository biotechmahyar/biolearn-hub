import { chromium } from "playwright-core";

const token = process.env.BROWSERLESS_TOKEN?.trim();
if (!token) {
  console.error(
    "BROWSERLESS_TOKEN is not set. Add it to .env.local or export it before running.",
  );
  process.exit(1);
}

const endpoint = `wss://production-sfo.browserless.io?token=${encodeURIComponent(token)}`;
const targetUrl = process.env.BROWSERLESS_TARGET_URL ?? "https://example.com/";

try {
  const browser = await chromium.connectOverCDP(endpoint);

  try {
    const [context] = browser.contexts();
    if (!context) {
      throw new Error("Browserless returned no default browser context.");
    }

    const page = await context.newPage();
    const response = await page.goto(targetUrl, {
      waitUntil: "domcontentloaded",
    });
    if (!response?.ok()) {
      throw new Error(
        `Page request failed with status ${response?.status() ?? "unknown"}.`,
      );
    }

    const title = await page.title();
    console.log(`Browserless connected. Page title: ${title}`);
  } finally {
    await browser.close();
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(
    `Browserless example failed: ${message.split(token).join("[redacted]")}`,
  );
  process.exitCode = 1;
}
