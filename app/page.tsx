"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type LinkRecord = {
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

const sampleLinks: LinkRecord[] = [
  {
    id: 1,
    slug: "ai-workshop",
    destinationUrl: "https://aiandbeyond.ai/workshop",
    customer: "Demo customer",
    campaign: "AI workshop",
    notes: "Example link until the database is connected.",
    createdAt: new Date().toISOString(),
    shortUrl: "https://go.aiandbeyond.ai/ai-workshop",
    clicks: 48,
    lastClickedAt: new Date().toISOString(),
    uniqueDevices: 3,
  },
];

export default function Home() {
  const [links, setLinks] = useState<LinkRecord[]>(sampleLinks);
  const [destinationUrl, setDestinationUrl] = useState("");
  const [slug, setSlug] = useState("");
  const [customer, setCustomer] = useState("");
  const [campaign, setCampaign] = useState("");
  const [notes, setNotes] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [message, setMessage] = useState("Ready to create branded links.");
  const [isSaving, setIsSaving] = useState(false);

  const totals = useMemo(() => {
    const clicks = links.reduce((sum, link) => sum + link.clicks, 0);
    const customers = new Set(links.map((link) => link.customer).filter(Boolean));
    const topLink = [...links].sort((a, b) => b.clicks - a.clicks)[0];
    return { clicks, customers: customers.size, topLink };
  }, [links]);

  useEffect(() => {
    const savedAdminKey = window.sessionStorage.getItem("linkStudioAdminKey") ?? "";
    setAdminKey(savedAdminKey);

    async function loadLinks() {
      try {
        const response = await fetch("/api/links", {
          headers: savedAdminKey ? { "x-admin-key": savedAdminKey } : {},
        });
        const payload = await response.json();
        if (response.ok && Array.isArray(payload.links)) {
          setLinks(payload.links.length ? payload.links : sampleLinks);
          setMessage("Dashboard synced.");
        } else if (response.status === 401) {
          setMessage("Enter the admin key to sync saved links.");
        }
      } catch {
        setMessage("Using preview data until hosting is connected.");
      }
    }

    void loadLinks();
  }, []);

  async function createLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setMessage("Creating link...");

    try {
      window.sessionStorage.setItem("linkStudioAdminKey", adminKey);
      const response = await fetch("/api/links", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(adminKey ? { "x-admin-key": adminKey } : {}),
        },
        body: JSON.stringify({ destinationUrl, slug, customer, campaign, notes }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to create link.");
      }

      setLinks((current) => [payload.link, ...current.filter((link) => link.id !== payload.link.id)]);
      setDestinationUrl("");
      setSlug("");
      setCustomer("");
      setCampaign("");
      setNotes("");
      setMessage(`Created ${payload.link.shortUrl}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create link.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7f4] text-[#17231d]">
      <section className="border-b border-[#d6ddd3] bg-[#fcfdf9]">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#326b5b]">
              go.aiandbeyond.ai
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight md:text-6xl">
              AI & Beyond Link Studio
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-[#52625a]">
              Create customer-friendly short links, route them to the right destination,
              and watch the early signals from every click.
            </p>
          </div>
          <div className="grid min-w-72 grid-cols-3 gap-3 text-center">
            <div className="metric">
              <span>{links.length}</span>
              Links
            </div>
            <div className="metric">
              <span>{totals.clicks}</span>
              Clicks
            </div>
            <div className="metric">
              <span>{totals.customers}</span>
              Customers
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-6 lg:grid-cols-[420px_1fr]">
        <form className="panel flex flex-col gap-4" onSubmit={createLink}>
          <div>
            <h2 className="text-xl font-semibold">Create a short link</h2>
            <p className="mt-1 text-sm text-[#65746c]">{message}</p>
          </div>

          <label className="field">
            Admin key
            <input
              value={adminKey}
              onChange={(event) => setAdminKey(event.target.value)}
              placeholder="Required after deployment"
              type="password"
            />
          </label>

          <label className="field">
            Destination URL
            <input
              required
              type="url"
              value={destinationUrl}
              onChange={(event) => setDestinationUrl(event.target.value)}
              placeholder="https://customer-site.com/offer"
            />
          </label>

          <label className="field">
            Custom slug
            <input
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="acme-demo"
              pattern="[a-zA-Z0-9-]+"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field">
              Customer
              <input
                value={customer}
                onChange={(event) => setCustomer(event.target.value)}
                placeholder="Acme"
              />
            </label>
            <label className="field">
              Campaign
              <input
                value={campaign}
                onChange={(event) => setCampaign(event.target.value)}
                placeholder="Q4 demo"
              />
            </label>
          </div>

          <label className="field">
            Notes
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Audience, source, or follow-up context"
            />
          </label>

          <button className="primary-button" disabled={isSaving}>
            {isSaving ? "Creating..." : "Create link"}
          </button>
        </form>

        <div className="flex flex-col gap-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="insight">
              <span>Top link</span>
              <strong>{totals.topLink?.slug ?? "None yet"}</strong>
            </div>
            <div className="insight">
              <span>Best customer</span>
              <strong>{totals.topLink?.customer || "Add one"}</strong>
            </div>
            <div className="insight">
              <span>Signal</span>
              <strong>{totals.clicks > 0 ? "Traffic flowing" : "Awaiting clicks"}</strong>
            </div>
          </div>

          <div className="panel overflow-hidden p-0">
            <div className="table-header">
              <h2 className="text-xl font-semibold">Links and insights</h2>
              <span>{links.length} active</span>
            </div>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>Short link</th>
                    <th>Customer</th>
                    <th>Campaign</th>
                    <th>Clicks</th>
                    <th>Destination</th>
                  </tr>
                </thead>
                <tbody>
                  {links.map((link) => (
                    <tr key={link.id}>
                      <td>
                        <a href={`/${link.slug}`} target="_blank">
                          {link.shortUrl}
                        </a>
                      </td>
                      <td>{link.customer || "-"}</td>
                      <td>{link.campaign || "-"}</td>
                      <td>
                        <strong>{link.clicks}</strong>
                        <small>{link.uniqueDevices} device types</small>
                      </td>
                      <td className="truncate-cell">{link.destinationUrl}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
