import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { legalPagesTable } from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { requireAdmin } from "./admin";
import { cache } from "../utils/cache";

function invalidateLegal() {
  cache.deleteByPrefix("legal");
}

const router: IRouter = Router();

function slugify(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

router.get("/admin/legal/pages", requireAdmin, async (_req, res) => {
  try {
    const pages = await db
      .select()
      .from(legalPagesTable)
      .orderBy(asc(legalPagesTable.sortOrder), asc(legalPagesTable.createdAt));
    res.json(pages);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/legal/pages", requireAdmin, async (req, res) => {
  try {
    const { titleFr, titleEn, contentFr, contentEn, published, sortOrder } = req.body as {
      titleFr?: string;
      titleEn?: string;
      contentFr?: string;
      contentEn?: string;
      published?: boolean;
      sortOrder?: number;
    };

    if (!titleFr?.trim()) {
      res.status(400).json({ error: "Le titre français est requis" });
      return;
    }

    const slug = slugify(titleFr);

    const [existing] = await db
      .select({ id: legalPagesTable.id })
      .from(legalPagesTable)
      .where(eq(legalPagesTable.slug, slug))
      .limit(1);

    if (existing) {
      res.status(409).json({ error: "Un slug identique existe déjà" });
      return;
    }

    const [page] = await db
      .insert(legalPagesTable)
      .values({
        slug,
        titleFr: titleFr.trim(),
        titleEn: titleEn?.trim() ?? "",
        contentFr: contentFr ?? "",
        contentEn: contentEn ?? "",
        published: published ?? true,
        sortOrder: sortOrder ?? 0,
      })
      .returning();

    invalidateLegal();
    res.status(201).json(page);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/admin/legal/pages/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) { res.status(400).json({ error: "ID invalide" }); return; }

    const { titleFr, titleEn, contentFr, contentEn, published, sortOrder } = req.body as {
      titleFr?: string;
      titleEn?: string;
      contentFr?: string;
      contentEn?: string;
      published?: boolean;
      sortOrder?: number;
    };

    const updates: Partial<typeof legalPagesTable.$inferInsert> = { updatedAt: new Date() };
    if (titleFr !== undefined) { updates.titleFr = titleFr.trim(); updates.slug = slugify(titleFr); }
    if (titleEn !== undefined) updates.titleEn = titleEn.trim();
    if (contentFr !== undefined) updates.contentFr = contentFr;
    if (contentEn !== undefined) updates.contentEn = contentEn;
    if (published !== undefined) updates.published = published;
    if (sortOrder !== undefined) updates.sortOrder = sortOrder;

    const [page] = await db
      .update(legalPagesTable)
      .set(updates)
      .where(eq(legalPagesTable.id, id))
      .returning();

    if (!page) { res.status(404).json({ error: "Page introuvable" }); return; }
    invalidateLegal();
    res.json(page);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/admin/legal/pages/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) { res.status(400).json({ error: "ID invalide" }); return; }

    await db.delete(legalPagesTable).where(eq(legalPagesTable.id, id));
    invalidateLegal();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
