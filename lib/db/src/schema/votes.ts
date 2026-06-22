import { pgTable, text, serial, integer, timestamp, index } from "drizzle-orm/pg-core";

export const votesTable = pgTable("votes", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  siteId: integer("site_id").notNull().default(1),
  siteName: text("site_name").notNull().default("Site 1"),
  votedAt: timestamp("voted_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("votes_username_idx").on(t.username),
  index("votes_voted_at_idx").on(t.votedAt),
]);

export type VoteRow = typeof votesTable.$inferSelect;
