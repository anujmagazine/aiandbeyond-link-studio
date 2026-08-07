import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const links = sqliteTable("links", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  destinationUrl: text("destination_url").notNull(),
  customer: text("customer").notNull().default(""),
  campaign: text("campaign").notNull().default(""),
  notes: text("notes").notNull().default(""),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const clicks = sqliteTable("clicks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  linkId: integer("link_id").notNull(),
  slug: text("slug").notNull(),
  referrer: text("referrer").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  country: text("country").notNull().default(""),
  device: text("device").notNull().default(""),
  clickedAt: text("clicked_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
