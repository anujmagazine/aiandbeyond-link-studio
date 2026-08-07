import { env } from "cloudflare:workers";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "../../../db";
import { clicks, links } from "../../../db/schema";
import { memoryLinks, nextMemoryId } from "../../../lib/short-links-memory";

type LinkPayload = {
  destinationUrl?: string;
  slug?: string;
  customer?: string;
  campaign?: string;
  notes?: string;
};

type LinkSummary = {
  id: number;
  slug: string;
  destinationUrl: string;
  customer: string;
  campaign: string;
  notes: string;
  createdAt: string;
  shortUrl: string;
  clicks: number;
  lastClickedAt: string | null;
  uniqueDevices: number;
};

function cleanSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function randomSlug() {
  return Math.random().toString(36).slice(2, 8);
}

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function baseUrl(request: Request) {
  return new URL(request.url).origin;
}

function isLocalRequest(request: Request) {
  const hostname = new URL(request.url).hostname;
  return hostname === "localhost" || hostname === "127.0.0.1";
}

function isAdminRequest(request: Request) {
  const configuredKey = (env as { ADMIN_KEY?: string }).ADMIN_KEY;
  if (!configuredKey) {
    return isLocalRequest(request);
  }

  return request.headers.get("x-admin-key") === configuredKey;
}

function toSummary(
  row: {
    id: number;
    slug: string;
    destinationUrl: string;
    customer: string;
    campaign: string;
    notes: string;
    createdAt: string;
    clickCount: number | null;
    lastClickedAt: string | null;
    uniqueDevices: number | null;
  },
  request: Request,
): LinkSummary {
  return {
    id: row.id,
    slug: row.slug,
    destinationUrl: row.destinationUrl,
    customer: row.customer,
    campaign: row.campaign,
    notes: row.notes,
    createdAt: row.createdAt,
    shortUrl: `${baseUrl(request)}/${row.slug}`,
    clicks: row.clickCount ?? 0,
    lastClickedAt: row.lastClickedAt,
    uniqueDevices: row.uniqueDevices ?? 0,
  };
}

async function ensureSchema() {
  if (!env.DB) {
    return;
  }

  await env.DB.batch([
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS links (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        destination_url TEXT NOT NULL,
        customer TEXT NOT NULL DEFAULT '',
        campaign TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS clicks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        link_id INTEGER NOT NULL,
        slug TEXT NOT NULL,
        referrer TEXT NOT NULL DEFAULT '',
        user_agent TEXT NOT NULL DEFAULT '',
        country TEXT NOT NULL DEFAULT '',
        device TEXT NOT NULL DEFAULT '',
        clicked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
    ),
    env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_links_slug ON links(slug)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_clicks_slug ON clicks(slug)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_clicks_link_id ON clicks(link_id)"),
  ]);
}

export async function GET(request: Request) {
  if (!isAdminRequest(request)) {
    return Response.json({ error: "Admin key required." }, { status: 401 });
  }

  try {
    await ensureSchema();
    const db = getDb();
    const rows = await db
      .select({
        id: links.id,
        slug: links.slug,
        destinationUrl: links.destinationUrl,
        customer: links.customer,
        campaign: links.campaign,
        notes: links.notes,
        createdAt: links.createdAt,
        clickCount: sql<number>`count(${clicks.id})`,
        lastClickedAt: sql<string | null>`max(${clicks.clickedAt})`,
        uniqueDevices: sql<number>`count(distinct ${clicks.device})`,
      })
      .from(links)
      .leftJoin(clicks, eq(links.id, clicks.linkId))
      .groupBy(links.id)
      .orderBy(desc(links.createdAt))
      .limit(100);

    return Response.json({ links: rows.map((row) => toSummary(row, request)) });
  } catch {
    return Response.json({ links: memoryLinks });
  }
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return Response.json({ error: "Admin key required." }, { status: 401 });
  }

  const payload = (await request.json()) as LinkPayload;
  const destinationUrl = payload.destinationUrl?.trim() ?? "";
  const requestedSlug = cleanSlug(payload.slug ?? "");
  const finalSlug = requestedSlug || randomSlug();

  if (!isValidHttpUrl(destinationUrl)) {
    return Response.json({ error: "Enter a valid http or https URL." }, { status: 400 });
  }

  if (!finalSlug) {
    return Response.json({ error: "Slug must contain letters or numbers." }, { status: 400 });
  }

  const values = {
    slug: finalSlug,
    destinationUrl,
    customer: payload.customer?.trim() ?? "",
    campaign: payload.campaign?.trim() ?? "",
    notes: payload.notes?.trim() ?? "",
  };

  try {
    await ensureSchema();
    const db = getDb();
    const [created] = await db.insert(links).values(values).returning();
    return Response.json(
      {
        link: toSummary(
          {
            ...created,
            clickCount: 0,
            lastClickedAt: null,
            uniqueDevices: 0,
          },
          request,
        ),
      },
      { status: 201 },
    );
  } catch {
    if (memoryLinks.some((link) => link.slug === finalSlug)) {
      return Response.json({ error: "That slug is already taken." }, { status: 409 });
    }

    const created: LinkSummary = {
      id: nextMemoryId(),
      ...values,
      createdAt: new Date().toISOString(),
      shortUrl: `${baseUrl(request)}/${finalSlug}`,
      clicks: 0,
      lastClickedAt: null,
      uniqueDevices: 0,
    };
    memoryLinks.unshift(created);
    return Response.json({ link: created }, { status: 201 });
  }
}
