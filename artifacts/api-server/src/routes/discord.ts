import { Router, type IRouter } from "express";
import { cache, TTL, KEYS } from "../utils/cache";

const router: IRouter = Router();

const INVITE_CODE = "jzahCy8upd";
const DISCORD_URL = `https://discord.gg/${INVITE_CODE}`;

router.get("/discord/stats", async (req, res) => {
  try {
    const result = await cache.getOrSet(KEYS.DISCORD_STATS, TTL.DISCORD_STATS, async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch(
          `https://discord.com/api/v9/invites/${INVITE_CODE}?with_counts=true`,
          { headers: { Accept: "application/json" }, signal: controller.signal },
        );
        if (!resp.ok) return { online: null, total: null, inviteUrl: DISCORD_URL };
        const data = await resp.json() as {
          approximate_presence_count?: number;
          approximate_member_count?: number;
        };
        return {
          online: data.approximate_presence_count ?? null,
          total: data.approximate_member_count ?? null,
          inviteUrl: DISCORD_URL,
        };
      } finally {
        clearTimeout(timeout);
      }
    });
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "discord stats failed");
    res.json({ online: null, total: null, inviteUrl: DISCORD_URL });
  }
});

export default router;
