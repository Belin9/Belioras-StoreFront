/* Vite plugin: static page heads, sitemap.xml and robots.txt */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  catalogSeo,
  homeSeo,
  isPrivatePath,
  PRIVATE_PREFIXES,
  productSeo,
  STATIC_PAGES,
  titleCase,
} from "../../src/seo/seo.js";
import { escapeHtml, SEO_BLOCK, seoBlock } from "../../src/seo/renderTags.js";

/**
 * The shop is a single-page app: every address used to be served the same
 * index.html, so a link shared on WhatsApp or Facebook (which never run
 * JavaScript) previewed every product as the home page.
 *
 * At build this writes one HTML file per public page — home, fixed pages,
 * every menu page and every live product — each with its own title,
 * description, canonical, preview image and structured data. The app then
 * boots on top exactly as before. It also writes sitemap.xml and robots.txt,
 * and `app.html`, the neutral shell every other address falls back to
 * (see scripts/netlify/vitePluginRedirects.js).
 *
 * Products, the menu and the settings are read from the live API at build
 * time (API_ORIGIN), so the sitemap lists the shop's real pieces. If the API
 * can't be reached the build writes no product pages rather than the demo
 * ones in src/data, and the menu and settings fall back to those files.
 * Products added after the build are covered at request time: the edge
 * function netlify/edge-functions/product-preview.js refills a product
 * page's tags from the live API, so a shared link always shows that piece.
 */

const LIVE_TIMEOUT_MS = 10000;

