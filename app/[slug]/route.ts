import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "../../db";
import { clicks, links } from "../../db/schema";
import { memoryLinks, recordMemoryClick } from "../../lib/short-links-memory";

function detectDevice(userAgent: string) {
  const ua = userAgent.toLowerCase();
  if (/mobile|iphone|android/.test(ua)) return "mobile";
  if (/ipad|tablet/.test(ua)) return "tablet";
  if (/bot|crawler|spider/.test(ua)) return "bot";
  return "desktop";
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;

  try {
    const db = getDb();
    const [link] = await db.select().from(links).where(eq(links.slug, slug)).limit(1);

    if (!link || !link.isActive) {
      return new Response("Short link not found.", { status: 404 });
    }

    const userAgent = request.headers.get("user-agent") ?? "";
    const country = request.headers.get("cf-ipcountry") ?? "";
    const referrer = request.headers.get("referer") ?? "";

    await db.insert(clicks).values({
      linkId: link.id,
      slug: link.slug,
      referrer,
      userAgent,
      country,
      device: detectDevice(userAgent),
    });

    return Response.redirect(link.destinationUrl, 302);
  } catch {
    if (!env.DB) {
      const memoryLink = recordMemoryClick(slug, detectDevice(request.headers.get("user-agent") ?? ""));
      if (memoryLink) {
        return Response.redirect(memoryLink.destinationUrl, 302);
      }

      if (memoryLinks.length === 0) {
        return new Response("Create a short link first.", { status: 404 });
      }

      return new Response("Short link not found.", { status: 404 });
    }

    return new Response("Unable to open this short link.", { status: 500 });
  }
}
