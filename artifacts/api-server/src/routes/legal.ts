import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { legalPagesTable } from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { cache, TTL, KEYS } from "../utils/cache";

const router: IRouter = Router();

router.get("/legal/pages", async (_req, res) => {
  try {
    const pages = await cache.getOrSet(KEYS.LEGAL_LIST, TTL.LEGAL, async () => {
      return db
        .select({
          id: legalPagesTable.id,
          slug: legalPagesTable.slug,
          titleFr: legalPagesTable.titleFr,
          titleEn: legalPagesTable.titleEn,
          sortOrder: legalPagesTable.sortOrder,
        })
        .from(legalPagesTable)
        .where(eq(legalPagesTable.published, true))
        .orderBy(asc(legalPagesTable.sortOrder), asc(legalPagesTable.createdAt));
    });
    res.json(pages);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/legal/pages/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    const page = await cache.getOrSet(KEYS.LEGAL_PAGE(slug), TTL.LEGAL, async () => {
      const [row] = await db
        .select()
        .from(legalPagesTable)
        .where(eq(legalPagesTable.slug, slug))
        .limit(1);
      return row ?? null;
    });

    if (!page || !page.published) {
      res.status(404).json({ error: "Page introuvable" });
      return;
    }
    res.json(page);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
