const SKIP_PATH_PATTERNS = [
  /\/wp-admin/i,
  /\/login/i,
  /\/signin/i,
  /\/signup/i,
  /\/register/i,
  /\/cart/i,
  /\/checkout/i,
  /\/account/i,
  /\/privacy-policy/i,
  /\/terms/i,
  /\.(pdf|jpg|jpeg|png|gif|zip|xml|json)$/i,
];

const PRIORITY_SEGMENTS = [
  "pricing",
  "plans",
  "courses",
  "product",
  "products",
  "features",
  "about",
  "services",
  "solutions",
  "platform",
  "program",
  "exam",
  "admission",
  "contact",
];

function sameSite(url: string, root: URL): boolean {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "") === root.hostname.replace(/^www\./, "");
  } catch {
    return false;
  }
}

function normalizePageUrl(href: string, base: string): string | null {
  try {
    const u = new URL(href, base);
    if (!["http:", "https:"].includes(u.protocol)) return null;
    u.hash = "";
    if (u.pathname !== "/" && u.pathname.endsWith("/")) {
      u.pathname = u.pathname.slice(0, -1);
    }
    return u.toString();
  } catch {
    return null;
  }
}

function shouldSkipUrl(url: string): boolean {
  return SKIP_PATH_PATTERNS.some((p) => p.test(url));
}

function priorityScore(url: string): number {
  const lower = url.toLowerCase();
  const idx = PRIORITY_SEGMENTS.findIndex((seg) => lower.includes(`/${seg}`));
  if (idx === -1) return 50;
  return idx;
}

function extractLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) =>
    m[1].trim().replace(/&amp;/g, "&")
  );
}

function isSitemapIndex(xml: string): boolean {
  return /<sitemapindex/i.test(xml);
}

async function fetchText(url: string, timeoutMs = 15000): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AshgitaBot/1.0; +https://ashgita.com)",
        Accept: "application/xml,text/xml,text/plain,*/*",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return res.text();
  } catch {
    return null;
  }
}

async function parseSitemapDocument(
  sitemapUrl: string,
  root: URL,
  depth = 0
): Promise<string[]> {
  if (depth > 3) return [];

  const xml = await fetchText(sitemapUrl);
  if (!xml) return [];

  const locs = extractLocs(xml);
  if (locs.length === 0) return [];

  if (isSitemapIndex(xml)) {
    const nested: string[] = [];
    for (const loc of locs.slice(0, 20)) {
      if (!sameSite(loc, root)) continue;
      nested.push(...(await parseSitemapDocument(loc, root, depth + 1)));
    }
    return nested;
  }

  return locs.filter((loc) => sameSite(loc, root) && !shouldSkipUrl(loc));
}

async function discoverFromRobots(origin: string): Promise<string[]> {
  const robots = await fetchText(`${origin}/robots.txt`);
  if (!robots) return [];

  const sitemapUrls = [...robots.matchAll(/^Sitemap:\s*(.+)$/gim)].map((m) =>
    m[1].trim()
  );

  const root = new URL(origin);
  const pages: string[] = [];
  for (const sitemapUrl of sitemapUrls.slice(0, 5)) {
    pages.push(...(await parseSitemapDocument(sitemapUrl, root)));
  }
  return pages;
}

export interface SitemapDiscoveryResult {
  urls: string[];
  sitemap_found: boolean;
  sitemap_sources: string[];
}

export async function discoverSiteUrls(rootUrl: string): Promise<SitemapDiscoveryResult> {
  const root = new URL(rootUrl);
  const origin = root.origin;

  const sitemapCandidates = [
    `${origin}/sitemap.xml`,
    `${origin}/sitemap_index.xml`,
    `${origin}/sitemap-index.xml`,
    `${origin}/sitemap/sitemap.xml`,
  ];

  const sitemap_sources: string[] = [];
  const allUrls = new Set<string>();

  for (const candidate of sitemapCandidates) {
    const xml = await fetchText(candidate);
    if (!xml || !/<urlset|<sitemapindex/i.test(xml)) continue;

    sitemap_sources.push(candidate);
    for (const url of await parseSitemapDocument(candidate, root)) {
      allUrls.add(url);
    }
    if (allUrls.size > 0) break;
  }

  if (allUrls.size === 0) {
    const fromRobots = await discoverFromRobots(origin);
    if (fromRobots.length > 0) {
      sitemap_sources.push(`${origin}/robots.txt`);
      fromRobots.forEach((u) => allUrls.add(u));
    }
  }

  const normalizedRoot = normalizePageUrl(rootUrl, rootUrl);
  if (normalizedRoot) allUrls.add(normalizedRoot);

  const sorted = [...allUrls]
    .filter((u) => !shouldSkipUrl(u))
    .sort((a, b) => priorityScore(a) - priorityScore(b));

  return {
    urls: sorted,
    sitemap_found: sitemap_sources.length > 0,
    sitemap_sources,
  };
}

export function mergeDiscoveredUrls(
  sitemapUrls: string[],
  crawledLinks: string[],
  rootUrl: string
): string[] {
  const root = new URL(rootUrl);
  const seen = new Set<string>();
  const merged: string[] = [];

  const add = (href: string) => {
    const normalized = normalizePageUrl(href, rootUrl);
    if (!normalized || !sameSite(normalized, root) || shouldSkipUrl(normalized)) return;
    if (seen.has(normalized)) return;
    seen.add(normalized);
    merged.push(normalized);
  };

  for (const u of sitemapUrls) add(u);
  for (const u of crawledLinks) add(u);

  return merged.sort((a, b) => priorityScore(a) - priorityScore(b));
}

export { normalizePageUrl, shouldSkipUrl, sameSite };
