import type { SSESend } from "@/lib/sse/encoder";
import {
  ensurePlaywrightBrowsersPath,
  PLAYWRIGHT_INSTALL_HINT,
} from "@/lib/scraper/playwright-env";
import {
  discoverSiteUrls,
  mergeDiscoveredUrls,
  normalizePageUrl,
} from "@/lib/scraper/sitemap";

export interface ScrapedPage {
  url: string;
  title: string;
  text: string;
  meta_description?: string;
  headings: string[];
}

export interface ScrapeResult {
  root_url: string;
  pages: ScrapedPage[];
  combined_text: string;
  screenshot_base64?: string;
  scrape_log: string[];
  sitemap_sources?: string[];
  urls_discovered?: number;
}

const MAX_PAGES = parseInt(process.env.SCRAPE_MAX_PAGES ?? "40", 10);
const MAX_TEXT_PER_PAGE = parseInt(process.env.SCRAPE_MAX_CHARS_PER_PAGE ?? "15000", 10);
const MAX_COMBINED_TEXT = parseInt(process.env.SCRAPE_MAX_COMBINED_CHARS ?? "120000", 10);

function extractTextFromHtml(html: string): {
  title: string;
  text: string;
  meta_description?: string;
  headings: string[];
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1]?.replace(/\s+/g, " ").trim() ?? "";
  const metaMatch = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
  );
  const meta_description = metaMatch?.[1]?.trim();

  const headings: string[] = [];
  const headingRegex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let hm;
  while ((hm = headingRegex.exec(html)) !== null) {
    const h = hm[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (h) headings.push(h);
  }

  const text = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, "")
    .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT_PER_PAGE);

  return { title, text, meta_description, headings };
}

async function collectInternalLinks(page: import("playwright").Page, baseUrl: string): Promise<string[]> {
  const links = await page.$$eval("a[href]", (anchors) =>
    anchors.map((a) => (a as HTMLAnchorElement).href)
  );
  return links
    .map((href) => normalizePageUrl(href, baseUrl))
    .filter((u): u is string => !!u);
}

