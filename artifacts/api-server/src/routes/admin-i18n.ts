import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { i18nOverridesTable, appSettingsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAdmin } from "./admin";
import { cache } from "../utils/cache";

function invalidateI18n() {
  cache.deleteByPrefix("i18n");
}

const router: IRouter = Router();

async function isDynamic(): Promise<boolean> {
  const [row] = await db
    .select()
    .from(appSettingsTable)
    .where(eq(appSettingsTable.key, "i18n_dynamic"))
    .limit(1);
  return row?.value === "true";
}

router.get("/admin/i18n", requireAdmin, async (_req, res) => {
  try {
    const dynamic = await isDynamic();
    const rows = await db.select().from(i18nOverridesTable);
    const overrides: { fr: Record<string, string>; en: Record<string, string> } = { fr: {}, en: {} };
    for (const r of rows) {
      if (r.lang === "fr") overrides.fr[r.key] = r.value;
      else if (r.lang === "en") overrides.en[r.key] = r.value;
    }
    res.json({ dynamic, overrides });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/admin/i18n/settings", requireAdmin, async (req, res) => {
  try {
    const { dynamic } = req.body as { dynamic: boolean };
    await db
      .insert(appSettingsTable)
      .values({ key: "i18n_dynamic", value: dynamic ? "true" : "false", updatedAt: new Date() })
      .onConflictDoUpdate({ target: appSettingsTable.key, set: { value: dynamic ? "true" : "false", updatedAt: new Date() } });
    invalidateI18n();
    res.json({ dynamic });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/admin/i18n/overrides", requireAdmin, async (req, res) => {
  try {
    const body = req.body as { fr?: Record<string, string>; en?: Record<string, string> };
    const entries: { key: string; lang: string; value: string }[] = [];
    for (const [key, value] of Object.entries(body.fr ?? {})) entries.push({ key, lang: "fr", value });
    for (const [key, value] of Object.entries(body.en ?? {})) entries.push({ key, lang: "en", value });

    for (const entry of entries) {
      if (entry.value === "") {
        await db
          .delete(i18nOverridesTable)
          .where(and(eq(i18nOverridesTable.key, entry.key), eq(i18nOverridesTable.lang, entry.lang)));
      } else {
        await db
          .insert(i18nOverridesTable)
          .values({ key: entry.key, lang: entry.lang, value: entry.value, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: [i18nOverridesTable.key, i18nOverridesTable.lang],
            set: { value: entry.value, updatedAt: new Date() },
          });
      }
    }
    invalidateI18n();
    res.json({ saved: entries.length });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/admin/i18n/overrides", requireAdmin, async (_req, res) => {
  try {
    await db.delete(i18nOverridesTable);
    invalidateI18n();
    res.json({ reset: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
