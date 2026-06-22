import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { wikiArticlesTable } from "@workspace/db/schema";
import { newsTable } from "@workspace/db/schema";
import { legalPagesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const SITE_URL = "https://pixplace.net";

function xmlEscape(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function urlEntry(
  loc: string,
  lastmod?: string,
  changefreq?: string,
  priority?: string,
): string {
  const parts = [
    "  <url>",
    `    <loc>${xmlEscape(SITE_URL + loc)}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : "",
    changefreq ? `    <changefreq>${changefreq}</changefreq>` : "",
    priority ? `    <priority>${priority}</priority>` : "",
    "  </url>",
  ].filter(Boolean);
  return parts.join("\n");
}

router.get("/sitemap.xml", async (_req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const [wikiArticles, newsItems, legalPages] = await Promise.all([
      db
        .select({ slug: wikiArticlesTable.slug, updatedAt: wikiArticlesTable.updatedAt })
        .from(wikiArticlesTable),
      db
        .select({ slug: newsTable.slug, createdAt: newsTable.createdAt })
        .from(newsTable)
        .where(eq(newsTable.published, true)),
      db
        .select({ slug: legalPagesTable.slug, updatedAt: legalPagesTable.updatedAt })
        .from(legalPagesTable)
        .where(eq(legalPagesTable.published, true)),
    ]);

    const staticEntries = [
      urlEntry("/", today, "weekly", "1.0"),
      urlEntry("/wiki", today, "weekly", "0.8"),
      urlEntry("/vote", today, "daily", "0.8"),
      urlEntry("/news", today, "daily", "0.7"),
    ];

    const wikiEntries = wikiArticles.map((a) =>
      urlEntry(
        `/wiki/${a.slug}`,
        a.updatedAt.toISOString().slice(0, 10),
        "monthly",
        "0.6",
      ),
    );

    const newsEntries = newsItems.map((n) =>
      urlEntry(
        `/news/${n.slug}`,
        n.createdAt.toISOString().slice(0, 10),
        "monthly",
        "0.6",
      ),
    );

    const legalEntries = legalPages.map((l) =>
      urlEntry(
        `/legal/${l.slug}`,
        l.updatedAt.toISOString().slice(0, 10),
        "yearly",
        "0.3",
      ),
    );

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...staticEntries,
      ...wikiEntries,
      ...newsEntries,
      ...legalEntries,
      "</urlset>",
    ].join("\n");

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(xml);
  } catch {
    res.status(500).send("Error generating sitemap");
  }
});

export default router;
