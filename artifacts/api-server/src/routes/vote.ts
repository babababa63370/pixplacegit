import { Router, type IRouter } from "express";
import { cache, TTL, KEYS } from "../utils/cache";
import { db } from "@workspace/db";
import { votesTable } from "@workspace/db";
import { desc, eq, sql } from "drizzle-orm";

const router: IRouter = Router();

const UPSTREAM_TIMEOUT_MS = 8000;

type SiteCheckResult = {
  id: number;
  name: string;
  voteUrl: string | null;
  available: boolean;
  hasVoted: boolean;
  nextVoteSeconds: number;
};

async function checkServeurPrive(token: string, ip: string, signal: AbortSignal): Promise<{ hasVoted: boolean; nextVoteSeconds: number }> {
  const upstream = await fetch(
    `https://serveur-prive.net/api/v1/servers/${token}/votes/${ip}`,
    { headers: { Accept: "application/json" }, signal },
  );

  if (upstream.status === 404) return { hasVoted: false, nextVoteSeconds: 0 };
  if (!upstream.ok) return { hasVoted: false, nextVoteSeconds: 0 };

  const raw = await upstream.json() as {
    success: boolean;
    data?: { next_vote_seconds?: number };
  };

  if (!raw.success || !raw.data) return { hasVoted: false, nextVoteSeconds: 0 };

  return {
    hasVoted: true,
    nextVoteSeconds: raw.data.next_vote_seconds ?? 0,
  };
}

function getIp(req: Parameters<Parameters<typeof router.get>[1]>[0]): string {
  const forwarded = req.headers["x-forwarded-for"];
  return (
    (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(",")[0].trim()) ??
    req.socket.remoteAddress ??
    "127.0.0.1"
  );
}

/* ── Sync API votes → DB (deduplicated by username+votedAt) ─ */
async function syncVotesFromApi(token: string, siteId: number, siteName: string): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const upstream = await fetch(
      `https://serveur-prive.net/api/v1/servers/${token}/votes`,
      { headers: { Accept: "application/json" }, signal: controller.signal },
    );
    if (!upstream.ok) return;
    const raw = await upstream.json() as {
      success: boolean;
      data?: Array<{ voted_at: number; username: string }>;
    };
    if (!raw.success || !raw.data) return;

    for (const entry of raw.data) {
      const votedAt = new Date(entry.voted_at * 1000);
      await db
        .insert(votesTable)
        .values({ username: entry.username, siteId, siteName, votedAt })
        .onConflictDoNothing()
        .catch(() => {});
    }
  } finally {
    clearTimeout(timeout);
  }
}

/* ── Webhook — serveur-prive.net POST quand quelqu'un vote ── */
router.post("/vote/webhook", async (req, res) => {
  const body = req.body as Record<string, unknown>;

  const username = typeof body.username === "string" ? body.username : null;
  const siteToken = typeof body.token === "string" ? body.token : null;

  if (!username) {
    res.status(400).json({ error: "missing username" });
    return;
  }

  const SPTOKEN = process.env.SPTOKEN ?? null;
  const SPTOKEN2 = process.env.SPTOKEN2 ?? null;
  const SPTOKEN3 = process.env.SPTOKEN3 ?? null;

  let siteId = 1;
  let siteName = "Site 1";
  if (siteToken && SPTOKEN2 && siteToken === SPTOKEN2) { siteId = 2; siteName = "Site 2"; }
  else if (siteToken && SPTOKEN3 && siteToken === SPTOKEN3) { siteId = 3; siteName = "Site 3"; }
  else if (siteToken && SPTOKEN && siteToken !== SPTOKEN) {
    res.status(403).json({ error: "invalid token" });
    return;
  }

  try {
    await db.insert(votesTable).values({
      username,
      siteId,
      siteName,
      votedAt: new Date(),
    });
    req.log?.info({ username, siteId }, "vote recorded via webhook");
    res.json({ ok: true });
  } catch (err) {
    req.log?.error({ err }, "failed to record vote");
    res.status(500).json({ error: "db error" });
  }
});

