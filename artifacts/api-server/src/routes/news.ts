import { Router, type IRouter } from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { db } from "@workspace/db";
import { newsTable } from "@workspace/db/schema";
import { eq, asc, desc } from "drizzle-orm";
import { requireAdmin } from "./admin";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "news");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Images only"));
  },
});

function slugify(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const router: IRouter = Router();

/* ── Public ── */
router.get("/news", async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(newsTable)
      .where(eq(newsTable.published, true))
      .orderBy(desc(newsTable.createdAt));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/news/:slug", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(newsTable)
      .where(eq(newsTable.slug, req.params.slug));
    if (!rows.length) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/* ── Admin ── */
router.get("/admin/news", requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(newsTable).orderBy(asc(newsTable.sortOrder), desc(newsTable.createdAt));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/news", requireAdmin, async (req, res) => {
  try {
    const { titleFr, titleEn, contentFr, contentEn, published, sortOrder } = req.body as {
      titleFr?: string; titleEn?: string;
      contentFr?: string; contentEn?: string;
      published?: boolean; sortOrder?: number;
    };
    const base = titleFr ?? titleEn ?? "news";
    let slug = slugify(base) || "news";
    const existing = await db.select({ slug: newsTable.slug }).from(newsTable).where(eq(newsTable.slug, slug));
    if (existing.length) slug = `${slug}-${Date.now()}`;
    const [row] = await db.insert(newsTable).values({
      slug,
      titleFr: titleFr ?? "",
      titleEn: titleEn ?? "",
      contentFr: contentFr ?? "",
      contentEn: contentEn ?? "",
      published: published ?? true,
      sortOrder: sortOrder ?? 0,
    }).returning();
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/admin/news/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { titleFr, titleEn, contentFr, contentEn, published, sortOrder } = req.body as {
      titleFr?: string; titleEn?: string;
      contentFr?: string; contentEn?: string;
      published?: boolean; sortOrder?: number;
    };
    const update: Record<string, unknown> = {};
    if (titleFr !== undefined) update.titleFr = titleFr;
    if (titleEn !== undefined) update.titleEn = titleEn;
    if (contentFr !== undefined) update.contentFr = contentFr;
    if (contentEn !== undefined) update.contentEn = contentEn;
    if (published !== undefined) update.published = published;
    if (sortOrder !== undefined) update.sortOrder = sortOrder;
    const [row] = await db.update(newsTable).set(update).where(eq(newsTable.id, id)).returning();
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/news/:id/image", requireAdmin, upload.single("image"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (!req.file) { res.status(400).json({ error: "No file" }); return; }
    const ext = req.file.mimetype === "image/png" ? "png" : req.file.mimetype === "image/gif" ? "gif" : "webp";
    const filename = `news-${id}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), req.file.buffer);
    const imagePath = `/uploads/news/${filename}`;
    const [row] = await db.update(newsTable).set({ imagePath }).where(eq(newsTable.id, id)).returning();
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/admin/news/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [row] = await db.select({ imagePath: newsTable.imagePath }).from(newsTable).where(eq(newsTable.id, id));
    if (row?.imagePath) {
      const abs = path.join(process.cwd(), row.imagePath.replace(/^\//, ""));
      if (fs.existsSync(abs)) fs.unlinkSync(abs);
    }
    await db.delete(newsTable).where(eq(newsTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
