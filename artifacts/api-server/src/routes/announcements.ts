import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { announcementsTable } from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { requireAdmin } from "./admin";

const router: IRouter = Router();

router.get("/announcements", async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(announcementsTable)
      .where(eq(announcementsTable.active, true))
      .orderBy(asc(announcementsTable.sortOrder));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/admin/announcements", requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(announcementsTable)
      .orderBy(asc(announcementsTable.sortOrder));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/announcements", requireAdmin, async (req, res) => {
  const { textFr, textEn, active, sortOrder } = req.body as {
    textFr?: string; textEn?: string; active?: boolean; sortOrder?: number;
  };
  try {
    const [row] = await db
      .insert(announcementsTable)
      .values({ textFr: textFr ?? "", textEn: textEn ?? "", active: active ?? true, sortOrder: sortOrder ?? 0 })
      .returning();
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/admin/announcements/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const { textFr, textEn, active, sortOrder } = req.body as {
    textFr?: string; textEn?: string; active?: boolean; sortOrder?: number;
  };
  try {
    const [row] = await db
      .update(announcementsTable)
      .set({ textFr: textFr ?? "", textEn: textEn ?? "", active: active ?? true, sortOrder: sortOrder ?? 0 })
      .where(eq(announcementsTable.id, id))
      .returning();
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/admin/announcements/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.delete(announcementsTable).where(eq(announcementsTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
