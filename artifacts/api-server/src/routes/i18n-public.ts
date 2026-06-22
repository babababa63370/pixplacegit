import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { i18nOverridesTable, appSettingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { cache, TTL, KEYS } from "../utils/cache";

const router: IRouter = Router();

async function isDynamic(): Promise<boolean> {
  return cache.getOrSet(KEYS.I18N_STATUS, TTL.I18N, async () => {
    const [row] = await db
      .select()
      .from(appSettingsTable)
      .where(eq(appSettingsTable.key, "i18n_dynamic"))
      .limit(1);
    return row?.value === "true";
  });
}

router.get("/i18n/status", async (_req, res) => {
  try {
    const dynamic = await isDynamic();
    res.json({ dynamic });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/i18n/:lang", async (req, res) => {
  try {
    const lang = req.params.lang === "en" ? "en" : "fr";
    const dynamic = await isDynamic();
    if (!dynamic) {
      res.json({});
      return;
    }
    const map = await cache.getOrSet(KEYS.I18N_LANG(lang), TTL.I18N, async () => {
      const rows = await db
        .select({ key: i18nOverridesTable.key, value: i18nOverridesTable.value })
        .from(i18nOverridesTable)
        .where(eq(i18nOverridesTable.lang, lang));
      const result: Record<string, string> = {};
      for (const r of rows) result[r.key] = r.value;
      return result;
    });
    res.json(map);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
