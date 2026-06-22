import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { wikiArticlesTable } from "@workspace/db/schema";
import { asc, eq } from "drizzle-orm";
import { SEED_ARTICLES } from "./seed-data";
import { cache, TTL, KEYS } from "../utils/cache";

const router: IRouter = Router();

router.get("/wiki/articles", async (_req, res) => {
  try {
    const articles = await cache.getOrSet(KEYS.WIKI_LIST, TTL.WIKI, async () => {
      let rows = await db
        .select()
        .from(wikiArticlesTable)
        .orderBy(asc(wikiArticlesTable.category), asc(wikiArticlesTable.sortOrder));

      if (!rows.length) {
        await db.insert(wikiArticlesTable).values(SEED_ARTICLES);
        rows = await db.select().from(wikiArticlesTable).orderBy(asc(wikiArticlesTable.category), asc(wikiArticlesTable.sortOrder));
      }
      return rows;
    });
    res.json(articles);
  } catch {
    res.status(500).json({ error: "DB error" });
  }
});

router.get("/wiki/articles/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    const article = await cache.getOrSet(KEYS.WIKI_ARTICLE(slug), TTL.WIKI, async () => {
      const rows = await db
        .select()
        .from(wikiArticlesTable)
        .where(eq(wikiArticlesTable.slug, slug))
        .limit(1);
      return rows[0] ?? null;
    });

    if (!article) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(article);
  } catch {
    res.status(500).json({ error: "DB error" });
  }
});

export default router;
