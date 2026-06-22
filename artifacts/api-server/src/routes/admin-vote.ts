import { Router, type IRouter } from "express";
import { requireAdmin } from "./admin";

const router: IRouter = Router();

const UPSTREAM_TIMEOUT_MS = 8000;

type VoteEntry = { username: string; votedAt: number };

async function fetchVotes(token: string): Promise<VoteEntry[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://serveur-prive.net/api/v1/servers/${token}/votes`,
      { headers: { Accept: "application/json" }, signal: controller.signal },
    );
    if (!res.ok) return [];
    const raw = await res.json() as { success: boolean; data?: Array<{ voted_at: number; username: string }> };
    if (!raw.success || !raw.data) return [];
    return raw.data.map((e) => ({ username: e.username, votedAt: e.voted_at }));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

router.get("/admin/vote/stats", requireAdmin, async (_req, res) => {
  const token = process.env.SPTOKEN;
  if (!token) {
    res.json({ history: [], leaderboard: [], monthlyCount: 0 });
    return;
  }

  const votes = await fetchVotes(token);

  const now = Math.floor(Date.now() / 1000);
  const startOfMonth = Math.floor(new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime() / 1000);
  const monthlyCount = votes.filter((v) => v.votedAt >= startOfMonth).length;

  const counts: Record<string, number> = {};
  for (const v of votes) {
    counts[v.username] = (counts[v.username] ?? 0) + 1;
  }
  const leaderboard = Object.entries(counts)
    .map(([username, count]) => ({ username, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  const history = [...votes]
    .sort((a, b) => b.votedAt - a.votedAt)
    .slice(0, 50);

  res.json({ history, leaderboard, monthlyCount, total: votes.length, _now: now });
});

export default router;
