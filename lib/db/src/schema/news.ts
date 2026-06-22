import { pgTable, text, boolean, integer, serial, timestamp } from "drizzle-orm/pg-core";

export const newsTable = pgTable("news", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  titleFr: text("title_fr").notNull().default(""),
  titleEn: text("title_en").notNull().default(""),
  contentFr: text("content_fr").notNull().default(""),
  contentEn: text("content_en").notNull().default(""),
  imagePath: text("image_path"),
  published: boolean("published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type NewsRow = typeof newsTable.$inferSelect;
