import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";

export const playGuideStepsTable = pgTable("play_guide_steps", {
  step: integer("step").primaryKey(),
  titleFr: text("title_fr").notNull().default(""),
  titleEn: text("title_en").notNull().default(""),
  descriptionFr: text("description_fr").notNull().default(""),
  descriptionEn: text("description_en").notNull().default(""),
  imagePath: text("image_path"),
  serverIp: text("server_ip"),
  link: text("link"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type PlayGuideStepRow = typeof playGuideStepsTable.$inferSelect;
