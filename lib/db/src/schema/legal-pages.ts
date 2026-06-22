import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const legalPagesTable = pgTable("legal_pages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  titleFr: text("title_fr").notNull().default(""),
  titleEn: text("title_en").notNull().default(""),
  contentFr: text("content_fr").notNull().default(""),
  contentEn: text("content_en").notNull().default(""),
  published: boolean("published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertLegalPageSchema = createInsertSchema(legalPagesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertLegalPage = z.infer<typeof insertLegalPageSchema>;
export type LegalPageRow = typeof legalPagesTable.$inferSelect;
