import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { wikiArticlesTable } from "@workspace/db/schema";
import { requireAdmin } from "./admin";

const router: IRouter = Router();

router.get("/admin/db/export", requireAdmin, async (_req, res) => {
  try {
    const wikiArticles = await db.select().from(wikiArticlesTable);
    const backup = {
      exportedAt: new Date().toISOString(),
      version: 1,
      tables: { wikiArticles },
    };
    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="pixplace-backup-${new Date().toISOString().split("T")[0]}.json"`,
    );
    res.json(backup);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/db/import", requireAdmin, async (req, res) => {
  try {
    const body = req.body as {
      version?: number;
      tables?: { wikiArticles?: typeof wikiArticlesTable.$inferSelect[] };
    };

    if (!body?.tables) {
      res.status(400).json({ error: "Invalid backup format" });
      return;
    }

    const results: Record<string, number> = {};

    if (Array.isArray(body.tables.wikiArticles) && body.tables.wikiArticles.length > 0) {
      await db.delete(wikiArticlesTable);
      const rows = body.tables.wikiArticles.map((a) => ({
        slug: a.slug,
        category: a.category,
        titleFr: a.titleFr,
        titleEn: a.titleEn,
        excerptFr: a.excerptFr,
        excerptEn: a.excerptEn,
        contentFr: a.contentFr,
        contentEn: a.contentEn,
        readTime: a.readTime,
        sortOrder: a.sortOrder,
      }));
      await db.insert(wikiArticlesTable).values(rows);
      results.wikiArticles = rows.length;
    }

    res.json({ ok: true, imported: results });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
