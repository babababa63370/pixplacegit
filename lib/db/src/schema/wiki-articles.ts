import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const wikiArticlesTable = pgTable("wiki_articles", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  category: text("category").notNull(),
  titleFr: text("title_fr").notNull().default(""),
  titleEn: text("title_en").notNull().default(""),
  excerptFr: text("excerpt_fr").notNull().default(""),
  excerptEn: text("excerpt_en").notNull().default(""),
  contentFr: text("content_fr").notNull().default(""),
  contentEn: text("content_en").notNull().default(""),
  readTime: text("read_time").notNull().default("5 min"),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertWikiArticleSchema = createInsertSchema(wikiArticlesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWikiArticle = z.infer<typeof insertWikiArticleSchema>;
export type WikiArticleRow = typeof wikiArticlesTable.$inferSelect;
