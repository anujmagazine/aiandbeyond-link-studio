CREATE TABLE `links` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `slug` text NOT NULL,
  `destination_url` text NOT NULL,
  `customer` text DEFAULT '' NOT NULL,
  `campaign` text DEFAULT '' NOT NULL,
  `notes` text DEFAULT '' NOT NULL,
  `is_active` integer DEFAULT 1 NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `clicks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `link_id` integer NOT NULL,
  `slug` text NOT NULL,
  `referrer` text DEFAULT '' NOT NULL,
  `user_agent` text DEFAULT '' NOT NULL,
  `country` text DEFAULT '' NOT NULL,
  `device` text DEFAULT '' NOT NULL,
  `clicked_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_links_slug` ON `links` (`slug`);
--> statement-breakpoint
CREATE INDEX `idx_clicks_slug` ON `clicks` (`slug`);
--> statement-breakpoint
CREATE INDEX `idx_clicks_link_id` ON `clicks` (`link_id`);
