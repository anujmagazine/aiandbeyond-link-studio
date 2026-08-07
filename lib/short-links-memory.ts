export type MemoryLink = {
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

export const memoryLinks: MemoryLink[] = [];

let memoryId = 1;

export function nextMemoryId() {
  return memoryId++;
}

export function recordMemoryClick(slug: string, device: string) {
  const link = memoryLinks.find((item) => item.slug === slug);
  if (!link) {
    return null;
  }

  link.clicks += 1;
  link.lastClickedAt = new Date().toISOString();
  link.uniqueDevices = Math.max(link.uniqueDevices, device ? 1 : 0);
  return link;
}