/** One storefront read from the live API, or null when it can't be had. */
async function live(apiOrigin, resource) {
  if (!apiOrigin) return null;
  try {
    const res = await fetch(`${apiOrigin.replace(/\/+$/, "")}/api/v1/storefront/${resource}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(LIVE_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.data ?? body;
  } catch {
    return null;
  }
}

/** What the pages are built from: live where possible. */
async function loadData(root, apiOrigin) {
  const [products, navigation, settings] = await Promise.all([
    live(apiOrigin, "products"),
    live(apiOrigin, "navigation"),
    live(apiOrigin, "settings"),
  ]);
  if (!Array.isArray(products)) console.warn("belioras-seo: live products unavailable; writing no product pages.");
  return {
    products: Array.isArray(products) ? products : [],
    navigation: Array.isArray(navigation?.items) ? navigation.items : readJson(root, "navigation.json").items,
    settings: settings && typeof settings === "object" ? settings : readJson(root, "settings.json"),
    categories: readJson(root, "categories.json"),
  };
}

/** Netlify sets URL to the site's primary address; SITE_URL overrides it. */
function siteUrl() {
  return (process.env.SITE_URL || process.env.URL || "https://belioras.netlify.app").replace(/\/+$/, "");
}

const escapeXml = (s) => escapeHtml(s).replace(/'/g, "&apos;");

function readJson(root, file) {
  return JSON.parse(fs.readFileSync(path.join(root, "src/data", file), "utf8"));
}

/** Every public page the build knows about, as { path, meta, lastmod?, images? }. */
function collectPages(site, { products, navigation, settings, categories }) {

  const pages = [{ path: "/", meta: homeSeo(site, settings) }];

  for (const [pagePath, meta] of Object.entries(STATIC_PAGES)) {
    if (pagePath !== "/") pages.push({ path: pagePath, meta: { ...meta, path: pagePath } });
  }

  // Menu pages: a root or link resolves only when it says what it shows
  // (the same rule as the catalogue page, services/catalog/catalogApi.js).
  const seen = new Set(pages.map((p) => p.path));
  const addCatalog = (url, label, trail) => {
    if (!url || seen.has(url) || isPrivatePath(url)) return;
    seen.add(url);
    pages.push({ path: url, meta: catalogSeo(site, { path: url, label, trail }) });
  };
  for (const item of navigation) {
    const rootStep = { label: item.label, url: item.url };
    if (item.target) addCatalog(item.url, item.label, [rootStep]);
    for (const section of item.sections ?? []) {
      for (const leaf of section.items ?? []) {
        if (leaf.target) addCatalog(leaf.url, leaf.label, [rootStep, { label: leaf.label, url: leaf.url }]);
      }
    }
  }

  // Products: live ones only, as the storefront shows them.
  for (const product of products) {
    if ((product.status ?? "active") !== "active" || !product.slug) continue;
    const colorways = product.colorways ?? [];
    const images = [...(product.images ?? []), ...colorways.flatMap((w) => w.images ?? [])];
    const available = colorways.length
      ? colorways.reduce((sum, w) => sum + Object.values(w.stock ?? {}).reduce((a, n) => a + (Number(n) || 0), 0), 0)
      : Number(product.stock) || 0;
    const category = categories.find((c) => c.id === product.collectionId);
    const meta = productSeo(site, product, {
      images,
      available,
      category: product.collectionId
        ? { label: category?.name ?? titleCase(product.collectionId), url: `/${product.collectionId}` }
        : null,
      rating: Number(product.rating) || 0,
      reviewCount: Number(product.reviewCount) || 0,
    });
    pages.push({
      path: meta.path,
      meta,
      lastmod: product.updatedAt ?? product.createdAt,
      images: [...new Set(images)].slice(0, 10),
    });
  }

  return pages;
}

function sitemapXml(pages, site) {
  const urls = pages.map((page) => {
    const loc = `${site}${page.path === "/" ? "/" : page.path}`;
    const lastmod = page.lastmod ? `\n    <lastmod>${String(page.lastmod).slice(0, 10)}</lastmod>` : "";
    const images = (page.images ?? [])
      .map((src) => `\n    <image:image><image:loc>${escapeXml(src.startsWith("http") ? src : site + src)}</image:loc></image:image>`)
      .join("");
    return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod}${images}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`;
}

function robotsTxt(site) {
  return `User-agent: *
Allow: /
${PRIVATE_PREFIXES.map((p) => `Disallow: ${p}`).join("\n")}

Sitemap: ${site}/sitemap.xml
`;
}

/** /product/x → product/x.html, which Netlify serves at /product/x without a trailing-slash redirect. */
function fileFor(pagePath) {
  return pagePath === "/" ? "index.html" : `${pagePath.replace(/^\/+/, "")}.html`;
}

export default function seoPlugin(apiOrigin) {
  let root = process.cwd();
  let outDir = "dist";
  let building = false;

  return {
    name: "belioras-seo",

    configResolved(config) {
      root = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
      // Vite also calls closeBundle when a dev server shuts down; only a real
      // build should write the pages.
      building = config.command === "build";
    },

    // The shell: site defaults, no canonical. Pages without their own file
    // (signed-in areas, new menu pages added since the last build) get this.
    transformIndexHtml(html) {
      return html.replace(/<!--seo-->/, () => seoBlock({}, siteUrl()));
    },

    // So /sitemap.xml and /robots.txt can be checked with `npm run dev`.
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const site = `http://${req.headers.host}`;
        if (req.url === "/sitemap.xml") {
          res.setHeader("Content-Type", "application/xml; charset=utf-8");
          return res.end(sitemapXml(collectPages(site, await loadData(root, apiOrigin)), site));
        }
        if (req.url === "/robots.txt") {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          return res.end(robotsTxt(site));
        }
        return next();
      });
    },

    async closeBundle() {
      if (!building) return;
      const shellPath = path.join(outDir, "index.html");
      if (!fs.existsSync(shellPath)) return;
      const shell = fs.readFileSync(shellPath, "utf8");
      const block = SEO_BLOCK;
      if (!block.test(shell)) throw new Error("belioras-seo: the <!--seo--> marker is missing from index.html");

      const site = siteUrl();
      const pages = collectPages(site, await loadData(root, apiOrigin));

      fs.writeFileSync(path.join(outDir, "app.html"), shell);
      for (const page of pages) {
        const file = path.join(outDir, fileFor(page.path));
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, shell.replace(block, () => seoBlock(page.meta, site)));
      }
      fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemapXml(pages, site));
      fs.writeFileSync(path.join(outDir, "robots.txt"), robotsTxt(site));

      console.log(`belioras-seo: ${pages.length} pages, sitemap.xml and robots.txt for ${site}`);
    },
  };
}