/* ── Legacy single-check endpoint (per-IP, not cached) ───── */
router.get("/vote/check", async (req, res) => {
  const token = process.env.SPTOKEN;
  if (!token) {
    res.status(500).json({ error: "SPTOKEN not configured" });
    return;
  }

  const ip = getIp(req);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const result = await checkServeurPrive(token, ip, controller.signal);
    res.json(result);
  } catch (err) {
    if ((err as Error)?.name === "AbortError") {
      req.log.warn({ ip }, "vote check timed out");
    } else {
      req.log.error({ err }, "vote check failed");
    }
    res.json({ hasVoted: false, nextVoteSeconds: 0 });
  } finally {
    clearTimeout(timeout);
  }
});

/* ── Multi-site check (per-IP, not cached) ───────────────── */
router.get("/vote/sites", async (req, res) => {
  const ip = getIp(req);

  const SITES = [
    {
      id: 1,
      name: "Site 1",
      voteUrl: "https://serveur-prive.net/minecraft/pixplace",
      token: process.env.SPTOKEN ?? null,
    },
    {
      id: 2,
      name: "Site 2",
      voteUrl: process.env.VOTE_SITE2_URL ?? null,
      token: process.env.SPTOKEN2 ?? null,
    },
    {
      id: 3,
      name: "Site 3",
      voteUrl: process.env.VOTE_SITE3_URL ?? null,
      token: process.env.SPTOKEN3 ?? null,
    },
  ];

  const results: SiteCheckResult[] = await Promise.all(
    SITES.map(async (site): Promise<SiteCheckResult> => {
      if (!site.token || !site.voteUrl) {
        return { id: site.id, name: site.name, voteUrl: site.voteUrl, available: false, hasVoted: false, nextVoteSeconds: 0 };
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

      try {
        const result = await checkServeurPrive(site.token, ip, controller.signal);
        return { id: site.id, name: site.name, voteUrl: site.voteUrl, available: true, ...result };
      } catch {
        return { id: site.id, name: site.name, voteUrl: site.voteUrl, available: true, hasVoted: false, nextVoteSeconds: 0 };
      } finally {
        clearTimeout(timeout);
      }
    }),
  );

  res.json(results);
});

/* ── Vote history — DB primary, API sync fallback ─────────── */
router.get("/vote/history", async (req, res) => {
  try {
    const token = process.env.SPTOKEN;

    const dbVotes = await db
      .select({ username: votesTable.username, votedAt: votesTable.votedAt })
      .from(votesTable)
      .orderBy(desc(votesTable.votedAt))
      .limit(50);

    if (dbVotes.length === 0 && token) {
      await syncVotesFromApi(token, 1, "Site 1").catch(() => {});
      const synced = await db
        .select({ username: votesTable.username, votedAt: votesTable.votedAt })
        .from(votesTable)
        .orderBy(desc(votesTable.votedAt))
        .limit(50);
      res.json({ votes: synced.map((v) => ({ username: v.username, votedAt: Math.floor(v.votedAt.getTime() / 1000) })) });
      return;
    }

    res.json({ votes: dbVotes.map((v) => ({ username: v.username, votedAt: Math.floor(v.votedAt.getTime() / 1000) })) });
  } catch (err) {
    req.log.error({ err }, "vote history failed");
    res.json({ votes: [] });
  }
});

/* ── Leaderboard — DB primary ─────────────────────────────── */
router.get("/vote/leaderboard", async (req, res) => {
  try {
    const result = await cache.getOrSet(KEYS.VOTE_LEADERBOARD, TTL.VOTE_LEADERBOARD, async () => {
      const rows = await db
        .select({
          username: votesTable.username,
          count: sql<number>`cast(count(*) as int)`,
        })
        .from(votesTable)
        .groupBy(votesTable.username)
        .orderBy(desc(sql`count(*)`))
        .limit(20);

      return { leaderboard: rows };
    });
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "leaderboard failed");
    res.json({ leaderboard: [] });
  }
});

/* ── Manual sync endpoint (admin use) ────────────────────── */
router.post("/vote/sync", async (req, res) => {
  const token = process.env.SPTOKEN;
  if (!token) {
    res.status(500).json({ error: "SPTOKEN not configured" });
    return;
  }
  try {
    await syncVotesFromApi(token, 1, "Site 1");
    const count = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(votesTable);
    res.json({ ok: true, totalVotes: count[0]?.count ?? 0 });
  } catch (err) {
    req.log.error({ err }, "sync failed");
    res.status(500).json({ error: "sync failed" });
  }
});

export default router;
