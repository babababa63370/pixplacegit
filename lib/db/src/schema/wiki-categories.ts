import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const wikiCategoriesTable = pgTable("wiki_categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameFr: text("name_fr").notNull().default(""),
  nameEn: text("name_en").notNull().default(""),
  iconColor: text("icon_color").notNull().default("#6b7280"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const insertWikiCategorySchema = createInsertSchema(wikiCategoriesTable).omit({ id: true });

export type InsertWikiCategory = z.infer<typeof insertWikiCategorySchema>;
export type WikiCategoryRow = typeof wikiCategoriesTable.$inferSelect;