export async function scrapeWebsite(
  url: string,
  onEvent?: SSESend
): Promise<ScrapeResult> {
  const log = (msg: string) => {
    onEvent?.("scrape_log", { message: msg, timestamp: Date.now() });
  };

  ensurePlaywrightBrowsersPath();

  log(`Discovering site map for ${url}`);
  onEvent?.("scrape_status", { status: "sitemap", url });

  const discovery = await discoverSiteUrls(url);
  if (discovery.sitemap_found) {
    log(
      `Sitemap found (${discovery.sitemap_sources.join(", ")}) — ${discovery.urls.length} URLs`
    );
    onEvent?.("scrape_sitemap", {
      sources: discovery.sitemap_sources,
      url_count: discovery.urls.length,
    });
  } else {
    log("No sitemap.xml — will crawl internal links from homepage");
  }

  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch (err) {
    throw new Error(
      `Playwright failed to load. ${PLAYWRIGHT_INSTALL_HINT} (${err instanceof Error ? err.message : "unknown"})`
    );
  }

  log(`Launching Chromium for ${url}`);
  onEvent?.("scrape_status", { status: "launching", url });

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("Executable doesn't exist") || msg.includes("browserType.launch")) {
      throw new Error(
        `Chromium not installed. ${PLAYWRIGHT_INSTALL_HINT}\n\n${msg}`
      );
    }
    throw err;
  }

  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    viewport: { width: 1280, height: 800 },
  });

  const pages: ScrapedPage[] = [];
  const visited = new Set<string>();
  const crawledLinks: string[] = [];

  let queue = [...discovery.urls];
  if (queue.length === 0) {
    queue = [url];
  }

  try {
    const page = await context.newPage();

    const emitScreenshot = async (pageUrl: string, pageTitle: string, index: number) => {
      try {
        const screenshot = await page.screenshot({ type: "jpeg", quality: 55 });
        onEvent?.("scrape_screenshot", {
          url: pageUrl,
          title: pageTitle,
          index,
          image: `data:image/jpeg;base64,${screenshot.toString("base64")}`,
        });
      } catch {
        // screenshot optional — continue scrape
      }
    };

    while (queue.length > 0 && pages.length < MAX_PAGES) {
      const currentUrl = queue.shift()!;
      if (visited.has(currentUrl)) continue;
      visited.add(currentUrl);

      log(`Navigating → ${currentUrl} (${pages.length + 1}/${MAX_PAGES})`);
      onEvent?.("scrape_status", { status: "navigating", url: currentUrl });

      try {
        await page.goto(currentUrl, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });
        await page.waitForTimeout(1200);

        const html = await page.content();
        const extracted = extractTextFromHtml(html);
        const title = (await page.title()) || extracted.title;

        await emitScreenshot(currentUrl, title, pages.length);

        if (extracted.text.length < 80) {
          log(`Skipped thin page: ${currentUrl}`);
          continue;
        }

        pages.push({
          url: currentUrl,
          title,
          text: extracted.text,
          meta_description: extracted.meta_description,
          headings: extracted.headings,
        });

        log(`Extracted ${extracted.text.length} chars from "${title}"`);
        onEvent?.("scrape_page", {
          url: currentUrl,
          title,
          char_count: extracted.text.length,
          headings: extracted.headings.slice(0, 8),
        });

        const links = await collectInternalLinks(page, url);
        crawledLinks.push(...links);
      } catch (err) {
        log(`Failed ${currentUrl}: ${err instanceof Error ? err.message : "error"}`);
        onEvent?.("scrape_error", {
          url: currentUrl,
          message: err instanceof Error ? err.message : "Navigation failed",
        });
      }
    }

    const allDiscovered = mergeDiscoveredUrls(discovery.urls, crawledLinks, url);
    const unscrapeed = allDiscovered.filter((u) => !visited.has(u));

    if (pages.length < MAX_PAGES && unscrapeed.length > 0) {
      log(`Crawling ${Math.min(unscrapeed.length, MAX_PAGES - pages.length)} additional internal pages`);
      queue = unscrapeed;

      while (queue.length > 0 && pages.length < MAX_PAGES) {
        const currentUrl = queue.shift()!;
        if (visited.has(currentUrl)) continue;
        visited.add(currentUrl);

        log(`Crawl → ${currentUrl}`);
        onEvent?.("scrape_status", { status: "navigating", url: currentUrl });

        try {
          await page.goto(currentUrl, {
            waitUntil: "domcontentloaded",
            timeout: 30000,
          });
          await page.waitForTimeout(1000);

          const html = await page.content();
          const extracted = extractTextFromHtml(html);
          const title = (await page.title()) || extracted.title;

          await emitScreenshot(currentUrl, title, pages.length);

          if (extracted.text.length < 80) continue;

          pages.push({
            url: currentUrl,
            title,
            text: extracted.text,
            meta_description: extracted.meta_description,
            headings: extracted.headings,
          });

          onEvent?.("scrape_page", {
            url: currentUrl,
            title,
            char_count: extracted.text.length,
            headings: extracted.headings.slice(0, 8),
          });
        } catch {
          // continue with next URL
        }
      }
    }

    const combined_text = pages
      .map(
        (p) =>
          `=== PAGE: ${p.title} (${p.url}) ===\n${p.meta_description ? `Meta: ${p.meta_description}\n` : ""}Headings: ${p.headings.join(" | ")}\n\n${p.text}`
      )
      .join("\n\n")
      .slice(0, MAX_COMBINED_TEXT);

    log(
      `Scrape complete — ${pages.length} pages scraped, ${allDiscovered.length} URLs discovered, ${combined_text.length} total chars`
    );

    return {
      root_url: url,
      pages,
      combined_text,
      scrape_log: [],
      sitemap_sources: discovery.sitemap_sources,
      urls_discovered: allDiscovered.length,
    };
  } finally {
    await browser.close();
    onEvent?.("scrape_status", { status: "complete", url });
  }
}
