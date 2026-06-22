import { pgTable, text, serial, timestamp, unique } from "drizzle-orm/pg-core";

export const i18nOverridesTable = pgTable("i18n_overrides", {
  id: serial("id").primaryKey(),
  key: text("key").notNull(),
  lang: text("lang").notNull(),
  value: text("value").notNull().default(""),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [unique().on(t.key, t.lang)]);

export type I18nOverrideRow = typeof i18nOverridesTable.$inferSelect;
