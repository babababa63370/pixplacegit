import { Router, type IRouter } from "express";
import { cache } from "../utils/cache";
import { requireAdmin } from "./admin";

const router: IRouter = Router();

router.get("/admin/cache/stats", requireAdmin, (_req, res) => {
  res.json(cache.stats());
});

router.delete("/admin/cache", requireAdmin, (_req, res) => {
  const count = cache.clear();
  res.json({ cleared: count });
});

router.delete("/admin/cache/:prefix", requireAdmin, (req, res) => {
  const count = cache.deleteByPrefix(req.params.prefix + ":");
  res.json({ cleared: count, prefix: req.params.prefix });
});

export default router;
