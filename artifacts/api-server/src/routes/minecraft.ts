import { Router, type IRouter } from "express";
import { cache, TTL, KEYS } from "../utils/cache";

const router: IRouter = Router();

const SERVER_HOST = "play.pixplace.net";

router.get("/minecraft/status", async (req, res) => {
  try {
    const result = await cache.getOrSet(KEYS.MINECRAFT_STATUS, TTL.MINECRAFT_STATUS, async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch(
          `https://api.mcsrvstat.us/3/${SERVER_HOST}`,
          { headers: { Accept: "application/json" }, signal: controller.signal },
        );
        if (!resp.ok) return { online: false, players: null, max: null };
        const data = await resp.json() as {
          online?: boolean;
          players?: { online?: number; max?: number };
        };
        return {
          online: data.online ?? false,
          players: data.players?.online ?? null,
          max: data.players?.max ?? null,
        };
      } finally {
        clearTimeout(timeout);
      }
    });
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "minecraft status failed");
    res.json({ online: false, players: null, max: null });
  }
});

export default router;
