import path from "path";

/** Project-local browser cache — avoids ~/Library/Caches/ms-playwright path issues. */
export function ensurePlaywrightBrowsersPath(): string {
  const browsersPath = path.join(process.cwd(), ".playwright-browsers");
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH) {
    process.env.PLAYWRIGHT_BROWSERS_PATH = browsersPath;
  }
  return process.env.PLAYWRIGHT_BROWSERS_PATH;
}

export const PLAYWRIGHT_INSTALL_HINT =
  "Run: npm run playwright:install (downloads Chromium into .playwright-browsers/)";
