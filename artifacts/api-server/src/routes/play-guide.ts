import { Router, type IRouter } from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { db } from "@workspace/db";
import { playGuideStepsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "./admin";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "play-guide");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Images only"));
  },
});

const DEFAULT_STEPS = [
  {
    step: 1,
    titleFr: "Rejoindre le serveur",
    titleEn: "Join the server",
    descriptionFr: "Copie l'adresse IP et colle-la dans Minecraft → Multijoueur → Ajouter un serveur.",
    descriptionEn: "Copy the IP address and paste it in Minecraft → Multiplayer → Add Server.",
    serverIp: "play.pixplace.net",
  },
  {
    step: 2,
    titleFr: "Créer ton compte",
    titleEn: "Create your account",
    descriptionFr: "Au premier lancement, suis les instructions à l'écran pour créer ton compte.",
    descriptionEn: "On first launch, follow the on-screen instructions to create your account.",
    serverIp: null,
  },
  {
    step: 3,
    titleFr: "Choisir un mode",
    titleEn: "Choose a game mode",
    descriptionFr: "Explore les différents modes de jeu disponibles sur le serveur.",
    descriptionEn: "Explore the different game modes available on the server.",
    serverIp: null,
  },
  {
    step: 4,
    titleFr: "Rejoindre la communauté",
    titleEn: "Join the community",
    descriptionFr: "Rejoins notre Discord pour rester informé et échanger avec les autres joueurs.",
    descriptionEn: "Join our Discord to stay informed and connect with other players.",
    serverIp: null,
  },
];

async function ensureSteps() {
  const existing = await db.select({ step: playGuideStepsTable.step }).from(playGuideStepsTable);
  const existingSteps = new Set(existing.map((r) => r.step));
  const toInsert = DEFAULT_STEPS.filter((s) => !existingSteps.has(s.step));
  if (toInsert.length > 0) {
    await db.insert(playGuideStepsTable).values(
      toInsert.map((s) => ({
        step: s.step,
        titleFr: s.titleFr,
        titleEn: s.titleEn,
        descriptionFr: s.descriptionFr,
        descriptionEn: s.descriptionEn,
        serverIp: s.serverIp,
        imagePath: null,
      }))
    );
  }
}

const router: IRouter = Router();

router.get("/play-guide", async (_req, res) => {
  try {
    await ensureSteps();
    const steps = await db
      .select()
      .from(playGuideStepsTable)
      .orderBy(playGuideStepsTable.step);
    res.json(steps);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/admin/play-guide/steps/:step", requireAdmin, async (req, res) => {
  const step = parseInt(req.params.step);
  if (step < 1 || step > 4) { res.status(400).json({ error: "Step must be 1–4" }); return; }
  try {
    await ensureSteps();
    const body = req.body as {
      titleFr?: string; titleEn?: string;
      descriptionFr?: string; descriptionEn?: string;
      serverIp?: string; link?: string;
    };
    await db
      .update(playGuideStepsTable)
      .set({
        titleFr: body.titleFr ?? "",
        titleEn: body.titleEn ?? "",
        descriptionFr: body.descriptionFr ?? "",
        descriptionEn: body.descriptionEn ?? "",
        serverIp: body.serverIp ?? null,
        link: body.link ?? null,
        updatedAt: new Date(),
      })
      .where(eq(playGuideStepsTable.step, step));
    const [updated] = await db.select().from(playGuideStepsTable).where(eq(playGuideStepsTable.step, step));
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/admin/play-guide/steps/:step/image", requireAdmin, upload.single("image"), async (req, res) => {
  const step = parseInt(req.params.step);
  if (step < 1 || step > 4) { res.status(400).json({ error: "Step must be 1–4" }); return; }
  if (!req.file) { res.status(400).json({ error: "No file uploaded" }); return; }
  try {
    const filename = `step-${step}.webp`;
    const destPath = path.join(UPLOAD_DIR, filename);
    fs.writeFileSync(destPath, req.file.buffer);
    const imagePath = `/uploads/play-guide/${filename}`;
    await db
      .update(playGuideStepsTable)
      .set({ imagePath, updatedAt: new Date() })
      .where(eq(playGuideStepsTable.step, step));
    res.json({ imagePath });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/admin/play-guide/steps/:step/image", requireAdmin, async (req, res) => {
  const step = parseInt(req.params.step);
  if (step < 1 || step > 4) { res.status(400).json({ error: "Step must be 1–4" }); return; }
  try {
    const filePath = path.join(UPLOAD_DIR, `step-${step}.webp`);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await db
      .update(playGuideStepsTable)
      .set({ imagePath: null, updatedAt: new Date() })
      .where(eq(playGuideStepsTable.step, step));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
