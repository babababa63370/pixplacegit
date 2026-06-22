import { pgTable, text, boolean, integer, serial, timestamp } from "drizzle-orm/pg-core";

export const announcementsTable = pgTable("announcements", {
  id: serial("id").primaryKey(),
  textFr: text("text_fr").notNull().default(""),
  textEn: text("text_en").notNull().default(""),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type AnnouncementRow = typeof announcementsTable.$inferSelect;
