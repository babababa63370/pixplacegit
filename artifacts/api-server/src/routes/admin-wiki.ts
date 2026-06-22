import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { wikiArticlesTable, wikiCategoriesTable } from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { requireAdmin } from "./admin";
import { SEED_ARTICLES } from "./seed-data";
import { cache } from "../utils/cache";

const UNCATEGORIZED_SLUG = "uncategorized";

const DEFAULT_CATEGORIES = [
  { slug: "survival", name: "Survie",        nameFr: "Survie",        nameEn: "Survival",     iconColor: "#22c55e", sortOrder: 0 },
  { slug: "redstone", name: "Redstone",      nameFr: "Redstone",      nameEn: "Redstone",     iconColor: "#ef4444", sortOrder: 1 },
  { slug: "mods",     name: "Mods & Plugins",nameFr: "Mods & Plugins",nameEn: "Mods & Plugins",iconColor: "#a855f7", sortOrder: 2 },
  { slug: "rules",    name: "Règles",         nameFr: "Règles",        nameEn: "Rules",        iconColor: "#f59e0b", sortOrder: 3 },
];

async function ensureUncategorized() {
  const existing = await db
    .select({ id: wikiCategoriesTable.id })
    .from(wikiCategoriesTable)
    .where(eq(wikiCategoriesTable.slug, UNCATEGORIZED_SLUG))
    .limit(1);
  if (existing.length === 0) {
    await db.insert(wikiCategoriesTable).values({
      slug: UNCATEGORIZED_SLUG,
      name: "Non classé",
      nameFr: "Non classé",
      nameEn: "Uncategorized",
      iconColor: "#9ca3af",
      sortOrder: 9999,
    });
  }
}

async function ensureCategories() {
  const existing = await db.select({ id: wikiCategoriesTable.id }).from(wikiCategoriesTable).limit(1);
  if (existing.length === 0) {
    await db.insert(wikiCategoriesTable).values(DEFAULT_CATEGORIES);
  }
  await ensureUncategorized();
}

function invalidateWiki(slug?: string) {
  cache.deleteByPrefix("wiki");
}

const router: IRouter = Router();

/* ── Categories ── */
router.get("/admin/wiki/categories", requireAdmin, async (_req, res) => {
  try {
    await ensureCategories();
    const cats = await db.select().from(wikiCategoriesTable).orderBy(asc(wikiCategoriesTable.sortOrder));
    res.json(cats);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/wiki/categories", requireAdmin, async (req, res) => {
  try {
    const { nameFr, nameEn, iconColor } = req.body as { nameFr?: string; nameEn?: string; iconColor?: string };
    if (!nameFr?.trim()) {
      res.status(400).json({ error: "nameFr est requis" });
      return;
    }
    const slug = nameFr
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const existing = await db.select({ id: wikiCategoriesTable.id }).from(wikiCategoriesTable).where(eq(wikiCategoriesTable.slug, slug)).limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: "Une catégorie avec ce slug existe déjà" });
      return;
    }
    const maxOrder = await db.select({ sortOrder: wikiCategoriesTable.sortOrder }).from(wikiCategoriesTable).orderBy(asc(wikiCategoriesTable.sortOrder));
    const nextOrder = maxOrder.length > 0 ? (maxOrder[maxOrder.length - 1]?.sortOrder ?? 0) + 1 : 0;
    const rows = await db.insert(wikiCategoriesTable).values({
      slug,
      name: nameFr.trim(),
      nameFr: nameFr.trim(),
      nameEn: (nameEn ?? nameFr).trim(),
      iconColor: iconColor ?? "#6b7280",
      sortOrder: nextOrder,
    }).returning();
    cache.deleteByPrefix("wiki");
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/admin/wiki/categories/:slug", requireAdmin, async (req, res) => {
  try {
    const { slug } = req.params;
    const { nameFr, nameEn, iconColor } = req.body as { nameFr?: string; nameEn?: string; iconColor?: string };
    const update: Record<string, string> = {};
    if (nameFr !== undefined) { update.nameFr = nameFr; update.name = nameFr; }
    if (nameEn !== undefined) update.nameEn = nameEn;
    if (iconColor !== undefined) update.iconColor = iconColor;
    const rows = await db
      .update(wikiCategoriesTable)
      .set(update)
      .where(eq(wikiCategoriesTable.slug, slug))
      .returning();
    cache.deleteByPrefix("wiki");
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/admin/wiki/categories/:slug", requireAdmin, async (req, res) => {
  try {
    const { slug } = req.params;
    if (slug === UNCATEGORIZED_SLUG) {
      res.status(403).json({ error: "La catégorie « Non classé » ne peut pas être supprimée." });
      return;
    }
    await ensureUncategorized();
    await db
      .update(wikiArticlesTable)
      .set({ category: UNCATEGORIZED_SLUG })
      .where(eq(wikiArticlesTable.category, slug));
    await db.delete(wikiCategoriesTable).where(eq(wikiCategoriesTable.slug, slug));
    cache.deleteByPrefix("wiki");
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/* Public endpoint (no auth needed) */
router.get("/wiki/categories", async (_req, res) => {
  try {
    await ensureCategories();
    const cats = await db.select().from(wikiCategoriesTable).orderBy(asc(wikiCategoriesTable.sortOrder));
    res.json(cats);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/wiki/seed", requireAdmin, async (_req, res) => {
  try {
    const existing = await db.select({ id: wikiArticlesTable.id }).from(wikiArticlesTable).limit(1);
    if (existing.length > 0) {
      res.json({ message: "Already seeded", count: 0 });
      return;
    }
    await db.insert(wikiArticlesTable).values(SEED_ARTICLES);
    res.json({ message: "Seeded", count: SEED_ARTICLES.length });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/admin/wiki/articles", requireAdmin, async (_req, res) => {
  try {
    const articles = await db
      .select()
      .from(wikiArticlesTable)
      .orderBy(asc(wikiArticlesTable.category), asc(wikiArticlesTable.sortOrder));

    if (!articles.length) {
      await db.insert(wikiArticlesTable).values(SEED_ARTICLES);
      const seeded = await db.select().from(wikiArticlesTable).orderBy(asc(wikiArticlesTable.category), asc(wikiArticlesTable.sortOrder));
      res.json(seeded);
      return;
    }
    res.json(articles);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/wiki/articles", requireAdmin, async (req, res) => {
  try {
    const body = req.body as {
      slug: string; category: string;
      titleFr: string; titleEn: string;
      excerptFr?: string; excerptEn?: string;
      contentFr?: string; contentEn?: string;
      readTime?: string; sortOrder?: number;
    };
    const rows = await db.insert(wikiArticlesTable).values({
      slug: body.slug,
      category: body.category,
      titleFr: body.titleFr,
      titleEn: body.titleEn,
      excerptFr: body.excerptFr ?? "",
      excerptEn: body.excerptEn ?? "",
      contentFr: body.contentFr ?? "",
      contentEn: body.contentEn ?? "",
      readTime: body.readTime ?? "5 min",
      sortOrder: body.sortOrder ?? 0,
    }).returning();
    invalidateWiki();
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/admin/wiki/articles/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = req.body as Partial<{
      slug: string; category: string;
      titleFr: string; titleEn: string;
      excerptFr: string; excerptEn: string;
      contentFr: string; contentEn: string;
      readTime: string; sortOrder: number;
    }>;
    const rows = await db
      .update(wikiArticlesTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(wikiArticlesTable.id, id))
      .returning();
    invalidateWiki();
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/admin/wiki/articles/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(wikiArticlesTable).where(eq(wikiArticlesTable.id, id));
    invalidateWiki();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
